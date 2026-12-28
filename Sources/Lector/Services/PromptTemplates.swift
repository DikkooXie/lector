import Foundation

enum PromptTemplates {
    // MARK: - 1. Paper Domain & Glossary

    static func paperGlossaryPrompt(title: String, openingExcerpt: String) -> (system: String, user: String) {
        let system = """
        你是一名学术论文术语提炼助手。根据论文标题与开头节选，提炼一份简短精准的领域与术语对照表。
        硬性要求：
        1. 全程简体中文，不要寒暄，不要反问，总字数不超过 200 字。
        2. 严格按以下格式输出：
        领域：<一句话概括细分领域>
        术语表：
        - <英文术语> = <最贴合本领域的中文译法>
        （列出 6～12 个本文高频或容易机械直译的术语，例如 Agent = 智能体，Grounding = 对齐/落地，Trace = 运行轨迹。）
        """

        let user = """
        论文标题：\(title)

        论文开头节选：
        \(openingExcerpt)
        """
        return (system, user)
    }

    // MARK: - 2. Color-Coded Syntax Chunks WITH Natural Chinese Word Order!

    static func sentenceChunksPrompt(
        selectedText: String,
        paperTitle: String?,
        domainAndGlossary: String?,
        previousContext: String?,
        surroundingParagraph: String?
    ) -> (system: String, user: String) {
        let system = """
        你是英文学术论文的“中英意群色彩对齐器”。
        目标：把【当前句子】切分成 2～6 个语法意群，让前端用**相同颜色**同时标注英文原文与自然语序的中文译文，帮读者一眼看懂英文语序如何重排为中文语序。

        严格规则：
        1. `enChunks` 必须按**英文原文先后顺序**连续切分，每项含 `id`（从 1 开始递增）、`text`（严格保留原文拼写与标点，拼接后完整覆盖原句，不改写、不漏词）、`role`（"core"|"modifier"|"clause"|"connector"）。
        2. `zhOrder` 必须按**100% 顺畅自然的中文语序**排列！通过 `id` 指回它所翻译的英文意群（例如英文后置定语/状语在中文里提前时，`zhOrder` 的 id 顺序可以是 [3, 2, 1]）。
        3. `zhOrder` 中的中文拼在一起必须是一句地道的学术中文，严格遵守本文术语表（如 Agent=智能体，Trace=运行轨迹），绝不能按英文死板顺序机翻。
        4. **数学变量与符号规范**：若句中包含行内数学变量或符号（如 r、R_q、B_q、K_min），在 `zhOrder` 中一律用紧凑 LaTeX `$...$` 包裹（如 `$r$`、`$R_q$`、`$\\mathcal{B}_q$`、`$K_{\\min}$`），禁止拆成带空格的 `K min` 或 `B q`；标点符号紧贴前文不留多余空格。
        5. `zhOrder` 应覆盖 `enChunks` 的所有主要 `id`；如句中有易混淆代词（it/this/they/the former），在 `pronounNote` 中用 ≤25 字点明指代对象，否则设为 null。
        6. 只输出合法 JSON，不写任何多余解释：
        {"enChunks":[{"id":1,"text":"...","role":"core"},{"id":2,"text":"...","role":"modifier"}],"zhOrder":[{"id":2,"text":"..."},{"id":1,"text":"..."}],"pronounNote":null}
        """

        let user = buildContextPayload(
            selectedText: selectedText,
            paperTitle: paperTitle,
            domainAndGlossary: domainAndGlossary,
            previousContext: previousContext,
            surroundingParagraph: surroundingParagraph
        )
        return (system, user)
    }

    // MARK: - 2B. Batch Prefetch Prompt (3-4 sentences in ONE single LLM call for 0ms stepping!)

    static func batchSentenceChunksPrompt(
        sentences: [String],
        paperTitle: String?,
        domainAndGlossary: String?,
        surroundingParagraph: String?
    ) -> (system: String, user: String) {
        let system = """
        你是英文学术论文的“批量中英意群色彩对齐器”。你会一次性收到多条连续的英文论文句子，请为每一条生成独立的意群对齐结果。

        严格规则：
        1. 对每条句子（按 `index` 0, 1, 2... 对应）：
           - `enChunks` 按**英文原文顺序**连续切分 2～6 块，保留原文拼写和标点，`id` 从 1 开始，`role` 为 "core"|"modifier"|"clause"|"connector"。
           - `zhOrder` 按**100% 自然流畅的中文语序**重排（后置定语、介词短语、状语按中文习惯提前），通过 `id` 对应英文块，严格遵循术语表；行内数学变量用紧凑 `$...$` 包裹（如 `$r$`、`$R_q$`、`$K_{\\min}$`），不拆成 `K min`，标点紧贴前文不留空格。
           - `pronounNote`：有易错代词时用 ≤25 字点明指代，否则 null。
        2. 只输出合法 JSON 对象，禁止任何解释文字：
        {"results":[{"index":0,"enChunks":[{"id":1,"text":"...","role":"core"}],"zhOrder":[{"id":1,"text":"..."}],"pronounNote":null}]}
        """

        var sections: [String] = []
        if let title = paperTitle, !title.isEmpty {
            sections.append("【当前论文】\n\(title)")
        }
        if let glossary = domainAndGlossary?.trimmingCharacters(in: .whitespacesAndNewlines), !glossary.isEmpty {
            sections.append("【本文领域与术语表】\n\(glossary)")
        }
        if let para = surroundingParagraph?.trimmingCharacters(in: .whitespacesAndNewlines), !para.isEmpty {
            sections.append("【所在页面/段落语境】\n\(String(para.prefix(1500)))")
        }

        let list = sentences.enumerated().map { idx, s in
            "[\(idx)] \(s)"
        }.joined(separator: "\n")
        sections.append("【待对齐句子列表】\n\(list)")

        return (system, sections.joined(separator: "\n\n"))
    }

    // MARK: - 3. On-Demand Surgical Q&A + Concise Zotero Annotation Draft

    static func onDemandQuestionPrompt(
        selectedText: String,
        focusedChunkEn: String?,
        question: String,
        paperTitle: String?,
        domainAndGlossary: String?,
        surroundingParagraph: String?,
        translation: String? = nil,
        history: [(question: String, answer: String)] = []
    ) -> (system: String, user: String) {
        let system = """
        你是英文学术论文的精读问答助手。用户正在阅读论文中的【当前句子】，对其中的词义、表达、语法、背后含义或上下文逻辑提出了具体疑问。
        你需要同时给出两部分输出：
        1. `answer`（正常解答）：站在帮助用户彻底理解的角度，清晰、自然地解答疑问。可以结合本文术语表与上下文，必要时举简明恰当的例子或拆解逻辑帮助理解；分段清晰，不写寒暄，不在结尾反问用户，也不擅自总结整篇论文。
        2. `annotation`（快速添加到 Zotero 的精简注释建议）：面向日后回看论文时一眼唤醒记忆。
           - `anchorText`：必须从【当前句子】中**逐字原样截取**最恰当的英文词组、短语或核心分句（严格保持原句拼写与大小写，不要改写），以便高亮锚定到 PDF 原文上。若用户问某个词/表达，优先只截取该词组/短语；若问整句逻辑或含义，截取最关键分句或整句。
           - `note`：极度凝练的中文回看注释（建议 15～65 字），只保留核心释义、逻辑要点或结论，**去掉举例、铺垫和过渡语**。
           - `category`：必须严格从以下 5 个语义类别中选择最贴切的一个：
             - `"vocab"`：生词、熟词生义、固定搭配、学术词组表达；
             - `"syntax"`：长难句语法结构拆解、代词指代、上下文衔接逻辑；
             - `"concept"`：论文专有术语定义、核心机制、算法或创新方法；
             - `"insight"`：重要结论、设计直觉、值得复用的核心观点；
             - `"caveat"`：论文局限、前提假设、边界条件、易混概念辨析或存疑点。
           - `tags`：1～2 个简短中文标签数组（不含 `#` 号），首标签对应类别（`词义表达`/`句式逻辑`/`核心方法`/`关键要点`/`局限疑点`），若为熟词生义可补充 `"熟词生义"`。
        3. 数学变量与符号规范：`answer` 中若涉及行内数学变量或符号，直接用紧凑 `$...$` 包裹（如 `$R_q$`、`$\\mathcal{B}_q$`），不要在 `$...$` 外面套反引号；`annotation.note` 将写入 Zotero 原生纯文本注释，请使用简洁纯文本或 Unicode 符号（如 `R_q`、`≤`），不要写 `$...$` 或 LaTeX 反斜杠。
        4. 只输出合法 JSON，禁止 Markdown 代码块之外的多余文字：
        {"answer":"详细的中文解答（可换行分段）","annotation":{"anchorText":"从原句逐字截取的词组或分句","note":"极简回看注释","category":"vocab","tags":["词义表达","熟词生义"]}}
        """

        var parts = [
            buildContextPayload(
                selectedText: selectedText,
                paperTitle: paperTitle,
                domainAndGlossary: domainAndGlossary,
                previousContext: nil,
                surroundingParagraph: surroundingParagraph
            )
        ]
        if let trans = translation?.trimmingCharacters(in: .whitespacesAndNewlines), !trans.isEmpty {
            parts.append("【当前句子参考译文】\n\(trans)")
        }
        if let chunk = focusedChunkEn, !chunk.isEmpty {
            parts.append("【用户点击聚焦的片段】\n\(chunk)")
        }
        if !history.isEmpty {
            let historyText = history.suffix(4).map { turn in
                "问：\(turn.question)\n答：\(turn.answer)"
            }.joined(separator: "\n---\n")
            parts.append("【本句此前的追问记录】\n\(historyText)")
        }
        parts.append("【用户的当前疑问】\n\(question)")
        return (system, parts.joined(separator: "\n\n"))
    }

    // MARK: - 3B. Batch Classify Unmanaged Manual Zotero Annotations

    static func classifyAnnotationsPrompt(
        items: [(key: String, text: String, comment: String)],
        paperTitle: String?,
        domainAndGlossary: String?
    ) -> (system: String, user: String) {
        let system = """
        你是英文学术论文注释归类器。用户之前在 Zotero 中手动添加了一批 PDF 文本注释（包含高亮/划线原文及可选批注），请把每条注释归类到最贴切的语义类别中，以便统一套用视觉样式模板与标签体系。

        5 个语义类别（`category` 必须严格取以下 5 个值之一）：
        - "vocab"：生词、熟词生义、固定搭配、单个词或短语的词义解释（常见于较短词组或包含中文释义的注释）
        - "syntax"：长难句结构、代词指代、句子间或上下文衔接逻辑
        - "concept"：论文专有术语定义、核心机制、模型架构、算法流程或创新方法
        - "insight"：重要发现、关键结论、实验结果、设计直觉或核心观点
        - "caveat"：局限性、前提假设、边界条件、易混辨析、反例或存疑点

        规则：
        1. 对输入列表中的每一条 `key` 都必须返回对应条目，不要遗漏。
        2. `tags` 返回 1～2 个精简中文标签（不含 `#` 号），优先使用对应类别标签（`词义表达`/`句式逻辑`/`核心方法`/`关键要点`/`局限疑点`），若明显是熟词生义可补充 `"熟词生义"`。
        3. 只输出合法 JSON，禁止任何多余解释：
        {"results":[{"key":"ABC12345","category":"concept","tags":["核心方法"]}]}
        """

        var sections: [String] = []
        if let title = paperTitle, !title.isEmpty {
            sections.append("【当前论文】\n\(title)")
        }
        if let glossary = domainAndGlossary?.trimmingCharacters(in: .whitespacesAndNewlines), !glossary.isEmpty {
            sections.append("【本文领域与术语表】\n\(glossary)")
        }
        let formattedItems = items.map { item -> String in
            let cleanText = String(item.text.prefix(240)).replacingOccurrences(of: "\n", with: " ")
            let cleanComment = String(item.comment.prefix(220)).replacingOccurrences(of: "\n", with: " ")
            if cleanComment.isEmpty {
                return "- key=\(item.key) | 原文: \(cleanText)"
            } else {
                return "- key=\(item.key) | 原文: \(cleanText) | 批注: \(cleanComment)"
            }
        }.joined(separator: "\n")
        sections.append("【待归类注释列表】\n\(formattedItems)")

        return (system, sections.joined(separator: "\n\n"))
    }

    static func parseAnnotationClassifications(from raw: String) -> [ClassifiedAnnotationItem] {
        let validCategories: Set<String> = ["vocab", "syntax", "concept", "insight", "caveat"]
        guard let data = extractJSONObjectData(from: raw),
              let decoded = try? JSONDecoder().decode(ClassifiedAnnotationsResponse.self, from: data)
        else { return [] }
        return decoded.results.map { item in
            let cat = validCategories.contains(item.category) ? item.category : "insight"
            return ClassifiedAnnotationItem(key: item.key, category: cat, tags: item.tags)
        }
    }

    // MARK: - Helpers & Parsers

    private static func buildContextPayload(
        selectedText: String,
        paperTitle: String?,
        domainAndGlossary: String?,
        previousContext: String?,
        surroundingParagraph: String?
    ) -> String {
        var sections: [String] = []
        if let title = paperTitle, !title.isEmpty {
            sections.append("【当前论文】\n\(title)")
        }
        if let glossary = domainAndGlossary?.trimmingCharacters(in: .whitespacesAndNewlines), !glossary.isEmpty {
            sections.append("【本文领域与术语表】\n\(glossary)")
        }
        if let prev = previousContext?.trimmingCharacters(in: .whitespacesAndNewlines), !prev.isEmpty {
            sections.append("【上文衔接句】\n\(prev)")
        }
        if let para = surroundingParagraph?.trimmingCharacters(in: .whitespacesAndNewlines), !para.isEmpty {
            sections.append("【所在段落】\n\(para)")
        }
        sections.append("【当前句子】\n\(selectedText)")
        return sections.joined(separator: "\n\n")
    }

    static func extractJSONObjectData(from raw: String) -> Data? {
        let trimmed = raw.trimmingCharacters(in: .whitespacesAndNewlines)
        guard let start = trimmed.firstIndex(of: "{"),
              let end = trimmed.lastIndex(of: "}"),
              start < end
        else { return nil }
        return String(trimmed[start...end]).data(using: .utf8)
    }

    static func parseSentenceChunks(from raw: String, fallbackSentence: String) -> SentenceChunkResult {
        if let data = extractJSONObjectData(from: raw),
           let decoded = try? JSONDecoder().decode(SentenceChunkResult.self, from: data),
           !decoded.enChunks.isEmpty {
            let zh = decoded.zhOrder.isEmpty
                ? decoded.enChunks.map { ChineseOrderedChunk(id: $0.id, text: $0.text) }
                : decoded.zhOrder
            return SentenceChunkResult(enChunks: decoded.enChunks, zhOrder: zh, pronounNote: decoded.pronounNote)
        }
        let cleanFallback = raw.trimmingCharacters(in: .whitespacesAndNewlines)
        return SentenceChunkResult(
            enChunks: [EnglishChunk(id: 1, text: fallbackSentence, role: .core)],
            zhOrder: [ChineseOrderedChunk(id: 1, text: cleanFallback.isEmpty ? "（解析为空，请重试）" : cleanFallback)],
            pronounNote: nil
        )
    }

    static func parseBatchSentenceChunks(from raw: String, fallbackSentences: [String]) -> [Int: SentenceChunkResult] {
        var map: [Int: SentenceChunkResult] = [:]
        if let data = extractJSONObjectData(from: raw),
           let decoded = try? JSONDecoder().decode(BatchSentenceChunkResponse.self, from: data) {
            for item in decoded.results {
                guard item.index >= 0, item.index < fallbackSentences.count, !item.enChunks.isEmpty else { continue }
                let zh = item.zhOrder.isEmpty
                    ? item.enChunks.map { ChineseOrderedChunk(id: $0.id, text: $0.text) }
                    : item.zhOrder
                map[item.index] = SentenceChunkResult(
                    enChunks: item.enChunks,
                    zhOrder: zh,
                    pronounNote: item.pronounNote
                )
            }
        }
        return map
    }

    static func parseOnDemandAnswer(from raw: String, fallbackSentence: String = "") -> OnDemandAnswerResult {
        if let data = extractJSONObjectData(from: raw),
           let decoded = try? JSONDecoder().decode(OnDemandAnswerResult.self, from: data) {
            return decoded
        }
        let cleaned = raw.trimmingCharacters(in: .whitespacesAndNewlines)
        let fallbackNote = String(cleaned.prefix(80))
        return OnDemandAnswerResult(
            answer: cleaned,
            annotation: fallbackNote.isEmpty ? nil : AnnotationDraft(anchorText: fallbackSentence, note: fallbackNote)
        )
    }
}
