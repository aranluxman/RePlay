import CoreGraphics
import Foundation

/// Records mouse and keyboard input with a listen-only CGEventTap.
///
/// The tap only exists while recording, so RePlay uses no CPU for this when idle.
/// It never records the F8/F9/F10 hotkeys, RePlay's own events, or clicks on RePlay's own UI.
final class Recorder {
    private(set) var isRecording = false
    private(set) var actionCount = 0

    /// Asked for every click and scroll: return true when the point (in global display
    /// coordinates) is on RePlay's own UI, so it isn't recorded.
    var isOwnUI: ((CGPoint) -> Bool)?

    private var events: [RecordedEvent] = []
    private var startTime: Double = 0
    private var tap: CFMachPort?
    private var runLoopSource: CFRunLoopSource?

    // Mouse-move throttling.
    private let moveInterval = 1.0 / ReplayConstants.mouseMovesPerSecond
    private var lastMoveTime: Double = -1
    private var pendingMove: RecordedEvent?

    /// Buttons whose mouse-down landed on RePlay's UI: their drags and mouse-up are skipped too.
    private var suppressedButtons = Set<Int>()

    var elapsed: Double { isRecording ? monotonicNow() - startTime : 0 }

    /// Starts recording. Returns false when macOS won't let RePlay listen (missing permission).
    func start() -> Bool {
        guard !isRecording else { return true }

        let mask = eventMask([
            .mouseMoved,
            .leftMouseDown, .leftMouseUp, .leftMouseDragged,
            .rightMouseDown, .rightMouseUp, .rightMouseDragged,
            .otherMouseDown, .otherMouseUp, .otherMouseDragged,
            .scrollWheel,
            .keyDown, .keyUp, .flagsChanged,
        ])

        let callback: CGEventTapCallBack = { _, type, event, refcon in
            if let refcon {
                Unmanaged<Recorder>.fromOpaque(refcon).takeUnretainedValue().handle(type: type, event: event)
            }
            return Unmanaged.passUnretained(event)
        }

        guard let tap = CGEvent.tapCreate(
            tap: .cgSessionEventTap,
            place: .headInsertEventTap,
            options: .listenOnly,
            eventsOfInterest: mask,
            callback: callback,
            userInfo: Unmanaged.passUnretained(self).toOpaque()
        ) else {
            return false
        }

        events = []
        actionCount = 0
        lastMoveTime = -1
        pendingMove = nil
        suppressedButtons = []
        startTime = monotonicNow()

        // Start from wherever the cursor is now, so playback begins in the same spot.
        if let location = CGEvent(source: nil)?.location {
            var first = RecordedEvent(t: 0, kind: .mouseMove)
            first.x = rounded(location.x, places: 2)
            first.y = rounded(location.y, places: 2)
            events.append(first)
            lastMoveTime = 0
        }

        let source = CFMachPortCreateRunLoopSource(kCFAllocatorDefault, tap, 0)
        // Common modes, so recording keeps working while a menu is open.
        CFRunLoopAddSource(CFRunLoopGetMain(), source, .commonModes)
        CGEvent.tapEnable(tap: tap, enable: true)

        self.tap = tap
        self.runLoopSource = source
        isRecording = true
        return true
    }

    /// Stops recording and returns what was recorded.
    /// With trimEmergencyStop, the Esc presses used to stop (and anything after them) are cut
    /// off the end, so they aren't replayed.
    func stop(trimEmergencyStop: Bool = false) -> Recording? {
        guard isRecording else { return nil }
        flushPendingMove()
        removeTap()
        isRecording = false
        var duration = rounded(max(monotonicNow() - startTime, events.last?.t ?? 0), places: 3)
        if trimEmergencyStop {
            // The stopping presses all happened within the last escapeStopWindow seconds.
            let cutoff = duration - ReplayConstants.escapeStopWindow - 0.25
            let isEscape: (RecordedEvent) -> Bool = { event in
                guard event.kind == .keyDown, let key = event.key else { return false }
                return Int64(key) == ReplayConstants.keyEscape && event.t >= cutoff
            }
            if let cut = events.firstIndex(where: isEscape) {
                duration = events[cut].t
                events.removeSubrange(cut...)
            }
        }
        let recording = Recording(createdAt: Date(), duration: duration, events: events)
        events = []
        return recording
    }

    private func removeTap() {
        if let tap {
            CGEvent.tapEnable(tap: tap, enable: false)
            CFMachPortInvalidate(tap)
        }
        if let runLoopSource {
            CFRunLoopRemoveSource(CFRunLoopGetMain(), runLoopSource, .commonModes)
        }
        tap = nil
        runLoopSource = nil
    }

    // MARK: - Event handling (runs on the main thread)

    fileprivate func handle(type: CGEventType, event: CGEvent) {
        if type == .tapDisabledByTimeout || type == .tapDisabledByUserInput {
            if let tap { CGEvent.tapEnable(tap: tap, enable: true) }
            return
        }
        guard isRecording else { return }
        // Never record events that RePlay itself posted.
        if event.getIntegerValueField(.eventSourceUserData) == ReplayConstants.syntheticEventMarker { return }

        let t = rounded(monotonicNow() - startTime, places: 3)
        let location = event.location

        switch type {
        case .mouseMoved:
            recordMove(.mouseMove, t: t, event: event, button: nil)

        case .leftMouseDragged, .rightMouseDragged, .otherMouseDragged:
            let button = buttonNumber(type: type, event: event)
            if suppressedButtons.contains(button) { return }
            let kind: EventKind = type == .leftMouseDragged ? .leftDrag : (type == .rightMouseDragged ? .rightDrag : .otherDrag)
            recordMove(kind, t: t, event: event, button: kind == .otherDrag ? button : nil)

        case .leftMouseDown, .rightMouseDown, .otherMouseDown:
            let button = buttonNumber(type: type, event: event)
            if isOwnUI?(location) == true {
                suppressedButtons.insert(button)
                return
            }
            let kind: EventKind = type == .leftMouseDown ? .leftDown : (type == .rightMouseDown ? .rightDown : .otherDown)
            appendMouseButton(kind, t: t, event: event, button: button)
            actionCount += 1

        case .leftMouseUp, .rightMouseUp, .otherMouseUp:
            let button = buttonNumber(type: type, event: event)
            if suppressedButtons.remove(button) != nil { return }
            if isOwnUI?(location) == true { return }
            let kind: EventKind = type == .leftMouseUp ? .leftUp : (type == .rightMouseUp ? .rightUp : .otherUp)
            appendMouseButton(kind, t: t, event: event, button: button)

        case .scrollWheel:
            if isOwnUI?(location) == true { return }
            appendScroll(t: t, event: event)
            actionCount += 1

        case .keyDown, .keyUp:
            let code = event.getIntegerValueField(.keyboardEventKeycode)
            // Never record RePlay's own hotkeys.
            if ReplayConstants.hotkeyCodes.contains(code) { return }
            flushPendingMove()
            var recorded = RecordedEvent(t: t, kind: type == .keyDown ? .keyDown : .keyUp)
            recorded.key = UInt16(truncatingIfNeeded: code)
            if event.flags.rawValue != 0 { recorded.flags = event.flags.rawValue }
            if type == .keyDown && event.getIntegerValueField(.keyboardEventAutorepeat) != 0 {
                recorded.isRepeat = true
            }
            events.append(recorded)
            if recorded.isAction { actionCount += 1 }

        case .flagsChanged:
            let code = event.getIntegerValueField(.keyboardEventKeycode)
            // Skip the fn/globe key on its own: it's held for the F-key hotkeys, and replaying it
            // can open the emoji picker. Keys pressed with fn still carry the fn flag.
            if code == ReplayConstants.keyFn { return }
            flushPendingMove()
            var recorded = RecordedEvent(t: t, kind: .flagsChanged)
            recorded.key = UInt16(truncatingIfNeeded: code)
            recorded.flags = event.flags.rawValue
            events.append(recorded)

        default:
            break
        }
    }

    private func buttonNumber(type: CGEventType, event: CGEvent) -> Int {
        switch type {
        case .leftMouseDown, .leftMouseUp, .leftMouseDragged:
            return 0
        case .rightMouseDown, .rightMouseUp, .rightMouseDragged:
            return 1
        default:
            return Int(event.getIntegerValueField(.mouseEventButtonNumber))
        }
    }

    private func mouseFlags(_ event: CGEvent) -> UInt64? {
        let flags = event.flags.intersection(ReplayConstants.mouseModifierMask)
        return flags.isEmpty ? nil : flags.rawValue
    }

    /// Mouse moves and drags are throttled. The newest skipped move is kept as "pending" and
    /// written before the next click or key, so clicks always happen at the exact position.
    private func recordMove(_ kind: EventKind, t: Double, event: CGEvent, button: Int?) {
        var move = RecordedEvent(t: t, kind: kind)
        move.x = rounded(event.location.x, places: 2)
        move.y = rounded(event.location.y, places: 2)
        move.button = button
        move.flags = mouseFlags(event)

        if t - lastMoveTime >= moveInterval {
            events.append(move)
            lastMoveTime = t
            pendingMove = nil
        } else {
            pendingMove = move
        }
    }

    private func flushPendingMove() {
        guard let move = pendingMove else { return }
        events.append(move)
        lastMoveTime = move.t
        pendingMove = nil
    }

    private func appendMouseButton(_ kind: EventKind, t: Double, event: CGEvent, button: Int) {
        flushPendingMove()
        var recorded = RecordedEvent(t: t, kind: kind)
        recorded.x = rounded(event.location.x, places: 2)
        recorded.y = rounded(event.location.y, places: 2)
        if button > 1 { recorded.button = button }
        let clicks = Int(event.getIntegerValueField(.mouseEventClickState))
        if clicks > 1 { recorded.clicks = clicks }
        recorded.flags = mouseFlags(event)
        events.append(recorded)
    }

    private func appendScroll(t: Double, event: CGEvent) {
        flushPendingMove()
        var recorded = RecordedEvent(t: t, kind: .scroll)
        recorded.x = rounded(event.location.x, places: 2)
        recorded.y = rounded(event.location.y, places: 2)

        let continuous = event.getIntegerValueField(.scrollWheelEventIsContinuous) != 0
        let lineY = Int(event.getIntegerValueField(.scrollWheelEventDeltaAxis1))
        let lineX = Int(event.getIntegerValueField(.scrollWheelEventDeltaAxis2))

        if continuous || (lineX == 0 && lineY == 0) {
            // Trackpads and smooth-scrolling mice: use pixel deltas.
            recorded.dy = Int(event.getIntegerValueField(.scrollWheelEventPointDeltaAxis1))
            recorded.dx = Int(event.getIntegerValueField(.scrollWheelEventPointDeltaAxis2))
            recorded.pixels = true
        } else {
            // Classic mouse wheels: use line deltas.
            recorded.dy = lineY
            recorded.dx = lineX
        }
        recorded.flags = mouseFlags(event)
        events.append(recorded)
    }
}
