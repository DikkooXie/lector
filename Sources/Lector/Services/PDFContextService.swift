import Foundation
import PDFKit

enum PDFContextError: LocalizedError {
    case unreadablePDF
    case emptyTextLayer

    var errorDescription: String? {
        switch self {
        case .unreadablePDF:
            return "无法打开该 PDF 文件，请检查文件是否完整或受密码保护。"
        case .emptyTextLayer:
            return "未能从该 PDF 提取到文本（可能是纯扫描图片版 PDF）。"
        }
    }
}

final class PDFContextService: Sendable {
    func loadPDF(from url: URL) throws -> PaperDocument {
        let accessed = url.startAccessingSecurityScopedResource()
        defer {
            if accessed {
                url.stopAccessingSecurityScopedResource()
            }
        }

        guard let pdf = PDFDocument(url: url) else {
            throw PDFContextError.unreadablePDF
        }

        var paragraphs: [PaperParagraph] = []
        var openingChunks: [String] = []
        var nextId = 0

        for pageIndex in 0..<pdf.pageCount {
            guard let page = pdf.page(at: pageIndex), let pageText = page.string else { continue }
            if pageIndex < 2 {
                openingChunks.append(PDFTextCleaner.cleanSelection(pageText))
            }

            let extracted = PDFTextCleaner.splitIntoParagraphs(pageText)
            for pText in extracted {
                let norm = PDFTextCleaner.normalizeForMatching(pText)
                paragraphs.append(
                    PaperParagraph(
                        id: nextId,
                        pageNumber: pageIndex + 1,
                        text: pText,
                        normalizedTokens: norm.tokens,
                        normalizedCompact: norm.compact
                    )
                )
                nextId += 1
            }
        }

        guard !paragraphs.isEmpty else {
            throw PDFContextError.emptyTextLayer
        }

        let pdfMetaTitle = (pdf.documentAttributes?[PDFDocumentAttribute.titleAttribute] as? String)?
            .trimmingCharacters(in: .whitespacesAndNewlines)
        let title: String
        if let meta = pdfMetaTitle, meta.count >= 4, meta.lowercased() != "untitled" {
            title = meta
        } else {
            title = url.deletingPathExtension().lastPathComponent
        }

        let openingFull = openingChunks.joined(separator: "\n\n")
        let openingExcerpt = String(openingFull.prefix(3200))

        return PaperDocument(
            fileURL: url,
            title: title,
            pageCount: pdf.pageCount,
            paragraphs: paragraphs,
            openingExcerpt: openingExcerpt,
            domainAndGlossary: ""
        )
    }

    /// Locates the paragraph containing the selected text and extracts the preceding sentences for pronoun/context resolution.
    func findContext(for selectedText: String, in paper: PaperDocument) -> ContextMatchResult? {
        let query = PDFTextCleaner.normalizeForMatching(selectedText)
        guard !query.compact.isEmpty else { return nil }

        // Pass 1: Fast direct substring check on normalized compact string
        if query.compact.count >= 12 {
            for (index, para) in paper.paragraphs.enumerated() {
                if para.normalizedCompact.contains(query.compact) {
                    let prev = index > 0 ? PDFTextCleaner.tailSentences(from: paper.paragraphs[index - 1].text, count: 2) : ""
                    return ContextMatchResult(
                        matchedParagraph: para.text,
                        previousContext: prev,
                        pageNumber: para.pageNumber,
                        confidence: 1.0
                    )
                }
            }
        }

        // Pass 2: Token overlap scoring (resilient to ligature/hyphen/PDF extraction differences)
        guard !query.tokens.isEmpty else { return nil }

        var bestIndex: Int?
        var bestScore: Double = 0

        for (index, para) in paper.paragraphs.enumerated() {
            let intersectionCount = query.tokens.intersection(para.normalizedTokens).count
            guard intersectionCount > 0 else { continue }

            let recall = Double(intersectionCount) / Double(query.tokens.count)
            // Small precision bonus so shorter exact paragraphs beat huge tables/appendices
            let precision = Double(intersectionCount) / Double(max(para.normalizedTokens.count, 1))
            let score = recall * 0.85 + min(precision, 1.0) * 0.15

            if score > bestScore {
                bestScore = score
                bestIndex = index
            }
        }

        guard let idx = bestIndex, bestScore >= 0.48 else {
            return nil
        }

        let matched = paper.paragraphs[idx]
        let prev = idx > 0 ? PDFTextCleaner.tailSentences(from: paper.paragraphs[idx - 1].text, count: 2) : ""
        return ContextMatchResult(
            matchedParagraph: matched.text,
            previousContext: prev,
            pageNumber: matched.pageNumber,
            confidence: bestScore
        )
    }

    /// Scans ~/Zotero/storage for recently modified/opened PDFs so users can attach their Zotero paper in 1 click.
    func scanRecentZoteroPDFs(limit: Int = 12) -> [ZoteroPDFCandidate] {
        let storageURL = FileManager.default.homeDirectoryForCurrentUser
            .appendingPathComponent("Zotero/storage", isDirectory: true)

        guard FileManager.default.fileExists(atPath: storageURL.path) else {
            return []
        }

        let fm = FileManager.default
        let keys: [URLResourceKey] = [.isDirectoryKey, .contentModificationDateKey, .contentAccessDateKey]
        guard let subdirs = try? fm.contentsOfDirectory(at: storageURL, includingPropertiesForKeys: keys, options: [.skipsHiddenFiles]) else {
            return []
        }

        var found: [ZoteroPDFCandidate] = []
        for dir in subdirs {
            guard (try? dir.resourceValues(forKeys: [.isDirectoryKey]).isDirectory) == true else { continue }
            guard let files = try? fm.contentsOfDirectory(at: dir, includingPropertiesForKeys: keys, options: [.skipsHiddenFiles]) else { continue }
            for file in files where file.pathExtension.lowercased() == "pdf" {
                let vals = try? file.resourceValues(forKeys: [.contentModificationDateKey, .contentAccessDateKey])
                let date = vals?.contentAccessDate ?? vals?.contentModificationDate ?? .distantPast
                found.append(
                    ZoteroPDFCandidate(
                        id: file.path,
                        url: file,
                        title: file.deletingPathExtension().lastPathComponent,
                        modifiedAt: date
                    )
                )
            }
        }

        return found
            .sorted { $0.modifiedAt > $1.modifiedAt }
            .prefix(limit)
            .map { $0 }
    }
}
