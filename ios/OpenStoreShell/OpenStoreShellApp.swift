import SwiftUI

@main
struct OpenStoreShellApp: App {
  var body: some Scene {
    WindowGroup {
      TabView {
        AppsView()
          .tabItem { Label("Apps", systemImage: "square.grid.2x2") }
        TransparencyView()
          .tabItem { Label("Transparency", systemImage: "checkmark.seal") }
        RulesView()
          .tabItem { Label("Rules", systemImage: "list.bullet.rectangle") }
      }
    }
  }
}
