import { CATEGORY_META } from "./db.mjs";
import { buildDefaultIssueTitle } from "./integrations.mjs";

function esc(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function fmtTime(ts) {
  if (!ts) return "-";
  try {
    return new Date(ts).toLocaleString("zh-CN", {
      timeZone: "Asia/Shanghai",
      hour12: false,
    });
  } catch {
    return new Date(ts).toISOString();
  }
}

const BASE_CSS = `
  :root {
    --bg: #16181d; --surface: #1e2026; --control: #14161b; --border: rgba(255,255,255,0.1);
    --text: #eceef2; --secondary: #9ca3af; --muted: #6e7584; --accent: #60a5fa;
    --live: #22c55e; --warn: #f59e0b; --danger: #f87171;
  }
  @media (prefers-color-scheme: light) {
    :root {
      --bg: #f4f5f7; --surface: #ffffff; --control: #f9fafb; --border: rgba(15,23,42,0.1);
      --text: #111827; --secondary: #4b5563; --muted: #6b7280; --accent: #2563eb;
      --live: #10b981; --warn: #d97706; --danger: #dc2626;
    }
  }
  * { box-sizing: border-box; }
  body {
    margin: 0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", sans-serif;
    background: var(--bg); color: var(--text); font-size: 14px; line-height: 1.55;
  }
  .wrap { max-width: 960px; margin: 0 auto; padding: 20px 16px 48px; }
  .wrap-narrow { max-width: 640px; margin: 0 auto; padding: 20px 16px 48px; }
  .card {
    background: var(--surface); border: 1px solid var(--border);
    border-radius: 12px; padding: 18px; margin-bottom: 16px;
  }
  h1 { font-size: 18px; margin: 0 0 4px; font-weight: 600; }
  h2 { font-size: 14px; margin: 0 0 12px; font-weight: 600; color: var(--secondary); }
  .muted { color: var(--muted); font-size: 12px; }
  .badge {
    display: inline-flex; align-items: center; padding: 2px 8px; border-radius: 999px;
    font-size: 12px; font-weight: 500; border: 1px solid var(--border);
  }
  .badge-pending { color: var(--warn); border-color: rgba(245,158,11,0.35); background: rgba(245,158,11,0.1); }
  .badge-approved { color: var(--live); border-color: rgba(34,197,94,0.35); background: rgba(34,197,94,0.1); }
  .badge-ignored { color: var(--muted); }
  .meta-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 10px; margin: 12px 0; }
  .meta-item { background: var(--control); border: 1px solid var(--border); border-radius: 8px; padding: 8px 10px; }
  .meta-k { font-size: 11px; color: var(--muted); }
  .meta-v { font-size: 13px; font-weight: 500; word-break: break-all; }
  .quote {
    background: var(--control); border-left: 3px solid var(--accent);
    padding: 10px 12px; border-radius: 6px; margin: 8px 0; white-space: pre-wrap; font-size: 13px;
  }
  label { display: block; font-size: 12px; color: var(--secondary); margin: 12px 0 6px; }
  input[type=text], input[type=password], textarea {
    width: 100%; background: var(--control); color: var(--text); border: 1px solid var(--border);
    border-radius: 8px; padding: 8px 10px; font: inherit; outline: none;
  }
  input:focus, textarea:focus { border-color: var(--accent); }
  .labels-row { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 6px; }
  .chip {
    display: inline-flex; align-items: center; gap: 6px; padding: 4px 10px;
    border: 1px solid var(--border); border-radius: 999px; font-size: 12px; cursor: pointer;
    background: var(--control); margin: 0;
  }
  .actions { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 16px; }
  .btn {
    display: inline-flex; align-items: center; justify-content: center; gap: 6px;
    padding: 8px 14px; border-radius: 8px; font: inherit; font-size: 13px; font-weight: 500;
    cursor: pointer; border: 1px solid var(--border); background: var(--control); color: var(--text);
    text-decoration: none;
  }
  .btn-primary { background: var(--accent); color: #fff; border-color: transparent; }
  .btn-danger { color: var(--danger); border-color: rgba(248,113,113,0.35); }
  .alert { padding: 10px 12px; border-radius: 8px; margin-bottom: 14px; font-size: 13px; }
  .alert-ok { background: rgba(34,197,94,0.12); border: 1px solid rgba(34,197,94,0.3); color: var(--live); }
  .alert-err { background: rgba(248,113,113,0.12); border: 1px solid rgba(248,113,113,0.3); color: var(--danger); }
  .kpi-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 12px; margin-bottom: 16px; }
  .kpi { background: var(--surface); border: 1px solid var(--border); border-radius: 10px; padding: 14px; }
  .kpi-num { font-size: 24px; font-weight: 600; margin-top: 4px; }
  .cols { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 14px; }
  .bar-row { margin-bottom: 8px; }
  .bar-head { display: flex; justify-content: space-between; font-size: 12px; margin-bottom: 3px; }
  .bar-track { height: 6px; border-radius: 999px; background: var(--control); overflow: hidden; }
  .bar-fill { height: 100%; background: var(--accent); border-radius: 999px; }
  .tabs { display: flex; gap: 8px; margin-bottom: 14px; }
  .tab { padding: 5px 12px; border-radius: 8px; font-size: 13px; text-decoration: none; color: var(--secondary); border: 1px solid transparent; }
  .tab.active { background: var(--surface); color: var(--text); border-color: var(--border); }
`;

const ALL_REVIEW_LABELS = [
  "user-feedback",
  "bug",
  "enhancement",
  "area: reader",
  "area: sidebar",
  "area: model",
  "area: release",
];

export function renderReviewPage({ feedback, sig, flash = null }) {
  const meta = CATEGORY_META[feedback.category] || CATEGORY_META.other;
  const defaultTitle = buildDefaultIssueTitle(feedback);
  const statusLabel =
    feedback.status === "approved"
      ? `已建 Issue #${feedback.github_issue_number || ""}`
      : feedback.status === "ignored"
        ? "已忽略"
        : "待审批";

  const flashHtml = flash
    ? `<div class="alert ${flash.type === "error" ? "alert-err" : "alert-ok"}">${esc(flash.message)}</div>`
    : "";

  const contextHtml =
    feedback.include_context && (feedback.original_text || feedback.translation_text)
      ? `<div class="card">
          <h2>附带句段上下文</h2>
          ${feedback.original_text ? `<div class="muted">原文</div><div class="quote">${esc(feedback.original_text)}</div>` : ""}
          ${feedback.translation_text ? `<div class="muted">译文</div><div class="quote">${esc(feedback.translation_text)}</div>` : ""}
        </div>`
      : "";

  let actionSection = "";
  if (feedback.status === "approved") {
    actionSection = `<div class="card">
      <h2>审批结果</h2>
      <p style="margin:0 0 12px">已批准并创建 GitHub Issue，避免重复建单。</p>
      ${feedback.github_issue_url ? `<a class="btn btn-primary" href="${esc(feedback.github_issue_url)}" target="_blank" rel="noopener">打开 GitHub Issue #${esc(feedback.github_issue_number)}</a>` : ""}
    </div>`;
  } else {
    const labelCheckboxes = ALL_REVIEW_LABELS.map((lbl) => {
      const checked = meta.defaultLabels.includes(lbl) ? "checked" : "";
      return `<label class="chip"><input type="checkbox" name="labels" value="${esc(lbl)}" ${checked}> ${esc(lbl)}</label>`;
    }).join("");

    actionSection = `<div class="card">
      <h2>快速审批并创建 GitHub Issue</h2>
      <form method="POST" action="/review/${encodeURIComponent(feedback.id)}/approve?sig=${encodeURIComponent(sig)}">
        <label for="title">GitHub Issue 标题</label>
        <input id="title" type="text" name="title" value="${esc(defaultTitle)}" required>
        <label>标签</label>
        <div class="labels-row">${labelCheckboxes}</div>
        <label for="reviewer_note">补充备注（可选）</label>
        <textarea id="reviewer_note" name="reviewer_note" rows="2" placeholder="可选：记录你的排查思路或优先级"></textarea>
        <div class="actions">
          <button type="submit" class="btn btn-primary">批准并创建 GitHub Issue</button>
        </div>
      </form>
      <form method="POST" action="/review/${encodeURIComponent(feedback.id)}/ignore?sig=${encodeURIComponent(sig)}" style="margin-top:10px">
        <button type="submit" class="btn btn-danger">忽略 / 归档此反馈</button>
      </form>
    </div>`;
  }

  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Lector 反馈审批 · ${esc(meta.label)}</title>
  <style>${BASE_CSS}</style>
</head>
<body>
  <div class="wrap-narrow">
    ${flashHtml}
    <div class="card">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
        <h1>${esc(meta.label)}</h1>
        <span class="badge badge-${esc(feedback.status)}">${esc(statusLabel)}</span>
      </div>
      <div class="muted">反馈 ID：${esc(feedback.id)} · 提交时间：${esc(fmtTime(feedback.created_at))}</div>
      <div class="quote" style="margin-top:14px">${esc(feedback.note || "（用户未填写额外说明）")}</div>
      <div class="meta-grid">
        <div class="meta-item"><div class="meta-k">Lector 版本</div><div class="meta-v">${esc(feedback.plugin_version || "-")}</div></div>
        <div class="meta-item"><div class="meta-k">Zotero / 系统</div><div class="meta-v">${esc(feedback.zotero_version || "-")} · ${esc(feedback.os_platform || "-")}</div></div>
        <div class="meta-item"><div class="meta-k">模型 / 供应商</div><div class="meta-v">${esc(feedback.model_id || "-")} (${esc(feedback.provider_type || "-")})</div></div>
        <div class="meta-item"><div class="meta-k">展示模式 / 入口</div><div class="meta-v">${esc(feedback.display_mode || "-")} · ${esc(feedback.source === "sentence_toolbar" ? "句级工具栏" : "关于页")}</div></div>
      </div>
    </div>
    ${contextHtml}
    ${actionSection}
  </div>
</body>
</html>`;
}

export function renderAdminLoginPage(errorMsg = "") {
  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Lector Telemetry 看板登录</title>
  <style>${BASE_CSS}</style>
</head>
<body>
  <div class="wrap-narrow" style="padding-top:64px">
    <div class="card">
      <h1>Lector 遥测与反馈看板</h1>
      <div class="muted" style="margin-bottom:14px">输入服务器环境变量 ADMIN_TOKEN 登录</div>
      ${errorMsg ? `<div class="alert alert-err">${esc(errorMsg)}</div>` : ""}
      <form method="POST" action="/admin/login">
        <label for="token">管理口令</label>
        <input id="token" type="password" name="token" required autofocus>
        <div class="actions">
          <button type="submit" class="btn btn-primary">进入看板</button>
        </div>
      </form>
    </div>
  </div>
</body>
</html>`;
}

function renderBarList(title, items) {
  if (!items || items.length === 0) {
    return `<div class="card"><h2>${esc(title)}</h2><div class="muted">暂无数据</div></div>`;
  }
  const max = Math.max(...items.map((i) => i.count), 1);
  const rows = items
    .map((item) => {
      const pct = Math.max(4, Math.round((item.count / max) * 100));
      return `<div class="bar-row">
        <div class="bar-head"><span>${esc(item.label)}</span><span class="muted">${esc(item.count)}</span></div>
        <div class="bar-track"><div class="bar-fill" style="width:${pct}%"></div></div>
      </div>`;
    })
    .join("");
  return `<div class="card"><h2>${esc(title)}</h2>${rows}</div>`;
}

export function renderAdminDashboard({ stats, feedbacks, statusFilter, signFn }) {
  const filterTabs = [
    ["pending", "待审批"],
    ["approved", "已建 Issue"],
    ["ignored", "已忽略"],
    ["all", "全部"],
  ]
    .map(
      ([k, label]) =>
        `<a class="tab ${statusFilter === k ? "active" : ""}" href="/admin?status=${k}">${label}</a>`
    )
    .join("");

  const feedbackCards =
    feedbacks.length === 0
      ? `<div class="card"><div class="muted">当前筛选下暂无反馈</div></div>`
      : feedbacks
          .map((fb) => {
            const meta = CATEGORY_META[fb.category] || CATEGORY_META.other;
            const sig = signFn(fb.id);
            const reviewHref = `/review/${encodeURIComponent(fb.id)}?sig=${encodeURIComponent(sig)}`;
            return `<div class="card" id="feedback-${esc(fb.id)}">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
                <div><strong>${esc(meta.label)}</strong> <span class="muted">· ${esc(fmtTime(fb.created_at))} · v${esc(fb.plugin_version || "-")} · ${esc(fb.model_id || "-")}</span></div>
                <span class="badge badge-${esc(fb.status)}">${esc(fb.status === "approved" ? `Issue #${fb.github_issue_number}` : fb.status === "ignored" ? "已忽略" : "待审批")}</span>
              </div>
              <div style="margin:8px 0">${esc(fb.note || "（无文字说明）")}</div>
              ${fb.original_text ? `<div class="quote">${esc(fb.original_text.slice(0, 260))}${fb.original_text.length > 260 ? "…" : ""}</div>` : ""}
              <div class="actions" style="margin-top:10px">
                <a class="btn btn-primary" href="${reviewHref}">查看与审批</a>
                ${fb.github_issue_url ? `<a class="btn" href="${esc(fb.github_issue_url)}" target="_blank" rel="noopener">GitHub #${esc(fb.github_issue_number)}</a>` : ""}
              </div>
            </div>`;
          })
          .join("");

  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Lector Telemetry 看板</title>
  <style>${BASE_CSS}</style>
</head>
<body>
  <div class="wrap">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px">
      <div>
        <h1>Lector 遥测与用户反馈</h1>
        <div class="muted">近 ${esc(stats.window_days)} 天统计 · 仅匿名元数据，零论文内容</div>
      </div>
      <form method="POST" action="/admin/logout"><button class="btn" type="submit">退出</button></form>
    </div>

    <div class="kpi-grid">
      <div class="kpi"><div class="muted">24h 活跃设备</div><div class="kpi-num">${esc(stats.dau)}</div></div>
      <div class="kpi"><div class="muted">7d 活跃设备</div><div class="kpi-num">${esc(stats.wau)}</div></div>
      <div class="kpi"><div class="muted">30d 活跃设备</div><div class="kpi-num">${esc(stats.mau)}</div></div>
      <div class="kpi"><div class="muted">累计伴读句数</div><div class="kpi-num">${esc(stats.total_sentences_read)}</div></div>
      <div class="kpi"><div class="muted">缓存命中率</div><div class="kpi-num">${stats.cache_hit_rate === null ? "-" : `${stats.cache_hit_rate}%`}</div></div>
      <div class="kpi"><div class="muted">待审批反馈</div><div class="kpi-num">${esc(stats.pending_feedback)}</div></div>
    </div>

    <div class="cols">
      ${renderBarList("核心功能热度", stats.features)}
      ${renderBarList("异常与报错排行", stats.errors)}
      ${renderBarList("插件版本分布（去重设备）", stats.versions)}
      ${renderBarList("平台与供应商分布", [...stats.platforms, ...stats.providers])}
    </div>

    <h1 style="margin:20px 0 10px">用户快捷反馈</h1>
    <div class="tabs">${filterTabs}</div>
    ${feedbackCards}
  </div>
</body>
</html>`;
}
