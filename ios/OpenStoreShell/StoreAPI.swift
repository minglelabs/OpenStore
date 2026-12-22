import Foundation

struct StoreAPI {
  struct APIError: LocalizedError {
    let message: String
    var errorDescription: String? { message }
  }

  static func get<Value: Decodable>(_ path: String, query: [URLQueryItem] = []) async throws -> Value {
    let root: URL

    switch AppConfiguration.resolve() {
    case .success(let configuration): root = configuration.apiURL
    case .failure(let error): throw APIError(message: error.message)
    }

    var url = root.appending(path: path)
    if !query.isEmpty { url.append(queryItems: query) }

    var request = URLRequest(url: url, cachePolicy: .reloadIgnoringLocalCacheData)
    request.timeoutInterval = 10
    let (data, response) = try await URLSession.shared.data(for: request)

    guard (response as? HTTPURLResponse)?.statusCode == 200 else {
      throw APIError(message: "OpenStore could not answer this request. Try again later.")
    }

    let decoder = JSONDecoder()
    decoder.dateDecodingStrategy = .custom { decoder in
      let value = try decoder.singleValueContainer().decode(String.self)
      let format = Date.ISO8601FormatStyle(includingFractionalSeconds: true)
      return try format.parse(value)
    }
    return try decoder.decode(Value.self, from: data)
  }
}
