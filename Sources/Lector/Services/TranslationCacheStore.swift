import Foundation
import SQLite3

private let SQLITE_TRANSIENT_CACHE = unsafeBitCast(-1, to: sqlite3_destructor_type.self)

/// Persistent SQLite cache for sentence color-chunk alignments and paper glossaries.
/// Eliminates redundant LLM calls across Zotero restarts while supporting manual forceRefresh.
final class TranslationCacheStore {
    static let shared = TranslationCacheStore()

    private var db: OpaquePointer?
    private let queue = DispatchQueue(label: "com.dikkoo.lector.cachestore")
    private let dbURL: URL
    let feedbackFileURL: URL

    private init() {
        let supportDir = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask).first!
            .appendingPathComponent("Lector", isDirectory: true)
        try? FileManager.default.createDirectory(at: supportDir, withIntermediateDirectories: true)
        self.dbURL = supportDir.appendingPathComponent("lector.db")
        self.feedbackFileURL = supportDir.appendingPathComponent("segmentation-feedback.jsonl")
        sqlite3_open(dbURL.path, &db)
        createTablesIfNeeded()
    }

    deinit {
        if let db {
            sqlite3_close(db)
        }
    }

    private func createTablesIfNeeded() {
        let sql = """
        CREATE TABLE IF NOT EXISTS sentence_cache (
            cache_key TEXT PRIMARY KEY,
            sentence TEXT NOT NULL,
            pdf_path TEXT NOT NULL,
            en_chunks_json TEXT NOT NULL,
            zh_order_json TEXT NOT NULL,
            pronoun_note TEXT,
            updated_at REAL NOT NULL
        );
        CREATE TABLE IF NOT EXISTS paper_glossary_cache (
            pdf_path TEXT PRIMARY KEY,
            title TEXT NOT NULL,
            glossary TEXT NOT NULL,
            updated_at REAL NOT NULL
        );
        CREATE TABLE IF NOT EXISTS paper_reading_progress (
            pdf_path TEXT PRIMARY KEY,
            page_number INTEGER NOT NULL,
            sentence_idx INTEGER NOT NULL,
            sentence_text TEXT NOT NULL,
            updated_at REAL NOT NULL
        );
        CREATE TABLE IF NOT EXISTS sentence_fixes (
            id TEXT PRIMARY KEY,
            pdf_path TEXT NOT NULL,
            page_number INTEGER NOT NULL,
            fix_type TEXT NOT NULL,
            original_text TEXT NOT NULL,
            corrected_text TEXT NOT NULL,
            raw_start INTEGER NOT NULL,
            raw_end INTEGER NOT NULL,
            created_at REAL NOT NULL
        );
        CREATE INDEX IF NOT EXISTS idx_sentence_fixes_page ON sentence_fixes(pdf_path, page_number);
        CREATE TABLE IF NOT EXISTS sentence_qa_history (
            id TEXT PRIMARY KEY,
            pdf_path TEXT NOT NULL,
            page_number INTEGER NOT NULL,
            sentence_idx INTEGER NOT NULL,
            sentence_text TEXT NOT NULL,
            question TEXT NOT NULL,
            answer TEXT NOT NULL,
            annotation_anchor TEXT,
            annotation_note TEXT,
            annotation_category TEXT,
            annotation_tags_json TEXT,
            saved_annotation_key TEXT,
            created_at REAL NOT NULL
        );
        CREATE INDEX IF NOT EXISTS idx_sentence_qa_pdf ON sentence_qa_history(pdf_path, created_at);
        CREATE TABLE IF NOT EXISTS annotation_index (
            annotation_key TEXT PRIMARY KEY,
            pdf_path TEXT NOT NULL,
            category TEXT NOT NULL,
            tags_json TEXT NOT NULL,
            source TEXT NOT NULL,
            updated_at REAL NOT NULL
        );
        CREATE INDEX IF NOT EXISTS idx_annotation_index_pdf ON annotation_index(pdf_path);
        """
        queue.sync {
            _ = sqlite3_exec(db, sql, nil, nil, nil)
            // Safe schema migration for existing installations
            _ = sqlite3_exec(db, "ALTER TABLE sentence_qa_history ADD COLUMN annotation_category TEXT;", nil, nil, nil)
            _ = sqlite3_exec(db, "ALTER TABLE sentence_qa_history ADD COLUMN annotation_tags_json TEXT;", nil, nil, nil)
        }
    }

    private func makeKey(pdfPath: String?, sentence: String) -> String {
        let normSentence = PDFTextCleaner.cleanSelection(sentence)
        let scope = (pdfPath ?? "").trimmingCharacters(in: .whitespacesAndNewlines)
        return "v2::\(scope)::\(normSentence)"
    }

    // MARK: - Sentence Cache

    func getSentence(pdfPath: String?, sentence: String) -> SentenceChunkResult? {
        let key = makeKey(pdfPath: pdfPath, sentence: sentence)
        return queue.sync {
            let sql = "SELECT en_chunks_json, zh_order_json, pronoun_note FROM sentence_cache WHERE cache_key = ? LIMIT 1;"
            var stmt: OpaquePointer?
            guard sqlite3_prepare_v2(db, sql, -1, &stmt, nil) == SQLITE_OK else { return nil }
            defer { sqlite3_finalize(stmt) }

            sqlite3_bind_text(stmt, 1, key, -1, SQLITE_TRANSIENT_CACHE)
            guard sqlite3_step(stmt) == SQLITE_ROW else { return nil }

            guard let enPtr = sqlite3_column_text(stmt, 0),
                  let zhPtr = sqlite3_column_text(stmt, 1)
            else { return nil }

            let enJSON = String(cString: enPtr)
            let zhJSON = String(cString: zhPtr)
            let note: String? = sqlite3_column_text(stmt, 2).map { String(cString: $0) }

            guard let enData = enJSON.data(using: .utf8),
                  let zhData = zhJSON.data(using: .utf8),
                  let enChunks = try? JSONDecoder().decode([EnglishChunk].self, from: enData),
                  let zhOrder = try? JSONDecoder().decode([ChineseOrderedChunk].self, from: zhData),
                  !enChunks.isEmpty
            else { return nil }

            return SentenceChunkResult(enChunks: enChunks, zhOrder: zhOrder, pronounNote: note)
        }
    }

    func saveSentence(pdfPath: String?, sentence: String, result: SentenceChunkResult) {
        let key = makeKey(pdfPath: pdfPath, sentence: sentence)
        let scope = (pdfPath ?? "").trimmingCharacters(in: .whitespacesAndNewlines)
        guard let enData = try? JSONEncoder().encode(result.enChunks),
              let zhData = try? JSONEncoder().encode(result.zhOrder),
              let enJSON = String(data: enData, encoding: .utf8),
              let zhJSON = String(data: zhData, encoding: .utf8)
        else { return }

        let now = Date().timeIntervalSince1970
        queue.sync {
            let sql = """
            INSERT INTO sentence_cache (cache_key, sentence, pdf_path, en_chunks_json, zh_order_json, pronoun_note, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(cache_key) DO UPDATE SET
                en_chunks_json = excluded.en_chunks_json,
                zh_order_json = excluded.zh_order_json,
                pronoun_note = excluded.pronoun_note,
                updated_at = excluded.updated_at;
            """
            var stmt: OpaquePointer?
            guard sqlite3_prepare_v2(db, sql, -1, &stmt, nil) == SQLITE_OK else { return }
            defer { sqlite3_finalize(stmt) }

            sqlite3_bind_text(stmt, 1, key, -1, SQLITE_TRANSIENT_CACHE)
            sqlite3_bind_text(stmt, 2, sentence, -1, SQLITE_TRANSIENT_CACHE)
            sqlite3_bind_text(stmt, 3, scope, -1, SQLITE_TRANSIENT_CACHE)
            sqlite3_bind_text(stmt, 4, enJSON, -1, SQLITE_TRANSIENT_CACHE)
            sqlite3_bind_text(stmt, 5, zhJSON, -1, SQLITE_TRANSIENT_CACHE)
            if let note = result.pronounNote, !note.isEmpty {
                sqlite3_bind_text(stmt, 6, note, -1, SQLITE_TRANSIENT_CACHE)
            } else {
                sqlite3_bind_null(stmt, 6)
            }
            sqlite3_bind_double(stmt, 7, now)
            _ = sqlite3_step(stmt)
        }
    }

    // MARK: - Paper Glossary Cache

    func getGlossary(pdfPath: String) -> String? {
        queue.sync {
            let sql = "SELECT glossary FROM paper_glossary_cache WHERE pdf_path = ? LIMIT 1;"
            var stmt: OpaquePointer?
            guard sqlite3_prepare_v2(db, sql, -1, &stmt, nil) == SQLITE_OK else { return nil }
            defer { sqlite3_finalize(stmt) }

            sqlite3_bind_text(stmt, 1, pdfPath, -1, SQLITE_TRANSIENT_CACHE)
            guard sqlite3_step(stmt) == SQLITE_ROW, let ptr = sqlite3_column_text(stmt, 0) else { return nil }
            let val = String(cString: ptr)
            return val.isEmpty ? nil : val
        }
    }

    func saveGlossary(pdfPath: String, title: String, glossary: String) {
        let now = Date().timeIntervalSince1970
        queue.sync {
            let sql = """
            INSERT INTO paper_glossary_cache (pdf_path, title, glossary, updated_at)
            VALUES (?, ?, ?, ?)
            ON CONFLICT(pdf_path) DO UPDATE SET
                title = excluded.title,
                glossary = excluded.glossary,
                updated_at = excluded.updated_at;
            """
            var stmt: OpaquePointer?
            guard sqlite3_prepare_v2(db, sql, -1, &stmt, nil) == SQLITE_OK else { return }
            defer { sqlite3_finalize(stmt) }

            sqlite3_bind_text(stmt, 1, pdfPath, -1, SQLITE_TRANSIENT_CACHE)
            sqlite3_bind_text(stmt, 2, title, -1, SQLITE_TRANSIENT_CACHE)
            sqlite3_bind_text(stmt, 3, glossary, -1, SQLITE_TRANSIENT_CACHE)
            sqlite3_bind_double(stmt, 4, now)
            _ = sqlite3_step(stmt)
        }
    }

    // MARK: - Per-Paper Reading Progress

    struct ReadingProgress {
        let pageNumber: Int
        let sentenceIdx: Int
        let sentenceText: String
    }

    func getProgress(pdfPath: String) -> ReadingProgress? {
        guard !pdfPath.isEmpty else { return nil }
        return queue.sync {
            let sql = "SELECT page_number, sentence_idx, sentence_text FROM paper_reading_progress WHERE pdf_path = ? LIMIT 1;"
            var stmt: OpaquePointer?
            guard sqlite3_prepare_v2(db, sql, -1, &stmt, nil) == SQLITE_OK else { return nil }
            defer { sqlite3_finalize(stmt) }

            sqlite3_bind_text(stmt, 1, pdfPath, -1, SQLITE_TRANSIENT_CACHE)
            guard sqlite3_step(stmt) == SQLITE_ROW, let ptr = sqlite3_column_text(stmt, 2) else { return nil }
            return ReadingProgress(
                pageNumber: Int(sqlite3_column_int(stmt, 0)),
                sentenceIdx: Int(sqlite3_column_int(stmt, 1)),
                sentenceText: String(cString: ptr)
            )
        }
    }

    func saveProgress(pdfPath: String, pageNumber: Int, sentenceIdx: Int, sentenceText: String) {
        guard !pdfPath.isEmpty, !sentenceText.isEmpty else { return }
        let now = Date().timeIntervalSince1970
        queue.sync {
            let sql = """
            INSERT INTO paper_reading_progress (pdf_path, page_number, sentence_idx, sentence_text, updated_at)
            VALUES (?, ?, ?, ?, ?)
            ON CONFLICT(pdf_path) DO UPDATE SET
                page_number = excluded.page_number,
                sentence_idx = excluded.sentence_idx,
                sentence_text = excluded.sentence_text,
                updated_at = excluded.updated_at;
            """
            var stmt: OpaquePointer?
            guard sqlite3_prepare_v2(db, sql, -1, &stmt, nil) == SQLITE_OK else { return }
            defer { sqlite3_finalize(stmt) }

            sqlite3_bind_text(stmt, 1, pdfPath, -1, SQLITE_TRANSIENT_CACHE)
            sqlite3_bind_int(stmt, 2, Int32(pageNumber))
            sqlite3_bind_int(stmt, 3, Int32(sentenceIdx))
            sqlite3_bind_text(stmt, 4, sentenceText, -1, SQLITE_TRANSIENT_CACHE)
            sqlite3_bind_double(stmt, 5, now)
            _ = sqlite3_step(stmt)
        }
    }

    // MARK: - Sentence Segmentation Manual Fixes & Feedback Collection

    struct SentenceFixRecord {
        let id: String
        let pdfPath: String
        let pageNumber: Int
        let fixType: String
        let originalText: String
        let correctedText: String
        let rawStart: Int
        let rawEnd: Int
    }

    func getSentenceFixes(pdfPath: String, pageNumber: Int? = nil) -> [SentenceFixRecord] {
        guard !pdfPath.isEmpty else { return [] }
        return queue.sync {
            let sql: String
            if pageNumber != nil {
                sql = """
                SELECT id, pdf_path, page_number, fix_type, original_text, corrected_text, raw_start, raw_end
                FROM sentence_fixes
                WHERE pdf_path = ? AND page_number = ?
                ORDER BY created_at ASC;
                """
            } else {
                sql = """
                SELECT id, pdf_path, page_number, fix_type, original_text, corrected_text, raw_start, raw_end
                FROM sentence_fixes
                WHERE pdf_path = ?
                ORDER BY page_number ASC, created_at ASC;
                """
            }
            var stmt: OpaquePointer?
            guard sqlite3_prepare_v2(db, sql, -1, &stmt, nil) == SQLITE_OK else { return [] }
            defer { sqlite3_finalize(stmt) }

            sqlite3_bind_text(stmt, 1, pdfPath, -1, SQLITE_TRANSIENT_CACHE)
            if let pageNumber {
                sqlite3_bind_int(stmt, 2, Int32(pageNumber))
            }

            var records: [SentenceFixRecord] = []
            while sqlite3_step(stmt) == SQLITE_ROW {
                guard let idPtr = sqlite3_column_text(stmt, 0),
                      let pdfPtr = sqlite3_column_text(stmt, 1),
                      let typePtr = sqlite3_column_text(stmt, 3),
                      let origPtr = sqlite3_column_text(stmt, 4),
                      let corrPtr = sqlite3_column_text(stmt, 5)
                else { continue }

                records.append(SentenceFixRecord(
                    id: String(cString: idPtr),
                    pdfPath: String(cString: pdfPtr),
                    pageNumber: Int(sqlite3_column_int(stmt, 2)),
                    fixType: String(cString: typePtr),
                    originalText: String(cString: origPtr),
                    correctedText: String(cString: corrPtr),
                    rawStart: Int(sqlite3_column_int(stmt, 6)),
                    rawEnd: Int(sqlite3_column_int(stmt, 7))
                ))
            }
            return records
        }
    }

    @discardableResult
    func saveSentenceFix(
        pdfPath: String,
        pageNumber: Int,
        fixType: String,
        originalText: String,
        correctedText: String,
        rawStart: Int,
        rawEnd: Int
    ) -> String {
        let id = UUID().uuidString
        guard !pdfPath.isEmpty, !correctedText.isEmpty else { return id }
        let now = Date().timeIntervalSince1970
        queue.sync {
            // Remove older overlapping manual fixes on the same page so re-fixing the same spot stays clean
            let delSql = """
            DELETE FROM sentence_fixes
            WHERE pdf_path = ? AND page_number = ? AND raw_start < ? AND raw_end > ?;
            """
            var delStmt: OpaquePointer?
            if sqlite3_prepare_v2(db, delSql, -1, &delStmt, nil) == SQLITE_OK {
                sqlite3_bind_text(delStmt, 1, pdfPath, -1, SQLITE_TRANSIENT_CACHE)
                sqlite3_bind_int(delStmt, 2, Int32(pageNumber))
                sqlite3_bind_int(delStmt, 3, Int32(rawEnd))
                sqlite3_bind_int(delStmt, 4, Int32(rawStart))
                _ = sqlite3_step(delStmt)
                sqlite3_finalize(delStmt)
            }

            let sql = """
            INSERT INTO sentence_fixes (id, pdf_path, page_number, fix_type, original_text, corrected_text, raw_start, raw_end, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?);
            """
            var stmt: OpaquePointer?
            guard sqlite3_prepare_v2(db, sql, -1, &stmt, nil) == SQLITE_OK else { return }
            defer { sqlite3_finalize(stmt) }

            sqlite3_bind_text(stmt, 1, id, -1, SQLITE_TRANSIENT_CACHE)
            sqlite3_bind_text(stmt, 2, pdfPath, -1, SQLITE_TRANSIENT_CACHE)
            sqlite3_bind_int(stmt, 3, Int32(pageNumber))
            sqlite3_bind_text(stmt, 4, fixType, -1, SQLITE_TRANSIENT_CACHE)
            sqlite3_bind_text(stmt, 5, originalText, -1, SQLITE_TRANSIENT_CACHE)
            sqlite3_bind_text(stmt, 6, correctedText, -1, SQLITE_TRANSIENT_CACHE)
            sqlite3_bind_int(stmt, 7, Int32(rawStart))
            sqlite3_bind_int(stmt, 8, Int32(rawEnd))
            sqlite3_bind_double(stmt, 9, now)
            _ = sqlite3_step(stmt)
        }
        return id
    }

    func appendSegmentationFeedback(_ payload: [String: Any]) {
        queue.sync {
            guard JSONSerialization.isValidJSONObject(payload),
                  let data = try? JSONSerialization.data(withJSONObject: payload, options: []),
                  var line = String(data: data, encoding: .utf8)
            else { return }
            line.append("\n")
            guard let lineData = line.data(using: .utf8) else { return }

            if FileManager.default.fileExists(atPath: feedbackFileURL.path) {
                if let handle = try? FileHandle(forWritingTo: feedbackFileURL) {
                    _ = try? handle.seekToEnd()
                    try? handle.write(contentsOf: lineData)
                    try? handle.close()
                }
            } else {
                try? lineData.write(to: feedbackFileURL, options: .atomic)
            }
        }
    }

    func segmentationFeedbackSummary() -> (count: Int, path: String) {
        return queue.sync {
            let path = feedbackFileURL.path
            guard let content = try? String(contentsOf: feedbackFileURL, encoding: .utf8) else {
                return (0, path)
            }
            let count = content.split(separator: "\n").filter { !$0.trimmingCharacters(in: .whitespaces).isEmpty }.count
            return (count, path)
        }
    }

    // MARK: - Persistent Per-Sentence Q&A History

    struct QAHistoryRecord {
        let id: String
        let pdfPath: String
        let pageNumber: Int
        let sentenceIdx: Int
        let sentenceText: String
        let question: String
        let answer: String
        let annotationAnchor: String?
        let annotationNote: String?
        let annotationCategory: String?
        let annotationTags: [String]
        let savedAnnotationKey: String?
        let createdAt: Double
    }

    func getQAHistory(pdfPath: String) -> [QAHistoryRecord] {
        guard !pdfPath.isEmpty else { return [] }
        return queue.sync {
            let sql = """
            SELECT id, pdf_path, page_number, sentence_idx, sentence_text, question, answer,
                   annotation_anchor, annotation_note, annotation_category, annotation_tags_json,
                   saved_annotation_key, created_at
            FROM sentence_qa_history
            WHERE pdf_path = ?
            ORDER BY created_at ASC;
            """
            var stmt: OpaquePointer?
            guard sqlite3_prepare_v2(db, sql, -1, &stmt, nil) == SQLITE_OK else { return [] }
            defer { sqlite3_finalize(stmt) }

            sqlite3_bind_text(stmt, 1, pdfPath, -1, SQLITE_TRANSIENT_CACHE)

            var items: [QAHistoryRecord] = []
            while sqlite3_step(stmt) == SQLITE_ROW {
                guard let idPtr = sqlite3_column_text(stmt, 0),
                      let pdfPtr = sqlite3_column_text(stmt, 1),
                      let sentPtr = sqlite3_column_text(stmt, 4),
                      let qPtr = sqlite3_column_text(stmt, 5),
                      let aPtr = sqlite3_column_text(stmt, 6)
                else { continue }

                let anchor = sqlite3_column_text(stmt, 7).map { String(cString: $0) }
                let note = sqlite3_column_text(stmt, 8).map { String(cString: $0) }
                let category = sqlite3_column_text(stmt, 9).map { String(cString: $0) }
                var tags: [String] = []
                if let tagsPtr = sqlite3_column_text(stmt, 10),
                   let tagsData = String(cString: tagsPtr).data(using: .utf8),
                   let parsed = try? JSONDecoder().decode([String].self, from: tagsData) {
                    tags = parsed
                }
                let savedKey = sqlite3_column_text(stmt, 11).map { String(cString: $0) }

                items.append(QAHistoryRecord(
                    id: String(cString: idPtr),
                    pdfPath: String(cString: pdfPtr),
                    pageNumber: Int(sqlite3_column_int(stmt, 2)),
                    sentenceIdx: Int(sqlite3_column_int(stmt, 3)),
                    sentenceText: String(cString: sentPtr),
                    question: String(cString: qPtr),
                    answer: String(cString: aPtr),
                    annotationAnchor: anchor,
                    annotationNote: note,
                    annotationCategory: category,
                    annotationTags: tags,
                    savedAnnotationKey: savedKey,
                    createdAt: sqlite3_column_double(stmt, 12)
                ))
            }
            return items
        }
    }

    @discardableResult
    func saveQATurn(
        pdfPath: String,
        pageNumber: Int,
        sentenceIdx: Int,
        sentenceText: String,
        question: String,
        answer: String,
        annotationAnchor: String?,
        annotationNote: String?,
        annotationCategory: String? = nil,
        annotationTags: [String]? = nil
    ) -> String {
        let id = UUID().uuidString
        guard !pdfPath.isEmpty, !sentenceText.isEmpty, !question.isEmpty else { return id }
        let now = Date().timeIntervalSince1970
        let tagsJSON: String? = annotationTags.flatMap { list in
            guard !list.isEmpty, let d = try? JSONEncoder().encode(list) else { return nil }
            return String(data: d, encoding: .utf8)
        }
        queue.sync {
            let sql = """
            INSERT INTO sentence_qa_history
                (id, pdf_path, page_number, sentence_idx, sentence_text, question, answer,
                 annotation_anchor, annotation_note, annotation_category, annotation_tags_json,
                 saved_annotation_key, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?);
            """
            var stmt: OpaquePointer?
            guard sqlite3_prepare_v2(db, sql, -1, &stmt, nil) == SQLITE_OK else { return }
            defer { sqlite3_finalize(stmt) }

            sqlite3_bind_text(stmt, 1, id, -1, SQLITE_TRANSIENT_CACHE)
            sqlite3_bind_text(stmt, 2, pdfPath, -1, SQLITE_TRANSIENT_CACHE)
            sqlite3_bind_int(stmt, 3, Int32(pageNumber))
            sqlite3_bind_int(stmt, 4, Int32(sentenceIdx))
            sqlite3_bind_text(stmt, 5, sentenceText, -1, SQLITE_TRANSIENT_CACHE)
            sqlite3_bind_text(stmt, 6, question, -1, SQLITE_TRANSIENT_CACHE)
            sqlite3_bind_text(stmt, 7, answer, -1, SQLITE_TRANSIENT_CACHE)
            if let annotationAnchor, !annotationAnchor.isEmpty {
                sqlite3_bind_text(stmt, 8, annotationAnchor, -1, SQLITE_TRANSIENT_CACHE)
            } else {
                sqlite3_bind_null(stmt, 8)
            }
            if let annotationNote, !annotationNote.isEmpty {
                sqlite3_bind_text(stmt, 9, annotationNote, -1, SQLITE_TRANSIENT_CACHE)
            } else {
                sqlite3_bind_null(stmt, 9)
            }
            if let annotationCategory, !annotationCategory.isEmpty {
                sqlite3_bind_text(stmt, 10, annotationCategory, -1, SQLITE_TRANSIENT_CACHE)
            } else {
                sqlite3_bind_null(stmt, 10)
            }
            if let tagsJSON {
                sqlite3_bind_text(stmt, 11, tagsJSON, -1, SQLITE_TRANSIENT_CACHE)
            } else {
                sqlite3_bind_null(stmt, 11)
            }
            sqlite3_bind_double(stmt, 12, now)
            _ = sqlite3_step(stmt)
        }
        return id
    }

    func markQAAnnotationSaved(
        id: String,
        annotationKey: String,
        editedNote: String?,
        category: String? = nil,
        tags: [String]? = nil
    ) {
        guard !id.isEmpty else { return }
        let tagsJSON: String? = tags.flatMap { list in
            guard let d = try? JSONEncoder().encode(list) else { return nil }
            return String(data: d, encoding: .utf8)
        }
        queue.sync {
            let sql = """
            UPDATE sentence_qa_history
            SET saved_annotation_key = ?,
                annotation_note = COALESCE(?, annotation_note),
                annotation_category = COALESCE(?, annotation_category),
                annotation_tags_json = COALESCE(?, annotation_tags_json)
            WHERE id = ?;
            """
            var stmt: OpaquePointer?
            guard sqlite3_prepare_v2(db, sql, -1, &stmt, nil) == SQLITE_OK else { return }
            defer { sqlite3_finalize(stmt) }

            sqlite3_bind_text(stmt, 1, annotationKey, -1, SQLITE_TRANSIENT_CACHE)
            if let editedNote, !editedNote.isEmpty {
                sqlite3_bind_text(stmt, 2, editedNote, -1, SQLITE_TRANSIENT_CACHE)
            } else {
                sqlite3_bind_null(stmt, 2)
            }
            if let category, !category.isEmpty {
                sqlite3_bind_text(stmt, 3, category, -1, SQLITE_TRANSIENT_CACHE)
            } else {
                sqlite3_bind_null(stmt, 3)
            }
            if let tagsJSON {
                sqlite3_bind_text(stmt, 4, tagsJSON, -1, SQLITE_TRANSIENT_CACHE)
            } else {
                sqlite3_bind_null(stmt, 4)
            }
            sqlite3_bind_text(stmt, 5, id, -1, SQLITE_TRANSIENT_CACHE)
            _ = sqlite3_step(stmt)
        }
    }

    // MARK: - Semantic Annotation Index (Maps Zotero Annotation Keys -> Semantic Category)

    struct AnnotationIndexRecord {
        let key: String
        let pdfPath: String
        let category: String
        let tags: [String]
        let source: String
    }

    func getAnnotationIndex(pdfPath: String) -> [AnnotationIndexRecord] {
        guard !pdfPath.isEmpty else { return [] }
        return queue.sync {
            let sql = """
            SELECT annotation_key, pdf_path, category, tags_json, source
            FROM annotation_index
            WHERE pdf_path = ?;
            """
            var stmt: OpaquePointer?
            guard sqlite3_prepare_v2(db, sql, -1, &stmt, nil) == SQLITE_OK else { return [] }
            defer { sqlite3_finalize(stmt) }

            sqlite3_bind_text(stmt, 1, pdfPath, -1, SQLITE_TRANSIENT_CACHE)
            var out: [AnnotationIndexRecord] = []
            while sqlite3_step(stmt) == SQLITE_ROW {
                guard let keyPtr = sqlite3_column_text(stmt, 0),
                      let pdfPtr = sqlite3_column_text(stmt, 1),
                      let catPtr = sqlite3_column_text(stmt, 2),
                      let tagsPtr = sqlite3_column_text(stmt, 3),
                      let srcPtr = sqlite3_column_text(stmt, 4)
                else { continue }
                let tagsStr = String(cString: tagsPtr)
                let tags = (tagsStr.data(using: .utf8).flatMap { try? JSONDecoder().decode([String].self, from: $0) }) ?? []
                out.append(AnnotationIndexRecord(
                    key: String(cString: keyPtr),
                    pdfPath: String(cString: pdfPtr),
                    category: String(cString: catPtr),
                    tags: tags,
                    source: String(cString: srcPtr)
                ))
            }
            return out
        }
    }

    func upsertAnnotationIndex(records: [(key: String, pdfPath: String, category: String, tags: [String], source: String)]) {
        guard !records.isEmpty else { return }
        let now = Date().timeIntervalSince1970
        queue.sync {
            let sql = """
            INSERT INTO annotation_index (annotation_key, pdf_path, category, tags_json, source, updated_at)
            VALUES (?, ?, ?, ?, ?, ?)
            ON CONFLICT(annotation_key) DO UPDATE SET
                pdf_path = excluded.pdf_path,
                category = excluded.category,
                tags_json = excluded.tags_json,
                source = excluded.source,
                updated_at = excluded.updated_at;
            """
            for rec in records {
                guard !rec.key.isEmpty, !rec.pdfPath.isEmpty else { continue }
                let tagsJSON = (try? JSONEncoder().encode(rec.tags)).flatMap { String(data: $0, encoding: .utf8) } ?? "[]"
                var stmt: OpaquePointer?
                guard sqlite3_prepare_v2(db, sql, -1, &stmt, nil) == SQLITE_OK else { continue }
                sqlite3_bind_text(stmt, 1, rec.key, -1, SQLITE_TRANSIENT_CACHE)
                sqlite3_bind_text(stmt, 2, rec.pdfPath, -1, SQLITE_TRANSIENT_CACHE)
                sqlite3_bind_text(stmt, 3, rec.category, -1, SQLITE_TRANSIENT_CACHE)
                sqlite3_bind_text(stmt, 4, tagsJSON, -1, SQLITE_TRANSIENT_CACHE)
                sqlite3_bind_text(stmt, 5, rec.source, -1, SQLITE_TRANSIENT_CACHE)
                sqlite3_bind_double(stmt, 6, now)
                _ = sqlite3_step(stmt)
                sqlite3_finalize(stmt)
            }
        }
    }

    func clearQAHistory(pdfPath: String, sentenceText: String?) {
        guard !pdfPath.isEmpty else { return }
        queue.sync {
            let sql: String
            if let sentenceText, !sentenceText.isEmpty {
                sql = "DELETE FROM sentence_qa_history WHERE pdf_path = ? AND sentence_text = ?;"
            } else {
                sql = "DELETE FROM sentence_qa_history WHERE pdf_path = ?;"
            }
            var stmt: OpaquePointer?
            guard sqlite3_prepare_v2(db, sql, -1, &stmt, nil) == SQLITE_OK else { return }
            defer { sqlite3_finalize(stmt) }

            sqlite3_bind_text(stmt, 1, pdfPath, -1, SQLITE_TRANSIENT_CACHE)
            if let sentenceText, !sentenceText.isEmpty {
                sqlite3_bind_text(stmt, 2, sentenceText, -1, SQLITE_TRANSIENT_CACHE)
            }
            _ = sqlite3_step(stmt)
        }
    }
}
