import CoreGraphics
import Foundation

/// What RePlay is doing right now.
enum AppState {
    case idle
    case recording
    case playing
}

enum ReplayConstants {
    /// Stamped on every event RePlay posts, so RePlay's own event taps can ignore them.
    static let syntheticEventMarker: Int64 = 0x5250_4C59 // "RPLY"

    // Virtual key codes (Carbon kVK_* values).
    static let keyF8: Int64 = 0x64
    static let keyF9: Int64 = 0x65
    static let keyF10: Int64 = 0x6D
    static let keyEscape: Int64 = 0x35
    static let keyFn: Int64 = 0x3F
    static let keyCapsLock: Int64 = 0x39
    static let hotkeyCodes: Set<Int64> = [keyF8, keyF9, keyF10]

    /// Pressing Esc this many times in a row stops recording or playback (emergency stop).
    static let escapePressesToStop = 3
    /// The Esc presses must all land within this many seconds.
    static let escapeStopWindow: Double = 1.5

    /// Mouse moves and drags are throttled to this rate so files stay small.
    static let mouseMovesPerSecond: Double = 60

    /// The modifier bits we keep on mouse events (shift-click, cmd-click and so on).
    static let mouseModifierMask: CGEventFlags = [.maskShift, .maskControl, .maskAlternate, .maskCommand]
}

/// One kind of input event. Raw values are short to keep files small.
enum EventKind: String, Codable {
    case mouseMove = "move"
    case leftDown = "ldown"
    case leftUp = "lup"
    case leftDrag = "ldrag"
    case rightDown = "rdown"
    case rightUp = "rup"
    case rightDrag = "rdrag"
    case otherDown = "odown"
    case otherUp = "oup"
    case otherDrag = "odrag"
    case scroll
    case keyDown = "kdown"
    case keyUp = "kup"
    case flagsChanged = "flags"
}

/// A single recorded input event, stored with its time offset from the start of the recording.
/// Optional fields are only written to JSON when they are set.
struct RecordedEvent: Codable, Equatable {
    /// Seconds since the recording started.
    var t: Double
    var kind: EventKind
    /// Position in global display coordinates (points, origin at the top-left of the main display).
    var x: Double?
    var y: Double?
    /// Mouse button number (0 left, 1 right, 2+ other).
    var button: Int?
    /// Click count (2 for a double-click).
    var clicks: Int?
    /// Virtual key code.
    var key: UInt16?
    /// Raw CGEventFlags (modifier keys).
    var flags: UInt64?
    /// True for auto-repeated key-downs (key held down).
    var isRepeat: Bool?
    /// Scroll deltas: vertical (dy) and horizontal (dx).
    var dx: Int?
    var dy: Int?
    /// True when dx/dy are pixels (trackpad), false when they are lines (mouse wheel).
    var pixels: Bool?

    enum CodingKeys: String, CodingKey {
        case t, kind = "k", x, y, button = "b", clicks = "c", key = "kc"
        case flags = "f", isRepeat = "r", dx, dy, pixels = "px"
    }

    init(t: Double, kind: EventKind) {
        self.t = t
        self.kind = kind
    }

    /// True for events a person would call an "action": clicks, key presses and scrolls.
    var isAction: Bool {
        switch kind {
        case .leftDown, .rightDown, .otherDown, .scroll:
            return true
        case .keyDown:
            return isRepeat != true
        default:
            return false
        }
    }
}

/// A full recording, as saved to a .json file.
struct Recording: Codable {
    var app: String = "RePlay"
    var version: Int = 1
    var createdAt: Date
    /// Length of the recording in seconds (at 1x speed).
    var duration: Double
    var events: [RecordedEvent]

    var actionCount: Int { events.reduce(0) { $0 + ($1.isAction ? 1 : 0) } }
}

/// User settings, stored in UserDefaults.
final class Settings {
    static let shared = Settings()

    static let repeatPresets = [1, 5, 10, 25]
    static let speedOptions: [Double] = [0.5, 1, 2, 5, 10]
    static let pauseOptions: [Double] = [0, 1, 3, 5]

    private let defaults = UserDefaults.standard

    private enum Key {
        static let loop = "loopUntilStopped"
        static let repeatCount = "repeatCount"
        static let speed = "speed"
        static let pause = "pauseBetweenLoops"
        static let showBar = "showFloatingBar"
    }

    private init() {
        defaults.register(defaults: [
            Key.loop: true,
            Key.repeatCount: 1,
            Key.speed: 1.0,
            Key.pause: 0.0,
            Key.showBar: true,
        ])
    }

    var loopEnabled: Bool {
        get { defaults.bool(forKey: Key.loop) }
        set { defaults.set(newValue, forKey: Key.loop) }
    }

    var repeatCount: Int {
        get { max(1, defaults.integer(forKey: Key.repeatCount)) }
        set { defaults.set(max(1, newValue), forKey: Key.repeatCount) }
    }

    var speed: Double {
        get {
            let value = defaults.double(forKey: Key.speed)
            return value > 0 ? value : 1
        }
        set { defaults.set(newValue, forKey: Key.speed) }
    }

    var pauseBetweenLoops: Double {
        get { max(0, defaults.double(forKey: Key.pause)) }
        set { defaults.set(max(0, newValue), forKey: Key.pause) }
    }

    var showFloatingBar: Bool {
        get { defaults.bool(forKey: Key.showBar) }
        set { defaults.set(newValue, forKey: Key.showBar) }
    }
}

// MARK: - Small helpers

/// Builds a CGEventMask from a list of event types.
func eventMask(_ types: [CGEventType]) -> CGEventMask {
    types.reduce(CGEventMask(0)) { $0 | (CGEventMask(1) << CGEventMask($1.rawValue)) }
}

/// A monotonic clock in seconds (not affected by changes to the system clock).
func monotonicNow() -> Double {
    ProcessInfo.processInfo.systemUptime
}

/// Rounds to a number of decimal places, to keep JSON files short.
func rounded(_ value: Double, places: Int) -> Double {
    let factor = pow(10, Double(places))
    return (value * factor).rounded() / factor
}

/// "0:12", "3:05" or "1:02:03".
func formatDuration(_ seconds: Double) -> String {
    let total = max(0, Int(seconds.rounded(.down)))
    let hours = total / 3600
    let minutes = (total % 3600) / 60
    let secs = total % 60
    if hours > 0 {
        return String(format: "%d:%02d:%02d", hours, minutes, secs)
    }
    return String(format: "%d:%02d", minutes, secs)
}

/// "0.5x", "1x", "10x".
func formatSpeed(_ speed: Double) -> String {
    if speed == speed.rounded() {
        return "\(Int(speed))x"
    }
    return "\(speed)x"
}

/// "1 action", "48 actions".
func pluralize(_ count: Int, _ singular: String, _ plural: String? = nil) -> String {
    "\(count) \(count == 1 ? singular : (plural ?? singular + "s"))"
}
