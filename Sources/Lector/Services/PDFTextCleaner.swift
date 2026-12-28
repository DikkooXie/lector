import Foundation

enum PDFTextCleaner {
    /// Cleans text copied from PDF viewers (Zotero / Chrome / Preview), fixing hyphenation and hard wraps.
    static func cleanSelection(_ raw: String) -> String {
        var text = normalizeLigaturesAndSymbols(raw)
        text = text.replacingOccurrences(of: "\r\n", with: "\n")
        text = text.replacingOccurrences(of: "\r", with: "\n")

        // Join hyphenated words broken across lines: "algo-\nrithm" -> "algorithm"
        if let regex = try? NSRegularExpression(pattern: #"([A-Za-z])-\s*\n\s*([a-z])"#) {
            let range = NSRange(text.startIndex..<text.endIndex, in: text)
            text = regex.stringByReplacingMatches(in: text, range: range, withTemplate: "$1$2")
        }

        // Preserve intentional paragraph breaks, collapse single line breaks to spaces
        let paragraphs = text
            .components(separatedBy: "\n\n")
            .map { chunk -> String in
                let merged = chunk
                    .components(separatedBy: .newlines)
                    .map { $0.trimmingCharacters(in: .whitespaces) }
                    .filter { !$0.isEmpty }
                    .joined(separator: " ")
                return collapseSpaces(merged)
            }
            .filter { !$0.isEmpty }

        return paragraphs.joined(separator: "\n\n").trimmingCharacters(in: .whitespacesAndNewlines)
    }

    static func normalizeLigaturesAndSymbols(_ input: String) -> String {
        var s = input
        let replacements: [(String, String)] = [
            ("\u{FB00}", "ff"),
            ("\u{FB01}", "fi"),
            ("\u{FB02}", "fl"),
            ("\u{FB03}", "ffi"),
            ("\u{FB04}", "ffl"),
            ("\u{00A0}", " "),
            ("\u{2018}", "'"),
            ("\u{2019}", "'"),
            ("\u{201C}", "\""),
            ("\u{201D}", "\""),
            ("\u{2010}", "-"),
            ("\u{2011}", "-")
        ]
        for (target, replacement) in replacements {
            s = s.replacingOccurrences(of: target, with: replacement)
        }
        return s
    }

    static func collapseSpaces(_ input: String) -> String {
        guard let regex = try? NSRegularExpression(pattern: #"[ \t]{2,}"#) else { return input }
        let range = NSRange(input.startIndex..<input.endIndex, in: input)
        return regex.stringByReplacingMatches(in: input, range: range, withTemplate: " ")
    }

    static func normalizeForMatching(_ input: String) -> (tokens: Set<String>, compact: String) {
        let cleaned = cleanSelection(input).lowercased()
        let allowed = cleaned.unicodeScalars.map { scalar -> Character in
            if CharacterSet.alphanumerics.contains(scalar) {
                return Character(scalar)
            }
            return " "
        }
        let normalizedString = String(allowed)
        let words = normalizedString
            .split(whereSeparator: { $0.isWhitespace })
            .map(String.init)
            .filter { $0.count >= 2 }

        let compact = words.joined()
        return (Set(words), compact)
    }

    static func splitIntoParagraphs(_ pageText: String) -> [String] {
        var text = normalizeLigaturesAndSymbols(pageText)
        text = text.replacingOccurrences(of: "\r\n", with: "\n")
        text = text.replacingOccurrences(of: "\r", with: "\n")

        let lines = text.components(separatedBy: "\n")
        var paragraphs: [String] = []
        var buffer: [String] = []

        func flush() {
            guard !buffer.isEmpty else { return }
            let joined = cleanSelection(buffer.joined(separator: "\n"))
            if joined.count >= 25 {
                paragraphs.append(joined)
            }
            buffer.removeAll()
        }

        for rawLine in lines {
            let trimmed = rawLine.trimmingCharacters(in: .whitespaces)
            if trimmed.isEmpty {
                flush()
                continue
            }

            // Heuristic: if previous line ends with sentence terminator and next starts uppercase & previous looks complete
            if let last = buffer.last,
               last.count < 58,
               (last.hasSuffix(".") || last.hasSuffix("?") || last.hasSuffix("!")),
               let firstChar = trimmed.first,
               firstChar.isUppercase {
                flush()
            }
            buffer.append(trimmed)
        }
        flush()

        return paragraphs
    }

    static func tailSentences(from text: String, count: Int = 2) -> String {
        let cleaned = cleanSelection(text)
        guard !cleaned.isEmpty else { return "" }

        var sentences: [String] = []
        cleaned.enumerateSubstrings(in: cleaned.startIndex..<cleaned.endIndex, options: .bySentences) { sub, _, _, _ in
            if let s = sub?.trimmingCharacters(in: .whitespacesAndNewlines), !s.isEmpty {
                sentences.append(s)
            }
        }
        if sentences.isEmpty {
            return String(cleaned.suffix(300))
        }
        return sentences.suffix(count).joined(separator: " ")
    }
}
