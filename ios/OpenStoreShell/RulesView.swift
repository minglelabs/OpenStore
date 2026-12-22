import SwiftUI

struct RulesView: View {
  var body: some View {
    NavigationStack {
      Loadable(load: { try await StoreAPI.get("transparency/policy") as Policy }) { policy in
        List {
          Section("What we hold ourselves to") {
            ForEach(policy.commitments, id: \.self) { Text($0) }
          }

          Section {
            ForEach(policy.rules) { rule in
              VStack(alignment: .leading, spacing: 5) {
                Text(rule.title).font(.headline)
                Text(rule.emergencyEligible ? "\(rule.id), emergency removal possible" : rule.id)
                  .font(.caption)
                  .foregroundStyle(.secondary)
                Text(rule.summary)
              }
              .padding(.vertical, 3)
            }
          } header: {
            Text("App rules")
          } footer: {
            Text("Only these rules can justify a rejection or a removal. Version \(policy.version).")
          }
        }
      }
      .navigationTitle("Rules")
    }
  }
}
