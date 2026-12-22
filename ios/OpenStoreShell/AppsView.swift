import SwiftUI

extension Color {
  init(hex: String) {
    let value = UInt64(hex.trimmingCharacters(in: CharacterSet(charactersIn: "#")), radix: 16) ?? 0x808080
    self.init(
      red: Double((value >> 16) & 0xff) / 255,
      green: Double((value >> 8) & 0xff) / 255,
      blue: Double(value & 0xff) / 255
    )
  }
}

struct AppIcon: View {
  let app: CatalogApp
  var size: CGFloat = 56

  var body: some View {
    RoundedRectangle(cornerRadius: size * 0.23, style: .continuous)
      .fill(
        LinearGradient(
          colors: [Color(hex: app.gradient.from), Color(hex: app.gradient.to)],
          startPoint: .topLeading,
          endPoint: .bottomTrailing
        )
      )
      .frame(width: size, height: size)
      .overlay {
        Text(app.name.prefix(1))
          .font(.system(size: size * 0.45, weight: .semibold))
          .foregroundStyle(.white)
      }
      .saturation(app.removed ? 0 : 1)
      .accessibilityHidden(true)
  }
}

struct AppsView: View {
  @State private var search = ""
  @State private var showsStorefront = false

  var body: some View {
    NavigationStack {
      Loadable(load: { try await (StoreAPI.get("catalog/apps") as CatalogResponse).apps }) { apps in
        let matches = apps.filter {
          search.isEmpty
            || $0.name.localizedCaseInsensitiveContains(search)
            || $0.developer.localizedCaseInsensitiveContains(search)
            || $0.category.localizedCaseInsensitiveContains(search)
        }

        List(matches) { app in
          NavigationLink(value: app) { AppRow(app: app) }
        }
        .listStyle(.plain)
        .overlay {
          if matches.isEmpty { ContentUnavailableView.search(text: search) }
        }
      }
      .navigationTitle("Apps")
      .searchable(text: $search, prompt: "Apps, developers, categories")
      .navigationDestination(for: CatalogApp.self) { AppDetailView(app: $0) }
      .navigationDestination(for: StoreCase.self) { CaseDetailView(item: $0) }
      .toolbar {
        Button("Web storefront", systemImage: "safari") { showsStorefront = true }
      }
      .fullScreenCover(isPresented: $showsStorefront) {
        NavigationStack {
          WebStorefrontView()
            .toolbar {
              ToolbarItem(placement: .cancellationAction) {
                Button("Done") { showsStorefront = false }
              }
            }
            .navigationBarTitleDisplayMode(.inline)
        }
      }
    }
  }
}

private struct AppRow: View {
  let app: CatalogApp

  var body: some View {
    HStack(spacing: 14) {
      AppIcon(app: app)
      VStack(alignment: .leading, spacing: 3) {
        Text(app.name).font(.headline)
        Text(app.tagline)
          .font(.subheadline)
          .foregroundStyle(.secondary)
          .lineLimit(2)
      }
      Spacer(minLength: 8)
      Text(app.removed ? "Removed" : app.priceLabel)
        .font(.footnote.weight(.semibold))
        .foregroundStyle(app.removed ? Color.red : .secondary)
    }
    .padding(.vertical, 4)
  }
}

struct AppDetailView: View {
  let app: CatalogApp

  var body: some View {
    Loadable(load: {
      (try await StoreAPI.get("transparency") as TransparencyReport).cases
        .filter { $0.appSlug == app.slug }
    }) { cases in
      List {
        Section {
          HStack(spacing: 16) {
            AppIcon(app: app, size: 84)
            VStack(alignment: .leading, spacing: 4) {
              Text(app.name).font(.title2.weight(.bold))
              Text(app.developer).foregroundStyle(.secondary)
              Text("Version \(app.version), \(app.priceLabel)")
                .font(.footnote)
                .foregroundStyle(.secondary)
            }
          }
          Text(app.description)
        } footer: {
          if !app.removed {
            Text("Installing from this app needs Apple's marketplace approval, so it is not available yet.")
          }
        }

        if let removal = cases.first(where: { $0.kind == "removal" }), app.removed {
          Section("Why this app was removed") {
            Text(removal.events.last { $0.type == "APP_REMOVED" }?.statement ?? "")
            NavigationLink("See the full case", value: removal)
          }
        }

        Section("Store decisions about this app") {
          if cases.isEmpty {
            Text("No published cases yet.").foregroundStyle(.secondary)
          }
          ForEach(cases) { item in
            NavigationLink(value: item) { CaseRow(item: item) }
          }
        }
      }
    }
    .navigationTitle(app.name)
    .navigationBarTitleDisplayMode(.inline)
  }
}
