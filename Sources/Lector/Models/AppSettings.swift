import Foundation

enum LLMProviderKind: String, CaseIterable, Identifiable, Codable {
    case antigravityCLI = "antigravity_cli"
    case deepSeekAPI = "deepseek_api"

    var id: String { rawValue }

    var displayName: String {
        switch self {
        case .antigravityCLI:
            return "Antigravity CLI (Google One)"
        case .deepSeekAPI:
            return "OpenAI 兼容 API"
        }
    }

    var shortName: String {
        switch self {
        case .antigravityCLI:
            return "agy CLI"
        case .deepSeekAPI:
            return "OpenAI API"
        }
    }
}

final class AppSettings: ObservableObject {
    static let shared = AppSettings()

    private let defaults = UserDefaults.standard

    @Published var provider: LLMProviderKind {
        didSet { defaults.set(provider.rawValue, forKey: Keys.provider) }
    }

    @Published var agyBinaryPath: String {
        didSet { defaults.set(agyBinaryPath, forKey: Keys.agyBinaryPath) }
    }

    @Published var agyModel: String {
        didSet { defaults.set(agyModel, forKey: Keys.agyModel) }
    }

    @Published var deepSeekAPIKey: String {
        didSet { defaults.set(deepSeekAPIKey, forKey: Keys.deepSeekAPIKey) }
    }

    @Published var deepSeekBaseURL: String {
        didSet { defaults.set(deepSeekBaseURL, forKey: Keys.deepSeekBaseURL) }
    }

    @Published var deepSeekModel: String {
        didSet { defaults.set(deepSeekModel, forKey: Keys.deepSeekModel) }
    }

    static let recommendedAgyModels: [(id: String, label: String)] = [
        ("gemini-4-hydrogen-low", "Gemini Hydrogen 低 · 最快"),
        ("gemini-4-hydrogen-medium", "Gemini Hydrogen 中 · 均衡"),
        ("gemini-4-carbon-low", "Gemini Carbon 低 · 高质量"),
        ("gemini-4-carbon-high", "Gemini Carbon 高 · 深度"),
        ("gemini-4-neon-low", "Gemini Neon 低 · 强推理"),
        ("gemini-4-neon-high", "Gemini Neon 高 · 旗舰"),
        ("claude-sonnet-5-5-low", "Claude Sonnet 5.5 · 细腻"),
        ("claude-opus-5-5-low", "Claude Opus 5.5 · 深度")
    ]

    static let recommendedDeepSeekModels: [(id: String, label: String)] = [
        ("deepseek-chat", "deepseek-chat (V3 · 快速推荐)"),
        ("deepseek-reasoner", "deepseek-reasoner (R1 · 深度分析)")
    ]

    private enum Keys {
        static let provider = "lector.provider"
        static let agyBinaryPath = "lector.agyBinaryPath"
        static let agyModel = "lector.agyModel"
        static let deepSeekAPIKey = "lector.deepSeekAPIKey"
        static let deepSeekBaseURL = "lector.deepSeekBaseURL"
        static let deepSeekModel = "lector.deepSeekModel"
    }

    private init() {
        let savedProvider = defaults.string(forKey: Keys.provider).flatMap(LLMProviderKind.init(rawValue:))
        self.provider = savedProvider ?? .antigravityCLI

        let defaultAgyPath = Self.detectAgyBinaryPath()
        self.agyBinaryPath = defaults.string(forKey: Keys.agyBinaryPath) ?? defaultAgyPath
        self.agyModel = defaults.string(forKey: Keys.agyModel) ?? "gemini-4-hydrogen-low"

        self.deepSeekAPIKey = defaults.string(forKey: Keys.deepSeekAPIKey)
            ?? ProcessInfo.processInfo.environment["DEEPSEEK_API_KEY"]
            ?? ""
        self.deepSeekBaseURL = defaults.string(forKey: Keys.deepSeekBaseURL) ?? "https://api.deepseek.com"
        self.deepSeekModel = defaults.string(forKey: Keys.deepSeekModel) ?? "deepseek-chat"
    }

    static func detectAgyBinaryPath() -> String {
        let home = FileManager.default.homeDirectoryForCurrentUser.path
        let candidates = [
            "\(home)/.local/bin/agy",
            "/usr/local/bin/agy",
            "/opt/homebrew/bin/agy"
        ]
        for path in candidates where FileManager.default.isExecutableFile(atPath: path) {
            return path
        }
        return "\(home)/.local/bin/agy"
    }
}
