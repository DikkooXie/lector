import Foundation

struct PaperParagraph: Identifiable, Hashable {
    let id: Int
    let pageNumber: Int
    let text: String
    let normalizedTokens: Set<String>
    let normalizedCompact: String
}

struct PaperDocument: Identifiable {
    let id = UUID()
    let fileURL: URL
    let title: String
    let pageCount: Int
    let paragraphs: [PaperParagraph]
    let openingExcerpt: String
    var domainAndGlossary: String
    var isGeneratingGlossary: Bool = false

    var displayFileName: String {
        fileURL.deletingPathExtension().lastPathComponent
    }
}

struct ContextMatchResult {
    let matchedParagraph: String
    let previousContext: String
    let pageNumber: Int
    let confidence: Double
}

struct ZoteroPDFCandidate: Identifiable, Hashable {
    let id: String
    let url: URL
    let title: String
    let modifiedAt: Date
}
