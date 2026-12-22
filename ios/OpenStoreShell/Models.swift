import SwiftUI

struct CatalogApp: Decodable, Identifiable, Hashable {
  struct Gradient: Decodable, Hashable {
    let from: String
    let to: String
  }

  let slug: String
  let name: String
  let tagline: String
  let description: String
  let developer: String
  let category: String
  let priceLabel: String
  let rating: Double
  let version: String
  let gradient: Gradient
  let removed: Bool

  var id: String { slug }
}

struct CatalogResponse: Decodable {
  let apps: [CatalogApp]
}

struct TransparencyReport: Decodable {
  struct Stats: Decodable {
    let reviewsDecided: Int
    let reviewsApproved: Int
    let medianReviewHours: Double?
    let removalsInForce: Int
    let appealsGranted: Int
    let appealsDenied: Int
    let overdue: Int
  }

  let stats: Stats
  let cases: [StoreCase]
}

struct StoreCase: Decodable, Identifiable, Hashable {
  struct Event: Decodable, Identifiable, Hashable {
    struct Actor: Decodable, Hashable {
      let role: String
      let id: String
    }

    let seq: Int
    let type: String
    let at: Date
    let actor: Actor
    let ruleIds: [String]
    let statement: String

    var id: Int { seq }

    var title: String {
      switch type {
      case "REVIEW_SUBMITTED": "Submitted for review"
      case "REVIEW_STARTED": "Review started"
      case "REVIEW_APPROVED": "Approved"
      case "REVIEW_REJECTED": "Rejected"
      case "REMOVAL_NOTICED": "Removal notice sent"
      case "REMOVAL_WITHDRAWN": "Removal notice withdrawn"
      case "APP_REMOVED": "Removed from the store"
      case "APPEAL_FILED": "Appeal filed"
      case "APPEAL_GRANTED": "Appeal granted"
      case "APPEAL_DENIED": "Appeal denied"
      default: type
      }
    }
  }

  let id: String
  let kind: String
  let appSlug: String
  let appName: String
  let appVersion: String
  let status: String
  let emergency: Bool
  let overdue: Bool
  let demo: Bool
  let updatedAt: Date
  let decisionDueAt: Date?
  let removalEffectiveAt: Date?
  let events: [Event]

  var wasAppealed: Bool {
    events.contains { $0.type == "APPEAL_FILED" }
  }

  var statusTitle: String {
    switch status {
    case "submitted": "Waiting for review"
    case "in_review": "In review"
    case "approved": "Approved"
    case "rejected": "Rejected"
    case "noticed": "Removal notice"
    case "removed": "Removed"
    case "withdrawn": "Notice withdrawn"
    case "reinstated": "Reinstated"
    case "appealed": "Under appeal"
    default: status
    }
  }

  var statusColor: Color {
    switch status {
    case "approved", "reinstated", "withdrawn": .green
    case "rejected", "removed": .red
    case "noticed", "appealed": .orange
    default: .secondary
    }
  }
}

struct Policy: Decodable {
  struct Rule: Decodable, Identifiable {
    let id: String
    let title: String
    let summary: String
    let emergencyEligible: Bool
  }

  let version: String
  let commitments: [String]
  let rules: [Rule]
}

struct LogEntry: Decodable {
  let seq: Int
  let body: String
  let previousHash: String
  let hash: String
}

struct LogPage: Decodable {
  struct Head: Codable, Equatable {
    let seq: Int
    let hash: String
  }

  let entries: [LogEntry]
  let head: Head
}
