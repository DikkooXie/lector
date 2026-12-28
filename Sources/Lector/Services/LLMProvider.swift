import Foundation

enum LLMError: LocalizedError {
    case binaryNotFound(String)
    case missingAPIKey
    case invalidEndpoint(String)
    case processFailed(String)
    case httpError(Int, String)

    var errorDescription: String? {
        switch self {
        case .binaryNotFound(let path):
            return "未找到 agy CLI 可执行文件：\(path)。请在设置中核对路径，或切换为 DeepSeek API。"
        case .missingAPIKey:
            return "尚未配置 DeepSeek API Key，请前往“设置”页填写，或切回 Antigravity CLI。"
        case .invalidEndpoint(let url):
            return "无效的 API 地址：\(url)"
        case .processFailed(let detail):
            return "Antigravity CLI 调用失败：\(detail)"
        case .httpError(let code, let detail):
            return "DeepSeek API 请求失败（HTTP \(code)）：\(detail)"
        }
    }
}

struct LLMStreamEvent {
    let textDelta: String
    let conversationID: String?
}

protocol LLMProvider {
    func stream(system: String, user: String) -> AsyncThrowingStream<LLMStreamEvent, Error>
}

enum LLMProviderFactory {
    static func make(settings: AppSettings, modelOverride: String? = nil, effortOverride: String? = nil) -> LLMProvider {
        if let override = modelOverride?.trimmingCharacters(in: .whitespacesAndNewlines), !override.isEmpty {
            if override.hasPrefix("deepseek-") {
                return DeepSeekAPIProvider(
                    apiKey: settings.deepSeekAPIKey,
                    baseURL: settings.deepSeekBaseURL,
                    model: override,
                    reasoningEffort: effortOverride
                )
            }
            let resolvedAgy = AppSettings.resolveAgyModelID(familyOrFull: override, effort: effortOverride)
            return AntigravityCLIProvider(
                binaryPath: settings.agyBinaryPath,
                model: resolvedAgy
            )
        }

        switch settings.provider {
        case .antigravityCLI:
            return AntigravityCLIProvider(
                binaryPath: settings.agyBinaryPath,
                model: AppSettings.resolveAgyModelID(familyOrFull: settings.agyModel, effort: effortOverride)
            )
        case .deepSeekAPI:
            return DeepSeekAPIProvider(
                apiKey: settings.deepSeekAPIKey,
                baseURL: settings.deepSeekBaseURL,
                model: settings.deepSeekModel,
                reasoningEffort: effortOverride
            )
        }
    }
}

// MARK: - Antigravity CLI Provider (Google One / Antigravity Quota)

final class AntigravityCLIProvider: LLMProvider {
    let binaryPath: String
    let model: String

    init(binaryPath: String, model: String) {
        self.binaryPath = binaryPath
        self.model = model
    }

    func stream(system: String, user: String) -> AsyncThrowingStream<LLMStreamEvent, Error> {
        AsyncThrowingStream { continuation in
            guard FileManager.default.isExecutableFile(atPath: binaryPath) else {
                continuation.finish(throwing: LLMError.binaryNotFound(binaryPath))
                return
            }

            let workDir = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask).first!
                .appendingPathComponent("Lector/agy-workdir", isDirectory: true)
            try? FileManager.default.createDirectory(at: workDir, withIntermediateDirectories: true)

            let combinedPrompt = """
            <SYSTEM_INSTRUCTIONS>
            \(system)
            </SYSTEM_INSTRUCTIONS>

            <USER_TASK>
            \(user)
            </USER_TASK>
            """

            let process = Process()
            process.executableURL = URL(fileURLWithPath: binaryPath)
            process.currentDirectoryURL = workDir
            process.arguments = [
                "--output-format", "stream-json",
                "--disable-slash-commands",
                "--model", model,
                "-p=\(combinedPrompt)"
            ]

            var env = ProcessInfo.processInfo.environment
            let homeBin = FileManager.default.homeDirectoryForCurrentUser.appendingPathComponent(".local/bin").path
            let currentPath = env["PATH"] ?? "/usr/bin:/bin:/usr/sbin:/sbin"
            if !currentPath.contains(homeBin) {
                env["PATH"] = "\(homeBin):/opt/homebrew/bin:/usr/local/bin:\(currentPath)"
            }
            process.environment = env

            let stdoutPipe = Pipe()
            let stderrPipe = Pipe()
            process.standardOutput = stdoutPipe
            process.standardError = stderrPipe
            process.standardInput = FileHandle.nullDevice

            let lock = NSLock()
            var lineBuffer = Data()
            var stderrBuffer = Data()
            var emittedAnyDelta = false
            var capturedConversationID: String?

            func handleNDJSONLine(_ lineData: Data) {
                guard !lineData.isEmpty,
                      let obj = try? JSONSerialization.jsonObject(with: lineData) as? [String: Any],
                      let eventType = obj["event"] as? String
                else { return }

                if let convId = obj["conversation_id"] as? String {
                    capturedConversationID = convId
                }

                switch eventType {
                case "step_update":
                    if let update = obj["step_update"] as? [String: Any],
                       let stepType = update["step_type"] as? String,
                       stepType == "agent_response",
                       let delta = update["text_delta"] as? String,
                       !delta.isEmpty {
                        emittedAnyDelta = true
                        continuation.yield(LLMStreamEvent(textDelta: delta, conversationID: capturedConversationID))
                    }
                case "result":
                    if let result = obj["result"] as? [String: Any] {
                        let status = (result["status"] as? String) ?? "SUCCESS"
                        if status != "SUCCESS" {
                            let errMsg = (result["error"] as? String) ?? (result["response"] as? String) ?? "CLI 返回状态 \(status)"
                            continuation.finish(throwing: LLMError.processFailed(errMsg))
                            return
                        }
                        if !emittedAnyDelta, let response = result["response"] as? String, !response.isEmpty {
                            emittedAnyDelta = true
                            continuation.yield(LLMStreamEvent(textDelta: response, conversationID: capturedConversationID))
                        }
                    }
                default:
                    break
                }
            }

            stdoutPipe.fileHandleForReading.readabilityHandler = { handle in
                let data = handle.availableData
                guard !data.isEmpty else { return }
                lock.lock()
                lineBuffer.append(data)
                while let nlIndex = lineBuffer.firstIndex(of: 0x0A) {
                    let lineData = lineBuffer.subdata(in: lineBuffer.startIndex..<nlIndex)
                    lineBuffer.removeSubrange(lineBuffer.startIndex...nlIndex)
                    handleNDJSONLine(lineData)
                }
                lock.unlock()
            }

            stderrPipe.fileHandleForReading.readabilityHandler = { handle in
                let data = handle.availableData
                guard !data.isEmpty else { return }
                lock.lock()
                stderrBuffer.append(data)
                lock.unlock()
            }

            process.terminationHandler = { proc in
                stdoutPipe.fileHandleForReading.readabilityHandler = nil
                stderrPipe.fileHandleForReading.readabilityHandler = nil

                let remainingOut = stdoutPipe.fileHandleForReading.readDataToEndOfFile()
                let remainingErr = stderrPipe.fileHandleForReading.readDataToEndOfFile()

                lock.lock()
                if !remainingOut.isEmpty {
                    lineBuffer.append(remainingOut)
                }
                if !lineBuffer.isEmpty {
                    let lines = lineBuffer.split(separator: 0x0A)
                    for l in lines {
                        handleNDJSONLine(Data(l))
                    }
                    lineBuffer.removeAll()
                }
                if !remainingErr.isEmpty {
                    stderrBuffer.append(remainingErr)
                }
                let errText = String(data: stderrBuffer, encoding: .utf8)?.trimmingCharacters(in: .whitespacesAndNewlines) ?? ""
                let hadOutput = emittedAnyDelta
                lock.unlock()

                if proc.terminationStatus == 0 || hadOutput {
                    continuation.finish()
                } else {
                    let msg = errText.isEmpty ? "退出码 \(proc.terminationStatus)（请检查 agy 登录状态或套餐额度）" : errText
                    continuation.finish(throwing: LLMError.processFailed(msg))
                }
            }

            continuation.onTermination = { _ in
                if process.isRunning {
                    process.terminate()
                }
            }

            do {
                try process.run()
            } catch {
                continuation.finish(throwing: LLMError.processFailed(error.localizedDescription))
            }
        }
    }
}

// MARK: - DeepSeek (OpenAI-Compatible) Streaming API Provider

final class DeepSeekAPIProvider: LLMProvider {
    let apiKey: String
    let baseURL: String
    let model: String
    let reasoningEffort: String?

    init(apiKey: String, baseURL: String, model: String, reasoningEffort: String? = nil) {
        self.apiKey = apiKey.trimmingCharacters(in: .whitespacesAndNewlines)
        self.baseURL = baseURL.trimmingCharacters(in: .whitespacesAndNewlines)
        self.model = model.trimmingCharacters(in: .whitespacesAndNewlines)
        self.reasoningEffort = reasoningEffort?.trimmingCharacters(in: .whitespacesAndNewlines).lowercased()
    }

    func stream(system: String, user: String) -> AsyncThrowingStream<LLMStreamEvent, Error> {
        AsyncThrowingStream { continuation in
            let task = Task {
                guard !apiKey.isEmpty else {
                    continuation.finish(throwing: LLMError.missingAPIKey)
                    return
                }

                let trimmedBase = baseURL.hasSuffix("/") ? String(baseURL.dropLast()) : baseURL
                let endpointStr: String
                if trimmedBase.hasSuffix("/chat/completions") {
                    endpointStr = trimmedBase
                } else {
                    endpointStr = "\(trimmedBase)/chat/completions"
                }

                guard let url = URL(string: endpointStr) else {
                    continuation.finish(throwing: LLMError.invalidEndpoint(endpointStr))
                    return
                }

                var request = URLRequest(url: url)
                request.httpMethod = "POST"
                request.timeoutInterval = 120
                request.setValue("application/json", forHTTPHeaderField: "Content-Type")
                request.setValue("Bearer \(apiKey)", forHTTPHeaderField: "Authorization")

                var payload: [String: Any] = [
                    "model": model.isEmpty ? "deepseek-chat" : model,
                    "stream": true,
                    "messages": [
                        ["role": "system", "content": system],
                        ["role": "user", "content": user]
                    ]
                ]
                let lowerModel = model.lowercased()
                if !lowerModel.contains("reasoner") && !lowerModel.hasPrefix("o1") && !lowerModel.hasPrefix("o3") {
                    payload["temperature"] = 0.2
                }
                if let eff = reasoningEffort, ["low", "medium", "high"].contains(eff), !lowerModel.contains("deepseek-chat") {
                    payload["reasoning_effort"] = eff
                }

                do {
                    request.httpBody = try JSONSerialization.data(withJSONObject: payload)
                    let (bytes, response) = try await URLSession.shared.bytes(for: request)

                    if let http = response as? HTTPURLResponse, !(200...299).contains(http.statusCode) {
                        var errBody = ""
                        for try await line in bytes.lines {
                            errBody += line
                            if errBody.count > 400 { break }
                        }
                        continuation.finish(throwing: LLMError.httpError(http.statusCode, errBody))
                        return
                    }

                    for try await line in bytes.lines {
                        if Task.isCancelled { break }
                        let trimmed = line.trimmingCharacters(in: .whitespaces)
                        guard trimmed.hasPrefix("data:") else { continue }
                        let dataStr = trimmed.dropFirst(5).trimmingCharacters(in: .whitespaces)
                        if dataStr == "[DONE]" { break }

                        guard let jsonData = dataStr.data(using: .utf8),
                              let json = try? JSONSerialization.jsonObject(with: jsonData) as? [String: Any],
                              let choices = json["choices"] as? [[String: Any]],
                              let first = choices.first,
                              let delta = first["delta"] as? [String: Any],
                              let content = delta["content"] as? String,
                              !content.isEmpty
                        else { continue }

                        continuation.yield(LLMStreamEvent(textDelta: content, conversationID: nil))
                    }

                    continuation.finish()
                } catch {
                    if !Task.isCancelled {
                        continuation.finish(throwing: error)
                    } else {
                        continuation.finish()
                    }
                }
            }

            continuation.onTermination = { _ in
                task.cancel()
            }
        }
    }
}
