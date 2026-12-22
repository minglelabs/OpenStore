import SwiftUI

private enum CaseFilter: String, CaseIterable, Identifiable {
  case all = "All"
  case removals = "Removals"
  case reviews = "Reviews"
  case appeals = "Appeals"

  var id: Self { self }

  func includes(_ item: StoreCase) -> Bool {
    switch self {
    case .all: true
    case .removals: item.kind == "removal"
    case .reviews: item.kind == "review"
    case .appeals: item.wasAppealed
    }
  }
}

struct TransparencyView: View {
  @State private var filter = CaseFilter.all

  var body: some View {
    NavigationStack {
      Loadable(load: { try await StoreAPI.get("transparency") as TransparencyReport }) { report in
        let cases = report.cases.filter(filter.includes)

        List {
          VerificationSection()

          Section {
            StatsRows(stats: report.stats)
          } header: {
            Text("How we are doing")
          } footer: {
            if report.cases.contains(where: \.demo) {
              Text("Includes sample cases about fictional apps, marked Sample.")
            }
          }

          Section("Decisions") {
            Picker("Show", selection: $filter) {
              ForEach(CaseFilter.allCases) { Text($0.rawValue).tag($0) }
            }
            .pickerStyle(.segmented)

            if cases.isEmpty {
              Text("No cases here yet.").foregroundStyle(.secondary)
            }
            ForEach(cases) { item in
              NavigationLink(value: item) { CaseRow(item: item) }
            }
          }
        }
      }
      .navigationTitle("Transparency")
      .navigationDestination(for: StoreCase.self) { CaseDetailView(item: $0) }
    }
  }
}

private struct StatsRows: View {
  let stats: TransparencyReport.Stats

  var body: some View {
    LabeledContent("Approved at first review", value: "\(stats.reviewsApproved) of \(stats.reviewsDecided)")
    LabeledContent(
      "Median review time",
      value: stats.medianReviewHours.map { "\($0.formatted()) hours" } ?? "None yet"
    )
    LabeledContent("Removals in force", value: stats.removalsInForce.formatted())
    LabeledContent(
      "Appeals granted",
      value: "\(stats.appealsGranted) of \(stats.appealsGranted + stats.appealsDenied)"
    )
    LabeledContent("Overdue decisions", value: stats.overdue.formatted())
  }
}

private struct VerificationSection: View {
  private enum Phase {
    case idle, checking
    case done(LogVerifier.Outcome)
    case failed(String)
  }

  @State private var phase = Phase.idle

  var body: some View {
    Section {
      switch phase {
      case .idle:
        EmptyView()
      case .checking:
        HStack(spacing: 10) {
          ProgressView()
          Text("Checking the log")
        }
      case .done(.intact(let entries)):
        Label("Log is intact, \(entries) entries checked", systemImage: "checkmark.seal.fill")
          .foregroundStyle(.green)
      case .done(.broken(let seq, let reason)):
        Label("Log problem at entry \(seq). \(reason)", systemImage: "exclamationmark.triangle.fill")
          .foregroundStyle(.red)
      case .failed(let message):
        Label("The log could not be checked. \(message)", systemImage: "questionmark.circle")
          .foregroundStyle(.secondary)
      }

      Button("Check on this device") { Task { await check() } }
        .disabled(isChecking)
    } footer: {
      Text("Your device recomputes every entry's hash and compares the log with what it saw last time.")
    }
  }

  private var isChecking: Bool {
    if case .checking = phase { true } else { false }
  }

  private func check() async {
    phase = .checking
    do {
      phase = .done(try await LogVerifier.run())
    } catch {
      phase = .failed(error.localizedDescription)
    }
  }
}

struct CaseRow: View {
  let item: StoreCase

  var body: some View {
    VStack(alignment: .leading, spacing: 5) {
      HStack {
        Text("\(item.appName) \(item.appVersion)").font(.headline)
        Spacer()
        if item.demo {
          Text("Sample").font(.caption).foregroundStyle(.secondary)
        }
      }
      HStack(spacing: 8) {
        Text(item.statusTitle)
          .font(.subheadline.weight(.semibold))
          .foregroundStyle(item.statusColor)
        if item.overdue {
          Text("Overdue").font(.subheadline.weight(.semibold)).foregroundStyle(.red)
        }
      }
      if let statement = item.events.last(where: { !$0.statement.isEmpty })?.statement {
        Text(statement)
          .font(.subheadline)
          .foregroundStyle(.secondary)
          .lineLimit(2)
      }
    }
    .padding(.vertical, 3)
  }
}

struct CaseDetailView: View {
  let item: StoreCase

  var body: some View {
    List {
      Section {
        LabeledContent("Status") {
          Text(item.statusTitle).foregroundStyle(item.statusColor)
        }
        LabeledContent("App", value: "\(item.appName) \(item.appVersion)")
        if item.emergency { LabeledContent("Notice period", value: "Skipped, emergency") }
        if let due = item.decisionDueAt {
          LabeledContent("Decision due", value: due.formatted(date: .abbreviated, time: .shortened))
        }
        if item.status == "noticed", let date = item.removalEffectiveAt {
          LabeledContent("Removal from", value: date.formatted(date: .abbreviated, time: .shortened))
        }
      } footer: {
        if item.demo { Text("Sample case about a fictional app.") }
      }

      Section("History") {
        ForEach(item.events) { event in
          VStack(alignment: .leading, spacing: 6) {
            Text(event.title).font(.headline)
            Text(
              "\(event.at.formatted(date: .abbreviated, time: .shortened)), \(event.actor.role) \(event.actor.id)"
            )
            .font(.caption)
            .foregroundStyle(.secondary)
            if !event.statement.isEmpty { Text(event.statement) }
            if !event.ruleIds.isEmpty {
              Text("Rules: \(event.ruleIds.joined(separator: ", "))")
                .font(.footnote.weight(.semibold))
            }
          }
          .padding(.vertical, 3)
        }
      }
    }
    .navigationTitle(item.id)
    .navigationBarTitleDisplayMode(.inline)
  }
}
