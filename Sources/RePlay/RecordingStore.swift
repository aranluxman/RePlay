import Foundation

enum RecordingStoreError: LocalizedError {
    case notARecording
    case empty

    var errorDescription: String? {
        switch self {
        case .notARecording: return "This file isn't a RePlay recording."
        case .empty: return "This recording has no actions in it."
        }
    }
}

/// Saves and loads recordings as .json files.
/// The default folder is ~/Documents/RePlay, and the last recording is auto-saved there.
final class RecordingStore {
    private let queue = DispatchQueue(label: "RePlay.RecordingStore", qos: .utility)

    var defaultFolder: URL {
        let documents = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask).first
            ?? URL(fileURLWithPath: NSHomeDirectory()).appendingPathComponent("Documents")
        return documents.appendingPathComponent("RePlay", isDirectory: true)
    }

    var lastRecordingURL: URL {
        defaultFolder.appendingPathComponent("Last Recording.json")
    }

    func ensureDefaultFolder() {
        try? FileManager.default.createDirectory(at: defaultFolder, withIntermediateDirectories: true)
    }

    func save(_ recording: Recording, to url: URL) throws {
        let encoder = JSONEncoder()
        encoder.dateEncodingStrategy = .iso8601
        let data = try encoder.encode(recording)
        try data.write(to: url, options: .atomic)
    }

    func load(from url: URL) throws -> Recording {
        let data = try Data(contentsOf: url)
        let decoder = JSONDecoder()
        decoder.dateDecodingStrategy = .iso8601
        let recording: Recording
        do {
            recording = try decoder.decode(Recording.self, from: data)
        } catch {
            throw RecordingStoreError.notARecording
        }
        guard !recording.events.isEmpty else { throw RecordingStoreError.empty }
        return recording
    }

    /// Writes the recording to "Last Recording.json" in the background.
    func autoSave(_ recording: Recording) {
        queue.async { [self] in
            ensureDefaultFolder()
            do {
                try save(recording, to: lastRecordingURL)
            } catch {
                NSLog("RePlay: auto-save failed: \(error.localizedDescription)")
            }
        }
    }

    /// Loads the auto-saved recording, if there is one.
    func loadLast() -> Recording? {
        guard FileManager.default.fileExists(atPath: lastRecordingURL.path) else { return nil }
        return try? load(from: lastRecordingURL)
    }

    /// "Recording 2026-12-10 at 17.42.json"
    func suggestedFileName() -> String {
        let formatter = DateFormatter()
        formatter.dateFormat = "yyyy-MM-dd 'at' HH.mm"
        return "Recording \(formatter.string(from: Date())).json"
    }
}
