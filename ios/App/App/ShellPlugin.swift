import AVFoundation
import AuthenticationServices
import Capacitor
import UIKit
import VisionKit

/// The native half of src/lib/native.ts: system sign-in sheet, system QR scanner, and "try again" for the offline screen.
@objc(ShellPlugin)
class ShellPlugin: CAPPlugin, CAPBridgedPlugin, ASWebAuthenticationPresentationContextProviding {
    let identifier = "ShellPlugin"
    let jsName = "Shell"
    let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(#selector(authenticate(_:)), returnType: .promise),
        CAPPluginMethod(#selector(scanQr(_:)), returnType: .promise),
        CAPPluginMethod(#selector(reload(_:)), returnType: .promise)
    ]

    private var authSession: ASWebAuthenticationSession?
    private var urlWatcher: NSKeyValueObservation?
    private var lastPage: URL?

    override func load() {
        // Remembers the last real page, so the offline screen can go back to it. (The offline screen itself is not http.)
        urlWatcher = bridge?.webView?.observe(\.url, options: [.initial, .new]) { [weak self] webView, _ in
            if let url = webView.url, url.scheme?.hasPrefix("http") == true { self?.lastPage = url }
        }
    }

    // MARK: Sign-in

    @objc func authenticate(_ call: CAPPluginCall) {
        guard let text = call.getString("url"), let url = URL(string: text), let scheme = call.getString("scheme") else {
            return call.reject("url and scheme are required")
        }
        DispatchQueue.main.async {
            let session = ASWebAuthenticationSession(url: url, callbackURLScheme: scheme) { [weak self] callback, error in
                self?.authSession = nil
                if let callback = callback {
                    call.resolve(["url": callback.absoluteString])
                } else if (error as? ASWebAuthenticationSessionError)?.code == .canceledLogin {
                    call.reject("Cancelled", "CANCELLED")
                } else {
                    call.reject(error?.localizedDescription ?? "Sign-in failed", "FAILED")
                }
            }
            session.presentationContextProvider = self
            self.authSession = session // must stay alive while the sheet is open
            if !session.start() {
                self.authSession = nil
                call.reject("Could not open the sign-in sheet", "FAILED")
            }
        }
    }

    func presentationAnchor(for session: ASWebAuthenticationSession) -> ASPresentationAnchor {
        bridge?.viewController?.view.window ?? ASPresentationAnchor()
    }

    // MARK: QR scanner

    @objc func scanQr(_ call: CAPPluginCall) {
        Task { @MainActor in
            // Phones without the needed chip (before 2018) and the simulator: the web page then uses its own scanner.
            guard DataScannerViewController.isSupported, let host = self.bridge?.viewController else {
                return call.reject("Not available on this phone", "UNAVAILABLE")
            }
            if AVCaptureDevice.authorizationStatus(for: .video) == .notDetermined {
                _ = await AVCaptureDevice.requestAccess(for: .video)
            }
            guard DataScannerViewController.isAvailable else {
                return call.reject("Camera not allowed", "UNAVAILABLE")
            }
            let scanner = QrScannerController { value in
                if let value = value {
                    call.resolve(["value": value])
                } else {
                    call.reject("Cancelled", "CANCELLED")
                }
            }
            host.present(scanner, animated: true)
        }
    }

    // MARK: Offline screen

    @objc func reload(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            if let bridge = self.bridge {
                bridge.webView?.load(URLRequest(url: self.lastPage ?? bridge.config.appStartServerURL))
            }
            call.resolve()
        }
    }
}
