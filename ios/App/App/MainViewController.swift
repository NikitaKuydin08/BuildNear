import Capacitor
import UIKit

/// The web view that fills the app, plus our own plugin.
class MainViewController: CAPBridgeViewController {
    override open func capacitorDidLoad() {
        bridge?.registerPluginInstance(ShellPlugin())
        // Swipe from the left edge to go back, as in every iPhone app.
        webView?.allowsBackForwardNavigationGestures = true
    }
}
