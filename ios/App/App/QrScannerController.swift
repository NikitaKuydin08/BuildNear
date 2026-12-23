import UIKit
import VisionKit

/// Full-screen system scanner with a close button. Calls `done` exactly once: with the text, or nil when closed.
final class QrScannerController: UINavigationController, DataScannerViewControllerDelegate, UIAdaptivePresentationControllerDelegate {
    private var done: ((String?) -> Void)?
    private let scanner = DataScannerViewController(
        recognizedDataTypes: [.barcode(symbologies: [.qr])],
        qualityLevel: .balanced,
        isHighlightingEnabled: true
    )

    init(done: @escaping (String?) -> Void) {
        self.done = done
        super.init(nibName: nil, bundle: nil)
        scanner.delegate = self
        scanner.navigationItem.leftBarButtonItem = UIBarButtonItem(systemItem: .close, primaryAction: UIAction { [weak self] _ in
            self?.finish(nil)
        })
        setViewControllers([scanner], animated: false)
        presentationController?.delegate = self
    }

    @available(*, unavailable)
    required init?(coder: NSCoder) { fatalError("Not used from a storyboard") }

    override func viewDidAppear(_ animated: Bool) {
        super.viewDidAppear(animated)
        try? scanner.startScanning()
    }

    func dataScanner(_ dataScanner: DataScannerViewController, didAdd addedItems: [RecognizedItem], allItems: [RecognizedItem]) {
        for case .barcode(let code) in addedItems {
            if let value = code.payloadStringValue {
                UINotificationFeedbackGenerator().notificationOccurred(.success)
                return finish(value)
            }
        }
    }

    // Swiped down instead of tapping close.
    func presentationControllerDidDismiss(_ presentationController: UIPresentationController) {
        finish(nil)
    }

    private func finish(_ value: String?) {
        guard let done = done else { return }
        self.done = nil
        scanner.stopScanning()
        dismiss(animated: true)
        done(value)
    }
}
