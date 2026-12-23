// Reads the text in a simulator screenshot and fails when an expected phrase is missing, so a blank or wrong screen
// cannot pass the check. Usage: swift check-screen.swift shot.png "phrase" ["another phrase" ...]
import Foundation
import Vision

let args = CommandLine.arguments
guard args.count > 2 else { fatalError("Usage: check-screen.swift image phrase...") }

let request = VNRecognizeTextRequest()
request.recognitionLevel = .accurate
try VNImageRequestHandler(url: URL(fileURLWithPath: args[1])).perform([request])
let seen = (request.results ?? []).compactMap { $0.topCandidates(1).first?.string }.joined(separator: " | ")
print("\(args[1]): \(seen)")

// Curly and straight apostrophes are easily confused when reading a picture.
func plain(_ s: String) -> String { s.lowercased().replacingOccurrences(of: "’", with: "'") }
let missing = args.dropFirst(2).filter { !plain(seen).contains(plain($0)) }
if !missing.isEmpty {
    print("Missing: \(missing.joined(separator: ", "))")
    exit(1)
}
