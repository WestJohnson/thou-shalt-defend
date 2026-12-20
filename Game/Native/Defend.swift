import SwiftUI
import WebKit
import AVFoundation

@main struct DefendApp: App {
    var body: some Scene {
        WindowGroup {
            OfflineBattle().ignoresSafeArea().statusBarHidden(true)
        }
    }
}

struct OfflineBattle: UIViewRepresentable {
    final class Coordinator: NSObject, WKNavigationDelegate {
        weak var browser: WKWebView?
        @objc func suspend() {
            browser?.evaluateJavaScript("window.suspendBattle?.()")
        }
        func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
            webView.reload()
        }
        deinit { NotificationCenter.default.removeObserver(self) }
    }
    func makeCoordinator() -> Coordinator { Coordinator() }
    func makeUIView(context: Context) -> WKWebView {
        let config = WKWebViewConfiguration()
        config.allowsInlineMediaPlayback = true
        let webView = WKWebView(frame: .zero, configuration: config)
        webView.scrollView.isScrollEnabled = false
        webView.scrollView.contentInsetAdjustmentBehavior = .never
        webView.isOpaque = false
        webView.backgroundColor = .black
        webView.navigationDelegate = context.coordinator
        context.coordinator.browser = webView
        for event in [UIApplication.willResignActiveNotification, UIApplication.didEnterBackgroundNotification, AVAudioSession.interruptionNotification] {
            NotificationCenter.default.addObserver(context.coordinator, selector: #selector(Coordinator.suspend), name: event, object: nil)
        }
        if let url = Bundle.main.url(forResource: "Defend", withExtension: "html") {
            webView.loadFileURL(url, allowingReadAccessTo: url)
        }
        return webView
    }
    func updateUIView(_ uiView: WKWebView, context: Context) {}
}
