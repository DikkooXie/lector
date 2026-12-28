import SwiftUI

@MainActor
final class SettingsTestState: ObservableObject {
    @Published var isTesting = false
    @Published var testResult: String?

    func testConnection(settings: AppSettings) {
        isTesting = true
        testResult = nil
        let provider = LLMProviderFactory.make(settings: settings)
        Task {
            do {
                var reply = ""
                for try await event in provider.stream(system: "Reply with OK only.", user: "Ping") {
                    reply += event.textDelta
                }
                await MainActor.run {
                    self.isTesting = false
                    self.testResult = "连接成功：\(reply.trimmingCharacters(in: .whitespacesAndNewlines).prefix(32))"
                }
            } catch {
                await MainActor.run {
                    self.isTesting = false
                    self.testResult = "连接失败：\(error.localizedDescription)"
                }
            }
        }
    }
}

struct SettingsView: View {
    @ObservedObject var settings: AppSettings
    @ObservedObject var testState: SettingsTestState

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 14) {
                sectionCard(title: "推理引擎与额度") {
                    Picker("当前后端", selection: $settings.provider) {
                        ForEach(LLMProviderKind.allCases) { kind in
                            Text(kind.displayName).tag(kind)
                        }
                    }
                    .pickerStyle(.segmented)

                    if settings.provider == .antigravityCLI {
                        VStack(alignment: .leading, spacing: 8) {
                            Picker("默认模型", selection: $settings.agyModel) {
                                ForEach(AppSettings.recommendedAgyModels, id: \.id) { model in
                                    Text(model.label).tag(model.id)
                                }
                            }

                            VStack(alignment: .leading, spacing: 3) {
                                Text("agy CLI 路径")
                                    .font(.system(size: 11))
                                    .foregroundStyle(.secondary)
                                TextField("~/.local/bin/agy", text: $settings.agyBinaryPath)
                                    .textFieldStyle(.roundedBorder)
                                    .font(.system(size: 11.5))
                            }

                            Text("复用本机已登录的 Antigravity CLI 额度，Zotero 插件会自动连接此本地服务。")
                                .font(.system(size: 11))
                                .foregroundStyle(.secondary)
                        }
                    } else {
                        VStack(alignment: .leading, spacing: 8) {
                            VStack(alignment: .leading, spacing: 3) {
                                Text("API Key")
                                    .font(.system(size: 11))
                                    .foregroundStyle(.secondary)
                                SecureField("sk-...", text: $settings.deepSeekAPIKey)
                                    .textFieldStyle(.roundedBorder)
                                    .font(.system(size: 12))
                            }

                            VStack(alignment: .leading, spacing: 3) {
                                Text("默认模型")
                                    .font(.system(size: 11))
                                    .foregroundStyle(.secondary)
                                TextField("deepseek-chat", text: $settings.deepSeekModel)
                                    .textFieldStyle(.roundedBorder)
                                    .font(.system(size: 11.5))
                            }

                            VStack(alignment: .leading, spacing: 3) {
                                Text("Base URL")
                                    .font(.system(size: 11))
                                    .foregroundStyle(.secondary)
                                TextField("https://api.deepseek.com", text: $settings.deepSeekBaseURL)
                                    .textFieldStyle(.roundedBorder)
                                    .font(.system(size: 11.5))
                            }
                        }
                    }

                    HStack {
                        Button {
                            testState.testConnection(settings: settings)
                        } label: {
                            Text(testState.isTesting ? "测试中…" : "测试连通性")
                        }
                        .controlSize(.small)
                        .disabled(testState.isTesting)

                        if let result = testState.testResult {
                            Text(result)
                                .font(.system(size: 11))
                                .foregroundStyle(result.contains("成功") ? .green : .orange)
                                .lineLimit(2)
                        }
                    }
                }

                sectionCard(title: "Zotero 本地桥接服务") {
                    HStack {
                        Label("运行中 (127.0.0.1:\(LocalHTTPServer.defaultPort))", systemImage: "antenna.radiowaves.left.and.right")
                            .font(.system(size: 12, weight: .medium))
                            .foregroundStyle(.green)
                        Spacer()
                    }
                    Text("在 Zotero 中安装 lector-zotero.xpi 后，插件会自动检测并使用此本地服务；若未启动，插件也可在侧边栏「设置」中直连 OpenAI 兼容 API 独立运行。")
                        .font(.system(size: 11))
                        .foregroundStyle(.secondary)
                }
            }
            .padding(16)
        }
    }

    @ViewBuilder
    private func sectionCard<Content: View>(title: String, @ViewBuilder content: () -> Content) -> some View {
        VStack(alignment: .leading, spacing: 10) {
            Text(title)
                .font(.system(size: 12.5, weight: .semibold))
            content()
        }
        .padding(12)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(Color(nsColor: .controlBackgroundColor), in: RoundedRectangle(cornerRadius: 10))
        .overlay(
            RoundedRectangle(cornerRadius: 10)
                .stroke(Color(nsColor: .separatorColor).opacity(0.6), lineWidth: 1)
        )
    }
}
