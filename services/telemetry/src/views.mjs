import {
  CATEGORY_META,
  EVENT_CATALOG,
  FEATURE_LABELS,
  SCENE_LABELS,
  ERROR_TYPE_LABELS,
  DISPLAY_MODE_LABELS,
  OS_LABELS,
  PROVIDER_LABELS,
} from "./db.mjs";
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
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  } catch {
    return new Date(ts).toISOString();
  }
}

function fmtDuration(sec) {
  const s = Number(sec) || 0;
  if (s <= 0) return "0 秒";
  if (s < 60) return `${s} 秒`;
  const m = Math.floor(s / 60);
  const rem = s % 60;
  if (m < 60) return rem > 0 ? `${m} 分 ${rem} 秒` : `${m} 分钟`;
  const h = Math.floor(m / 60);
  const rm = m % 60;
  return `${h} 小时 ${rm} 分`;
}

function shortClient(id) {
  const s = String(id || "anonymous");
  return s.length > 12 ? `${s.slice(0, 10)}…` : s;
}

const EVENT_LABEL_MAP = Object.fromEntries(EVENT_CATALOG.map((e) => [e.name, e.label]));

const BASE_CSS = `
  :root {
    --bg: #111317;
    --surface: #181b21;
    --surface-2: #1f232b;
    --control: #13161b;
    --border: rgba(255,255,255,0.085);
    --border-strong: rgba(255,255,255,0.14);
    --text: #eef0f4;
    --secondary: #9aa3b2;
    --muted: #6c7586;
    --accent: #60a5fa;
    --accent-soft: rgba(96,165,250,0.14);
    --live: #22c55e;
    --live-soft: rgba(34,197,94,0.12);
    --warn: #f59e0b;
    --warn-soft: rgba(245,158,11,0.13);
    --danger: #f87171;
    --danger-soft: rgba(248,113,113,0.13);
    --purple: #a78bfa;
  }
  @media (prefers-color-scheme: light) {
    :root {
      --bg: #f5f6f8;
      --surface: #ffffff;
      --surface-2: #f9fafb;
      --control: #f3f4f6;
      --border: rgba(15,23,42,0.085);
      --border-strong: rgba(15,23,42,0.14);
      --text: #111827;
      --secondary: #4b5563;
      --muted: #6b7280;
      --accent: #2563eb;
      --accent-soft: rgba(37,99,235,0.09);
      --live: #10b981;
      --live-soft: rgba(16,185,129,0.11);
      --warn: #d97706;
      --warn-soft: rgba(217,119,6,0.11);
      --danger: #dc2626;
      --danger-soft: rgba(220,38,38,0.10);
      --purple: #7c3aed;
    }
  }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", "PingFang SC", sans-serif;
    background: var(--bg);
    color: var(--text);
    font-size: 13.5px;
    line-height: 1.55;
    -webkit-font-smoothing: antialiased;
  }
  .mono { font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; font-variant-numeric: tabular-nums; }
  .num { font-variant-numeric: tabular-nums; }

  /* Sticky Top Header */
  .topbar {
    position: sticky; top: 0; z-index: 40;
    background: color-mix(in srgb, var(--bg) 88%, transparent);
    backdrop-filter: blur(12px);
    border-bottom: 1px solid var(--border);
  }
  .topbar-inner {
    max-width: 1120px; margin: 0 auto; padding: 0 20px;
    min-height: 54px; display: flex; align-items: center; justify-content: space-between; gap: 14px; flex-wrap: wrap;
  }
  .brand { display: flex; align-items: center; gap: 10px; font-weight: 600; font-size: 14.5px; letter-spacing: -0.01em; }
  .brand-dot { width: 8px; height: 8px; border-radius: 999px; background: var(--live); box-shadow: 0 0 0 3px var(--live-soft); }
  .nav { display: flex; align-items: center; gap: 4px; }
  .nav-link {
    display: inline-flex; align-items: center; gap: 6px;
    padding: 6px 11px; border-radius: 8px; font-size: 13px; font-weight: 500;
    color: var(--secondary); text-decoration: none; transition: background .15s, color .15s;
  }
  .nav-link:hover { background: var(--surface); color: var(--text); }
  .nav-link.active { background: var(--surface-2); color: var(--text); box-shadow: inset 0 0 0 1px var(--border); }
  .pill-count {
    display: inline-flex; align-items: center; justify-content: center;
    min-width: 18px; height: 18px; padding: 0 5px; border-radius: 999px;
    font-size: 11px; font-weight: 600; background: var(--warn-soft); color: var(--warn);
  }
  .top-right { display: flex; align-items: center; gap: 8px; }
  .seg {
    display: inline-flex; padding: 2px; border-radius: 8px;
    background: var(--surface); border: 1px solid var(--border);
  }
  .seg a {
    padding: 4px 9px; border-radius: 6px; font-size: 12px; color: var(--secondary);
    text-decoration: none; transition: all .15s;
  }
  .seg a.active { background: var(--surface-2); color: var(--text); font-weight: 500; box-shadow: 0 1px 2px rgba(0,0,0,.15); }

  /* Layout */
  .wrap { max-width: 1120px; margin: 0 auto; padding: 20px 20px 56px; }
  .wrap-narrow { max-width: 660px; margin: 0 auto; padding: 22px 16px 48px; }
  .card {
    background: var(--surface); border: 1px solid var(--border);
    border-radius: 12px; padding: 16px 18px; margin-bottom: 14px;
  }
  .card-head { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; margin-bottom: 14px; flex-wrap: wrap; }
  h1 { font-size: 17px; margin: 0; font-weight: 600; letter-spacing: -0.01em; }
  h2 { font-size: 13.5px; margin: 0; font-weight: 600; color: var(--text); }
  .muted { color: var(--muted); font-size: 12px; }
  .secondary { color: var(--secondary); font-size: 12.5px; }

  /* KPI Grid */
  .kpi-grid { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 10px; margin-bottom: 14px; }
  @media (max-width: 980px) { .kpi-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
  @media (max-width: 560px) { .kpi-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
  .kpi {
    background: var(--surface); border: 1px solid var(--border); border-radius: 12px;
    padding: 13px 14px; display: flex; flex-direction: column; justify-content: space-between;
    text-decoration: none; color: inherit; transition: border-color .15s;
  }
  a.kpi:hover { border-color: var(--border-strong); }
  .kpi-label { font-size: 12px; color: var(--secondary); display: flex; align-items: center; justify-content: space-between; }
  .kpi-val { font-size: 24px; font-weight: 650; letter-spacing: -0.02em; margin: 6px 0 4px; line-height: 1.1; }
  .kpi-sub { font-size: 11.5px; color: var(--muted); }

  /* Columns */
  .grid-2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; margin-bottom: 14px; }
  .grid-3 { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px; margin-bottom: 14px; }
  @media (max-width: 840px) { .grid-2, .grid-3 { grid-template-columns: 1fr; } }
  .grid-2 .card, .grid-3 .card { margin-bottom: 0; }

  /* Bar Rows */
  .bar-row { margin-bottom: 11px; }
  .bar-row:last-child { margin-bottom: 0; }
  .bar-top { display: flex; justify-content: space-between; align-items: baseline; gap: 10px; margin-bottom: 4px; }
  .bar-name { font-size: 13px; color: var(--text); font-weight: 500; }
  .bar-name.zero { color: var(--muted); font-weight: 400; }
  .bar-desc { font-size: 11.5px; color: var(--muted); margin-left: 6px; }
  .bar-num { font-size: 12px; color: var(--secondary); flex-shrink: 0; }
  .bar-track { height: 6px; border-radius: 999px; background: var(--control); overflow: hidden; }
  .bar-fill { height: 100%; border-radius: 999px; background: var(--accent); transition: width .25s ease; }
  .bar-fill.danger { background: var(--danger); }
  .bar-fill.zero { background: transparent; }

  /* SVG Trend Chart */
  .chart-wrap { position: relative; width: 100%; overflow-x: auto; }
  .chart-svg { width: 100%; height: 176px; display: block; }
  .chart-legend { display: flex; align-items: center; gap: 14px; font-size: 12px; color: var(--secondary); }
  .legend-dot { display: inline-block; width: 8px; height: 8px; border-radius: 999px; margin-right: 5px; }
  .chart-tip {
    position: absolute; pointer-events: none; display: none; z-index: 10;
    background: var(--surface-2); border: 1px solid var(--border-strong); border-radius: 8px;
    padding: 7px 10px; font-size: 12px; box-shadow: 0 8px 20px rgba(0,0,0,.3); white-space: nowrap;
  }

  /* Badges & Tags */
  .badge {
    display: inline-flex; align-items: center; gap: 4px; padding: 2px 8px; border-radius: 999px;
    font-size: 11.5px; font-weight: 500; border: 1px solid var(--border);
  }
  .badge-pending { color: var(--warn); border-color: rgba(245,158,11,0.35); background: var(--warn-soft); }
  .badge-approved { color: var(--live); border-color: rgba(34,197,94,0.35); background: var(--live-soft); }
  .badge-ignored { color: var(--muted); background: var(--control); }
  .tag {
    display: inline-flex; align-items: center; padding: 2px 7px; border-radius: 6px;
    font-size: 11.5px; background: var(--control); border: 1px solid var(--border); color: var(--secondary);
  }
  .tag-accent { background: var(--accent-soft); border-color: transparent; color: var(--accent); }

  /* Tables */
  .table-wrap { overflow-x: auto; }
  table { width: 100%; border-collapse: collapse; font-size: 12.5px; }
  th { text-align: left; font-weight: 500; color: var(--muted); font-size: 11.5px; padding: 8px 10px; border-bottom: 1px solid var(--border); white-space: nowrap; }
  td { padding: 10px; border-bottom: 1px solid var(--border); vertical-align: top; }
  tr:last-child td { border-bottom: none; }
  tr:hover td { background: color-mix(in srgb, var(--surface-2) 55%, transparent); }

  /* Forms & Buttons */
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
  .actions { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
  .btn {
    display: inline-flex; align-items: center; justify-content: center; gap: 6px;
    padding: 6px 12px; border-radius: 8px; font: inherit; font-size: 12.5px; font-weight: 500;
    cursor: pointer; border: 1px solid var(--border); background: var(--surface-2); color: var(--text);
    text-decoration: none; transition: border-color .15s, opacity .15s;
  }
  .btn:hover { border-color: var(--border-strong); }
  .btn-primary { background: var(--accent); color: #fff; border-color: transparent; }
  .btn-danger { color: var(--danger); border-color: rgba(248,113,113,0.35); background: transparent; }
  .btn-ghost { background: transparent; border-color: transparent; color: var(--secondary); }
  .btn-ghost:hover { background: var(--surface-2); color: var(--text); border-color: transparent; }
  .alert { padding: 10px 12px; border-radius: 8px; margin-bottom: 14px; font-size: 13px; }
  .alert-ok { background: var(--live-soft); border: 1px solid rgba(34,197,94,0.3); color: var(--live); }
  .alert-err { background: var(--danger-soft); border: 1px solid rgba(248,113,113,0.3); color: var(--danger); }
  .empty { padding: 18px 8px; text-align: center; color: var(--muted); font-size: 12.5px; }
  .filter-bar { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 14px; }
  .filter-pill {
    padding: 5px 11px; border-radius: 8px; font-size: 12.5px; text-decoration: none;
    color: var(--secondary); background: var(--surface); border: 1px solid var(--border);
  }
  .filter-pill.active { background: var(--accent-soft); color: var(--accent); border-color: rgba(96,165,250,0.35); font-weight: 500; }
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
          <div class="card-head"><h2>附带句段上下文</h2></div>
          ${feedback.original_text ? `<div class="muted">原文</div><div class="quote">${esc(feedback.original_text)}</div>` : ""}
          ${feedback.translation_text ? `<div class="muted">译文</div><div class="quote">${esc(feedback.translation_text)}</div>` : ""}
        </div>`
      : "";

  let actionSection = "";
  if (feedback.status === "approved") {
    actionSection = `<div class="card">
      <div class="card-head"><h2>审批结果</h2></div>
      <p style="margin:0 0 12px">已批准并创建 GitHub Issue，避免重复建单。</p>
      ${feedback.github_issue_url ? `<a class="btn btn-primary" href="${esc(feedback.github_issue_url)}" target="_blank" rel="noopener">打开 GitHub Issue #${esc(feedback.github_issue_number)}</a>` : ""}
    </div>`;
  } else {
    const labelCheckboxes = ALL_REVIEW_LABELS.map((lbl) => {
      const checked = meta.defaultLabels.includes(lbl) ? "checked" : "";
      return `<label class="chip"><input type="checkbox" name="labels" value="${esc(lbl)}" ${checked}> ${esc(lbl)}</label>`;
    }).join("");

    actionSection = `<div class="card">
      <div class="card-head"><h2>快速审批并创建 GitHub Issue</h2></div>
      <form method="POST" action="/review/${encodeURIComponent(feedback.id)}/approve?sig=${encodeURIComponent(sig)}">
        <label for="title">GitHub Issue 标题</label>
        <input id="title" type="text" name="title" value="${esc(defaultTitle)}" required>
        <label>标签</label>
        <div class="labels-row">${labelCheckboxes}</div>
        <label for="reviewer_note">补充备注（可选）</label>
        <textarea id="reviewer_note" name="reviewer_note" rows="2" placeholder="可选：记录排查思路或优先级"></textarea>
        <div class="actions" style="margin-top:14px">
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
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:4px">
        <h1>${esc(meta.label)}</h1>
        <span class="badge badge-${esc(feedback.status)}">${esc(statusLabel)}</span>
      </div>
      <div class="muted mono">ID ${esc(feedback.id)} · ${esc(fmtTime(feedback.created_at))}</div>
      <div class="quote" style="margin-top:14px">${esc(feedback.note || "（用户未填写额外说明）")}</div>
      <div class="meta-grid">
        <div class="meta-item"><div class="meta-k">Lector 版本</div><div class="meta-v mono">v${esc(feedback.plugin_version || "-")}</div></div>
        <div class="meta-item"><div class="meta-k">Zotero / 系统</div><div class="meta-v">${esc(feedback.zotero_version || "-")} · ${esc(OS_LABELS[feedback.os_platform] || feedback.os_platform || "-")}</div></div>
        <div class="meta-item"><div class="meta-k">模型 / 供应商</div><div class="meta-v mono">${esc(feedback.model_id || "-")} (${esc(PROVIDER_LABELS[feedback.provider_type] || feedback.provider_type || "-")})</div></div>
        <div class="meta-item"><div class="meta-k">展示模式 / 入口</div><div class="meta-v">${esc(DISPLAY_MODE_LABELS[feedback.display_mode] || feedback.display_mode || "-")} · ${esc(feedback.source === "sentence_toolbar" ? "句级工具栏" : "关于页")}</div></div>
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
  <title>Lector 数据看板登录</title>
  <style>${BASE_CSS}</style>
</head>
<body>
  <div class="wrap-narrow" style="padding-top:84px">
    <div class="card" style="padding:24px">
      <div style="display:flex;align-items:center;gap:8px;margin-bottom:6px">
        <span class="brand-dot"></span>
        <h1>Lector 数据与反馈看板</h1>
      </div>
      <div class="muted" style="margin-bottom:16px">输入服务器 .env 中的 ADMIN_TOKEN 进入</div>
      ${errorMsg ? `<div class="alert alert-err">${esc(errorMsg)}</div>` : ""}
      <form method="POST" action="/admin/login">
        <label for="token">管理口令</label>
        <input id="token" type="password" name="token" required autofocus>
        <div class="actions" style="margin-top:16px">
          <button type="submit" class="btn btn-primary" style="width:100%">登录看板</button>
        </div>
      </form>
    </div>
  </div>
</body>
</html>`;
}

function renderTrendSvg(trend, windowDays) {
  if (!trend || trend.length === 0) return `<div class="empty">暂无趋势数据</div>`;
  const W = 760;
  const H = 168;
  const padL = 32;
  const padR = 16;
  const padT = 16;
  const padB = 28;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const maxEvents = Math.max(...trend.map((d) => d.events), 4);
  const maxClients = Math.max(...trend.map((d) => d.active_clients), 2);
  const stepX = trend.length > 1 ? plotW / (trend.length - 1) : plotW;
  const barW = Math.max(6, Math.min(22, (plotW / trend.length) * 0.45));

  const gridLines = [0, 0.5, 1].map((ratio) => {
    const y = (padT + plotH * (1 - ratio)).toFixed(1);
    const val = Math.round(maxEvents * ratio);
    return `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="var(--border)" stroke-dasharray="${ratio === 0 ? "" : "3 3"}" />
      <text x="${padL - 6}" y="${Number(y) + 3}" text-anchor="end" fill="var(--muted)" font-size="10">${val}</text>`;
  });

  const bars = [];
  const linePts = [];
  const dots = [];
  const xLabels = [];
  const labelEvery = trend.length > 16 ? 4 : trend.length > 10 ? 2 : 1;

  trend.forEach((d, idx) => {
    const cx = trend.length > 1 ? padL + idx * stepX : padL + plotW / 2;
    const bh = d.events > 0 ? Math.max(3, (d.events / maxEvents) * plotH) : 0;
    const by = padT + plotH - bh;
    bars.push(
      `<rect x="${(cx - barW / 2).toFixed(1)}" y="${by.toFixed(1)}" width="${barW.toFixed(1)}" height="${bh.toFixed(1)}" rx="3" fill="var(--accent)" fill-opacity="0.28" />`
    );

    const ly = padT + plotH - (d.active_clients / maxClients) * (plotH * 0.85);
    linePts.push(`${cx.toFixed(1)},${ly.toFixed(1)}`);

    dots.push(
      `<circle class="t-pt" cx="${cx.toFixed(1)}" cy="${ly.toFixed(1)}" r="${d.active_clients > 0 ? 3.5 : 2}" fill="${d.active_clients > 0 ? "var(--live)" : "var(--border-strong)"}" />` +
      `<rect class="t-hit" x="${(cx - Math.max(10, stepX / 2)).toFixed(1)}" y="${padT}" width="${Math.max(20, stepX).toFixed(1)}" height="${plotH}" fill="transparent" data-label="${esc(d.label)}" data-clients="${d.active_clients}" data-events="${d.events}" data-sentences="${d.sentences}" />`
    );

    if (idx % labelEvery === 0 || idx === trend.length - 1) {
      xLabels.push(
        `<text x="${cx.toFixed(1)}" y="${H - 8}" text-anchor="middle" fill="var(--muted)" font-size="10">${esc(d.label)}</text>`
      );
    }
  });

  const polyline = `<polyline fill="none" stroke="var(--live)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" points="${linePts.join(" ")}" />`;

  return `
    <div class="card">
      <div class="card-head">
        <div>
          <h2>活跃与上报趋势</h2>
          <span class="muted">${windowDays === 1 ? "按小时统计（近 24 小时 · 北京时间）" : `按日统计（近 ${windowDays} 天 · 北京时间）`}</span>
        </div>
        <div class="chart-legend">
          <span><span class="legend-dot" style="background:var(--live)"></span>活跃设备</span>
          <span><span class="legend-dot" style="background:var(--accent);opacity:.55"></span>上报事件数</span>
        </div>
      </div>
      <div class="chart-wrap" id="trend-wrap">
        <svg class="chart-svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">
          ${gridLines.join("")}
          ${bars.join("")}
          ${polyline}
          ${xLabels.join("")}
          ${dots.join("")}
        </svg>
        <div class="chart-tip" id="trend-tip"></div>
      </div>
    </div>
    <script>
      (function(){
        var wrap = document.getElementById('trend-wrap');
        var tip = document.getElementById('trend-tip');
        if (!wrap || !tip) return;
        wrap.querySelectorAll('.t-hit').forEach(function(el){
          el.addEventListener('mouseenter', function(ev){
            tip.innerHTML = '<strong>' + el.dataset.label + '</strong><br>' +
              '活跃设备：' + el.dataset.clients + '<br>' +
              '上报事件：' + el.dataset.events + '<br>' +
              '伴读句数：' + el.dataset.sentences;
            tip.style.display = 'block';
          });
          el.addEventListener('mousemove', function(ev){
            var r = wrap.getBoundingClientRect();
            var x = Math.min(r.width - 140, Math.max(8, ev.clientX - r.left + 12));
            var y = Math.max(6, ev.clientY - r.top - 52);
            tip.style.left = x + 'px';
            tip.style.top = y + 'px';
          });
          el.addEventListener('mouseleave', function(){ tip.style.display = 'none'; });
        });
      })();
    </script>
  `;
}

function renderBarCard(title, subtitle, items, { emptyText = "暂无数据", danger = false, unit = "" } = {}) {
  const head = `<div class="card-head"><div><h2>${esc(title)}</h2>${subtitle ? `<div class="muted">${esc(subtitle)}</div>` : ""}</div></div>`;
  if (!items || items.length === 0) {
    return `<div class="card">${head}<div class="empty">${esc(emptyText)}</div></div>`;
  }
  const max = Math.max(...items.map((i) => i.count), 1);
  const rows = items
    .map((item) => {
      const isZero = item.count === 0;
      const pct = isZero ? 0 : Math.max(5, Math.round((item.count / max) * 100));
      return `<div class="bar-row">
        <div class="bar-top">
          <div>
            <span class="bar-name ${isZero ? "zero" : ""}">${esc(item.label)}</span>
            ${item.desc ? `<span class="bar-desc">${esc(item.desc)}</span>` : ""}
          </div>
          <span class="bar-num mono">${esc(item.count)}${unit ? ` ${esc(unit)}` : ""}</span>
        </div>
        <div class="bar-track"><div class="bar-fill ${danger ? "danger" : ""} ${isZero ? "zero" : ""}" style="width:${pct}%"></div></div>
      </div>`;
    })
    .join("");
  return `<div class="card">${head}${rows}</div>`;
}

function formatPropsPills(eventName, props) {
  if (!props || typeof props !== "object") return `<span class="muted">—</span>`;
  const pills = [];
  for (const [k, v] of Object.entries(props)) {
    if (k === "feature") pills.push(`功能：${FEATURE_LABELS[v] || v}`);
    else if (k === "scene") pills.push(`场景：${SCENE_LABELS[v] || v}`);
    else if (k === "error_type") pills.push(`原因：${ERROR_TYPE_LABELS[v] || v}`);
    else if (k === "duration_sec") pills.push(`时长：${fmtDuration(v)}`);
    else if (k === "sentences_read") pills.push(`翻句：${v} 句`);
    else if (k === "cache_hits") pills.push(`缓存命中：${v}`);
    else if (k === "cache_misses") pills.push(`新译：${v}`);
    else if (k === "mode_switches") pills.push(`切模式：${v} 次`);
    else if (k === "success") pills.push(v ? "结果：连通" : "结果：失败");
    else if (k === "channel") pills.push(`通道：${v === "beta" ? "尝鲜版" : "稳定版"}`);
    else if (k === "has_update") pills.push(v ? "发现新版本" : "已是最新");
    else pills.push(`${k}: ${v}`);
  }
  if (!pills.length) return `<span class="muted">—</span>`;
  return pills.map((p) => `<span class="tag">${esc(p)}</span>`).join(" ");
}

export function renderAdminDashboard({
  tab = "overview",
  windowDays = 7,
  stats,
  feedbacks = [],
  recentEvents = [],
  statusFilter = "pending",
  eventFilter = "all",
  signFn,
}) {
  const days = Number(windowDays) || 7;
  const daysLabel = days === 1 ? "近 24 小时" : `近 ${days} 天`;
  const fbCounts = stats.feedback_counts || { pending: stats.pending_feedback, approved: 0, ignored: 0, all: stats.total_feedback };

  const topbar = `
    <header class="topbar">
      <div class="topbar-inner">
        <div style="display:flex;align-items:center;gap:18px;flex-wrap:wrap">
          <div class="brand"><span class="brand-dot"></span>Lector 数据看板</div>
          <nav class="nav">
            <a class="nav-link ${tab === "overview" ? "active" : ""}" href="/admin?tab=overview&days=${days}">总览</a>
            <a class="nav-link ${tab === "feedback" ? "active" : ""}" href="/admin?tab=feedback&status=${esc(statusFilter)}&days=${days}">
              用户反馈 ${fbCounts.pending > 0 ? `<span class="pill-count">${fbCounts.pending}</span>` : ""}
            </a>
            <a class="nav-link ${tab === "events" ? "active" : ""}" href="/admin?tab=events&days=${days}">埋点字典与实时流</a>
          </nav>
        </div>
        <div class="top-right">
          <div class="seg">
            <a class="${days === 1 ? "active" : ""}" href="/admin?tab=${esc(tab)}&days=1&status=${esc(statusFilter)}">24小时</a>
            <a class="${days === 7 ? "active" : ""}" href="/admin?tab=${esc(tab)}&days=7&status=${esc(statusFilter)}">7天</a>
            <a class="${days === 30 ? "active" : ""}" href="/admin?tab=${esc(tab)}&days=30&status=${esc(statusFilter)}">30天</a>
          </div>
          <a class="btn btn-ghost" href="/admin?tab=${esc(tab)}&days=${days}&status=${esc(statusFilter)}&event=${esc(eventFilter)}">刷新</a>
          <form method="POST" action="/admin/logout" style="margin:0"><button class="btn btn-ghost" type="submit">退出</button></form>
        </div>
      </div>
    </header>
  `;

  let mainContent = "";

  if (tab === "overview") {
    const kpiHtml = `
      <div class="kpi-grid">
        <div class="kpi">
          <div class="kpi-label"><span>活跃设备</span><span class="muted">${daysLabel}</span></div>
          <div class="kpi-val num">${esc(stats.window_clients)}</div>
          <div class="kpi-sub">24h ${esc(stats.dau)} · 7d ${esc(stats.wau)} · 30d ${esc(stats.mau)}</div>
        </div>
        <div class="kpi">
          <div class="kpi-label"><span>伴读会话</span><span class="muted">${daysLabel}</span></div>
          <div class="kpi-val num">${esc(stats.total_sessions)}</div>
          <div class="kpi-sub">单次均时长 ${esc(fmtDuration(stats.avg_session_sec))}</div>
        </div>
        <div class="kpi">
          <div class="kpi-label"><span>伴读句数</span><span class="muted">${daysLabel}</span></div>
          <div class="kpi-val num">${esc(stats.total_sentences_read)}</div>
          <div class="kpi-sub">场均 ${esc(stats.avg_sentences_per_session)} 句</div>
        </div>
        <div class="kpi">
          <div class="kpi-label"><span>译文缓存命中</span><span class="muted">复读省额度</span></div>
          <div class="kpi-val num">${stats.cache_hit_rate === null ? "—" : `${stats.cache_hit_rate}%`}</div>
          <div class="kpi-sub">会话结束时聚合计算</div>
        </div>
        <div class="kpi">
          <div class="kpi-label"><span>异常报错</span><span class="muted">${daysLabel}</span></div>
          <div class="kpi-val num" style="color:${stats.total_errors > 0 ? "var(--danger)" : "var(--live)"}">${esc(stats.total_errors)}</div>
          <div class="kpi-sub">${stats.total_errors > 0 ? "需关注下方报错排行" : "当前无报错记录"}</div>
        </div>
        <a class="kpi" href="/admin?tab=feedback&status=pending&days=${days}">
          <div class="kpi-label"><span>待审批反馈</span><span class="muted">点击处理 →</span></div>
          <div class="kpi-val num" style="color:${fbCounts.pending > 0 ? "var(--warn)" : "var(--text)"}">${esc(fbCounts.pending)}</div>
          <div class="kpi-sub">累计收到 ${esc(fbCounts.all)} 条反馈</div>
        </a>
      </div>
    `;

    const trendHtml = renderTrendSvg(stats.trend, days);

    const row1 = `
      <div class="grid-2">
        ${renderBarCard("核心功能使用排行", "完整列出全部 6 项核心功能（含 0 次项），便于观察采用率", stats.features, { unit: "次" })}
        ${renderBarCard("异常与报错分布", "按业务场景与失败原因聚合", stats.errors, { emptyText: "当前时间窗内无异常报错", danger: true, unit: "次" })}
      </div>
    `;

    const row2 = `
      <div class="grid-3">
        ${renderBarCard("插件版本分布", "按去重设备统计升级覆盖率", stats.versions, { unit: "台" })}
        <div class="card">
          <div class="card-head"><div><h2>系统与展示偏好</h2><div class="muted">按去重设备统计</div></div></div>
          <div class="muted" style="margin-bottom:8px">操作系统</div>
          ${stats.platforms.length
            ? stats.platforms.map((i) => `<div class="bar-row"><div class="bar-top"><span class="bar-name">${esc(i.label)}</span><span class="bar-num mono">${i.count} 台</span></div></div>`).join("")
            : `<div class="muted" style="margin-bottom:10px">暂无数据</div>`}
          <div class="muted" style="margin:14px 0 8px;padding-top:12px;border-top:1px solid var(--border)">译文展示模式</div>
          ${stats.display_modes.length
            ? stats.display_modes.map((i) => `<div class="bar-row"><div class="bar-top"><span class="bar-name">${esc(i.label)}</span><span class="bar-num mono">${i.count} 台</span></div></div>`).join("")
            : `<div class="muted">暂无数据</div>`}
        </div>
        ${renderBarCard("模型供应商分布", "按去重设备统计常用模型来源", stats.providers, { unit: "台" })}
      </div>
    `;

    const tipBanner =
      stats.total_events <= 5
        ? `<div class="card" style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;background:var(--surface-2)">
            <div>
              <div style="font-weight:500">想马上看清插件埋了哪些点？</div>
              <div class="muted">点右上角「埋点字典与实时流」可查看全部 6 项埋点定义与实时事件明细；在 Zotero 里启用并关闭一次伴读，这里立刻就会出现完整会话数据。</div>
            </div>
            <a class="btn btn-primary" href="/admin?tab=events&days=${days}">查看埋点字典与实时流</a>
          </div>`
        : "";

    mainContent = `${kpiHtml}${tipBanner}${trendHtml}${row1}${row2}`;
  } else if (tab === "feedback") {
    const filters = [
      ["pending", `待审批 (${fbCounts.pending})`],
      ["approved", `已建 Issue (${fbCounts.approved})`],
      ["ignored", `已忽略 (${fbCounts.ignored})`],
      ["all", `全部 (${fbCounts.all})`],
    ]
      .map(
        ([k, label]) =>
          `<a class="filter-pill ${statusFilter === k ? "active" : ""}" href="/admin?tab=feedback&status=${k}&days=${days}">${label}</a>`
      )
      .join("");

    const cards =
      feedbacks.length === 0
        ? `<div class="card"><div class="empty">当前筛选下暂无用户反馈</div></div>`
        : feedbacks
            .map((fb) => {
              const meta = CATEGORY_META[fb.category] || CATEGORY_META.other;
              const sig = signFn(fb.id);
              const reviewHref = `/review/${encodeURIComponent(fb.id)}?sig=${encodeURIComponent(sig)}`;
              const ignoreAction = `/review/${encodeURIComponent(fb.id)}/ignore?sig=${encodeURIComponent(sig)}`;
              return `<div class="card" id="feedback-${esc(fb.id)}">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:8px">
                  <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
                    <strong>${esc(meta.label)}</strong>
                    <span class="tag">${esc(fb.source === "sentence_toolbar" ? "句级悬浮工具栏" : "关于页")}</span>
                    <span class="tag mono">v${esc(fb.plugin_version || "-")}</span>
                    ${fb.model_id ? `<span class="tag mono">${esc(fb.model_id)}</span>` : ""}
                    <span class="muted mono">${esc(fmtTime(fb.created_at))}</span>
                  </div>
                  <span class="badge badge-${esc(fb.status)}">${esc(fb.status === "approved" ? `Issue #${fb.github_issue_number}` : fb.status === "ignored" ? "已忽略" : "待审批")}</span>
                </div>
                <div style="margin-bottom:10px">${esc(fb.note || "（用户未填写额外说明）")}</div>
                ${fb.original_text ? `<div class="quote"><div class="muted" style="margin-bottom:4px">附带原文</div>${esc(fb.original_text)}</div>` : ""}
                ${fb.translation_text ? `<div class="quote" style="border-left-color:var(--live)"><div class="muted" style="margin-bottom:4px">附带译文</div>${esc(fb.translation_text)}</div>` : ""}
                <div class="actions" style="margin-top:12px">
                  <a class="btn btn-primary" href="${reviewHref}">${fb.status === "approved" ? "查看详情" : "审批并建 Issue"}</a>
                  ${fb.github_issue_url ? `<a class="btn" href="${esc(fb.github_issue_url)}" target="_blank" rel="noopener">打开 GitHub #${esc(fb.github_issue_number)}</a>` : ""}
                  ${fb.status === "pending" ? `<form method="POST" action="${ignoreAction}" style="margin:0"><button class="btn btn-danger" type="submit">忽略</button></form>` : ""}
                </div>
              </div>`;
            })
            .join("");

    mainContent = `
      <div class="filter-bar">${filters}</div>
      ${cards}
    `;
  } else {
    // Tab 3: Telemetry Dictionary + Live Event Stream
    const dictRows = EVENT_CATALOG.map((def) => {
      const winCnt = stats.event_window_counts?.[def.name] || 0;
      const allCnt = stats.event_all_counts?.[def.name] || 0;
      return `<tr>
        <td>
          <div style="font-weight:600">${esc(def.label)}</div>
          <div class="mono muted" style="margin-top:2px">${esc(def.name)}</div>
        </td>
        <td class="secondary">${esc(def.trigger)}</td>
        <td>${def.fields.map((f) => `<span class="tag mono" style="margin:0 4px 4px 0">${esc(f)}</span>`).join("")}</td>
        <td class="secondary">${esc(def.purpose)}</td>
        <td class="mono" style="white-space:nowrap">
          <strong>${winCnt}</strong> <span class="muted">/ 累计 ${allCnt}</span>
        </td>
      </tr>`;
    }).join("");

    const evFilters = [
      ["all", "全部事件"],
      ...EVENT_CATALOG.map((e) => [e.name, `${e.label} (${stats.event_all_counts?.[e.name] || 0})`]),
    ]
      .map(
        ([k, label]) =>
          `<a class="filter-pill ${eventFilter === k ? "active" : ""}" href="/admin?tab=events&days=${days}&event=${encodeURIComponent(k)}">${esc(label)}</a>`
      )
      .join("");

    const streamRows =
      recentEvents.length === 0
        ? `<tr><td colspan="5" class="empty">暂无落库事件</td></tr>`
        : recentEvents
            .map(
              (ev) => `<tr>
                <td class="mono muted" style="white-space:nowrap">${esc(fmtTime(ev.received_at))}</td>
                <td>
                  <span class="tag tag-accent">${esc(EVENT_LABEL_MAP[ev.event_name] || ev.event_name)}</span>
                  <div class="mono muted" style="margin-top:3px;font-size:11px">${esc(ev.event_name)}</div>
                </td>
                <td class="mono muted" style="white-space:nowrap">${esc(shortClient(ev.client_id))}</td>
                <td style="white-space:nowrap">
                  ${ev.plugin_version ? `<span class="tag mono">v${esc(ev.plugin_version)}</span> ` : ""}
                  ${ev.os_platform ? `<span class="tag">${esc(OS_LABELS[ev.os_platform] || ev.os_platform)}</span> ` : ""}
                  ${ev.display_mode ? `<span class="tag">${esc(DISPLAY_MODE_LABELS[ev.display_mode] || ev.display_mode)}</span> ` : ""}
                  ${ev.provider_type ? `<span class="tag">${esc(PROVIDER_LABELS[ev.provider_type] || ev.provider_type)}</span>` : ""}
                </td>
                <td>${formatPropsPills(ev.event_name, ev.props)}</td>
              </tr>`
            )
            .join("");

    mainContent = `
      <div class="card">
        <div class="card-head">
          <div>
            <h2>全部 6 项埋点清单（服务端严格白名单）</h2>
            <div class="muted">仅采集以下匿名事件与白名单字段，绝不存储论文正文、译文或密钥</div>
          </div>
          <span class="tag">${daysLabel} / 历史累计</span>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th style="width:170px">事件名称</th>
                <th style="width:220px">触发时机</th>
                <th style="width:240px">白名单字段</th>
                <th>产品洞察用途</th>
                <th style="width:110px">触发次数</th>
              </tr>
            </thead>
            <tbody>${dictRows}</tbody>
          </table>
        </div>
      </div>

      <div class="card">
        <div class="card-head">
          <div>
            <h2>最近 50 条实时事件流</h2>
            <div class="muted">在 Zotero 中操作并关闭伴读后刷新此处，可立即验证埋点上报</div>
          </div>
        </div>
        <div class="filter-bar">${evFilters}</div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th style="width:130px">时间（北京时间）</th>
                <th style="width:140px">事件</th>
                <th style="width:110px">匿名设备</th>
                <th style="width:240px">运行环境</th>
                <th>事件明细</th>
              </tr>
            </thead>
            <tbody>${streamRows}</tbody>
          </table>
        </div>
      </div>
    `;
  }

  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Lector 数据看板</title>
  <style>${BASE_CSS}</style>
</head>
<body>
  ${topbar}
  <main class="wrap">${mainContent}</main>
</body>
</html>`;
}
