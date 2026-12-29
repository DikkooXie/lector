import { DatabaseSync } from "node:sqlite";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

export const ALLOWED_EVENTS = new Set([
  "session_start",
  "session_end",
  "feature_used",
  "provider_configured",
  "error_occurred",
  "update_checked",
]);

export const ALLOWED_PROP_KEYS = new Set([
  "duration_sec",
  "sentences_read",
  "cache_hits",
  "cache_misses",
  "mode_switches",
  "feature",
  "success",
  "scene",
  "error_type",
  "channel",
  "has_update",
  "from_version",
  "to_version",
]);

export const ALLOWED_FEEDBACK_CATEGORIES = new Set([
  "translation",
  "formula",
  "segmentation",
  "suggestion",
  "bug",
  "other",
]);

export const CATEGORY_META = {
  translation: { label: "译文不准", color: "orange", defaultLabels: ["user-feedback", "bug", "area: reader"] },
  formula: { label: "公式排版", color: "orange", defaultLabels: ["user-feedback", "bug", "area: reader"] },
  segmentation: { label: "分句错位", color: "orange", defaultLabels: ["user-feedback", "bug", "area: reader"] },
  bug: { label: "功能异常", color: "red", defaultLabels: ["user-feedback", "bug"] },
  suggestion: { label: "功能建议", color: "blue", defaultLabels: ["user-feedback", "enhancement"] },
  other: { label: "其他反馈", color: "grey", defaultLabels: ["user-feedback"] },
};

function clampStr(val, maxLen = 120) {
  if (val === null || val === undefined) return "";
  return String(val).trim().slice(0, maxLen);
}

export function sanitizeProps(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const clean = {};
  for (const [key, val] of Object.entries(raw)) {
    if (!ALLOWED_PROP_KEYS.has(key)) continue;
    if (typeof val === "number" && Number.isFinite(val)) {
      clean[key] = Math.max(0, Math.min(val, 1_000_000));
    } else if (typeof val === "boolean") {
      clean[key] = val;
    } else if (typeof val === "string") {
      clean[key] = val.trim().slice(0, 64);
    }
  }
  return clean;
}

export function openTelemetryDb(dbPath) {
  if (dbPath !== ":memory:") {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }
  const db = new DatabaseSync(dbPath);
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA synchronous = NORMAL;
    PRAGMA busy_timeout = 5000;

    CREATE TABLE IF NOT EXISTS events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      received_at INTEGER NOT NULL,
      client_id TEXT NOT NULL,
      event_name TEXT NOT NULL,
      plugin_version TEXT DEFAULT '',
      zotero_version TEXT DEFAULT '',
      os_platform TEXT DEFAULT '',
      display_mode TEXT DEFAULT '',
      provider_type TEXT DEFAULT '',
      props_json TEXT DEFAULT '{}'
    );

    CREATE INDEX IF NOT EXISTS idx_events_received ON events(received_at);
    CREATE INDEX IF NOT EXISTS idx_events_name ON events(event_name);
    CREATE INDEX IF NOT EXISTS idx_events_client ON events(client_id);

    CREATE TABLE IF NOT EXISTS feedback (
      id TEXT PRIMARY KEY,
      created_at INTEGER NOT NULL,
      client_id TEXT NOT NULL,
      category TEXT NOT NULL,
      source TEXT NOT NULL DEFAULT 'about_dialog',
      note TEXT DEFAULT '',
      include_context INTEGER NOT NULL DEFAULT 0,
      original_text TEXT,
      translation_text TEXT,
      plugin_version TEXT DEFAULT '',
      zotero_version TEXT DEFAULT '',
      os_platform TEXT DEFAULT '',
      model_id TEXT DEFAULT '',
      provider_type TEXT DEFAULT '',
      display_mode TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'pending',
      reviewed_at INTEGER,
      github_issue_number INTEGER,
      github_issue_url TEXT,
      reviewer_note TEXT DEFAULT ''
    );

    CREATE INDEX IF NOT EXISTS idx_feedback_status ON feedback(status, created_at DESC);
  `);

  const insertEventStmt = db.prepare(`
    INSERT INTO events (
      received_at, client_id, event_name, plugin_version, zotero_version,
      os_platform, display_mode, provider_type, props_json
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertFeedbackStmt = db.prepare(`
    INSERT INTO feedback (
      id, created_at, client_id, category, source, note, include_context,
      original_text, translation_text, plugin_version, zotero_version,
      os_platform, model_id, provider_type, display_mode, status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')
  `);

  const getFeedbackByIdStmt = db.prepare(`SELECT * FROM feedback WHERE id = ?`);

  return {
    db,
    close() {
      db.close();
    },

    insertEvents(items) {
      const now = Date.now();
      let inserted = 0;
      db.exec("BEGIN");
      try {
        for (const item of items) {
          const eventName = clampStr(item?.event_name, 48);
          if (!ALLOWED_EVENTS.has(eventName)) continue;
          const clientId = clampStr(item?.client_id, 64) || "anonymous";
          const props = sanitizeProps(item?.props);
          insertEventStmt.run(
            now,
            clientId,
            eventName,
            clampStr(item?.plugin_version, 32),
            clampStr(item?.zotero_version, 32),
            clampStr(item?.os_platform, 32),
            clampStr(item?.display_mode, 24),
            clampStr(item?.provider_type, 32),
            JSON.stringify(props)
          );
          inserted += 1;
        }
        db.exec("COMMIT");
      } catch (err) {
        db.exec("ROLLBACK");
        throw err;
      }
      return inserted;
    },

    createFeedback(payload) {
      const id = crypto.randomBytes(8).toString("hex");
      const now = Date.now();
      const rawCat = clampStr(payload?.category, 32);
      const category = ALLOWED_FEEDBACK_CATEGORIES.has(rawCat) ? rawCat : "other";
      const source = payload?.source === "sentence_toolbar" ? "sentence_toolbar" : "about_dialog";
      const includeContext = payload?.include_context ? 1 : 0;
      const originalText = includeContext ? clampStr(payload?.original_text, 4000) || null : null;
      const translationText = includeContext ? clampStr(payload?.translation_text, 4000) || null : null;

      insertFeedbackStmt.run(
        id,
        now,
        clampStr(payload?.client_id, 64) || "anonymous",
        category,
        source,
        clampStr(payload?.note, 2000),
        includeContext,
        originalText,
        translationText,
        clampStr(payload?.plugin_version, 32),
        clampStr(payload?.zotero_version, 32),
        clampStr(payload?.os_platform, 32),
        clampStr(payload?.model_id, 120),
        clampStr(payload?.provider_type, 32),
        clampStr(payload?.display_mode, 24)
      );
      return getFeedbackByIdStmt.get(id);
    },

    getFeedbackById(id) {
      return getFeedbackByIdStmt.get(clampStr(id, 64)) || null;
    },

    listFeedback({ status = "all", limit = 100 } = {}) {
      const safeLimit = Math.max(1, Math.min(Number(limit) || 100, 300));
      if (status && status !== "all" && ["pending", "approved", "ignored"].includes(status)) {
        return db
          .prepare(`SELECT * FROM feedback WHERE status = ? ORDER BY created_at DESC LIMIT ?`)
          .all(status, safeLimit);
      }
      return db
        .prepare(`SELECT * FROM feedback ORDER BY created_at DESC LIMIT ?`)
        .all(safeLimit);
    },

    markFeedbackApproved(id, { issueNumber, issueUrl, reviewerNote = "" }) {
      const now = Date.now();
      db.prepare(`
        UPDATE feedback
        SET status = 'approved',
            reviewed_at = ?,
            github_issue_number = ?,
            github_issue_url = ?,
            reviewer_note = ?
        WHERE id = ?
      `).run(now, Number(issueNumber) || null, clampStr(issueUrl, 512), clampStr(reviewerNote, 500), id);
      return getFeedbackByIdStmt.get(id);
    },

    markFeedbackIgnored(id, reviewerNote = "") {
      const now = Date.now();
      db.prepare(`
        UPDATE feedback
        SET status = 'ignored',
            reviewed_at = ?,
            reviewer_note = ?
        WHERE id = ?
      `).run(now, clampStr(reviewerNote, 500), id);
      return getFeedbackByIdStmt.get(id);
    },

    getDashboardStats(days = 30) {
      const now = Date.now();
      const dayMs = 24 * 60 * 60 * 1000;
      const since24h = now - dayMs;
      const since7d = now - 7 * dayMs;
      const sinceWindow = now - Math.max(1, Math.min(Number(days) || 30, 365)) * dayMs;

      const dau = db
        .prepare(`SELECT COUNT(DISTINCT client_id) AS c FROM events WHERE received_at >= ?`)
        .get(since24h).c;
      const wau = db
        .prepare(`SELECT COUNT(DISTINCT client_id) AS c FROM events WHERE received_at >= ?`)
        .get(since7d).c;
      const mau = db
        .prepare(`SELECT COUNT(DISTINCT client_id) AS c FROM events WHERE received_at >= ?`)
        .get(sinceWindow).c;
      const totalEvents = db
        .prepare(`SELECT COUNT(*) AS c FROM events WHERE received_at >= ?`)
        .get(sinceWindow).c;

      const pendingFeedback = db
        .prepare(`SELECT COUNT(*) AS c FROM feedback WHERE status = 'pending'`)
        .get().c;
      const totalFeedback = db.prepare(`SELECT COUNT(*) AS c FROM feedback`).get().c;

      const versions = db
        .prepare(`
          SELECT plugin_version AS label, COUNT(DISTINCT client_id) AS count
          FROM events
          WHERE received_at >= ? AND plugin_version != ''
          GROUP BY plugin_version
          ORDER BY count DESC
          LIMIT 12
        `)
        .all(sinceWindow);

      const platforms = db
        .prepare(`
          SELECT os_platform AS label, COUNT(DISTINCT client_id) AS count
          FROM events
          WHERE received_at >= ? AND os_platform != ''
          GROUP BY os_platform
          ORDER BY count DESC
          LIMIT 8
        `)
        .all(sinceWindow);

      const displayModes = db
        .prepare(`
          SELECT display_mode AS label, COUNT(DISTINCT client_id) AS count
          FROM events
          WHERE received_at >= ? AND display_mode != ''
          GROUP BY display_mode
          ORDER BY count DESC
          LIMIT 6
        `)
        .all(sinceWindow);

      const providers = db
        .prepare(`
          SELECT provider_type AS label, COUNT(DISTINCT client_id) AS count
          FROM events
          WHERE received_at >= ? AND provider_type != ''
          GROUP BY provider_type
          ORDER BY count DESC
          LIMIT 10
        `)
        .all(sinceWindow);

      const recentEvents = db
        .prepare(`
          SELECT event_name, props_json
          FROM events
          WHERE received_at >= ?
            AND event_name IN ('session_end', 'feature_used', 'error_occurred')
        `)
        .all(sinceWindow);

      let totalSessions = 0;
      let totalSentences = 0;
      let totalDurationSec = 0;
      let totalCacheHits = 0;
      let totalCacheMisses = 0;
      const featureCounts = new Map();
      const errorCounts = new Map();

      for (const row of recentEvents) {
        let props = {};
        try {
          props = JSON.parse(row.props_json || "{}");
        } catch {
          props = {};
        }
        if (row.event_name === "session_end") {
          totalSessions += 1;
          totalSentences += Number(props.sentences_read) || 0;
          totalDurationSec += Number(props.duration_sec) || 0;
          totalCacheHits += Number(props.cache_hits) || 0;
          totalCacheMisses += Number(props.cache_misses) || 0;
        } else if (row.event_name === "feature_used") {
          const f = String(props.feature || "unknown");
          featureCounts.set(f, (featureCounts.get(f) || 0) + 1);
        } else if (row.event_name === "error_occurred") {
          const key = `${props.scene || "unknown"} / ${props.error_type || "unknown"}`;
          errorCounts.set(key, (errorCounts.get(key) || 0) + 1);
        }
      }

      const features = Array.from(featureCounts.entries())
        .map(([label, count]) => ({ label, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 12);

      const errors = Array.from(errorCounts.entries())
        .map(([label, count]) => ({ label, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 12);

      const cacheTotal = totalCacheHits + totalCacheMisses;
      const cacheHitRate = cacheTotal > 0 ? Math.round((totalCacheHits / cacheTotal) * 100) : null;

      return {
        window_days: Number(days) || 30,
        dau,
        wau,
        mau,
        total_events: totalEvents,
        total_sessions: totalSessions,
        total_sentences_read: totalSentences,
        avg_session_sec: totalSessions > 0 ? Math.round(totalDurationSec / totalSessions) : 0,
        cache_hit_rate: cacheHitRate,
        pending_feedback: pendingFeedback,
        total_feedback: totalFeedback,
        versions,
        platforms,
        display_modes: displayModes,
        providers,
        features,
        errors,
      };
    },
  };
}
