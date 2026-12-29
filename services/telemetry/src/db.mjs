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

export const EVENT_CATALOG = [
  {
    name: "session_start",
    label: "开启伴读",
    trigger: "点击 Zotero 顶部 Lector 按钮或按 ⌥L 开启伴读",
    fields: ["plugin_version", "zotero_version", "os_platform", "display_mode", "provider_type"],
    purpose: "统计活跃设备、版本分布、系统平台、展示偏好与主要模型来源",
  },
  {
    name: "session_end",
    label: "结束伴读（会话汇总）",
    trigger: "关闭伴读或切走时聚合上报一次（非逐句发送）",
    fields: ["duration_sec", "sentences_read", "cache_hits", "cache_misses", "mode_switches"],
    purpose: "衡量用户真实阅读深度（伴读时长、翻句数）与本地译文缓存命中率",
  },
  {
    name: "feature_used",
    label: "使用核心功能",
    trigger: "触发询问、写注释、旧注释重新采纳、重译、重选范围或术语表",
    fields: ["feature"],
    purpose: "识别高价值功能与低使用功能；其中「重选范围」频次直接反映分句准确率",
  },
  {
    name: "provider_configured",
    label: "供应商连通测试",
    trigger: "在「供应商」弹窗内点击测试连接完成时",
    fields: ["provider_type", "success"],
    purpose: "排查新用户是否卡在 API Key 或本机 CLI 接入配置阶段",
  },
  {
    name: "error_occurred",
    label: "功能异常与报错",
    trigger: "逐句翻译、侧栏问答或注释批量归类请求失败时",
    fields: ["scene", "error_type", "provider_type"],
    purpose: "定位高频故障（限流、超时、鉴权失败、CLI 未就绪等）并优先修复",
  },
  {
    name: "update_checked",
    label: "检查版本更新",
    trigger: "每 6 小时静默检查或手动检查更新完成时",
    fields: ["channel", "has_update"],
    purpose: "观察稳定版 / 尝鲜版通道分布与新版本触达情况",
  },
];

export const FEATURE_META = [
  { id: "ask", label: "侧栏问答", desc: "针对当前句向模型提问" },
  { id: "add_note", label: "写入 Zotero 注释", desc: "采纳注释建议写入原生高亮/下划线" },
  { id: "re_adopt", label: "旧注释重新采纳", desc: "批量分类纳管手动旧注释" },
  { id: "retranslate", label: "重新翻译当前句", desc: "忽略缓存强制重译" },
  { id: "fix_sentence", label: "重选分句范围", desc: "手动拖选修复漏句或超界（分句晴雨表）" },
  { id: "glossary", label: "查看术语表", desc: "打开并浏览论文术语对照" },
];

export const FEATURE_LABELS = Object.fromEntries(FEATURE_META.map((f) => [f.id, f.label]));

export const SCENE_LABELS = {
  translate: "逐句翻译",
  ask: "侧栏问答",
  classify: "注释归类",
  glossary: "术语提取",
};

export const ERROR_TYPE_LABELS = {
  rate_limit: "触发限流",
  auth: "鉴权或密钥无效",
  auth_failed: "鉴权或密钥无效",
  timeout: "请求超时",
  network: "网络连接异常",
  quota: "额度不足",
  cli_not_found: "未检测到本机 CLI",
  parse: "响应格式解析异常",
  server: "服务端异常",
  unknown: "其他异常",
};

export const DISPLAY_MODE_LABELS = {
  inline: "句旁浮窗",
  subtitle: "底部字幕",
};

export const OS_LABELS = {
  macos: "macOS",
  windows: "Windows",
  linux: "Linux",
  unknown: "其他系统",
};

export const PROVIDER_LABELS = {
  deepseek: "DeepSeek",
  agy: "Antigravity CLI",
  codex: "Codex CLI",
  openai: "OpenAI",
  openrouter: "OpenRouter",
  siliconflow: "硅基流动",
  custom: "自定义 API",
  unconfigured: "尚未配置",
};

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

function getShanghaiParts(ts) {
  const d = new Date(ts + 8 * 3600 * 1000);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  const h = String(d.getUTCHours()).padStart(2, "0");
  return { dayKey: `${y}-${m}-${day}`, dayLabel: `${m}/${day}`, hourKey: `${y}-${m}-${day} ${h}`, hourLabel: `${h}:00` };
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

    listRecentEvents({ eventName = "all", limit = 50 } = {}) {
      const safeLimit = Math.max(1, Math.min(Number(limit) || 50, 200));
      let rows;
      if (eventName && eventName !== "all" && ALLOWED_EVENTS.has(eventName)) {
        rows = db
          .prepare(`SELECT * FROM events WHERE event_name = ? ORDER BY received_at DESC, id DESC LIMIT ?`)
          .all(eventName, safeLimit);
      } else {
        rows = db
          .prepare(`SELECT * FROM events ORDER BY received_at DESC, id DESC LIMIT ?`)
          .all(safeLimit);
      }
      return rows.map((r) => {
        let props = {};
        try {
          props = JSON.parse(r.props_json || "{}");
        } catch {
          props = {};
        }
        return { ...r, props };
      });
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

    getDashboardStats(days = 7) {
      const safeDays = [1, 7, 30].includes(Number(days)) ? Number(days) : Math.max(1, Math.min(Number(days) || 7, 365));
      const now = Date.now();
      const hourMs = 3600 * 1000;
      const dayMs = 24 * hourMs;
      const since24h = now - dayMs;
      const since7d = now - 7 * dayMs;
      const since30d = now - 30 * dayMs;
      const sinceWindow = now - safeDays * dayMs;

      const dau = db.prepare(`SELECT COUNT(DISTINCT client_id) AS c FROM events WHERE received_at >= ?`).get(since24h).c;
      const wau = db.prepare(`SELECT COUNT(DISTINCT client_id) AS c FROM events WHERE received_at >= ?`).get(since7d).c;
      const mau = db.prepare(`SELECT COUNT(DISTINCT client_id) AS c FROM events WHERE received_at >= ?`).get(since30d).c;
      const windowClients = db.prepare(`SELECT COUNT(DISTINCT client_id) AS c FROM events WHERE received_at >= ?`).get(sinceWindow).c;
      const totalEvents = db.prepare(`SELECT COUNT(*) AS c FROM events WHERE received_at >= ?`).get(sinceWindow).c;

      const fbRows = db.prepare(`SELECT status, COUNT(*) AS c FROM feedback GROUP BY status`).all();
      const feedbackCounts = { pending: 0, approved: 0, ignored: 0, all: 0 };
      for (const r of fbRows) {
        if (r.status in feedbackCounts) feedbackCounts[r.status] = r.c;
        feedbackCounts.all += r.c;
      }

      const versions = db
        .prepare(`
          SELECT plugin_version AS key, COUNT(DISTINCT client_id) AS count
          FROM events
          WHERE received_at >= ? AND plugin_version != ''
          GROUP BY plugin_version
          ORDER BY count DESC
          LIMIT 12
        `)
        .all(sinceWindow)
        .map((r) => ({ key: r.key, label: `v${r.key}`, count: r.count }));

      const platforms = db
        .prepare(`
          SELECT os_platform AS key, COUNT(DISTINCT client_id) AS count
          FROM events
          WHERE received_at >= ? AND os_platform != ''
          GROUP BY os_platform
          ORDER BY count DESC
          LIMIT 8
        `)
        .all(sinceWindow)
        .map((r) => ({ key: r.key, label: OS_LABELS[r.key] || r.key, count: r.count }));

      const displayModes = db
        .prepare(`
          SELECT display_mode AS key, COUNT(DISTINCT client_id) AS count
          FROM events
          WHERE received_at >= ? AND display_mode != ''
          GROUP BY display_mode
          ORDER BY count DESC
          LIMIT 6
        `)
        .all(sinceWindow)
        .map((r) => ({ key: r.key, label: DISPLAY_MODE_LABELS[r.key] || r.key, count: r.count }));

      const providers = db
        .prepare(`
          SELECT provider_type AS key, COUNT(DISTINCT client_id) AS count
          FROM events
          WHERE received_at >= ? AND provider_type != ''
          GROUP BY provider_type
          ORDER BY count DESC
          LIMIT 10
        `)
        .all(sinceWindow)
        .map((r) => ({ key: r.key, label: PROVIDER_LABELS[r.key] || r.key, count: r.count }));

      // Per-event counts (window + all-time) for the Telemetry Dictionary
      const eventWindowCounts = {};
      const eventAllCounts = {};
      for (const def of EVENT_CATALOG) {
        eventWindowCounts[def.name] = 0;
        eventAllCounts[def.name] = 0;
      }
      for (const r of db.prepare(`SELECT event_name, COUNT(*) AS c FROM events WHERE received_at >= ? GROUP BY event_name`).all(sinceWindow)) {
        eventWindowCounts[r.event_name] = r.c;
      }
      for (const r of db.prepare(`SELECT event_name, COUNT(*) AS c FROM events GROUP BY event_name`).all()) {
        eventAllCounts[r.event_name] = r.c;
      }

      // Build trend buckets (hourly for 24h, daily for 7d/30d)
      const isHourly = safeDays === 1;
      const bucketMap = new Map();
      const bucketOrder = [];
      if (isHourly) {
        for (let i = 23; i >= 0; i--) {
          const p = getShanghaiParts(now - i * hourMs);
          if (!bucketMap.has(p.hourKey)) {
            const b = { key: p.hourKey, label: p.hourLabel, clients: new Set(), events: 0, sentences: 0 };
            bucketMap.set(p.hourKey, b);
            bucketOrder.push(b);
          }
        }
      } else {
        for (let i = safeDays - 1; i >= 0; i--) {
          const p = getShanghaiParts(now - i * dayMs);
          if (!bucketMap.has(p.dayKey)) {
            const b = { key: p.dayKey, label: p.dayLabel, clients: new Set(), events: 0, sentences: 0 };
            bucketMap.set(p.dayKey, b);
            bucketOrder.push(b);
          }
        }
      }

      const windowRows = db
        .prepare(`
          SELECT received_at, client_id, event_name, props_json
          FROM events
          WHERE received_at >= ?
        `)
        .all(sinceWindow);

      let totalSessions = 0;
      let totalSentences = 0;
      let totalDurationSec = 0;
      let totalCacheHits = 0;
      let totalCacheMisses = 0;
      let totalErrors = 0;
      const featureCounts = new Map(FEATURE_META.map((f) => [f.id, 0]));
      const errorCounts = new Map();

      for (const row of windowRows) {
        let props = {};
        try {
          props = JSON.parse(row.props_json || "{}");
        } catch {
          props = {};
        }

        const parts = getShanghaiParts(row.received_at);
        const bucket = bucketMap.get(isHourly ? parts.hourKey : parts.dayKey);
        if (bucket) {
          bucket.events += 1;
          bucket.clients.add(row.client_id);
        }

        if (row.event_name === "session_end") {
          totalSessions += 1;
          const sRead = Number(props.sentences_read) || 0;
          totalSentences += sRead;
          if (bucket) bucket.sentences += sRead;
          totalDurationSec += Number(props.duration_sec) || 0;
          totalCacheHits += Number(props.cache_hits) || 0;
          totalCacheMisses += Number(props.cache_misses) || 0;
        } else if (row.event_name === "feature_used") {
          const f = String(props.feature || "unknown");
          featureCounts.set(f, (featureCounts.get(f) || 0) + 1);
        } else if (row.event_name === "error_occurred") {
          totalErrors += 1;
          const sceneLabel = SCENE_LABELS[props.scene] || props.scene || "未知场景";
          const errLabel = ERROR_TYPE_LABELS[props.error_type] || props.error_type || "未知异常";
          const key = `${sceneLabel} · ${errLabel}`;
          errorCounts.set(key, (errorCounts.get(key) || 0) + 1);
        }
      }

      const trend = bucketOrder.map((b) => ({
        key: b.key,
        label: b.label,
        active_clients: b.clients.size,
        events: b.events,
        sentences: b.sentences,
      }));

      const features = Array.from(featureCounts.entries())
        .map(([id, count]) => {
          const meta = FEATURE_META.find((m) => m.id === id);
          return {
            key: id,
            label: meta ? meta.label : id,
            desc: meta ? meta.desc : "",
            count,
          };
        })
        .sort((a, b) => b.count - a.count);

      const errors = Array.from(errorCounts.entries())
        .map(([label, count]) => ({ label, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 12);

      const cacheTotal = totalCacheHits + totalCacheMisses;
      const cacheHitRate = cacheTotal > 0 ? Math.round((totalCacheHits / cacheTotal) * 100) : null;

      return {
        window_days: safeDays,
        window_clients: windowClients,
        dau,
        wau,
        mau,
        total_events: totalEvents,
        total_sessions: totalSessions,
        total_sentences_read: totalSentences,
        avg_sentences_per_session: totalSessions > 0 ? Math.round((totalSentences / totalSessions) * 10) / 10 : 0,
        avg_session_sec: totalSessions > 0 ? Math.round(totalDurationSec / totalSessions) : 0,
        cache_hit_rate: cacheHitRate,
        total_errors: totalErrors,
        pending_feedback: feedbackCounts.pending,
        total_feedback: feedbackCounts.all,
        feedback_counts: feedbackCounts,
        event_window_counts: eventWindowCounts,
        event_all_counts: eventAllCounts,
        trend,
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
