import Foundation

enum SyntaxRole: String, Codable, CaseIterable {
    case core = "core"           // 主干
    case modifier = "modifier"   // 修饰
    case clause = "clause"       // 从句
    case connector = "connector" // 逻辑连接
}

struct EnglishChunk: Codable, Identifiable, Equatable {
    let id: Int
    let text: String
    let role: SyntaxRole

    enum CodingKeys: String, CodingKey {
        case id, text, role
    }

    init(id: Int, text: String, role: SyntaxRole) {
        self.id = id
        self.text = text
        self.role = role
    }

    init(from decoder: Decoder) throws {
        let c = try decoder.container(keyedBy: CodingKeys.self)
        self.id = (try? c.decode(Int.self, forKey: .id)) ?? 1
        self.text = (try? c.decode(String.self, forKey: .text)) ?? ""
        let rawRole = (try? c.decode(String.self, forKey: .role))?.lowercased() ?? "modifier"
        self.role = SyntaxRole(rawValue: rawRole) ?? .modifier
    }
}

struct ChineseOrderedChunk: Codable, Identifiable, Equatable {
    let id: Int
    let text: String
}

struct SentenceChunkResult: Codable {
    let enChunks: [EnglishChunk]
    let zhOrder: [ChineseOrderedChunk]
    let pronounNote: String?
}

struct BatchSentenceChunkItem: Codable {
    let index: Int
    let enChunks: [EnglishChunk]
    let zhOrder: [ChineseOrderedChunk]
    let pronounNote: String?
}

struct BatchSentenceChunkResponse: Codable {
    let results: [BatchSentenceChunkItem]
}

struct AnnotationDraft: Codable, Equatable {
    let anchorText: String
    let note: String
    let category: String?
    let tags: [String]?

    init(anchorText: String, note: String, category: String? = nil, tags: [String]? = nil) {
        self.anchorText = anchorText
        self.note = note
        self.category = category
        self.tags = tags
    }
}

struct ClassifiedAnnotationItem: Codable, Equatable {
    let key: String
    let category: String
    let tags: [String]?
}

struct ClassifiedAnnotationsResponse: Codable {
    let results: [ClassifiedAnnotationItem]
}

struct OnDemandAnswerResult: Codable {
    let answer: String
    let annotation: AnnotationDraft?

    init(answer: String, annotation: AnnotationDraft? = nil) {
        self.answer = answer
        self.annotation = annotation
    }
}
