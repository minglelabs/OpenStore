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
      Loadable(load: { try await StoreAPI.get("catalog/apps") as Catalog }) { catalog in
        let matches = catalog.apps.filter { app in
          search.isEmpty
            || [app.name, app.developer, app.category, app.summary]
              .contains { $0.localizedCaseInsensitiveContains(search) }
        }
        // Dictionary grouping loses order, so keep the order of the catalog.
        let categories = matches.map(\.category).reduce(into: [String]()) { result, category in
          if !result.contains(category) { result.append(category) }
        }

        List {
          ForEach(categories, id: \.self) { category in
            Section(category) {
              ForEach(matches.filter { $0.category == category }) { app in
                NavigationLink(
                  value: AppPage(app: app, checkedAt: catalog.checkedAt, links: catalog.links)
                ) {
                  AppRow(app: app)
                }
              }
            }
          }

          if search.isEmpty {
            Section {
              Link("Suggest an open-source app", destination: catalog.links.suggest)
            } footer: {
              Text("Listed from public information. A listing does not mean the developer has joined OpenStore.")
            }
          }
        }
        .overlay {
          if matches.isEmpty { ContentUnavailableView.search(text: search) }
        }
      }
      .navigationTitle("Open-source apps")
      .searchable(text: $search, prompt: "Apps, developers, categories")
      .navigationDestination(for: AppPage.self) { AppDetailView(page: $0) }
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
      AppIcon(app: app, size: 48)
      VStack(alignment: .leading, spacing: 3) {
        Text(app.name).font(.headline)
        Text(app.summary)
          .font(.subheadline)
          .foregroundStyle(.secondary)
        if app.removed {
          Text("Removed").font(.footnote.weight(.semibold)).foregroundStyle(.red)
        }
      }
    }
    .padding(.vertical, 4)
  }
}

struct AppDetailView: View {
  let page: AppPage

  private var app: CatalogApp { page.app }

  var body: some View {
    Loadable(load: {
      (try await StoreAPI.get("transparency") as TransparencyReport).cases
        .filter { $0.appSlug == app.slug }
    }) { cases in
      List {
        Section {
          HStack(spacing: 16) {
            AppIcon(app: app, size: 72)
            VStack(alignment: .leading, spacing: 4) {
              Text(app.name).font(.title2.weight(.bold))
              Text(app.developer).foregroundStyle(.secondary)
              Text("Not verified by the developer")
                .font(.footnote)
                .foregroundStyle(.secondary)
            }
          }
          Text(app.summary)
          if !app.removed {
            Link("View in the App Store", destination: app.appStoreUrl)
            Link("Source code", destination: app.repoUrl)
          }
        }

        if app.removed, let removal = cases.first(where: { $0.kind == "removal" }) {
          Section("Why this app was removed") {
            Text(removal.events.last { $0.type == "APP_REMOVED" }?.statement ?? "")
            NavigationLink("See the full case", value: removal)
          }
        }

        Section {
          LabeledContent("License", value: app.license)
          LabeledContent("Price", value: app.price)
          LabeledContent("Version", value: app.version)
          LabeledContent("Released", value: app.releasedAt)
          LabeledContent("Requires", value: "iOS \(app.minimumOs) or later")
        } header: {
          Text("Details")
        } footer: {
          Text("From GitHub and the US App Store, checked \(page.checkedAt).")
        }

        Section {
          ForEach(app.permissions, id: \.self) { Text($0) }
          Link("See the source file", destination: app.permissionsUrl)
        } header: {
          Text("Permissions it can ask for")
        } footer: {
          Text("Found in the public source code. The App Store build may differ.")
        }

        Section("Store decisions about this app") {
          if cases.isEmpty {
            Text("No published cases yet.").foregroundStyle(.secondary)
          }
          ForEach(cases) { item in
            NavigationLink(value: item) { CaseRow(item: item) }
          }
        }

        Section("Is this your app?") {
          Link("Claim the listing", destination: page.links.claim)
          Link("Correct or remove it", destination: page.links.correct)
        }
      }
    }
    .navigationTitle(app.name)
    .navigationBarTitleDisplayMode(.inline)
  }
}
