import AppKit
import SwiftUI

@main
struct LectorEntryPoint {
    static func main() {
        let app = NSApplication.shared
        let delegate = AppDelegate()
        app.delegate = delegate
        app.setActivationPolicy(.accessory)
        app.run()
    }
}

@MainActor
final class AppDelegate: NSObject, NSApplicationDelegate {
    private let httpServer = LocalHTTPServer()
    private let settingsTestState = SettingsTestState()
    private var statusItem: NSStatusItem!
    private var settingsWindow: NSWindow?

    func applicationDidFinishLaunching(_ notification: Notification) {
        httpServer.start(port: LocalHTTPServer.defaultPort)
        setupMenuBar()
    }

    private func setupMenuBar() {
        statusItem = NSStatusBar.system.statusItem(withLength: NSStatusItem.squareLength)
        if let button = statusItem.button {
            button.image = NSImage(systemSymbolName: "text.book.closed.fill", accessibilityDescription: "Lector")
            button.image?.isTemplate = true
        }

        let menu = NSMenu()
        let statusLine = NSMenuItem(
            title: "Lector 本地服务运行中 (127.0.0.1:\(LocalHTTPServer.defaultPort))",
            action: nil,
            keyEquivalent: ""
        )
        statusLine.isEnabled = false
        menu.addItem(statusLine)
        menu.addItem(.separator())

        let settingsItem = NSMenuItem(title: "打开设置…", action: #selector(openSettings), keyEquivalent: ",")
        settingsItem.target = self
        menu.addItem(settingsItem)

        let dataDirItem = NSMenuItem(title: "打开本地缓存目录", action: #selector(openDataDirectory), keyEquivalent: "")
        dataDirItem.target = self
        menu.addItem(dataDirItem)

        menu.addItem(.separator())

        let quitItem = NSMenuItem(title: "退出 Lector", action: #selector(quitApp), keyEquivalent: "q")
        quitItem.target = self
        menu.addItem(quitItem)

        statusItem.menu = menu
    }

    @objc private func openSettings() {
        if let win = settingsWindow {
            win.makeKeyAndOrderFront(nil)
            NSApp.activate(ignoringOtherApps: true)
            return
        }

        let view = SettingsView(settings: AppSettings.shared, testState: settingsTestState)
        let hosting = NSHostingController(rootView: view)
        let win = NSWindow(contentViewController: hosting)
        win.title = "Lector 本地服务设置"
        win.styleMask = [.titled, .closable, .miniaturizable]
        win.setContentSize(NSSize(width: 440, height: 470))
        win.center()
        win.isReleasedWhenClosed = false
        win.makeKeyAndOrderFront(nil)
        NSApp.activate(ignoringOtherApps: true)
        settingsWindow = win
    }

    @objc private func openDataDirectory() {
        if let appSupport = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask).first {
            let dir = appSupport.appendingPathComponent("Lector", isDirectory: true)
            try? FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
            NSWorkspace.shared.open(dir)
        }
    }

    @objc private func quitApp() {
        httpServer.stop()
        NSApplication.shared.terminate(nil)
    }
}
