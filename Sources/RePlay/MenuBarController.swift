import AppKit

/// The menu bar icon and its menu.
///
/// The menu is rebuilt every time it opens, so it always shows the current state. The same
/// menu is used by the floating bar's settings (gear) button.
final class MenuBarController: NSObject, NSMenuDelegate {
    private let statusItem: NSStatusItem
    private weak var app: AppController?
    private var shownState: AppState?
    private var openMenus = 0

    /// True while one of RePlay's menus is open (clicks in it are not recorded).
    var isMenuOpen: Bool { openMenus > 0 }

    /// The status item's frame in Cocoa screen coordinates.
    var statusItemFrame: NSRect? { statusItem.button?.window?.frame }

    init(app: AppController) {
        self.app = app
        statusItem = NSStatusBar.system.statusItem(withLength: NSStatusItem.squareLength)
        super.init()
        statusItem.menu = makeMenu()
        update(state: .idle)
    }

    /// A new, empty menu that fills itself in when it opens.
    func makeMenu() -> NSMenu {
        let menu = NSMenu(title: "RePlay")
        menu.delegate = self
        menu.autoenablesItems = false
        return menu
    }

    /// Changes the icon: normal when idle, red while recording, a play icon while playing.
    func update(state: AppState) {
        guard state != shownState, let button = statusItem.button else { return }
        shownState = state
        switch state {
        case .idle:
            button.image = Self.symbol("repeat")
            button.contentTintColor = nil
            button.toolTip = "RePlay"
        case .recording:
            button.image = Self.symbol("repeat")
            button.contentTintColor = .systemRed
            button.toolTip = "RePlay: recording (F8, F10 or Esc 3 times to stop)"
        case .playing:
            button.image = Self.symbol("play.circle.fill")
            button.contentTintColor = .controlAccentColor
            button.toolTip = "RePlay: playing (F10 or Esc 3 times to stop)"
        }
    }

    private static func symbol(_ name: String) -> NSImage? {
        let config = NSImage.SymbolConfiguration(pointSize: 15, weight: .medium)
        let image = NSImage(systemSymbolName: name, accessibilityDescription: "RePlay")?
            .withSymbolConfiguration(config)
        image?.isTemplate = true
        return image
    }

    // MARK: - NSMenuDelegate

    func menuNeedsUpdate(_ menu: NSMenu) {
        rebuild(menu)
    }

    func menuWillOpen(_ menu: NSMenu) {
        openMenus += 1
    }

    func menuDidClose(_ menu: NSMenu) {
        openMenus = max(0, openMenus - 1)
    }

    // MARK: - Building the menu

    private func rebuild(_ menu: NSMenu) {
        menu.removeAllItems()
        guard let app else { return }
        let settings = Settings.shared
        let state = app.state

        let header = NSMenuItem(title: app.statusText, action: nil, keyEquivalent: "")
        header.isEnabled = false
        menu.addItem(header)
        menu.addItem(.separator())

        let record = item(state == .recording ? "Stop Recording" : "Record", #selector(recordClicked), functionKey: NSF8FunctionKey)
        record.isEnabled = state != .playing
        menu.addItem(record)

        let play = item("Play", #selector(playClicked), functionKey: NSF9FunctionKey)
        play.isEnabled = (state == .idle && app.hasRecording) || (state == .recording)
        menu.addItem(play)

        let stop = item("Stop", #selector(stopClicked), functionKey: NSF10FunctionKey)
        stop.isEnabled = state != .idle
        menu.addItem(stop)

        menu.addItem(.separator())

        let loop = item("Loop Until Stopped", #selector(toggleLoop))
        loop.state = settings.loopEnabled ? .on : .off
        menu.addItem(loop)

        // Repeat count
        let repeatCount = settings.repeatCount
        let isCustomCount = !Settings.repeatPresets.contains(repeatCount)
        let repeatTitle = settings.loopEnabled ? "Repeat Count" : "Repeat Count: \(repeatCount)×"
        let repeatMenu = NSMenu()
        repeatMenu.autoenablesItems = false
        for count in Settings.repeatPresets {
            let option = item(pluralize(count, "time"), #selector(setRepeatCount(_:)))
            option.representedObject = count
            option.state = (!settings.loopEnabled && repeatCount == count) ? .on : .off
            repeatMenu.addItem(option)
        }
        repeatMenu.addItem(.separator())
        let custom = item(isCustomCount ? "Custom (\(repeatCount))…" : "Custom…", #selector(customRepeatCount))
        custom.state = (!settings.loopEnabled && isCustomCount) ? .on : .off
        repeatMenu.addItem(custom)
        if settings.loopEnabled {
            repeatMenu.addItem(.separator())
            let note = NSMenuItem(title: "Choosing a count turns off looping", action: nil, keyEquivalent: "")
            note.isEnabled = false
            repeatMenu.addItem(note)
        }
        menu.addItem(submenuItem(repeatTitle, repeatMenu))

        // Speed
        let speedMenu = NSMenu()
        speedMenu.autoenablesItems = false
        for speed in Settings.speedOptions {
            let option = item(formatSpeed(speed), #selector(setSpeed(_:)))
            option.representedObject = speed
            option.state = settings.speed == speed ? .on : .off
            option.isEnabled = state != .playing
            speedMenu.addItem(option)
        }
        menu.addItem(submenuItem("Speed: \(formatSpeed(settings.speed))", speedMenu))

        // Pause between loops
        let pauseMenu = NSMenu()
        pauseMenu.autoenablesItems = false
        for pause in Settings.pauseOptions {
            let option = item("\(Int(pause))s", #selector(setPause(_:)))
            option.representedObject = pause
            option.state = settings.pauseBetweenLoops == pause ? .on : .off
            option.isEnabled = state != .playing
            pauseMenu.addItem(option)
        }
        menu.addItem(submenuItem("Pause Between Loops: \(Int(settings.pauseBetweenLoops))s", pauseMenu))

        menu.addItem(.separator())

        let open = item("Open Recording…", #selector(openClicked))
        open.isEnabled = state == .idle
        menu.addItem(open)

        let save = item("Save Recording…", #selector(saveClicked))
        save.isEnabled = state == .idle && app.hasRecording
        menu.addItem(save)

        menu.addItem(.separator())

        menu.addItem(item(app.isFloatingBarVisible ? "Hide Floating Bar" : "Show Floating Bar", #selector(toggleFloatingBar)))
        menu.addItem(item("Permissions…", #selector(permissionsClicked)))

        menu.addItem(.separator())

        let quit = NSMenuItem(title: "Quit RePlay", action: #selector(quitClicked), keyEquivalent: "q")
        quit.target = self
        menu.addItem(quit)
    }

    private func item(_ title: String, _ action: Selector?, functionKey: Int? = nil) -> NSMenuItem {
        var keyEquivalent = ""
        if let functionKey, let scalar = UnicodeScalar(UInt32(functionKey)) {
            keyEquivalent = String(Character(scalar))
        }
        let item = NSMenuItem(title: title, action: action, keyEquivalent: keyEquivalent)
        if functionKey != nil {
            item.keyEquivalentModifierMask = []
        }
        item.target = self
        return item
    }

    private func submenuItem(_ title: String, _ submenu: NSMenu) -> NSMenuItem {
        let item = NSMenuItem(title: title, action: nil, keyEquivalent: "")
        item.submenu = submenu
        return item
    }

    // MARK: - Actions

    @objc private func recordClicked() { app?.toggleRecording() }
    @objc private func playClicked() { app?.play() }
    @objc private func stopClicked() { app?.stop() }
    @objc private func toggleLoop() { app?.setLoop(!Settings.shared.loopEnabled) }
    @objc private func customRepeatCount() { app?.askForCustomRepeatCount() }
    @objc private func openClicked() { app?.openRecording() }
    @objc private func saveClicked() { app?.saveRecording() }
    @objc private func toggleFloatingBar() { app?.toggleFloatingBar() }
    @objc private func permissionsClicked() { app?.showPermissions() }
    @objc private func quitClicked() { app?.quit() }

    @objc private func setRepeatCount(_ sender: NSMenuItem) {
        if let count = sender.representedObject as? Int { app?.setRepeatCount(count) }
    }

    @objc private func setSpeed(_ sender: NSMenuItem) {
        if let speed = sender.representedObject as? Double { app?.setSpeed(speed) }
    }

    @objc private func setPause(_ sender: NSMenuItem) {
        if let pause = sender.representedObject as? Double { app?.setPause(pause) }
    }
}
