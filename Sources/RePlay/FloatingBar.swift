import AppKit

/// A small, draggable, always-on-top control bar.
///
/// It's a non-activating panel that can never become the key window, so clicking its buttons
/// never steals focus from the app you're recording in. Its position is remembered.
final class FloatingBar: NSObject {
    var onRecord: (() -> Void)?
    var onPlay: (() -> Void)?
    var onStop: (() -> Void)?
    /// Supplies the menu shown by the settings (gear) button.
    var menuProvider: (() -> NSMenu)?

    private let panel: FloatingPanel
    private var recordButton: BarButton!
    private var playButton: BarButton!
    private var stopButton: BarButton!
    private var settingsButton: BarButton!
    private let statusLabel = PassThroughLabel()

    private static let autosaveName = "RePlayFloatingBar"

    var isVisible: Bool { panel.isVisible }

    override init() {
        panel = FloatingPanel(
            contentRect: NSRect(x: 0, y: 0, width: 360, height: 44),
            styleMask: [.borderless, .nonactivatingPanel],
            backing: .buffered,
            defer: true
        )
        super.init()
        configurePanel()
        buildContent()
        restorePosition()
    }

    func show() {
        panel.orderFrontRegardless()
    }

    func hide() {
        panel.orderOut(nil)
    }

    func update(state: AppState, hasRecording: Bool, status: String) {
        if statusLabel.stringValue != status {
            statusLabel.stringValue = status
        }

        let recording = state == .recording
        recordButton.image = Self.symbol(recording ? "record.circle.fill" : "record.circle")
        recordButton.contentTintColor = recording ? .systemRed : nil
        recordButton.toolTip = recording ? "Stop recording (F8)" : "Record (F8)"
        recordButton.isEnabled = state != .playing

        playButton.isEnabled = (state == .idle && hasRecording) || recording
        playButton.contentTintColor = state == .playing ? .controlAccentColor : nil

        stopButton.isEnabled = state != .idle
    }

    // MARK: - Setup

    private func configurePanel() {
        panel.isFloatingPanel = true
        panel.level = .floating
        panel.collectionBehavior = [.canJoinAllSpaces, .fullScreenAuxiliary]
        panel.hidesOnDeactivate = false
        panel.becomesKeyOnlyIfNeeded = true
        panel.isOpaque = false
        panel.backgroundColor = .clear
        panel.hasShadow = true
        panel.isReleasedWhenClosed = false
        panel.isMovableByWindowBackground = false // DragView handles dragging.
        panel.appearance = NSAppearance(named: .darkAqua)
    }

    private func buildContent() {
        let background = DragView()
        background.material = .hudWindow
        background.blendingMode = .behindWindow
        background.state = .active
        background.wantsLayer = true
        background.layer?.cornerRadius = 12
        background.layer?.masksToBounds = true

        recordButton = makeButton(symbol: "record.circle", tip: "Record (F8)", action: #selector(recordClicked))
        playButton = makeButton(symbol: "play.fill", tip: "Play (F9)", action: #selector(playClicked))
        stopButton = makeButton(symbol: "stop.fill", tip: "Stop (F10, or press Esc 3 times)", action: #selector(stopClicked))
        settingsButton = makeButton(symbol: "gearshape", tip: "Settings", action: #selector(settingsClicked))

        statusLabel.isEditable = false
        statusLabel.isSelectable = false
        statusLabel.isBordered = false
        statusLabel.drawsBackground = false
        statusLabel.font = .monospacedDigitSystemFont(ofSize: 12, weight: .medium)
        statusLabel.textColor = .labelColor
        statusLabel.lineBreakMode = .byTruncatingTail
        statusLabel.stringValue = "Ready"
        statusLabel.translatesAutoresizingMaskIntoConstraints = false
        statusLabel.widthAnchor.constraint(equalToConstant: 210).isActive = true

        let stack = NSStackView(views: [recordButton, playButton, stopButton, statusLabel, settingsButton])
        stack.orientation = .horizontal
        stack.alignment = .centerY
        stack.spacing = 4
        stack.setCustomSpacing(10, after: stopButton)
        stack.setCustomSpacing(6, after: statusLabel)
        stack.edgeInsets = NSEdgeInsets(top: 6, left: 10, bottom: 6, right: 8)
        stack.translatesAutoresizingMaskIntoConstraints = false

        background.addSubview(stack)
        NSLayoutConstraint.activate([
            stack.leadingAnchor.constraint(equalTo: background.leadingAnchor),
            stack.trailingAnchor.constraint(equalTo: background.trailingAnchor),
            stack.topAnchor.constraint(equalTo: background.topAnchor),
            stack.bottomAnchor.constraint(equalTo: background.bottomAnchor),
        ])

        panel.contentView = background
        panel.setContentSize(stack.fittingSize)
    }

    private func makeButton(symbol: String, tip: String, action: Selector) -> BarButton {
        let button = BarButton(frame: NSRect(x: 0, y: 0, width: 28, height: 28))
        button.bezelStyle = .regularSquare
        button.isBordered = false
        button.imagePosition = .imageOnly
        button.image = Self.symbol(symbol)
        button.toolTip = tip
        button.target = self
        button.action = action
        button.translatesAutoresizingMaskIntoConstraints = false
        NSLayoutConstraint.activate([
            button.widthAnchor.constraint(equalToConstant: 28),
            button.heightAnchor.constraint(equalToConstant: 28),
        ])
        return button
    }

    private static func symbol(_ name: String) -> NSImage? {
        let config = NSImage.SymbolConfiguration(pointSize: 15, weight: .semibold)
        return NSImage(systemSymbolName: name, accessibilityDescription: nil)?.withSymbolConfiguration(config)
    }

    /// Puts the bar in the top-right corner the first time, then wherever it was last left.
    private func restorePosition() {
        let size = panel.frame.size
        if let screen = NSScreen.main ?? NSScreen.screens.first {
            let visible = screen.visibleFrame
            panel.setFrameOrigin(NSPoint(x: visible.maxX - size.width - 20, y: visible.maxY - size.height - 20))
        }
        // Restores the saved position, if any, and saves it whenever the bar moves.
        panel.setFrameAutosaveName(Self.autosaveName)
        panel.setContentSize(size)

        // If the display it was on is gone, bring it back on screen.
        let onScreen = NSScreen.screens.contains { $0.visibleFrame.intersects(panel.frame) }
        if !onScreen, let screen = NSScreen.main ?? NSScreen.screens.first {
            let visible = screen.visibleFrame
            panel.setFrameOrigin(NSPoint(x: visible.maxX - size.width - 20, y: visible.maxY - size.height - 20))
        }
    }

    // MARK: - Actions

    @objc private func recordClicked() { onRecord?() }
    @objc private func playClicked() { onPlay?() }
    @objc private func stopClicked() { onStop?() }

    @objc private func settingsClicked() {
        guard let menu = menuProvider?() else { return }
        let origin = NSPoint(x: 0, y: settingsButton.bounds.height + 4)
        _ = menu.popUp(positioning: nil, at: origin, in: settingsButton)
    }
}

// MARK: - Views

/// Never becomes key or main, so it never takes keyboard focus from other apps.
private final class FloatingPanel: NSPanel {
    override var canBecomeKey: Bool { false }
    override var canBecomeMain: Bool { false }
}

/// The blurred background. Dragging it moves the bar.
private final class DragView: NSVisualEffectView {
    override var mouseDownCanMoveWindow: Bool { true }

    override func mouseDown(with event: NSEvent) {
        window?.performDrag(with: event)
    }
}

/// Buttons react to the first click even though the panel is never the active window.
private final class BarButton: NSButton {
    override func acceptsFirstMouse(for event: NSEvent?) -> Bool { true }
}

/// A label that lets clicks fall through to the background, so you can drag the bar by it.
private final class PassThroughLabel: NSTextField {
    override func hitTest(_ point: NSPoint) -> NSView? { nil }
}
