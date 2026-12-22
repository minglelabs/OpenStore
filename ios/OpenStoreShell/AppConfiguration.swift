import Foundation

enum AppConfiguration {
  struct ConfigurationError: Error {
    let message: String
  }

  struct ResolvedConfiguration {
    /// The storefront page opened in the web view.
    let baseURL: URL

    /// The server root used for the JSON API.
    var apiURL: URL {
      var components = URLComponents(url: baseURL, resolvingAgainstBaseURL: false)!
      components.path = "/api"
      components.query = nil
      components.fragment = nil
      return components.url!
    }
  }

  static func resolve() -> Result<ResolvedConfiguration, ConfigurationError> {
    let environmentURL = ProcessInfo.processInfo.environment["OPENSTORE_BASE_URL"]
    let infoURL = Bundle.main.object(forInfoDictionaryKey: "OpenStoreBaseURL") as? String
    let rawURL = (environmentURL ?? infoURL ?? "").trimmingCharacters(in: .whitespacesAndNewlines)

    guard !rawURL.isEmpty else {
      return .failure(
        ConfigurationError(
          message:
            "No storefront URL is configured. Provide OPENSTORE_BASE_URL before launching the shell."
        )
      )
    }

    guard let url = URL(string: rawURL), let scheme = url.scheme else {
      return .failure(ConfigurationError(message: "The configured storefront URL is invalid: \(rawURL)"))
    }

    guard scheme == "http" || scheme == "https" else {
      return .failure(
        ConfigurationError(message: "The storefront URL must use http or https: \(rawURL)")
      )
    }

    return .success(ResolvedConfiguration(baseURL: url))
  }
}
