import Foundation
import Network

/// Lightweight local HTTP/1.1 JSON server on 127.0.0.1:18765 bridging the Zotero plugin to native Swift services
/// (agy CLI / OpenAI-compatible API, PDFKit context & glossary, and local SQLite cache).
final class LocalHTTPServer {
    static let defaultPort: UInt16 = 18765

    private var listener: NWListener?
    private let serverQueue = DispatchQueue(label: "com.dikkoo.lector.httpserver", qos: .userInitiated)
    private let pdfService = PDFContextService()
    private let cacheStore = TranslationCacheStore.shared

    // Cache loaded PDF documents by file path so Zotero tabs switch instantaneously
    private let cacheLock = NSLock()
    private var paperCache: [String: PaperDocument] = [:]

    func start(port: UInt16 = LocalHTTPServer.defaultPort) {
        stop()
        guard let nwPort = NWEndpoint.Port(rawValue: port) else { return }

        let params = NWParameters.tcp
        params.allowLocalEndpointReuse = true
        params.requiredLocalEndpoint = NWEndpoint.hostPort(host: "127.0.0.1", port: nwPort)

        do {
            let newListener = try NWListener(using: params)
            newListener.newConnectionHandler = { [weak self] connection in
                self?.handleConnection(connection)
            }
            newListener.start(queue: serverQueue)
            self.listener = newListener
        } catch {
            NSLog("[LectorHTTPServer] Failed to start on port %d: %@", port, error.localizedDescription)
        }
    }

    func stop() {
        listener?.cancel()
        listener = nil
    }

    // MARK: - HTTP Connection Framing

    private func handleConnection(_ connection: NWConnection) {
        connection.start(queue: serverQueue)
        receiveRequest(on: connection, buffer: Data())
    }

    private func receiveRequest(on connection: NWConnection, buffer: Data) {
        connection.receive(minimumIncompleteLength: 1, maximumLength: 65536) { [weak self] data, _, isComplete, error in
            guard let self else {
                connection.cancel()
                return
            }

            var accumulated = buffer
            if let data, !data.isEmpty {
                accumulated.append(data)
            }

            if let parsed = self.tryParseHTTPRequest(from: accumulated) {
                Task {
                    let response = await self.route(method: parsed.method, path: parsed.path, body: parsed.body)
                    self.send(response: response, on: connection)
                }
                return
            }

            if isComplete || error != nil || accumulated.count > 2_000_000 {
                connection.cancel()
                return
            }

            self.receiveRequest(on: connection, buffer: accumulated)
        }
    }

    private struct HTTPRequest {
        let method: String
        let path: String
        let body: Data
    }

    private func tryParseHTTPRequest(from data: Data) -> HTTPRequest? {
        let sep = Data([0x0D, 0x0A, 0x0D, 0x0A]) // \r\n\r\n
        guard let headerRange = data.range(of: sep) else { return nil }

        let headerData = data[..<headerRange.lowerBound]
        guard let headerString = String(data: headerData, encoding: .utf8) else { return nil }

        let lines = headerString.components(separatedBy: "\r\n")
        guard let requestLine = lines.first else { return nil }
        let tokens = requestLine.split(separator: " ")
        guard tokens.count >= 2 else { return nil }

        let method = String(tokens[0]).uppercased()
        let rawPath = String(tokens[1])
        let path = rawPath.split(separator: "?").first.map(String.init) ?? rawPath

        var contentLength = 0
        for line in lines.dropFirst() {
            if line.lowercased().hasPrefix("content-length:") {
                let val = line.dropFirst("content-length:".count).trimmingCharacters(in: .whitespaces)
                contentLength = Int(val) ?? 0
            }
        }

        let bodyStart = headerRange.upperBound
        let availableBodyCount = data.count - bodyStart
        guard availableBodyCount >= contentLength else { return nil }

        let body = data.subdata(in: bodyStart..<(bodyStart + contentLength))
        return HTTPRequest(method: method, path: path, body: body)
    }

    private struct HTTPResponse {
        let statusCode: Int
        let statusText: String
        let jsonObject: Any
    }

    private func send(response: HTTPResponse, on connection: NWConnection) {
        let bodyData = (try? JSONSerialization.data(withJSONObject: response.jsonObject, options: [])) ?? Data("{}".utf8)
        let headers = [
            "HTTP/1.1 \(response.statusCode) \(response.statusText)",
            "Content-Type: application/json; charset=utf-8",
            "Content-Length: \(bodyData.count)",
            "Access-Control-Allow-Origin: *",
            "Access-Control-Allow-Methods: GET, POST, DELETE, OPTIONS",
            "Access-Control-Allow-Headers: Content-Type",
            "Connection: close",
            "",
            ""
        ].joined(separator: "\r\n")

        var packet = Data(headers.utf8)
        packet.append(bodyData)

        connection.send(content: packet, completion: .contentProcessed { _ in
            connection.cancel()
        })
    }

    // MARK: - API Router

    private func route(method: String, path: String, body: Data) async -> HTTPResponse {
        if method == "OPTIONS" {
            return HTTPResponse(statusCode: 204, statusText: "No Content", jsonObject: [:])
        }

        let jsonBody = (try? JSONSerialization.jsonObject(with: body) as? [String: Any]) ?? [:]

        switch (method, path) {
        case ("GET", "/api/health"):
            let settings = AppSettings.shared
            return ok([
                "ok": true,
                "version": "0.3.2",
                "provider": settings.provider.shortName,
                "model": settings.provider == .antigravityCLI ? settings.agyModel : settings.deepSeekModel
            ])

        case ("GET", "/api/models"):
            return handleGetModels()

        case ("POST", "/api/paper/load"):
            return await handlePaperLoad(jsonBody)

        case ("POST", "/api/paper/glossary"):
            return handleUpdateGlossary(jsonBody)

        case ("POST", "/api/paper/progress/get"):
            return handleGetProgress(jsonBody)

        case ("POST", "/api/paper/progress/save"):
            return handleSaveProgress(jsonBody)

        case ("POST", "/api/segmentation/fixes/get"):
            return handleGetSentenceFixes(jsonBody)

        case ("POST", "/api/segmentation/fix"):
            return handleSaveSentenceFix(jsonBody)

        case ("GET", "/api/segmentation/feedback/summary"):
            let summary = cacheStore.segmentationFeedbackSummary()
            return ok(["count": summary.count, "path": summary.path])

        case ("POST", "/api/sentence/chunks"):
            return await handleSentenceChunks(jsonBody)

        case ("POST", "/api/sentences/batch-chunks"):
            return await handleBatchSentenceChunks(jsonBody)

        case ("POST", "/api/sentence/ask"):
            return await handleOnDemandQuestion(jsonBody)

        case ("POST", "/api/qa/history/get"):
            return handleGetQAHistory(jsonBody)

        case ("POST", "/api/qa/history/clear"):
            return handleClearQAHistory(jsonBody)

        case ("POST", "/api/qa/history/mark-annotated"):
            return handleMarkQAAnnotated(jsonBody)

        case ("POST", "/api/annotations/index/get"):
            return handleGetAnnotationIndex(jsonBody)

        case ("POST", "/api/annotations/index/upsert"):
            return handleUpsertAnnotationIndex(jsonBody)

        case ("POST", "/api/annotations/classify"):
            return await handleClassifyAnnotations(jsonBody)

        default:
            return HTTPResponse(statusCode: 404, statusText: "Not Found", jsonObject: ["error": "Unknown route \(method) \(path)"])
        }
    }

    // MARK: - Handlers

    private func handlePaperLoad(_ body: [String: Any]) async -> HTTPResponse {
        guard let pdfPath = body["pdfPath"] as? String, !pdfPath.isEmpty else {
            return badRequest("Missing pdfPath")
        }
        let forceRefreshGlossary = (body["refreshGlossary"] as? Bool) ?? false

        if !forceRefreshGlossary, let cached = getCachedPaper(path: pdfPath) {
            return ok([
                "title": cached.title,
                "pageCount": cached.pageCount,
                "paragraphCount": cached.paragraphs.count,
                "glossary": cached.domainAndGlossary
            ])
        }

        do {
            var paper = try pdfService.loadPDF(from: URL(fileURLWithPath: pdfPath))
            if let providedTitle = body["title"] as? String, !providedTitle.isEmpty {
                paper = PaperDocument(
                    fileURL: paper.fileURL,
                    title: providedTitle,
                    pageCount: paper.pageCount,
                    paragraphs: paper.paragraphs,
                    openingExcerpt: paper.openingExcerpt,
                    domainAndGlossary: ""
                )
            }

            // Reuse persisted glossary from SQLite unless forceRefreshGlossary is requested
            if !forceRefreshGlossary, let persistedGlossary = cacheStore.getGlossary(pdfPath: pdfPath) {
                paper.domainAndGlossary = persistedGlossary
            } else {
                let prompt = PromptTemplates.paperGlossaryPrompt(title: paper.title, openingExcerpt: paper.openingExcerpt)
                let glossaryText = (try? await collectFullCompletion(system: prompt.system, user: prompt.user)) ?? ""
                paper.domainAndGlossary = glossaryText.trimmingCharacters(in: .whitespacesAndNewlines)
                if !paper.domainAndGlossary.isEmpty {
                    cacheStore.saveGlossary(pdfPath: pdfPath, title: paper.title, glossary: paper.domainAndGlossary)
                }
            }

            setCachedPaper(paper, path: pdfPath)
            return ok([
                "title": paper.title,
                "pageCount": paper.pageCount,
                "paragraphCount": paper.paragraphs.count,
                "glossary": paper.domainAndGlossary
            ])
        } catch {
            return serverError(error.localizedDescription)
        }
    }

    private func handleUpdateGlossary(_ body: [String: Any]) -> HTTPResponse {
        guard let pdfPath = body["pdfPath"] as? String,
              let glossary = body["glossary"] as? String
        else {
            return badRequest("Missing pdfPath or glossary")
        }

        cacheLock.lock()
        var title = ""
        if var paper = paperCache[pdfPath] {
            paper.domainAndGlossary = glossary
            paperCache[pdfPath] = paper
            title = paper.title
        }
        cacheLock.unlock()

        cacheStore.saveGlossary(pdfPath: pdfPath, title: title, glossary: glossary)
        return ok(["ok": true])
    }

    private func handleGetProgress(_ body: [String: Any]) -> HTTPResponse {
        guard let pdfPath = body["pdfPath"] as? String, !pdfPath.isEmpty else {
            return ok(["found": false])
        }
        guard let p = cacheStore.getProgress(pdfPath: pdfPath) else {
            return ok(["found": false])
        }
        return ok([
            "found": true,
            "pageNumber": p.pageNumber,
            "sentenceIdx": p.sentenceIdx,
            "sentenceText": p.sentenceText
        ])
    }

    private func handleSaveProgress(_ body: [String: Any]) -> HTTPResponse {
        guard let pdfPath = body["pdfPath"] as? String,
              let pageNumber = body["pageNumber"] as? Int,
              let sentenceIdx = body["sentenceIdx"] as? Int,
              let sentenceText = body["sentenceText"] as? String
        else {
            return badRequest("Missing progress fields")
        }
        cacheStore.saveProgress(
            pdfPath: pdfPath,
            pageNumber: pageNumber,
            sentenceIdx: sentenceIdx,
            sentenceText: sentenceText
        )
        return ok(["ok": true])
    }

    private func handleGetSentenceFixes(_ body: [String: Any]) -> HTTPResponse {
        guard let pdfPath = body["pdfPath"] as? String, !pdfPath.isEmpty else {
            return ok(["fixes": []])
        }
        let pageNumber = body["pageNumber"] as? Int
        let fixes = cacheStore.getSentenceFixes(pdfPath: pdfPath, pageNumber: pageNumber)
        let payload: [[String: Any]] = fixes.map { f in
            [
                "id": f.id,
                "pageNumber": f.pageNumber,
                "fixType": f.fixType,
                "originalText": f.originalText,
                "correctedText": f.correctedText,
                "rawStart": f.rawStart,
                "rawEnd": f.rawEnd
            ]
        }
        return ok(["fixes": payload])
    }

    private func handleSaveSentenceFix(_ body: [String: Any]) -> HTTPResponse {
        guard let correctedText = body["correctedText"] as? String,
              !correctedText.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
        else {
            return badRequest("Missing correctedText")
        }

        let pdfPath = (body["pdfPath"] as? String) ?? ""
        let pageNumber = (body["pageNumber"] as? Int) ?? 1
        let fixType = (body["fixType"] as? String) ?? "replace"
        let issueType = (body["issueType"] as? String) ?? "boundary_shift"
        let originalText = (body["originalText"] as? String) ?? ""
        let rawStart = (body["rawStart"] as? Int) ?? 0
        let rawEnd = (body["rawEnd"] as? Int) ?? 0

        let id = cacheStore.saveSentenceFix(
            pdfPath: pdfPath,
            pageNumber: pageNumber,
            fixType: fixType,
            originalText: originalText,
            correctedText: correctedText,
            rawStart: rawStart,
            rawEnd: rawEnd
        )

        var record: [String: Any] = [
            "id": id,
            "timestamp": ISO8601DateFormatter().string(from: Date()),
            "pluginVersion": (body["pluginVersion"] as? String) ?? "unknown",
            "paperTitle": (body["paperTitle"] as? String) ?? "",
            "pdfPath": pdfPath,
            "pageNumber": pageNumber,
            "fixType": fixType,
            "issueType": issueType,
            "originalText": originalText,
            "expectedText": correctedText,
            "rawStart": rawStart,
            "rawEnd": rawEnd
        ]
        if let diagnostics = body["diagnostics"] as? [String: Any] {
            record["diagnostics"] = diagnostics
        }
        cacheStore.appendSegmentationFeedback(record)

        return ok(["ok": true, "id": id])
    }

    private func handleSentenceChunks(_ body: [String: Any]) async -> HTTPResponse {
        guard let rawSentence = body["sentence"] as? String else {
            return badRequest("Missing sentence")
        }
        let sentence = PDFTextCleaner.cleanSelection(rawSentence)
        guard !sentence.isEmpty else { return badRequest("Empty sentence") }

        let pdfPath = body["pdfPath"] as? String
        let forceRefresh = (body["forceRefresh"] as? Bool) ?? false

        if !forceRefresh, let cachedResult = cacheStore.getSentence(pdfPath: pdfPath, sentence: sentence) {
            return ok(serializeSentenceChunkResult(sentence: sentence, result: cachedResult, matchedPage: nil, hasContext: true, fromCache: true))
        }

        let paper = await ensurePaperLoaded(pdfPath: pdfPath, titleHint: body["title"] as? String)
        let match = paper.flatMap { pdfService.findContext(for: sentence, in: $0) }

        let surroundingPara = (body["surroundingParagraph"] as? String).flatMap { $0.isEmpty ? nil : $0 } ?? match?.matchedParagraph
        let prevCtx = match?.previousContext

        let prompt = PromptTemplates.sentenceChunksPrompt(
            selectedText: sentence,
            paperTitle: paper?.title ?? (body["title"] as? String),
            domainAndGlossary: paper?.domainAndGlossary,
            previousContext: prevCtx,
            surroundingParagraph: surroundingPara
        )

        do {
            let rawOutput = try await collectFullCompletion(system: prompt.system, user: prompt.user)
            let parsed = PromptTemplates.parseSentenceChunks(from: rawOutput, fallbackSentence: sentence)
            cacheStore.saveSentence(pdfPath: pdfPath, sentence: sentence, result: parsed)
            return ok(serializeSentenceChunkResult(sentence: sentence, result: parsed, matchedPage: match?.pageNumber, hasContext: (surroundingPara != nil) || (paper != nil), fromCache: false))
        } catch {
            return serverError(error.localizedDescription)
        }
    }

    private func handleBatchSentenceChunks(_ body: [String: Any]) async -> HTTPResponse {
        guard let rawSentences = body["sentences"] as? [String], !rawSentences.isEmpty else {
            return badRequest("Missing sentences array")
        }
        let cleanedList = rawSentences.prefix(4).map { PDFTextCleaner.cleanSelection($0) }
        let pdfPath = body["pdfPath"] as? String

        var itemsPayload: [[String: Any]] = []
        var missingSentences: [String] = []

        for sent in cleanedList {
            if let cached = cacheStore.getSentence(pdfPath: pdfPath, sentence: sent) {
                itemsPayload.append(serializeSentenceChunkResult(sentence: sent, result: cached, matchedPage: nil, hasContext: true, fromCache: true))
            } else {
                missingSentences.append(sent)
            }
        }

        if missingSentences.isEmpty {
            return ok(["items": itemsPayload])
        }

        let paper = await ensurePaperLoaded(pdfPath: pdfPath, titleHint: body["title"] as? String)
        let surroundingPara = body["surroundingParagraph"] as? String

        let prompt = PromptTemplates.batchSentenceChunksPrompt(
            sentences: missingSentences,
            paperTitle: paper?.title ?? (body["title"] as? String),
            domainAndGlossary: paper?.domainAndGlossary,
            surroundingParagraph: surroundingPara
        )

        do {
            let rawOutput = try await collectFullCompletion(system: prompt.system, user: prompt.user)
            let parsedMap = PromptTemplates.parseBatchSentenceChunks(from: rawOutput, fallbackSentences: missingSentences)
            for (idx, sent) in missingSentences.enumerated() {
                if let res = parsedMap[idx] {
                    cacheStore.saveSentence(pdfPath: pdfPath, sentence: sent, result: res)
                    itemsPayload.append(serializeSentenceChunkResult(sentence: sent, result: res, matchedPage: nil, hasContext: paper != nil, fromCache: false))
                }
            }
            return ok(["items": itemsPayload])
        } catch {
            return serverError(error.localizedDescription)
        }
    }

    private func serializeSentenceChunkResult(sentence: String, result: SentenceChunkResult, matchedPage: Int?, hasContext: Bool, fromCache: Bool) -> [String: Any] {
        let enArray: [[String: Any]] = result.enChunks.map { c in
            ["id": c.id, "text": c.text, "role": c.role.rawValue]
        }
        let zhArray: [[String: Any]] = result.zhOrder.map { c in
            ["id": c.id, "text": c.text]
        }
        return [
            "sentence": sentence,
            "enChunks": enArray,
            "zhOrder": zhArray,
            "pronounNote": result.pronounNote ?? NSNull(),
            "matchedPage": matchedPage ?? NSNull(),
            "hasContext": hasContext,
            "fromCache": fromCache
        ]
    }

    private func handleOnDemandQuestion(_ body: [String: Any]) async -> HTTPResponse {
        guard let rawSentence = body["sentence"] as? String,
              let question = body["question"] as? String,
              !question.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
        else {
            return badRequest("Missing sentence or question")
        }

        let sentence = PDFTextCleaner.cleanSelection(rawSentence)
        let focusedChunk = body["chunkEn"] as? String
        let translation = body["translation"] as? String
        let modelOverride = (body["model"] as? String).flatMap { $0.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty ? nil : $0.trimmingCharacters(in: .whitespacesAndNewlines) }
        let pdfPath = body["pdfPath"] as? String
        let paper = await ensurePaperLoaded(pdfPath: pdfPath, titleHint: body["title"] as? String)
        let match = paper.flatMap { pdfService.findContext(for: sentence, in: $0) }
        let surroundingPara = (body["surroundingParagraph"] as? String).flatMap { $0.isEmpty ? nil : $0 } ?? match?.matchedParagraph

        var historyTurns: [(question: String, answer: String)] = []
        if let rawHistory = body["history"] as? [[String: Any]] {
            for item in rawHistory {
                if let q = item["question"] as? String,
                   let a = item["answer"] as? String,
                   !q.isEmpty, !a.isEmpty {
                    historyTurns.append((question: q, answer: a))
                }
            }
        }

        let prompt = PromptTemplates.onDemandQuestionPrompt(
            selectedText: sentence,
            focusedChunkEn: focusedChunk,
            question: question,
            paperTitle: paper?.title ?? (body["title"] as? String),
            domainAndGlossary: paper?.domainAndGlossary,
            surroundingParagraph: surroundingPara,
            translation: translation,
            history: historyTurns
        )

        do {
            let effortOverride = (body["effort"] as? String)?.trimmingCharacters(in: .whitespacesAndNewlines)
            let rawOutput = try await collectFullCompletion(
                system: prompt.system,
                user: prompt.user,
                modelOverride: modelOverride,
                effortOverride: effortOverride
            )
            let parsed = PromptTemplates.parseOnDemandAnswer(from: rawOutput, fallbackSentence: sentence)

            var responsePayload: [String: Any] = [
                "answer": parsed.answer
            ]
            var savedAnchor: String? = nil
            var savedNote: String? = nil
            var savedCategory: String? = nil
            var savedTags: [String]? = nil
            let validCats: Set<String> = ["vocab", "syntax", "concept", "insight", "caveat"]
            if let ann = parsed.annotation, !ann.note.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty {
                let anchor = ann.anchorText.trimmingCharacters(in: .whitespacesAndNewlines)
                let finalAnchor = anchor.isEmpty ? sentence : anchor
                let finalNote = ann.note.trimmingCharacters(in: .whitespacesAndNewlines)
                let cat = ann.category.flatMap { validCats.contains($0) ? $0 : nil } ?? "insight"
                let tags = (ann.tags ?? []).map { $0.trimmingCharacters(in: .whitespacesAndNewlines).replacingOccurrences(of: "#", with: "") }.filter { !$0.isEmpty }
                savedAnchor = finalAnchor
                savedNote = finalNote
                savedCategory = cat
                savedTags = tags
                responsePayload["annotation"] = [
                    "anchorText": finalAnchor,
                    "note": finalNote,
                    "category": cat,
                    "tags": tags
                ]
            } else {
                responsePayload["annotation"] = NSNull()
            }

            if let pdfPath, !pdfPath.isEmpty {
                let pageNumber = (body["pageNumber"] as? Int) ?? (match?.pageNumber ?? 1)
                let sentenceIdx = (body["sentenceIdx"] as? Int) ?? 0
                let qaId = cacheStore.saveQATurn(
                    pdfPath: pdfPath,
                    pageNumber: pageNumber,
                    sentenceIdx: sentenceIdx,
                    sentenceText: rawSentence.trimmingCharacters(in: .whitespacesAndNewlines),
                    question: question.trimmingCharacters(in: .whitespacesAndNewlines),
                    answer: parsed.answer,
                    annotationAnchor: savedAnchor,
                    annotationNote: savedNote,
                    annotationCategory: savedCategory,
                    annotationTags: savedTags
                )
                responsePayload["qaId"] = qaId
            }

            return ok(responsePayload)
        } catch {
            return serverError(error.localizedDescription)
        }
    }

    private func handleGetQAHistory(_ body: [String: Any]) -> HTTPResponse {
        guard let pdfPath = body["pdfPath"] as? String, !pdfPath.isEmpty else {
            return ok(["items": []])
        }
        let records = cacheStore.getQAHistory(pdfPath: pdfPath)
        let payload: [[String: Any]] = records.map { r in
            var obj: [String: Any] = [
                "id": r.id,
                "pageNumber": r.pageNumber,
                "sentenceIdx": r.sentenceIdx,
                "sentenceText": r.sentenceText,
                "question": r.question,
                "answer": r.answer,
                "createdAt": r.createdAt
            ]
            if let note = r.annotationNote, !note.isEmpty {
                obj["annotation"] = [
                    "anchorText": r.annotationAnchor ?? r.sentenceText,
                    "note": note,
                    "category": r.annotationCategory ?? "insight",
                    "tags": r.annotationTags
                ]
            } else {
                obj["annotation"] = NSNull()
            }
            if let key = r.savedAnnotationKey, !key.isEmpty {
                obj["savedAnnotationKey"] = key
            } else {
                obj["savedAnnotationKey"] = NSNull()
            }
            return obj
        }
        return ok(["items": payload])
    }

    private func handleClearQAHistory(_ body: [String: Any]) -> HTTPResponse {
        guard let pdfPath = body["pdfPath"] as? String, !pdfPath.isEmpty else {
            return ok(["ok": true])
        }
        let sentenceText = body["sentenceText"] as? String
        cacheStore.clearQAHistory(pdfPath: pdfPath, sentenceText: sentenceText)
        return ok(["ok": true])
    }

    private func handleMarkQAAnnotated(_ body: [String: Any]) -> HTTPResponse {
        guard let id = body["id"] as? String,
              let annotationKey = body["annotationKey"] as? String,
              !id.isEmpty, !annotationKey.isEmpty
        else {
            return badRequest("Missing id or annotationKey")
        }
        let note = body["note"] as? String
        let category = body["category"] as? String
        let tags = body["tags"] as? [String]
        cacheStore.markQAAnnotationSaved(id: id, annotationKey: annotationKey, editedNote: note, category: category, tags: tags)
        return ok(["ok": true])
    }

    private func handleGetAnnotationIndex(_ body: [String: Any]) -> HTTPResponse {
        guard let pdfPath = body["pdfPath"] as? String, !pdfPath.isEmpty else {
            return ok(["items": []])
        }
        let records = cacheStore.getAnnotationIndex(pdfPath: pdfPath)
        let payload: [[String: Any]] = records.map { r in
            [
                "key": r.key,
                "category": r.category,
                "tags": r.tags,
                "source": r.source
            ]
        }
        return ok(["items": payload])
    }

    private func handleUpsertAnnotationIndex(_ body: [String: Any]) -> HTTPResponse {
        guard let pdfPath = body["pdfPath"] as? String, !pdfPath.isEmpty,
              let rawItems = body["items"] as? [[String: Any]]
        else {
            return badRequest("Missing pdfPath or items")
        }
        var batch: [(key: String, pdfPath: String, category: String, tags: [String], source: String)] = []
        for item in rawItems {
            guard let key = item["key"] as? String, !key.isEmpty,
                  let cat = item["category"] as? String, !cat.isEmpty
            else { continue }
            let tags = (item["tags"] as? [String]) ?? []
            let source = (item["source"] as? String) ?? "lector"
            batch.append((key: key, pdfPath: pdfPath, category: cat, tags: tags, source: source))
        }
        cacheStore.upsertAnnotationIndex(records: batch)
        return ok(["ok": true, "count": batch.count])
    }

    private func handleClassifyAnnotations(_ body: [String: Any]) async -> HTTPResponse {
        guard let rawItems = body["items"] as? [[String: Any]], !rawItems.isEmpty else {
            return ok(["results": []])
        }
        let pdfPath = (body["pdfPath"] as? String) ?? ""
        let paper = await ensurePaperLoaded(pdfPath: pdfPath.isEmpty ? nil : pdfPath, titleHint: body["title"] as? String)
        let paperTitle = paper?.title ?? (body["title"] as? String)

        let parsedInputs: [(key: String, text: String, comment: String)] = rawItems.compactMap { item in
            guard let key = item["key"] as? String, !key.isEmpty else { return nil }
            let text = (item["text"] as? String) ?? ""
            let comment = (item["comment"] as? String) ?? ""
            return (key: key, text: text, comment: comment)
        }
        if parsedInputs.isEmpty { return ok(["results": []]) }

        var allResults: [ClassifiedAnnotationItem] = []
        let chunkSize = 15
        var start = 0
        while start < parsedInputs.count {
            let end = min(start + chunkSize, parsedInputs.count)
            let slice = Array(parsedInputs[start..<end])
            let prompt = PromptTemplates.classifyAnnotationsPrompt(
                items: slice,
                paperTitle: paperTitle,
                domainAndGlossary: paper?.domainAndGlossary
            )
            do {
                let raw = try await collectFullCompletion(system: prompt.system, user: prompt.user)
                let classified = PromptTemplates.parseAnnotationClassifications(from: raw)
                let byKey = Dictionary(uniqueKeysWithValues: classified.map { ($0.key, $0) })
                for inp in slice {
                    if let hit = byKey[inp.key] {
                        allResults.append(hit)
                    } else {
                        allResults.append(ClassifiedAnnotationItem(key: inp.key, category: "insight", tags: ["关键要点"]))
                    }
                }
            } catch {
                return serverError(error.localizedDescription)
            }
            start = end
        }

        if !pdfPath.isEmpty {
            let indexRecords = allResults.map { r in
                (key: r.key, pdfPath: pdfPath, category: r.category, tags: r.tags ?? [], source: "manual_indexed")
            }
            cacheStore.upsertAnnotationIndex(records: indexRecords)
        }

        let payload: [[String: Any]] = allResults.map { r in
            [
                "key": r.key,
                "category": r.category,
                "tags": r.tags ?? []
            ]
        }
        return ok(["results": payload])
    }

    // MARK: - Internal Helpers

    private func ensurePaperLoaded(pdfPath: String?, titleHint: String?) async -> PaperDocument? {
        guard let pdfPath, !pdfPath.isEmpty else { return nil }
        if let cached = getCachedPaper(path: pdfPath) {
            return cached
        }
        guard FileManager.default.fileExists(atPath: pdfPath),
              var paper = try? pdfService.loadPDF(from: URL(fileURLWithPath: pdfPath))
        else { return nil }

        if let titleHint, !titleHint.isEmpty {
            paper = PaperDocument(
                fileURL: paper.fileURL,
                title: titleHint,
                pageCount: paper.pageCount,
                paragraphs: paper.paragraphs,
                openingExcerpt: paper.openingExcerpt,
                domainAndGlossary: ""
            )
        }
        setCachedPaper(paper, path: pdfPath)
        return paper
    }

    private func getCachedPaper(path: String) -> PaperDocument? {
        cacheLock.lock()
        defer { cacheLock.unlock() }
        return paperCache[path]
    }

    private func setCachedPaper(_ paper: PaperDocument, path: String) {
        cacheLock.lock()
        paperCache[path] = paper
        cacheLock.unlock()
    }

    private func handleGetModels() -> HTTPResponse {
        let settings = AppSettings.shared
        var models: [[String: Any]] = AppSettings.agyModelFamilies.map { f in
            [
                "id": f.id,
                "name": f.name,
                "tag": f.tag,
                "provider": "agy",
                "providerName": "Antigravity CLI",
                "efforts": f.efforts,
                "defaultEffort": f.defaultEffort,
                "effortMode": "suffix"
            ]
        }
        let hasDeepSeekKey = !settings.deepSeekAPIKey.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
        if hasDeepSeekKey {
            for m in AppSettings.recommendedDeepSeekModels {
                let shortName = m.id == "deepseek-reasoner" ? "DeepSeek R1" : "DeepSeek V3"
                let tag = m.id == "deepseek-reasoner" ? "推理" : "快速"
                models.append([
                    "id": m.id,
                    "name": shortName,
                    "tag": tag,
                    "provider": "deepseek",
                    "providerName": "Lector.app API",
                    "efforts": [String](),
                    "defaultEffort": "off",
                    "effortMode": "none"
                ])
            }
        }
        let splitDefault = AppSettings.splitAgyModelID(settings.agyModel)
        let defaultModel = settings.provider == .antigravityCLI ? splitDefault.family : settings.deepSeekModel
        let defaultEffort = settings.provider == .antigravityCLI ? splitDefault.effort : "off"
        return ok([
            "defaultModel": defaultModel,
            "defaultEffort": defaultEffort,
            "models": models
        ])
    }

    private func collectFullCompletion(system: String, user: String, modelOverride: String? = nil, effortOverride: String? = nil) async throws -> String {
        let provider = LLMProviderFactory.make(settings: AppSettings.shared, modelOverride: modelOverride, effortOverride: effortOverride)
        var result = ""
        for try await event in provider.stream(system: system, user: user) {
            result += event.textDelta
        }
        return result
    }

    private func ok(_ obj: [String: Any]) -> HTTPResponse {
        HTTPResponse(statusCode: 200, statusText: "OK", jsonObject: obj)
    }

    private func badRequest(_ msg: String) -> HTTPResponse {
        HTTPResponse(statusCode: 400, statusText: "Bad Request", jsonObject: ["error": msg])
    }

    private func serverError(_ msg: String) -> HTTPResponse {
        HTTPResponse(statusCode: 500, statusText: "Internal Server Error", jsonObject: ["error": msg])
    }
}
