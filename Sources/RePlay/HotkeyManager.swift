import CoreGraphics
import Foundation

/// Global F8 / F9 / F10 hotkeys that work while other apps are in front.
///
/// Uses an active CGEventTap that only listens to key-down and key-up events, so it costs
/// almost nothing when idle. The hotkey presses are swallowed, so they never reach other apps
/// and are never recorded. The keys are matched by key code, so they work with or without fn
/// held down (on MacBooks the top row sends media keys unless fn is held).
final class HotkeyManager {
    enum Action {
        case record
        case play
        case stop
    }

    /// Called on the main thread.
    var handler: ((Action) -> Void)?

    private var tap: CFMachPort?
    private var runLoopSource: CFRunLoopSource?
    /// Key codes whose key-down we swallowed, so we also swallow their key-up.
    private var swallowedKeys = Set<Int64>()

    var isRunning: Bool { tap != nil }

    /// Starts listening. Returns false if macOS doesn't allow it yet (needs Accessibility).
    @discardableResult
    func start() -> Bool {
        if tap != nil { return true }

        let callback: CGEventTapCallBack = { _, type, event, refcon in
            guard let refcon else { return Unmanaged.passUnretained(event) }
            return Unmanaged<HotkeyManager>.fromOpaque(refcon).takeUnretainedValue().handle(type: type, event: event)
        }

        guard let tap = CGEvent.tapCreate(
            tap: .cgSessionEventTap,
            place: .headInsertEventTap,
            options: .defaultTap,
            eventsOfInterest: eventMask([.keyDown, .keyUp]),
            callback: callback,
            userInfo: Unmanaged.passUnretained(self).toOpaque()
        ) else {
            return false
        }

        let source = CFMachPortCreateRunLoopSource(kCFAllocatorDefault, tap, 0)
        CFRunLoopAddSource(CFRunLoopGetMain(), source, .commonModes)
        CGEvent.tapEnable(tap: tap, enable: true)
        self.tap = tap
        self.runLoopSource = source
        return true
    }

    func stop() {
        if let tap {
            CGEvent.tapEnable(tap: tap, enable: false)
            CFMachPortInvalidate(tap)
        }
        if let runLoopSource {
            CFRunLoopRemoveSource(CFRunLoopGetMain(), runLoopSource, .commonModes)
        }
        tap = nil
        runLoopSource = nil
        swallowedKeys.removeAll()
    }

    fileprivate func handle(type: CGEventType, event: CGEvent) -> Unmanaged<CGEvent>? {
        // macOS turns a tap off if it is ever too slow. Turn it straight back on.
        if type == .tapDisabledByTimeout || type == .tapDisabledByUserInput {
            if let tap { CGEvent.tapEnable(tap: tap, enable: true) }
            return Unmanaged.passUnretained(event)
        }
        // Ignore keys that RePlay is replaying.
        if event.getIntegerValueField(.eventSourceUserData) == ReplayConstants.syntheticEventMarker {
            return Unmanaged.passUnretained(event)
        }

        let code = event.getIntegerValueField(.keyboardEventKeycode)
        guard let action = Self.action(for: code) else {
            return Unmanaged.passUnretained(event)
        }

        if type == .keyUp {
            if swallowedKeys.remove(code) != nil { return nil }
            return Unmanaged.passUnretained(event)
        }

        // Leave cmd/ctrl/option + F-key shortcuts alone for other apps. fn and shift are fine.
        let blocking: CGEventFlags = [.maskCommand, .maskControl, .maskAlternate]
        if !event.flags.intersection(blocking).isEmpty {
            return Unmanaged.passUnretained(event)
        }

        swallowedKeys.insert(code)
        let isAutoRepeat = event.getIntegerValueField(.keyboardEventAutorepeat) != 0
        if !isAutoRepeat {
            // Run the action after the tap callback returns, so the tap stays fast.
            DispatchQueue.main.async { [weak self] in
                self?.handler?(action)
            }
        }
        return nil
    }

    private static func action(for keyCode: Int64) -> Action? {
        switch keyCode {
        case ReplayConstants.keyF8: return .record
        case ReplayConstants.keyF9: return .play
        case ReplayConstants.keyF10: return .stop
        default: return nil
        }
    }
}
