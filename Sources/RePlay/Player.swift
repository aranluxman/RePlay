import CoreGraphics
import Foundation

/// Replays a recording by posting CGEvents at the recorded timing, scaled by speed.
///
/// Playback runs on its own thread. stop() wakes that thread right away, and any keys or
/// mouse buttons that are still held down are released before playback ends.
final class Player {
    struct Options {
        var speed: Double
        var loop: Bool
        var repeatCount: Int
        var pauseBetweenLoops: Double
    }

    /// Main thread only.
    private(set) var isPlaying = false
    /// The loop number being played (1-based). Main thread only.
    private(set) var iteration = 0
    /// When the current loop started (monotonic clock). Main thread only.
    private(set) var iterationStart: Double = 0

    var onIterationStart: ((Int) -> Void)?
    var onFinish: (() -> Void)?

    private let condition = NSCondition()
    private var cancelled = false

    var elapsedInIteration: Double { isPlaying ? monotonicNow() - iterationStart : 0 }

    func play(_ recording: Recording, options: Options) {
        guard !isPlaying, !recording.events.isEmpty else { return }
        isPlaying = true
        iteration = 0
        condition.lock()
        cancelled = false
        condition.unlock()

        let thread = Thread { [self] in
            run(recording, options: options)
        }
        thread.name = "RePlay.Player"
        thread.qualityOfService = .userInteractive
        thread.start()
    }

    /// Stops playback immediately. Safe to call from any thread.
    func stop() {
        condition.lock()
        cancelled = true
        condition.broadcast()
        condition.unlock()
    }

    // MARK: - Playback thread

    private func run(_ recording: Recording, options: Options) {
        let poster = EventPoster()
        let speed = min(max(options.speed, 0.1), 100)
        let total = options.loop ? Int.max : max(1, options.repeatCount)
        // Never loop faster than 20 times a second, even for an almost-empty recording.
        let loopLength = max(recording.duration, 0.05) / speed

        var number = 0
        playback: while number < total {
            number += 1
            let start = monotonicNow()
            let current = number
            DispatchQueue.main.async { [self] in
                iteration = current
                iterationStart = start
                onIterationStart?(current)
            }

            for event in recording.events {
                guard waitUntil(start + event.t / speed) else { break playback }
                poster.post(event)
            }
            // Don't let a key or button stay held between loops.
            poster.releaseAll()

            guard waitUntil(start + loopLength) else { break playback }
            if number < total && options.pauseBetweenLoops > 0 {
                guard waitUntil(monotonicNow() + options.pauseBetweenLoops) else { break playback }
            }
        }

        poster.releaseAll()
        DispatchQueue.main.async { [self] in
            isPlaying = false
            iteration = 0
            onFinish?()
        }
    }

    /// Sleeps until the deadline. Returns false (straight away) if playback was stopped.
    private func waitUntil(_ deadline: Double) -> Bool {
        condition.lock()
        defer { condition.unlock() }
        while !cancelled {
            let remaining = deadline - monotonicNow()
            if remaining <= 0 { return true }
            _ = condition.wait(until: Date(timeIntervalSinceNow: remaining))
        }
        return false
    }
}

/// Turns RecordedEvents into real CGEvents and tracks what is held down.
private final class EventPoster {
    private let source: CGEventSource?
    private let displays: [CGRect]
    private var heldKeys = Set<UInt16>()
    private var heldButtons = Set<Int>()
    private var lastLocation: CGPoint

    init() {
        let source = CGEventSource(stateID: .hidSystemState)
        // Don't block the user's real keyboard and mouse (like F10) while we post events.
        source?.localEventsSuppressionInterval = 0
        self.source = source
        displays = EventPoster.activeDisplayBounds()
        lastLocation = CGEvent(source: nil)?.location ?? .zero
    }

    func post(_ event: RecordedEvent) {
        switch event.kind {
        case .mouseMove:
            postMouse(.mouseMoved, event, button: 0)
        case .leftDrag:
            postMouse(.leftMouseDragged, event, button: 0)
        case .rightDrag:
            postMouse(.rightMouseDragged, event, button: 1)
        case .otherDrag:
            postMouse(.otherMouseDragged, event, button: event.button ?? 2)
        case .leftDown:
            postMouse(.leftMouseDown, event, button: 0)
            heldButtons.insert(0)
        case .leftUp:
            postMouse(.leftMouseUp, event, button: 0)
            heldButtons.remove(0)
        case .rightDown:
            postMouse(.rightMouseDown, event, button: 1)
            heldButtons.insert(1)
        case .rightUp:
            postMouse(.rightMouseUp, event, button: 1)
            heldButtons.remove(1)
        case .otherDown:
            let button = event.button ?? 2
            postMouse(.otherMouseDown, event, button: button)
            heldButtons.insert(button)
        case .otherUp:
            let button = event.button ?? 2
            postMouse(.otherMouseUp, event, button: button)
            heldButtons.remove(button)
        case .scroll:
            postScroll(event)
        case .keyDown, .keyUp:
            postKey(event, down: event.kind == .keyDown)
        case .flagsChanged:
            postFlagsChanged(event)
        }
    }

    /// Lets go of every key and mouse button that is still held down.
    func releaseAll() {
        for code in heldKeys {
            guard let event = CGEvent(keyboardEventSource: source, virtualKey: code, keyDown: false) else { continue }
            if EventPoster.modifierFlag(for: code) != nil {
                event.type = .flagsChanged
            }
            event.flags = []
            send(event)
        }
        heldKeys.removeAll()

        for button in heldButtons {
            let type: CGEventType = button == 0 ? .leftMouseUp : (button == 1 ? .rightMouseUp : .otherMouseUp)
            guard let event = CGEvent(
                mouseEventSource: source,
                mouseType: type,
                mouseCursorPosition: lastLocation,
                mouseButton: EventPoster.mouseButton(button)
            ) else { continue }
            if button > 1 { event.setIntegerValueField(.mouseEventButtonNumber, value: Int64(button)) }
            event.flags = []
            send(event)
        }
        heldButtons.removeAll()
    }

    // MARK: Posting

    private func send(_ event: CGEvent) {
        event.setIntegerValueField(.eventSourceUserData, value: ReplayConstants.syntheticEventMarker)
        event.post(tap: .cghidEventTap)
    }

    private func point(for event: RecordedEvent) -> CGPoint {
        guard let x = event.x, let y = event.y else { return lastLocation }
        return clampToDisplays(CGPoint(x: x, y: y))
    }

    private func postMouse(_ type: CGEventType, _ recorded: RecordedEvent, button: Int) {
        let location = point(for: recorded)
        lastLocation = location
        guard let event = CGEvent(
            mouseEventSource: source,
            mouseType: type,
            mouseCursorPosition: location,
            mouseButton: EventPoster.mouseButton(button)
        ) else { return }
        if button > 1 {
            event.setIntegerValueField(.mouseEventButtonNumber, value: Int64(button))
        }
        if type != .mouseMoved {
            event.setIntegerValueField(.mouseEventClickState, value: Int64(recorded.clicks ?? 1))
        }
        event.flags = CGEventFlags(rawValue: recorded.flags ?? 0)
        send(event)
    }

    private func postScroll(_ recorded: RecordedEvent) {
        let units: CGScrollEventUnit = recorded.pixels == true ? .pixel : .line
        guard let event = CGEvent(
            scrollWheelEvent2Source: source,
            units: units,
            wheelCount: 2,
            wheel1: Int32(clamping: recorded.dy ?? 0),
            wheel2: Int32(clamping: recorded.dx ?? 0),
            wheel3: 0
        ) else { return }
        let location = point(for: recorded)
        lastLocation = location
        event.location = location
        event.flags = CGEventFlags(rawValue: recorded.flags ?? 0)
        send(event)
    }

    private func postKey(_ recorded: RecordedEvent, down: Bool) {
        guard let code = recorded.key,
              let event = CGEvent(keyboardEventSource: source, virtualKey: code, keyDown: down) else { return }
        event.flags = CGEventFlags(rawValue: recorded.flags ?? 0)
        if recorded.isRepeat == true {
            event.setIntegerValueField(.keyboardEventAutorepeat, value: 1)
        }
        send(event)
        if down {
            heldKeys.insert(code)
        } else {
            heldKeys.remove(code)
        }
    }

    /// Modifier keys (shift, cmd, option, control) arrive as flagsChanged events.
    /// Whether the key went down or up is worked out from the recorded flags.
    private func postFlagsChanged(_ recorded: RecordedEvent) {
        guard let code = recorded.key else { return }
        let flags = CGEventFlags(rawValue: recorded.flags ?? 0)
        let down: Bool
        if let flag = EventPoster.modifierFlag(for: code) {
            down = flags.contains(flag)
        } else {
            down = true
        }
        guard let event = CGEvent(keyboardEventSource: source, virtualKey: code, keyDown: down) else { return }
        event.type = .flagsChanged
        event.flags = flags
        send(event)

        // Caps lock toggles rather than being held, so it's never "released".
        if Int64(code) == ReplayConstants.keyCapsLock { return }
        if down {
            heldKeys.insert(code)
        } else {
            heldKeys.remove(code)
        }
    }

    // MARK: Helpers

    private static func mouseButton(_ number: Int) -> CGMouseButton {
        switch number {
        case 0: return .left
        case 1: return .right
        default: return .center
        }
    }

    private static func modifierFlag(for keyCode: UInt16) -> CGEventFlags? {
        switch keyCode {
        case 0x37, 0x36: return .maskCommand // left/right command
        case 0x38, 0x3C: return .maskShift // left/right shift
        case 0x3A, 0x3D: return .maskAlternate // left/right option
        case 0x3B, 0x3E: return .maskControl // left/right control
        case 0x39: return .maskAlphaShift // caps lock
        case 0x3F: return .maskSecondaryFn // fn
        default: return nil
        }
    }

    private static func activeDisplayBounds() -> [CGRect] {
        var count: UInt32 = 0
        guard CGGetActiveDisplayList(0, nil, &count) == .success, count > 0 else { return [] }
        var ids = [CGDirectDisplayID](repeating: 0, count: Int(count))
        guard CGGetActiveDisplayList(count, &ids, &count) == .success else { return [] }
        return ids.prefix(Int(count)).map { CGDisplayBounds($0) }
    }

    /// Positions are in global display points, so they already line up across multiple
    /// displays and Retina screens. If a display has been unplugged since recording, the point
    /// is moved onto the nearest display that is still connected.
    private func clampToDisplays(_ point: CGPoint) -> CGPoint {
        guard !displays.isEmpty else { return point }
        if displays.contains(where: { $0.contains(point) }) { return point }

        var best = point
        var bestDistance = Double.greatestFiniteMagnitude
        for rect in displays {
            let clamped = CGPoint(
                x: min(max(point.x, rect.minX), rect.maxX - 1),
                y: min(max(point.y, rect.minY), rect.maxY - 1)
            )
            let distance = hypot(Double(clamped.x - point.x), Double(clamped.y - point.y))
            if distance < bestDistance {
                bestDistance = distance
                best = clamped
            }
        }
        return best
    }
}
