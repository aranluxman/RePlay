import AppKit
import UniformTypeIdentifiers

@main
enum RePlayMain {
    static func main() {
        let app = NSApplication.shared
        let delegate = AppDelegate()
        app.delegate = delegate
        // Menu bar app: no Dock icon (also set with LSUIElement in Info.plist).
        app.setActivationPolicy(.accessory)
        withExtendedLifetime(delegate) {
            app.run()
        }
    }
}

final class AppDelegate: NSObject, NSApplicationDelegate {
    private var controller: AppController?

    func applicationDidFinishLaunching(_ notification: Notification) {
        NSApp.mainMenu = Self.makeMainMenu()
        controller = AppController()
    }

    func applicationWillTerminate(_ notification: Notification) {
        controller?.shutdown()
    }

    /// Hidden for a menu bar app, but it makes copy/paste/select-all work in text fields
    /// (custom repeat count, file names in the save panel).
    private static func makeMainMenu() -> NSMenu {
        let mainMenu = NSMenu()

        let appItem = NSMenuItem()
        let appMenu = NSMenu()
        appMenu.addItem(NSMenuItem(title: "Quit RePlay", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q"))
        appItem.submenu = appMenu
        mainMenu.addItem(appItem)

        let editItem = NSMenuItem()
        let editMenu = NSMenu(title: "Edit")
        editMenu.addItem(NSMenuItem(title: "Undo", action: Selector(("undo:")), keyEquivalent: "z"))
        editMenu.addItem(NSMenuItem(title: "Redo", action: Selector(("redo:")), keyEquivalent: "Z"))
        editMenu.addItem(.separator())
        editMenu.addItem(NSMenuItem(title: "Cut", action: #selector(NSText.cut(_:)), keyEquivalent: "x"))
        editMenu.addItem(NSMenuItem(title: "Copy", action: #selector(NSText.copy(_:)), keyEquivalent: "c"))
        editMenu.addItem(NSMenuItem(title: "Paste", action: #selector(NSText.paste(_:)), keyEquivalent: "v"))
        editMenu.addItem(NSMenuItem(title: "Select All", action: #selector(NSText.selectAll(_:)), keyEquivalent: "a"))
        editItem.submenu = editMenu
        mainMenu.addItem(editItem)

        return mainMenu
    }
}

/// Owns everything and connects the menu bar, floating bar, hotkeys, recorder and player.
/// All of its methods run on the main thread.
final class AppController {
    private let settings = Settings.shared
    private let store = RecordingStore()
    private let recorder = Recorder()
    private let player = Player()
    private let hotkeys = HotkeyManager()
    private let permissions = PermissionsWindowController()
    private var menuBar: MenuBarController!
    private var floatingBar: FloatingBar!
    private var uiTimer: Timer?

    private(set) var state: AppState = .idle {
        didSet { hotkeys.isBusy = state != .idle }
    }
    private(set) var recording: Recording?
    private var recordingActions = 0
    private var playTotal = 1
    private var playLoops = true

    var hasRecording: Bool { recording != nil }
    var isFloatingBarVisible: Bool { floatingBar.isVisible }

    init() {
        menuBar = MenuBarController(app: self)
        floatingBar = FloatingBar()

        floatingBar.onRecord = { [weak self] in self?.toggleRecording() }
        floatingBar.onPlay = { [weak self] in self?.play() }
        floatingBar.onStop = { [weak self] in self?.stop() }
        floatingBar.menuProvider = { [weak self] in self?.menuBar.makeMenu() ?? NSMenu() }

        hotkeys.handler = { [weak self] action in self?.handleHotkey(action) }
        recorder.isOwnUI = { [weak self] point in self?.isOwnUI(point) ?? false }
        player.onIterationStart = { [weak self] _ in self?.refreshUI() }
        player.onFinish = { [weak self] in self?.playbackFinished() }
        permissions.onRefresh = { [weak self] in self?.startHotkeysIfAllowed() }

        if let last = store.loadLast() {
            setRecording(last)
        }

        if settings.showFloatingBar {
            floatingBar.show()
        }

        startHotkeysIfAllowed()
        refreshUI()

        if !Permissions.allGranted {
            permissions.show()
        }
    }

    func shutdown() {
        player.stop()
        if let finished = recorder.stop() {
            keepRecording(finished)
        }
        hotkeys.stop()
    }

    // MARK: - Status

    var statusText: String {
        switch state {
        case .recording:
            return "Recording · \(formatDuration(recorder.elapsed)) · \(pluralize(recorder.actionCount, "action"))"
        case .playing:
            let elapsed = formatDuration(player.elapsedInIteration * settings.speed)
            let loop = max(1, player.iteration)
            if playLoops {
                return "Playing · loop \(loop) · \(elapsed)"
            }
            return "Playing · \(loop) of \(playTotal) · \(elapsed)"
        case .idle:
            guard let recording else { return "Ready · press F8 to record" }
            return "Ready · \(formatDuration(recording.duration)) · \(pluralize(recordingActions, "action"))"
        }
    }

    private func refreshUI() {
        menuBar.update(state: state)
        floatingBar.update(state: state, hasRecording: hasRecording, status: statusText)
    }

    /// Only runs while recording or playing, so RePlay does no work when idle.
    private func startUITimer() {
        guard uiTimer == nil else { return }
        let timer = Timer(timeInterval: 0.25, repeats: true) { [weak self] _ in self?.refreshUI() }
        RunLoop.main.add(timer, forMode: .common)
        uiTimer = timer
    }

    private func stopUITimer() {
        uiTimer?.invalidate()
        uiTimer = nil
    }

    // MARK: - Hotkeys

    private func handleHotkey(_ action: HotkeyManager.Action) {
        switch action {
        case .record: toggleRecording()
        case .play: play()
        case .stop: stop()
        case .emergencyStop: emergencyStop()
        }
    }

    /// Esc pressed 3 times quickly: stop whatever is running. When recording, the Esc
    /// presses are left out of the recording.
    private func emergencyStop() {
        switch state {
        case .recording: stopRecording(trimEmergencyStop: true)
        case .playing: player.stop()
        case .idle: break
        }
    }

    private func startHotkeysIfAllowed() {
        guard !hotkeys.isRunning, Permissions.hasAccessibility else { return }
        hotkeys.start()
    }

    // MARK: - Recording

    func toggleRecording() {
        switch state {
        case .idle: startRecording()
        case .recording: stopRecording()
        case .playing: break
        }
    }

    private func startRecording() {
        guard state == .idle else { return }
        guard Permissions.allGranted else {
            permissions.show()
            return
        }
        guard recorder.start() else {
            // Permission is on, but macOS hasn't applied it to this run of the app yet.
            permissions.show(needsRestart: true)
            return
        }
        state = .recording
        startUITimer()
        refreshUI()
    }

    private func stopRecording(trimEmergencyStop: Bool = false) {
        guard state == .recording else { return }
        if let finished = recorder.stop(trimEmergencyStop: trimEmergencyStop) {
            keepRecording(finished)
        }
        state = .idle
        stopUITimer()
        refreshUI()
    }

    /// Keeps a finished recording, unless nothing happened in it (F8 pressed twice quickly).
    private func keepRecording(_ finished: Recording) {
        let somethingHappened = finished.actionCount > 0 || finished.events.count > 2
        guard somethingHappened else { return }
        setRecording(finished)
        store.autoSave(finished)
    }

    private func setRecording(_ newRecording: Recording) {
        recording = newRecording
        recordingActions = newRecording.actionCount
    }

    // MARK: - Playback

    func play() {
        if state == .recording {
            stopRecording()
        }
        guard state == .idle, let recording else { return }
        guard Permissions.hasAccessibility else {
            permissions.show()
            return
        }

        playLoops = settings.loopEnabled
        playTotal = settings.repeatCount
        let options = Player.Options(
            speed: settings.speed,
            loop: settings.loopEnabled,
            repeatCount: settings.repeatCount,
            pauseBetweenLoops: settings.pauseBetweenLoops
        )
        state = .playing
        player.play(recording, options: options)
        startUITimer()
        refreshUI()
    }

    func stop() {
        switch state {
        case .recording: stopRecording()
        case .playing: player.stop() // playbackFinished() runs once held keys are released.
        case .idle: break
        }
    }

    private func playbackFinished() {
        guard state == .playing else { return }
        state = .idle
        stopUITimer()
        refreshUI()
    }

    // MARK: - Settings

    func setLoop(_ enabled: Bool) {
        settings.loopEnabled = enabled
        refreshUI()
    }

    func setRepeatCount(_ count: Int) {
        settings.repeatCount = count
        settings.loopEnabled = false
        refreshUI()
    }

    func setSpeed(_ speed: Double) {
        settings.speed = speed
    }

    func setPause(_ pause: Double) {
        settings.pauseBetweenLoops = pause
    }

    func askForCustomRepeatCount() {
        let alert = NSAlert()
        alert.messageText = "Repeat count"
        alert.informativeText = "How many times should the recording play? (1 to 10,000)"
        alert.addButton(withTitle: "OK")
        alert.addButton(withTitle: "Cancel")

        let field = NSTextField(frame: NSRect(x: 0, y: 0, width: 200, height: 24))
        field.stringValue = String(settings.repeatCount)
        field.placeholderString = "e.g. 50"
        alert.accessoryView = field
        alert.window.initialFirstResponder = field

        NSApp.activate(ignoringOtherApps: true)
        guard alert.runModal() == .alertFirstButtonReturn else { return }
        let text = field.stringValue.trimmingCharacters(in: .whitespaces)
        guard let count = Int(text), (1...10_000).contains(count) else {
            showError("“\(text)” isn't a number from 1 to 10,000.")
            return
        }
        setRepeatCount(count)
    }

    // MARK: - Files

    func openRecording() {
        guard state == .idle else { return }
        store.ensureDefaultFolder()
        let panel = NSOpenPanel()
        panel.title = "Open Recording"
        panel.allowedContentTypes = [.json]
        panel.allowsMultipleSelection = false
        panel.directoryURL = store.defaultFolder

        NSApp.activate(ignoringOtherApps: true)
        guard panel.runModal() == .OK, let url = panel.url else { return }
        do {
            let loaded = try store.load(from: url)
            setRecording(loaded)
            store.autoSave(loaded)
            refreshUI()
        } catch {
            showError("Couldn't open “\(url.lastPathComponent)”. \(error.localizedDescription)")
        }
    }

    func saveRecording() {
        guard state == .idle, let recording else { return }
        store.ensureDefaultFolder()
        let panel = NSSavePanel()
        panel.title = "Save Recording"
        panel.allowedContentTypes = [.json]
        panel.directoryURL = store.defaultFolder
        panel.nameFieldStringValue = store.suggestedFileName()

        NSApp.activate(ignoringOtherApps: true)
        guard panel.runModal() == .OK, let url = panel.url else { return }
        do {
            try store.save(recording, to: url)
        } catch {
            showError("Couldn't save the recording. \(error.localizedDescription)")
        }
    }

    // MARK: - Windows

    func toggleFloatingBar() {
        if floatingBar.isVisible {
            floatingBar.hide()
            settings.showFloatingBar = false
        } else {
            floatingBar.show()
            settings.showFloatingBar = true
            refreshUI()
        }
    }

    func showPermissions() {
        permissions.show()
    }

    func quit() {
        NSApp.terminate(nil)
    }

    private func showError(_ message: String) {
        let alert = NSAlert()
        alert.alertStyle = .warning
        alert.messageText = "RePlay"
        alert.informativeText = message
        NSApp.activate(ignoringOtherApps: true)
        alert.runModal()
    }

    /// True when a point (global display coordinates, top-left origin) is on RePlay's own UI:
    /// an open RePlay menu, the menu bar icon, the floating bar or any RePlay window.
    private func isOwnUI(_ point: CGPoint) -> Bool {
        if menuBar.isMenuOpen { return true }
        guard let primary = NSScreen.screens.first else { return false }
        // Cocoa screen coordinates have their origin at the bottom-left of the main display.
        let cocoaPoint = NSPoint(x: point.x, y: primary.frame.maxY - point.y)
        if let frame = menuBar.statusItemFrame, frame.contains(cocoaPoint) { return true }
        return NSApp.windows.contains { $0.isVisible && $0.frame.contains(cocoaPoint) }
    }
}
