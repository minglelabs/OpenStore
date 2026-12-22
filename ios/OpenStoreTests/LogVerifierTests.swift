import XCTest

@testable import OpenStore

final class LogVerifierTests: XCTestCase {
  private func chain(_ bodies: [String]) -> ([LogEntry], LogPage.Head) {
    var previousHash = LogVerifier.genesisHash
    var entries: [LogEntry] = []

    for (index, body) in bodies.enumerated() {
      let hash = LogVerifier.hash(previousHash: previousHash, body: body)
      entries.append(LogEntry(seq: index + 1, body: body, previousHash: previousHash, hash: hash))
      previousHash = hash
    }

    return (entries, LogPage.Head(seq: entries.count, hash: previousHash))
  }

  func testAcceptsIntactLogAndGrowth() {
    let (_, oldHead) = chain(["a", "b"])
    let (entries, head) = chain(["a", "b", "c — é"])
    XCTAssertEqual(
      LogVerifier.verify(entries: entries, head: head, remembered: oldHead), .intact(entries: 3))
  }

  func testDetectsEditedEntry() {
    var (entries, head) = chain(["a", "b", "c"])
    entries[1] = LogEntry(
      seq: 2, body: "changed", previousHash: entries[1].previousHash, hash: entries[1].hash)
    guard case .broken(2, _) = LogVerifier.verify(entries: entries, head: head, remembered: nil)
    else { return XCTFail("The edit was not detected.") }
  }

  func testDetectsFullyRewrittenHistory() {
    let (_, oldHead) = chain(["a", "b"])
    let (entries, head) = chain(["a", "rewritten", "c"])
    XCTAssertEqual(
      LogVerifier.verify(entries: entries, head: head, remembered: nil), .intact(entries: 3))
    guard case .broken(2, _) = LogVerifier.verify(entries: entries, head: head, remembered: oldHead)
    else { return XCTFail("The rewrite was not detected.") }
  }

  func testDetectsTruncatedLog() {
    let (_, oldHead) = chain(["a", "b", "c"])
    let (entries, head) = chain(["a", "b"])
    guard case .broken(3, _) = LogVerifier.verify(entries: entries, head: head, remembered: oldHead)
    else { return XCTFail("The missing entry was not detected.") }
  }

  /// Same value as the server's `hashEntry(genesisHash, "a")`.
  func testMatchesServerHash() {
    XCTAssertEqual(
      LogVerifier.hash(previousHash: LogVerifier.genesisHash, body: "a"), "2e04306c2c1c72c0567b0630f213452ce913cee8d0772efd39e5699ed22aa637")
  }
}
