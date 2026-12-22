import CryptoKit
import Foundation

/// Checks the public log on the device, without trusting the server's own claim.
///
/// The phone also remembers the last log head it saw. A server that rewrites history and
/// recomputes every hash still fails, because the remembered entry no longer matches.
enum LogVerifier {
  static let genesisHash = String(repeating: "0", count: 64)

  enum Outcome: Equatable {
    case intact(entries: Int)
    case broken(seq: Int, reason: String)
  }

  static func hash(previousHash: String, body: String) -> String {
    SHA256.hash(data: Data("\(previousHash)\n\(body)".utf8))
      .map { String(format: "%02x", $0) }
      .joined()
  }

  static func verify(entries: [LogEntry], head: LogPage.Head, remembered: LogPage.Head?) -> Outcome {
    var previousHash = genesisHash

    for (index, entry) in entries.enumerated() {
      let seq = index + 1

      guard entry.seq == seq else {
        return .broken(seq: seq, reason: "An entry is missing or out of order.")
      }
      guard entry.previousHash == previousHash else {
        return .broken(seq: seq, reason: "The link to the previous entry is broken.")
      }
      guard hash(previousHash: previousHash, body: entry.body) == entry.hash else {
        return .broken(seq: seq, reason: "The entry was changed after it was published.")
      }
      if let remembered, remembered.seq == seq, remembered.hash != entry.hash {
        return .broken(seq: seq, reason: "This entry, or one before it, changed since this device last checked.")
      }

      previousHash = entry.hash
    }

    if let remembered, remembered.seq > entries.count {
      return .broken(seq: entries.count + 1, reason: "Entries this device saw before are gone.")
    }
    guard head.seq == entries.count, head.hash == previousHash else {
      return .broken(seq: entries.count, reason: "The log does not match its published head.")
    }

    return .intact(entries: entries.count)
  }

  static func run() async throws -> Outcome {
    let firstPage: LogPage = try await StoreAPI.get("transparency/log")
    var entries = firstPage.entries

    // Stop at the head from the first page, so entries added meanwhile cannot cause a mismatch.
    while entries.count < firstPage.head.seq {
      let page: LogPage = try await StoreAPI.get(
        "transparency/log",
        query: [URLQueryItem(name: "after", value: String(entries.last?.seq ?? 0))]
      )
      if page.entries.isEmpty { break }
      entries += page.entries
    }

    let logEntries = Array(entries.prefix(firstPage.head.seq))
    let key = rememberedHeadKey
    let remembered = UserDefaults.standard.data(forKey: key)
      .flatMap { try? JSONDecoder().decode(LogPage.Head.self, from: $0) }
    let outcome = verify(entries: logEntries, head: firstPage.head, remembered: remembered)

    if case .intact = outcome, let data = try? JSONEncoder().encode(firstPage.head) {
      UserDefaults.standard.set(data, forKey: key)
    }

    return outcome
  }

  /// Kept per server, so switching between a local and a live server is not reported as tampering.
  private static var rememberedHeadKey: String {
    guard case .success(let configuration) = AppConfiguration.resolve() else { return "logHead" }
    return "logHead:\(configuration.apiURL.absoluteString)"
  }
}
