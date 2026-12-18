import AppKit
import ApplicationServices
import SwiftUI

/// Checks and requests the two macOS permissions RePlay needs.
///
/// - Accessibility: needed to post (replay) events and to catch the F8/F9/F10 hotkeys.
/// - Input Monitoring: needed to listen to (record) the mouse and keyboard.
enum Permissions {
    static var hasAccessibility: Bool { AXIsProcessTrusted() }
    static var hasInputMonitoring: Bool { CGPreflightListenEventAccess() }
    static var allGranted: Bool { hasAccessibility && hasInputMonitoring }

    /// Adds RePlay to the Accessibility list (switched off) and shows the system prompt.
    static func requestAccessibility() {
        let options = ["AXTrustedCheckOptionPrompt": true] as CFDictionary
        _ = AXIsProcessTrustedWithOptions(options)
    }

    /// Adds RePlay to the Input Monitoring list (switched off) and shows the system prompt.
    static func requestInputMonitoring() {
        _ = CGRequestListenEventAccess()
    }

    static func openAccessibilitySettings() {
        openSettings("x-apple.systempreferences:com.apple.preference.security?Privacy_Accessibility")
    }

    static func openInputMonitoringSettings() {
        openSettings("x-apple.systempreferences:com.apple.preference.security?Privacy_ListenEvent")
    }

    private static func openSettings(_ urlString: String) {
        guard let url = URL(string: urlString) else { return }
        NSWorkspace.shared.open(url)
    }

    /// macOS sometimes only applies a new permission after the app restarts.
    /// This tries to create a listen-only event tap to see if recording will really work.
    static func canCreateEventTaps() -> Bool {
        let callback: CGEventTapCallBack = { _, _, event, _ in Unmanaged.passUnretained(event) }
        guard let tap = CGEvent.tapCreate(
            tap: .cgSessionEventTap,
            place: .headInsertEventTap,
            options: .listenOnly,
            eventsOfInterest: eventMask([.mouseMoved]),
            callback: callback,
            userInfo: nil
        ) else { return false }
        CFMachPortInvalidate(tap)
        return true
    }

    /// Quits and reopens RePlay.
    static func relaunch() {
        let task = Process()
        task.executableURL = URL(fileURLWithPath: "/bin/sh")
        // The bundle path is passed as $0 so spaces in the path are safe.
        task.arguments = ["-c", "sleep 1; /usr/bin/open \"$0\"", Bundle.main.bundlePath]
        try? task.run()
        NSApp.terminate(nil)
    }
}

// MARK: - Permissions window

final class PermissionsModel: ObservableObject {
    @Published var accessibility = false
    @Published var inputMonitoring = false
    @Published var needsRestart = false

    /// Called after every check, so the app can start its hotkeys as soon as it's allowed.
    var onRefresh: (() -> Void)?

    private var timer: Timer?
    private var checkedTaps = false

    var allGranted: Bool { accessibility && inputMonitoring }

    func refresh() {
        let accessibilityNow = Permissions.hasAccessibility
        let inputNow = Permissions.hasInputMonitoring
        if accessibilityNow != accessibility { accessibility = accessibilityNow }
        if inputNow != inputMonitoring { inputMonitoring = inputNow }
        onRefresh?()

        if allGranted && !checkedTaps {
            checkedTaps = true
            if !Permissions.canCreateEventTaps() { needsRestart = true }
        } else if !allGranted {
            checkedTaps = false
        }
    }

    /// Checks once a second, only while the window is open.
    func startPolling() {
        stopPolling()
        let timer = Timer(timeInterval: 1, repeats: true) { [weak self] _ in self?.refresh() }
        RunLoop.main.add(timer, forMode: .common)
        self.timer = timer
    }

    func stopPolling() {
        timer?.invalidate()
        timer = nil
    }

    func openAccessibility() {
        Permissions.requestAccessibility()
        Permissions.openAccessibilitySettings()
    }

    func openInputMonitoring() {
        Permissions.requestInputMonitoring()
        Permissions.openInputMonitoringSettings()
    }
}

struct PermissionsView: View {
    @ObservedObject var model: PermissionsModel
    var onDone: () -> Void

    var body: some View {
        VStack(alignment: .leading, spacing: 14) {
            HStack(alignment: .top, spacing: 12) {
                Image(systemName: "repeat")
                    .font(.system(size: 30, weight: .semibold))
                    .foregroundColor(.accentColor)
                    .frame(width: 40)
                VStack(alignment: .leading, spacing: 4) {
                    Text(model.allGranted ? "You're all set" : "RePlay needs two permissions")
                        .font(.title2)
                        .bold()
                    Text("macOS blocks apps from watching or controlling your mouse and keyboard until you allow it. RePlay only uses this to record and replay your own actions. Nothing leaves your Mac.")
                        .font(.callout)
                        .foregroundColor(.secondary)
                        .fixedSize(horizontal: false, vertical: true)
                }
            }

            PermissionRow(
                title: "Accessibility",
                detail: "Lets RePlay replay clicks and keystrokes, and use the F8, F9 and F10 hotkeys.",
                granted: model.accessibility,
                action: model.openAccessibility
            )
            PermissionRow(
                title: "Input Monitoring",
                detail: "Lets RePlay record your mouse and keyboard.",
                granted: model.inputMonitoring,
                action: model.openInputMonitoring
            )

            if !model.allGranted {
                Text("In System Settings, switch RePlay on. If RePlay isn't in the list, click +, then choose RePlay from your Applications folder. This window updates by itself.")
                    .font(.caption)
                    .foregroundColor(.secondary)
                    .fixedSize(horizontal: false, vertical: true)
                Text("Already switched on but still marked ✗? That switch belongs to an older copy of RePlay. Select RePlay in the list, click −, then click + and add RePlay from Applications again.")
                    .font(.caption)
                    .foregroundColor(.secondary)
                    .fixedSize(horizontal: false, vertical: true)
                Text("Running from: \(Bundle.main.bundlePath)")
                    .font(.caption2)
                    .foregroundColor(.secondary)
                    .textSelection(.enabled)
            }

            if model.needsRestart {
                Text("macOS needs RePlay to restart before the new permissions work.")
                    .font(.caption)
                    .foregroundColor(.orange)
                    .fixedSize(horizontal: false, vertical: true)
            }

            HStack {
                if model.needsRestart {
                    Button("Restart RePlay") { Permissions.relaunch() }
                }
                Spacer()
                Button(model.allGranted ? "Done" : "Later") { onDone() }
                    .keyboardShortcut(.defaultAction)
            }
        }
        .padding(20)
        .frame(width: 480)
    }
}

private struct PermissionRow: View {
    let title: String
    let detail: String
    let granted: Bool
    let action: () -> Void

    var body: some View {
        HStack(alignment: .center, spacing: 12) {
            Image(systemName: granted ? "checkmark.circle.fill" : "xmark.circle.fill")
                .font(.title2)
                .foregroundColor(granted ? .green : .red)
            VStack(alignment: .leading, spacing: 2) {
                Text(title).font(.headline)
                Text(detail)
                    .font(.callout)
                    .foregroundColor(.secondary)
                    .fixedSize(horizontal: false, vertical: true)
            }
            Spacer(minLength: 8)
            if granted {
                Text("Allowed").foregroundColor(.secondary)
            } else {
                Button("Open Settings", action: action)
            }
        }
        .padding(12)
        .background(
            RoundedRectangle(cornerRadius: 8)
                .fill(Color(nsColor: .controlBackgroundColor))
        )
    }
}

/// Shows the permissions window. It is only created when needed, and it polls only while open.
final class PermissionsWindowController: NSObject, NSWindowDelegate {
    private var window: NSWindow?
    private let model = PermissionsModel()

    var onRefresh: (() -> Void)? {
        get { model.onRefresh }
        set { model.onRefresh = newValue }
    }

    func show(needsRestart: Bool = false) {
        if needsRestart { model.needsRestart = true }
        model.refresh()

        if window == nil {
            let view = PermissionsView(model: model) { [weak self] in self?.close() }
            let hosting = NSHostingController(rootView: view)
            let window = NSWindow(contentViewController: hosting)
            window.title = "RePlay Permissions"
            window.styleMask = [.titled, .closable]
            window.isReleasedWhenClosed = false
            window.delegate = self
            self.window = window
        }

        model.startPolling()
        NSApp.activate(ignoringOtherApps: true)
        window?.center()
        window?.makeKeyAndOrderFront(nil)
    }

    func close() {
        window?.close()
    }

    func windowWillClose(_ notification: Notification) {
        model.stopPolling()
    }
}
