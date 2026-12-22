import SwiftUI

/// Loads a value, then shows it, a spinner, or a failure with a retry button.
struct Loadable<Value, Content: View>: View {
  let load: () async throws -> Value
  @ViewBuilder let content: (Value) -> Content

  @State private var value: Value?
  @State private var failure: String?

  var body: some View {
    Group {
      if let value {
        content(value)
      } else if let failure {
        ContentUnavailableView {
          Label("Could not load", systemImage: "wifi.exclamationmark")
        } description: {
          Text(failure)
        } actions: {
          Button("Try again") {
            self.failure = nil
            Task { await refresh() }
          }
        }
      } else {
        ProgressView()
          .frame(maxWidth: .infinity, maxHeight: .infinity)
      }
    }
    .task { await refresh() }
    .refreshable { await refresh() }
  }

  private func refresh() async {
    do {
      value = try await load()
      failure = nil
    } catch is CancellationError {
    } catch let error as URLError where error.code == .cancelled {
    } catch {
      // Keep showing the last good value when a refresh fails.
      failure = error.localizedDescription
    }
  }
}
