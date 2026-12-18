// Pokies for Mac: a native window around the game in app/, which is copied inside the app, so it runs offline.
// Testing: Pokies --test script.js shot.png runs the script in a muted, throwaway copy of the game (your balance is
// never touched), prints what it returns, saves a picture of the window and quits.
import AppKit
import UniformTypeIdentifiers
import WebKit

// Serves the bundled game as pokies://game/... A fixed address means the saved balance survives app updates.
final class GameFiles: NSObject, WKURLSchemeHandler {
    let root = Bundle.main.resourceURL!.appendingPathComponent("game", isDirectory: true).standardizedFileURL
    let types = ["html": "text/html", "js": "text/javascript", "css": "text/css", "webp": "image/webp", "png": "image/png",
                 "svg": "image/svg+xml", "woff2": "font/woff2", "webmanifest": "application/manifest+json"]

    func webView(_ webView: WKWebView, start task: WKURLSchemeTask) {
        let url = task.request.url!
        let path = url.path.isEmpty || url.path == "/" ? "/index.html" : url.path
        let file = root.appendingPathComponent(path).standardizedFileURL
        guard file.path.hasPrefix(root.path + "/"), let data = try? Data(contentsOf: file) else {
            task.didFailWithError(URLError(.fileDoesNotExist))
            return
        }
        let type = types[file.pathExtension] ?? "application/octet-stream"
        task.didReceive(HTTPURLResponse(url: url, statusCode: 200, httpVersion: "HTTP/1.1", headerFields: [
            "Content-Type": type, "Content-Length": String(data.count), "Cache-Control": "no-store",
        ])!)
        task.didReceive(data)
        task.didFinish()
    }
    func webView(_ webView: WKWebView, stop task: WKURLSchemeTask) {}
}

final class AppDelegate: NSObject, NSApplicationDelegate, WKUIDelegate, WKNavigationDelegate {
    var window: NSWindow!
    var web: WKWebView!
    let test: (script: String, shot: String)? = {
        let a = CommandLine.arguments
        guard let i = a.firstIndex(of: "--test"), a.count > i + 2 else { return nil }
        return (a[i + 1], a[i + 2])
    }()

    func applicationDidFinishLaunching(_ note: Notification) {
        let config = WKWebViewConfiguration()
        config.setURLSchemeHandler(GameFiles(), forURLScheme: "pokies")
        config.mediaTypesRequiringUserActionForPlayback = []
        if test != nil { config.websiteDataStore = .nonPersistent() }

        let purple = NSColor(red: 0.165, green: 0.027, blue: 0.388, alpha: 1)
        web = WKWebView(frame: NSRect(x: 0, y: 0, width: 1200, height: 800), configuration: config)
        web.uiDelegate = self
        web.navigationDelegate = self
        web.underPageBackgroundColor = purple

        window = NSWindow(contentRect: web.frame, styleMask: [.titled, .closable, .miniaturizable, .resizable], backing: .buffered, defer: false)
        window.title = "Pokies"
        window.appearance = NSAppearance(named: .darkAqua)
        window.backgroundColor = purple
        window.contentMinSize = NSSize(width: 375, height: 600)
        window.collectionBehavior = .fullScreenPrimary
        window.isReleasedWhenClosed = false
        window.contentView = web
        window.center()
        if test == nil {
            window.setFrameAutosaveName("Pokies")
            window.makeKeyAndOrderFront(nil)
            window.makeFirstResponder(web)
            NSApp.activate()
        } else {
            // macOS pauses animation in a covered window; a test runs behind the others, so turn that off for it
            web.setValue(false, forKey: "windowOcclusionDetectionEnabled")
            window.orderBack(nil)
        }
        web.load(URLRequest(url: URL(string: "pokies://game/index.html" + (test == nil ? "" : "?mute=1"))!))
    }

    func applicationShouldTerminateAfterLastWindowClosed(_ app: NSApplication) -> Bool { true }
    func applicationSupportsSecureRestorableState(_ app: NSApplication) -> Bool { true }

    // The game stays in this window; nothing else can load in it.
    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction, decisionHandler: @escaping @MainActor (WKNavigationActionPolicy) -> Void) {
        decisionHandler(action.request.url?.scheme == "pokies" ? .allow : .cancel)
    }
    // If macOS shuts the page down to save memory, bring it back (the balance is already saved).
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { webView.reload() }

    // "Reset everything?" and "Clear all stats?" in the game
    func webView(_ webView: WKWebView, runJavaScriptConfirmPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping @MainActor (Bool) -> Void) {
        let alert = NSAlert()
        alert.messageText = message
        alert.addButton(withTitle: "OK")
        alert.addButton(withTitle: "Cancel")
        alert.beginSheetModal(for: window) { completionHandler($0 == .alertFirstButtonReturn) }
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        guard let test else { return }
        Task { @MainActor in
            do {
                let js = try String(contentsOfFile: test.script, encoding: .utf8)
                let out = try await webView.callAsyncJavaScript(js, contentWorld: .page)
                print(out ?? "nothing returned")
                let image = try await webView.takeSnapshot(configuration: nil)
                let png = NSBitmapImageRep(data: image.tiffRepresentation!)!.representation(using: .png, properties: [:])!
                try png.write(to: URL(fileURLWithPath: test.shot))
                exit(0)
            } catch {
                print("Test failed: \(error)")
                exit(1)
            }
        }
    }
}

func buildMenu() -> NSMenu {
    let bar = NSMenu()
    func menu(_ title: String) -> NSMenu {
        let item = NSMenuItem(), sub = NSMenu(title: title)
        item.submenu = sub
        bar.addItem(item)
        return sub
    }
    let app = menu("Pokies")
    app.addItem(withTitle: "About Pokies", action: #selector(NSApplication.orderFrontStandardAboutPanel(_:)), keyEquivalent: "")
    app.addItem(.separator())
    app.addItem(withTitle: "Hide Pokies", action: #selector(NSApplication.hide(_:)), keyEquivalent: "h")
    app.addItem(.separator())
    app.addItem(withTitle: "Quit Pokies", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q")
    let win = menu("Window")
    win.addItem(withTitle: "Minimise", action: #selector(NSWindow.performMiniaturize(_:)), keyEquivalent: "m")
    win.addItem(withTitle: "Close", action: #selector(NSWindow.performClose(_:)), keyEquivalent: "w")
    win.addItem(.separator())
    let full = win.addItem(withTitle: "Enter Full Screen", action: #selector(NSWindow.toggleFullScreen(_:)), keyEquivalent: "f")
    full.keyEquivalentModifierMask = [.command, .control]
    NSApp.windowsMenu = win
    return bar
}

let app = NSApplication.shared
let delegate = AppDelegate()
app.delegate = delegate
app.setActivationPolicy(CommandLine.arguments.contains("--test") ? .accessory : .regular)
app.mainMenu = buildMenu()
app.run()
