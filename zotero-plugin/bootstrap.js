/* global Zotero, Services, Components */

const PLUGIN_ID = "lector@dikkoo.local";
const PLUGIN_VERSION = "0.5.2";
const UPDATE_MANIFEST_URL = "https://raw.githubusercontent.com/DikkooXie/lector/main/update.json";
const UPDATE_BETA_MANIFEST_URL = "https://raw.githubusercontent.com/DikkooXie/lector/main/update-beta.json";
const RELEASES_PAGE_URL = "https://github.com/DikkooXie/lector/releases/latest";
const REPO_URL = "https://github.com/DikkooXie/lector";
let PLUGIN_ROOT_URI = "";
let LECTOR_TW_CSS = "";
const DISPLAY_MODE_PREF_KEY = "extensions.lector.displayMode";
const ASK_WIDTH_PREF_KEY = "extensions.lector.askSidebarWidth";
const ASK_MODEL_PREF_KEY = "extensions.lector.askModel";
const ASK_EFFORT_PREF_KEY = "extensions.lector.askEffort";
const SIDEBAR_MODE_PREF_KEY = "extensions.lector.sidebarMode";
const ANNOTATION_STYLE_PREF_KEY = "extensions.lector.annotationStyleConfig";
const BACKEND_CONFIG_PREF_KEY = "extensions.lector.backendConfig";
const LAST_UPDATE_CHECK_PREF_KEY = "extensions.lector.lastUpdateCheckAt";
const UPDATE_CHANNEL_PREF_KEY = "extensions.lector.updateChannel";
const TELEMETRY_API_BASE = "https://lector-api.dikkoo.top";
const TELEMETRY_ENABLED_PREF_KEY = "extensions.lector.telemetryEnabled";
const TELEMETRY_NOTICE_ACK_PREF_KEY = "extensions.lector.telemetryNoticeAcked";
const TELEMETRY_CLIENT_ID_PREF_KEY = "extensions.lector.telemetryClientId";

const ALL_EFFORTS = ["off", "low", "medium", "high", "xhigh"];
const THINKING_EFFORT_META = {
  off: { id: "off", label: "关", desc: "直接作答，不额外思考", level: 0 },
  low: { id: "low", label: "低", desc: "响应最快", level: 1 },
  medium: { id: "medium", label: "中", desc: "速度与深度均衡", level: 2 },
  high: { id: "high", label: "高", desc: "深度推理分析", level: 3 },
  xhigh: { id: "xhigh", label: "极高", desc: "旗舰级深度思考", level: 4 }
};

const TRANSLATION_STRATEGIES = [
  { id: "auto", label: "自动", desc: "CLI 走整页批量省次数，API 走轻量预加载" },
  { id: "page_batch", label: "整页批量", desc: "1 次请求翻译整页（至多 12 句），最省额度" },
  { id: "prefetch", label: "轻量预加载", desc: "读当前句时后台预翻后 3 句，翻句几乎零等待" },
  { id: "single", label: "按需单句", desc: "翻到哪句才翻译哪句，零后台请求" }
];

const LECTOR_SVG = {
  chat: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a8 8 0 0 1-8 8H5l-2 2V12a8 8 0 1 1 18 0z"/></svg>`,
  note: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>`,
  book: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>`,
  plug: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22v-5"/><path d="M9 8V2"/><path d="M15 8V2"/><path d="M18 8v5a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4V8Z"/></svg>`,
  sliders: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><line x1="4" y1="7" x2="20" y2="7"/><circle cx="9" cy="7" r="2" fill="currentColor"/><line x1="4" y1="17" x2="20" y2="17"/><circle cx="15" cy="17" r="2" fill="currentColor"/></svg>`,
  info: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 16v-4"/><circle cx="12" cy="8.2" r="0.8" fill="currentColor" stroke="none"/></svg>`,
  alert: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 8v4.5"/><circle cx="12" cy="16" r="0.8" fill="currentColor" stroke="none"/></svg>`,
  refresh: `<svg width="13.5" height="13.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-2.64-6.36"/><polyline points="21 3 21 9 15 9"/></svg>`,
  edit: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>`,
  copy: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`,
  ext: `<svg width="11.5" height="11.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17L17 7"/><path d="M8 7h9v9"/></svg>`,
  grip: `<svg width="12" height="12" viewBox="0 0 16 16" fill="currentColor"><circle cx="5.5" cy="4" r="1.1"/><circle cx="10.5" cy="4" r="1.1"/><circle cx="5.5" cy="8" r="1.1"/><circle cx="10.5" cy="8" r="1.1"/><circle cx="5.5" cy="12" r="1.1"/><circle cx="10.5" cy="12" r="1.1"/></svg>`,
  chevron: `<svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 6.5L8 10l3.5-3.5"/></svg>`,
  chevronRight: `<svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6.5 4.5L10 8l-3.5 3.5"/></svg>`,
  prev: `<svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M10 3.5L5.5 8 10 12.5"/></svg>`,
  next: `<svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3.5L10.5 8 6 12.5"/></svg>`,
  locate: `<svg width="12.5" height="12.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="8" cy="8" r="4.5"/><circle cx="8" cy="8" r="1.4" fill="currentColor" stroke="none"/><path d="M8 1.5v2M8 12.5v2M1.5 8h2M12.5 8h2"/></svg>`,
  arrowUp: `<svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M8 12.5V3.5"/><path d="M4 7.5L8 3.5l4 4"/></svg>`,
  check: `<svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 8.5L6.5 11.5 12.5 4.8"/></svg>`,
  plus: `<svg width="13.5" height="13.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M8 3.5v9M3.5 8h9"/></svg>`,
  close: `<svg width="12.5" height="12.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M4.5 4.5l7 7M11.5 4.5l-7 7"/></svg>`,
  send: `<svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M8 13V3"/><path d="M3.5 7.5L8 3l4.5 4.5"/></svg>`,
  agy: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none"><path d="M5.1 19.6c-1.1.7-2.2-.2-1.5-1.4L10.3 5.3c.7-1.4 2.7-1.4 3.4 0l6.7 12.9c.7 1.2-.4 2.1-1.5 1.4-2.4-1.6-4.4-4-6.9-4s-4.5 2.4-6.9 4z" fill="#4285F4"/><path d="M12 4.3c.7 0 1.3.4 1.7 1l6.7 12.9c.7 1.2-.4 2.1-1.5 1.4-2.4-1.6-4.4-4-6.9-4V4.3z" fill="#7AB0FF" fill-opacity="0.45"/></svg>`,
  codex: `<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M22.28 9.82a5.98 5.98 0 0 0-.52-4.91 6.05 6.05 0 0 0-6.51-2.9A6.07 6.07 0 0 0 4.98 4.18a5.98 5.98 0 0 0-4 2.9 6.05 6.05 0 0 0 .74 7.1 5.98 5.98 0 0 0 .51 4.91 6.05 6.05 0 0 0 6.51 2.9 5.98 5.98 0 0 0 4.5 2.01 6.06 6.06 0 0 0 5.77-4.21 5.99 5.99 0 0 0 4-2.9 6.06 6.06 0 0 0-.73-7.07zm-9.02 12.61a4.48 4.48 0 0 1-2.88-1.04l.14-.08 4.78-2.76a.8.8 0 0 0 .39-.68v-6.74l2.02 1.17a.07.07 0 0 1 .04.05v5.58a4.5 4.5 0 0 1-4.49 4.5zm-9.66-4.13a4.47 4.47 0 0 1-.54-3.01l.14.09 4.78 2.76a.77.77 0 0 0 .78 0l5.84-3.37v2.33a.08.08 0 0 1-.03.06l-4.84 2.79a4.5 4.5 0 0 1-6.13-1.65zM2.34 7.9a4.49 4.49 0 0 1 2.37-1.97V11.6a.77.77 0 0 0 .39.68l5.81 3.35-2.02 1.17a.08.08 0 0 1-.07 0l-4.83-2.79A4.5 4.5 0 0 1 2.34 7.9zm16.6 3.86-5.84-3.37 2.02-1.16a.08.08 0 0 1 .07 0l4.83 2.79a4.49 4.49 0 0 1-.68 8.1v-5.68a.79.79 0 0 0-.4-.68zm2.01-3.02-.14-.09-4.77-2.78a.78.78 0 0 0-.79 0L9.41 9.23V6.9a.07.07 0 0 1 .03-.06l4.83-2.79a4.5 4.5 0 0 1 6.68 4.66zM8.31 12.86l-2.02-1.16a.08.08 0 0 1-.04-.06V6.07a4.5 4.5 0 0 1 7.38-3.45l-.14.08-4.78 2.76a.8.8 0 0 0-.39.68zm1.1-2.37 2.6-1.5 2.6 1.5v3l-2.6 1.5-2.6-1.5z"/></svg>`,
  deepseek: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none"><path d="M21.4 9.5c-.7-1.6-2.4-1.8-3.4-.6-.5.6-.8 1.4-1.3 1.9-.6.5-1.5.2-2.2-.6-1.1-1.3-2.7-2.8-5.1-2.8-2.9 0-5.4 2.1-6.2 4.8-.6 2.1-.1 4.5 1.7 5.8 1.9 1.4 4.8 1.6 7.4.8 2.5-.8 4.5-2.7 5.8-4.8.7-1.1 1.6-1.5 2.6-1.7.8-.2 1.1-1.6.7-2.8z" fill="#4D6BFE"/><path d="M9.6 11.4c-.9-.4-2.1-.1-2.6.8-.4.8-.1 1.9.7 2.4 1 .6 2.4.3 3.2-.4.3-.3.3-.8 0-1.1-.4-.5-.8-1.4-1.3-1.7z" fill="#A5B4FC"/><circle cx="7.4" cy="11.2" r="0.85" fill="#FFFFFF"/></svg>`,
  api: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><rect x="4" y="4" width="16" height="16" rx="4"/><path d="M9 12h6M12 9v6"/></svg>`
};

function getProviderLogoHtml(iconKey, size = 14) {
  const raw = LECTOR_SVG[iconKey] || LECTOR_SVG.api;
  return `<span class="inline-flex items-center justify-center shrink-0" style="width:${size}px;height:${size}px;">${raw.replace(/width="16" height="16"/g, `width="${size}" height="${size}"`)}</span>`;
}

function maskApiKey(k) {
  const s = String(k || "").trim();
  if (!s) return "";
  if (s.length <= 10) return "••••••••";
  return `${s.slice(0, 5)}••••${s.slice(-4)}`;
}

// Single Source of Truth Tailwind Component Class Tokens
const LECTOR_CLS = {
  input: "h-[30px] px-2.5 rounded-[8px] border border-lector-border bg-lector-control text-lector-text text-[12.5px] placeholder:text-lector-muted outline-none focus:border-lector-focus transition-colors",
  btnGhost: "inline-flex items-center justify-center gap-1 h-[28px] px-2 rounded-[6px] border-0 bg-transparent text-lector-secondary text-[12px] font-medium cursor-pointer hover:bg-lector-hover hover:text-lector-text disabled:opacity-35 disabled:cursor-default transition-colors whitespace-nowrap",
  btnIcon: "inline-flex items-center justify-center w-[26px] h-[26px] p-0 rounded-[6px] border-0 bg-transparent text-lector-secondary cursor-pointer hover:bg-lector-hover hover:text-lector-text disabled:opacity-35 disabled:cursor-default transition-colors shrink-0",
  btnSoft: "inline-flex items-center justify-center gap-1 h-[28px] px-2.5 rounded-[6px] border border-lector-border bg-lector-control text-lector-text text-[12px] font-medium cursor-pointer hover:bg-lector-hover disabled:opacity-35 transition-colors whitespace-nowrap",
  pillAction: "inline-flex items-center gap-1 h-[26px] px-2.5 rounded-[7px] border-0 bg-lector-hover hover:bg-lector-active text-[12px] font-medium cursor-pointer transition-colors whitespace-nowrap",
  select: "inline-flex items-center justify-between gap-2 h-[30px] px-2.5 rounded-[8px] border border-lector-border bg-lector-control text-lector-text text-[12.5px] cursor-pointer hover:bg-lector-hover transition-colors min-w-0",
  selectGhost: "inline-flex items-center gap-1.5 h-[26px] px-2 rounded-[7px] border-0 bg-transparent text-lector-secondary text-[12px] cursor-pointer hover:bg-lector-hover hover:text-lector-text transition-colors min-w-0",
  segBtn: (active) => `h-[24px] px-2.5 rounded-[6px] border-0 text-[12px] cursor-pointer transition-colors whitespace-nowrap ${active ? "bg-lector-popover text-lector-text font-medium shadow-sm" : "bg-transparent text-lector-secondary hover:text-lector-text"}`
};

const AGY_MODEL_FAMILIES = [
  { id: "gemini-4-hydrogen", name: "gemini-4-hydrogen", tag: "快速", efforts: ALL_EFFORTS.slice(), defaultEffort: "low" },
  { id: "gemini-4-carbon", name: "gemini-4-carbon", tag: "均衡", efforts: ALL_EFFORTS.slice(), defaultEffort: "low" },
  { id: "gemini-4-neon", name: "gemini-4-neon", tag: "旗舰", efforts: ALL_EFFORTS.slice(), defaultEffort: "medium" },
  { id: "gemini-helium", name: "gemini-helium", tag: "轻量", efforts: ALL_EFFORTS.slice(), defaultEffort: "low" },
  { id: "claude-sonnet-5-5", name: "claude-sonnet-5-5", tag: "细腻", efforts: ALL_EFFORTS.slice(), defaultEffort: "low" },
  { id: "claude-opus-5-5", name: "claude-opus-5-5", tag: "深度", efforts: ALL_EFFORTS.slice(), defaultEffort: "low" }
];

const CODEX_DEFAULT_MODELS = [
  { id: "gpt-5.4", name: "gpt-5.4", tag: "旗舰", efforts: ALL_EFFORTS.slice(), defaultEffort: "medium" },
  { id: "gpt-5.3-codex", name: "gpt-5.3-codex", tag: "均衡", efforts: ALL_EFFORTS.slice(), defaultEffort: "medium" },
  { id: "gpt-5.2-codex", name: "gpt-5.2-codex", tag: "稳定", efforts: ALL_EFFORTS.slice(), defaultEffort: "medium" },
  { id: "o4-mini", name: "o4-mini", tag: "快速", efforts: ALL_EFFORTS.slice(), defaultEffort: "low" }
];

const BUILTIN_CLI_SOURCES = {
  agy: {
    id: "agy",
    name: "Antigravity CLI",
    shortName: "AGY",
    icon: "agy",
    binaryName: "agy",
    defaultEnabled: true,
    defaultModels: AGY_MODEL_FAMILIES.map((m) => m.id)
  },
  codex: {
    id: "codex",
    name: "Codex CLI",
    shortName: "Codex",
    icon: "codex",
    binaryName: "codex",
    defaultEnabled: false,
    defaultModels: CODEX_DEFAULT_MODELS.map((m) => m.id)
  }
};

const BUILTIN_DIRECT_PROVIDERS = [
  {
    id: "deepseek",
    name: "DeepSeek",
    shortName: "DeepSeek",
    icon: "deepseek",
    baseUrl: "https://api.deepseek.com/v1",
    keyUrl: "https://platform.deepseek.com/api_keys",
    defaultModels: ["deepseek-chat", "deepseek-reasoner"]
  }
];

const LEGACY_PRESET_MAP = {
  openai: { name: "OpenAI", baseUrl: "https://api.openai.com/v1", keyUrl: "https://platform.openai.com/api-keys" },
  openrouter: { name: "OpenRouter", baseUrl: "https://openrouter.ai/api/v1", keyUrl: "https://openrouter.ai/keys" },
  siliconflow: { name: "硅基流动", baseUrl: "https://api.siliconflow.cn/v1", keyUrl: "https://cloud.siliconflow.cn/account/ak" }
};

const ZOTERO_ANNOTATION_COLORS = [
  { hex: "#ffd400", name: "黄" },
  { hex: "#5fb236", name: "绿" },
  { hex: "#2ea8e5", name: "蓝" },
  { hex: "#a28ae5", name: "紫" },
  { hex: "#ff6666", name: "红" },
  { hex: "#f19837", name: "橙" },
  { hex: "#e56eee", name: "粉" },
  { hex: "#aaaaaa", name: "灰" }
];

const ANNOTATION_CATEGORIES = [
  { id: "vocab", label: "词义表达", desc: "生词、熟词生义、固定搭配" },
  { id: "syntax", label: "句式逻辑", desc: "长难句拆解、代词指代、上下文逻辑" },
  { id: "concept", label: "核心方法", desc: "专有术语定义、核心机制、创新方法" },
  { id: "insight", label: "关键要点", desc: "重要结论、设计直觉、核心观点" },
  { id: "caveat", label: "局限疑点", desc: "局限假设、易混辨析、存疑待核" }
];

const ANNOTATION_STYLE_TEMPLATES = {
  default: {
    id: "default",
    name: "默认分层",
    desc: "语言下划线 + 内容高亮",
    categories: {
      vocab: { type: "underline", color: "#a28ae5", defaultTag: "词义表达" },
      syntax: { type: "underline", color: "#2ea8e5", defaultTag: "句式逻辑" },
      concept: { type: "highlight", color: "#5fb236", defaultTag: "核心方法" },
      insight: { type: "highlight", color: "#ffd400", defaultTag: "关键要点" },
      caveat: { type: "highlight", color: "#ff6666", defaultTag: "局限疑点" }
    }
  },
  classic_highlight: {
    id: "classic_highlight",
    name: "经典全高亮",
    desc: "全部荧光高亮，扫读醒目",
    categories: {
      vocab: { type: "highlight", color: "#a28ae5", defaultTag: "词义表达" },
      syntax: { type: "highlight", color: "#2ea8e5", defaultTag: "句式逻辑" },
      concept: { type: "highlight", color: "#5fb236", defaultTag: "核心方法" },
      insight: { type: "highlight", color: "#ffd400", defaultTag: "关键要点" },
      caveat: { type: "highlight", color: "#ff6666", defaultTag: "局限疑点" }
    }
  },
  minimal_underline: {
    id: "minimal_underline",
    name: "静谧全下划线",
    desc: "全部细下划线，页面最克制",
    categories: {
      vocab: { type: "underline", color: "#a28ae5", defaultTag: "词义表达" },
      syntax: { type: "underline", color: "#2ea8e5", defaultTag: "句式逻辑" },
      concept: { type: "underline", color: "#5fb236", defaultTag: "核心方法" },
      insight: { type: "underline", color: "#f19837", defaultTag: "关键要点" },
      caveat: { type: "underline", color: "#ff6666", defaultTag: "局限疑点" }
    }
  }
};

function hexToRgba(hex, alpha) {
  const clean = String(hex || "#ffd400").replace("#", "");
  if (clean.length !== 6) return `rgba(255, 212, 0, ${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function cloneTemplateConfig(templateId) {
  const tpl = ANNOTATION_STYLE_TEMPLATES[templateId] || ANNOTATION_STYLE_TEMPLATES.default;
  const categories = {};
  for (const cat of ANNOTATION_CATEGORIES) {
    categories[cat.id] = Object.assign({}, tpl.categories[cat.id]);
  }
  return { templateId: tpl.id, categories };
}

const DEFAULT_ASK_MODELS = AGY_MODEL_FAMILIES.map((m) => ({
  id: `cli::agy::${m.id}`,
  rawModelId: m.id,
  name: m.name,
  tag: m.tag,
  sourceKind: "cli",
  sourceId: "agy",
  providerName: "Antigravity CLI",
  efforts: m.efforts.slice(),
  defaultEffort: m.defaultEffort,
  effortMode: "agy_suffix"
}));

// 6-color academic palette: exact 1-to-1 color pairing between PDF English chunks and natural-order Chinese chunks
const CHUNK_PALETTE = [
  { color: "#2563EB", bg: "rgba(37, 99, 235, 0.16)", activeBg: "rgba(37, 99, 235, 0.34)" },   // Blue
  { color: "#059669", bg: "rgba(5, 150, 105, 0.16)", activeBg: "rgba(5, 150, 105, 0.34)" },   // Emerald
  { color: "#D97706", bg: "rgba(217, 119, 6, 0.16)", activeBg: "rgba(217, 119, 6, 0.34)" },   // Amber
  { color: "#7C3AED", bg: "rgba(124, 58, 237, 0.16)", activeBg: "rgba(124, 58, 237, 0.34)" }, // Violet
  { color: "#E11D48", bg: "rgba(225, 29, 72, 0.15)", activeBg: "rgba(225, 29, 72, 0.32)" },   // Rose
  { color: "#0891B2", bg: "rgba(8, 145, 178, 0.16)", activeBg: "rgba(8, 145, 178, 0.34)" }    // Teal
];

function paletteForID(id) {
  const n = Math.max(0, (Number(id) || 1) - 1);
  return CHUNK_PALETTE[n % CHUNK_PALETTE.length];
}

// Unicode calligraphic map for \mathcal{A..Z}
const MATHCAL_MAP = {
  A: "𝒜", B: "ℬ", C: "𝒞", D: "𝒟", E: "ℰ", F: "ℱ", G: "𝒢", H: "ℋ", I: "ℐ",
  J: "𝒥", K: "𝒦", L: "ℒ", M: "ℳ", N: "𝒩", O: "𝒪", P: "𝒫", Q: "𝒬", R: "ℛ",
  S: "𝒮", T: "𝒯", U: "𝒰", V: "𝒱", W: "𝒲", X: "𝒳", Y: "𝒴", Z: "𝒵"
};

const MATHBB_MAP = {
  R: "ℝ", N: "ℕ", Z: "ℤ", Q: "ℚ", C: "ℂ", E: "𝔼", P: "ℙ"
};

const LATEX_SYMBOLS = {
  "\\le": "≤", "\\leq": "≤", "\\ge": "≥", "\\geq": "≥", "\\neq": "≠", "\\approx": "≈",
  "\\to": "→", "\\rightarrow": "→", "\\leftarrow": "←", "\\Rightarrow": "⇒", "\\leftrightarrow": "↔",
  "\\in": "∈", "\\notin": "∉", "\\subset": "⊂", "\\subseteq": "⊆", "\\cup": "∪", "\\cap": "∩",
  "\\times": "×", "\\cdot": "·", "\\pm": "±", "\\infty": "∞", "\\forall": "∀", "\\exists": "∃",
  "\\sum": "∑", "\\prod": "∏", "\\alpha": "α", "\\beta": "β", "\\gamma": "γ", "\\delta": "δ",
  "\\epsilon": "ε", "\\varepsilon": "ε", "\\theta": "θ", "\\lambda": "λ", "\\mu": "μ",
  "\\pi": "π", "\\sigma": "σ", "\\tau": "τ", "\\phi": "φ", "\\omega": "ω", "\\Delta": "Δ", "\\Sigma": "Σ"
};

const UPRIGHT_MATH_WORDS = new Set([
  "min", "max", "arg", "log", "exp", "sin", "cos", "tan", "lim", "sup", "inf", "det", "dim", "mod", "Pr", "Reject", "otherwise"
]);

let activeControllers = new Map();

// MARK: - Unified Model Sources (Equalized CLI + OpenAI-Compatible API), Scene Routing & Native Zotero Subprocess Runners

function getDefaultCLISource(cliId) {
  const def = BUILTIN_CLI_SOURCES[cliId];
  return {
    id: def.id,
    enabled: !!def.defaultEnabled,
    binaryPath: "",
    enabledModels: def.defaultModels.slice(),
    fetchedModels: [],
    customModels: []
  };
}

function normalizeStringList(arr, fallback = []) {
  const seen = new Set();
  const out = [];
  for (const item of Array.isArray(arr) ? arr : fallback) {
    const clean = String(item || "").trim();
    if (clean && !seen.has(clean)) {
      seen.add(clean);
      out.push(clean);
    }
  }
  return out;
}

function normalizeCLISource(raw, cliId) {
  const def = getDefaultCLISource(cliId);
  if (!raw || typeof raw !== "object") return def;
  return {
    id: cliId,
    enabled: typeof raw.enabled === "boolean" ? raw.enabled : def.enabled,
    binaryPath: typeof raw.binaryPath === "string" ? raw.binaryPath.trim() : "",
    enabledModels: normalizeStringList(raw.enabledModels, def.enabledModels),
    fetchedModels: normalizeStringList(raw.fetchedModels, []),
    customModels: normalizeStringList(raw.customModels, [])
  };
}

function normalizeApiKeyEntry(raw, index = 0) {
  if (!raw || typeof raw !== "object") return null;
  const value = String(raw.value || raw.key || "").trim();
  if (!value) return null;
  const id = String(raw.id || `k_${index}_${Date.now().toString(36)}`).trim();
  const label = String(raw.label || `账号 ${index + 1}`).trim();
  return {
    id,
    label,
    value,
    enabled: typeof raw.enabled === "boolean" ? raw.enabled : true
  };
}

function normalizeEffortValue(val, allowFollow = false, fallback = "low") {
  const s = String(val || "").trim().toLowerCase();
  if (allowFollow && s === "follow_default") return "follow_default";
  if (ALL_EFFORTS.includes(s)) return s;
  return fallback;
}

function getDefaultBackendConfig() {
  return {
    version: 4,
    defaults: {
      defaultModel: "",
      defaultEffort: "low",
      translationModel: "follow_default",
      translationEffort: "follow_default",
      translationStrategy: "auto",
      askModel: "follow_default",
      askEffort: "medium",
      classifyModel: "follow_default",
      classifyEffort: "follow_default"
    },
    cliSources: {
      agy: getDefaultCLISource("agy"),
      codex: getDefaultCLISource("codex")
    },
    providers: BUILTIN_DIRECT_PROVIDERS.map((p) => ({
      id: p.id,
      name: p.name,
      shortName: p.shortName || p.name,
      icon: p.icon || "api",
      enabled: true,
      baseUrl: p.baseUrl,
      keyUrl: p.keyUrl || "",
      apiKeys: [],
      enabledModels: p.defaultModels.slice(),
      fetchedModels: [],
      customModels: [],
      isBuiltin: true
    }))
  };
}

function normalizeProviderEntry(raw, fallback = null) {
  const id = String(raw?.id || fallback?.id || `custom_${Date.now().toString(36)}`).trim();
  const legacyMeta = LEGACY_PRESET_MAP[id] || null;
  const name = String(raw?.name || fallback?.name || legacyMeta?.name || id).trim();
  const shortName = String(raw?.shortName || fallback?.shortName || name.slice(0, 8)).trim();
  const icon = String(raw?.icon || fallback?.icon || (id === "deepseek" ? "deepseek" : "api")).trim();
  const baseUrl = String(raw?.baseUrl ?? fallback?.baseUrl ?? legacyMeta?.baseUrl ?? "").trim();
  const keyUrl = String(raw?.keyUrl ?? fallback?.keyUrl ?? legacyMeta?.keyUrl ?? "").trim();
  const enabled = typeof raw?.enabled === "boolean" ? raw.enabled : true;

  let apiKeys = [];
  if (Array.isArray(raw?.apiKeys)) {
    raw.apiKeys.forEach((entry, idx) => {
      const norm = normalizeApiKeyEntry(entry, idx);
      if (norm) apiKeys.push(norm);
    });
  } else if (typeof raw?.apiKey === "string" && raw.apiKey.trim()) {
    apiKeys.push({
      id: `k_migrated_${id}`,
      label: "默认账号",
      value: raw.apiKey.trim(),
      enabled: true
    });
  }

  return {
    id,
    name,
    shortName,
    icon,
    enabled,
    baseUrl,
    keyUrl,
    apiKeys,
    enabledModels: normalizeStringList(raw?.enabledModels, fallback?.defaultModels || []),
    fetchedModels: normalizeStringList(raw?.fetchedModels, []),
    customModels: normalizeStringList(raw?.customModels, []),
    isBuiltin: !!fallback
  };
}

function loadBackendConfig() {
  const def = getDefaultBackendConfig();
  try {
    const raw = Zotero.Prefs.get(BACKEND_CONFIG_PREF_KEY, true);
    if (raw && typeof raw === "string") {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") {
        // Migrate legacy v1 flat config
        if (!Array.isArray(parsed.providers) && parsed.version !== 3 && parsed.version !== 4) {
          const migrated = getDefaultBackendConfig();
          const legacyModels = normalizeStringList([
            parsed.translationModel,
            ...String(parsed.askModels || "").split(/[,，\n]/)
          ]);
          const key = String(parsed.apiKey || "").trim();
          const preset = String(parsed.preset || "deepseek").trim();
          if (preset === "deepseek") {
            const ds = migrated.providers.find((x) => x.id === "deepseek");
            if (ds) {
              if (parsed.baseUrl) ds.baseUrl = String(parsed.baseUrl).trim();
              if (key) ds.apiKeys = [{ id: "k_v1", label: "默认账号", value: key, enabled: true }];
              if (legacyModels.length) ds.enabledModels = legacyModels;
            }
            if (key) migrated.defaults.defaultModel = `api::deepseek::${legacyModels[0] || "deepseek-chat"}`;
          } else if (key || parsed.baseUrl) {
            const cid = preset === "custom" ? "custom_migrated" : preset;
            const lmeta = LEGACY_PRESET_MAP[cid];
            migrated.providers.push(normalizeProviderEntry({
              id: cid,
              name: lmeta?.name || "自定义接口",
              baseUrl: String(parsed.baseUrl || lmeta?.baseUrl || "").trim(),
              keyUrl: lmeta?.keyUrl || "",
              apiKeys: key ? [{ id: "k_v1", label: "默认账号", value: key, enabled: true }] : [],
              enabledModels: legacyModels.length ? legacyModels : ["gpt-4.1-mini"]
            }, null));
            if (key) migrated.defaults.defaultModel = `api::${cid}::${legacyModels[0] || "gpt-4.1-mini"}`;
          }
          return migrated;
        }

        // Normalize providers (keep built-in DeepSeek + any custom/configured providers; drop empty legacy placeholders)
        const byId = new Map();
        const rawProviders = Array.isArray(parsed.providers)
          ? parsed.providers
          : (Array.isArray(parsed.direct?.providers) ? parsed.direct.providers : []);
        for (const p of rawProviders) {
          if (p && p.id) byId.set(String(p.id), p);
        }
        const providers = [];
        for (const b of BUILTIN_DIRECT_PROVIDERS) {
          providers.push(normalizeProviderEntry(byId.get(b.id), b));
          byId.delete(b.id);
        }
        for (const extra of byId.values()) {
          const norm = normalizeProviderEntry(extra, null);
          const isEmptyLegacyPreset = Boolean(LEGACY_PRESET_MAP[norm.id]) && norm.apiKeys.length === 0 && parsed.version !== 4;
          if (!isEmptyLegacyPreset) {
            providers.push(norm);
          }
        }

        const cliSources = {
          agy: normalizeCLISource(parsed.cliSources?.agy, "agy"),
          codex: normalizeCLISource(parsed.cliSources?.codex, "codex")
        };

        const validStrat = new Set(["auto", "page_batch", "prefetch", "single"]);
        const dIn = parsed.defaults && typeof parsed.defaults === "object" ? parsed.defaults : null;

        let defaults;
        if (dIn) {
          defaults = {
            defaultModel: String(dIn.defaultModel || "").trim(),
            defaultEffort: normalizeEffortValue(dIn.defaultEffort, false, "low"),
            translationModel: String(dIn.translationModel || "follow_default").trim() || "follow_default",
            translationEffort: normalizeEffortValue(dIn.translationEffort, true, "follow_default"),
            translationStrategy: validStrat.has(dIn.translationStrategy) ? dIn.translationStrategy : "auto",
            askModel: String(dIn.askModel || "follow_default").trim() || "follow_default",
            askEffort: normalizeEffortValue(dIn.askEffort, true, "medium"),
            classifyModel: String(dIn.classifyModel || "follow_default").trim() || "follow_default",
            classifyEffort: normalizeEffortValue(dIn.classifyEffort, true, "follow_default")
          };
        } else {
          // Lossless migration from v2 / v3 scenes + legacy ASK_MODEL_PREF_KEY
          const rawLegacyTrans = parsed.scenes?.translation || parsed.scenes?.translationModel || "";
          let legacyTrans = typeof rawLegacyTrans === "string" ? rawLegacyTrans.trim() : "";
          if (!legacyTrans && parsed.translationTarget?.providerId && parsed.translationTarget?.modelId) {
            const p = providers.find((x) => x.id === parsed.translationTarget.providerId);
            if (p && p.apiKeys.length > 0) {
              legacyTrans = `api::${p.id}::${parsed.translationTarget.modelId}`;
            }
          }
          const rawLegacyClassify = parsed.scenes?.classify || parsed.scenes?.classifyModel || "";
          const legacyClassify = typeof rawLegacyClassify === "string" ? rawLegacyClassify.trim() : "";
          const rawLegacyStrat = parsed.translationStrategy || parsed.scenes?.translationStrategy || "";
          let legacyAsk = "";
          let legacyAskEff = "medium";
          try {
            const rawAsk = Zotero.Prefs.get(ASK_MODEL_PREF_KEY, true);
            if (rawAsk && typeof rawAsk === "string") {
              const pAsk = parseUnifiedModelKey(rawAsk.trim());
              if (pAsk) legacyAsk = `${pAsk.kind}::${pAsk.sourceId}::${pAsk.modelId}`;
            }
            const rawEff = Zotero.Prefs.get(ASK_EFFORT_PREF_KEY, true);
            if (rawEff && ALL_EFFORTS.includes(rawEff)) legacyAskEff = rawEff;
          } catch (_) {}

          const defaultModel = legacyTrans || legacyAsk || "";
          defaults = {
            defaultModel,
            defaultEffort: "low",
            translationModel: "follow_default",
            translationEffort: "follow_default",
            translationStrategy: validStrat.has(rawLegacyStrat) ? rawLegacyStrat : "auto",
            askModel: legacyAsk && legacyAsk !== defaultModel ? legacyAsk : "follow_default",
            askEffort: legacyAskEff,
            classifyModel:
              legacyClassify && legacyClassify !== "follow_translation" && legacyClassify !== defaultModel
                ? legacyClassify
                : "follow_default",
            classifyEffort: "follow_default"
          };
        }

        return {
          version: 4,
          defaults,
          cliSources,
          providers
        };
      }
    }
  } catch (_) {}
  return def;
}

function saveBackendConfig(cfg) {
  const base = getDefaultBackendConfig();
  const providers = Array.isArray(cfg?.providers) && cfg.providers.length
    ? cfg.providers.map((p) => normalizeProviderEntry(p, BUILTIN_DIRECT_PROVIDERS.find((b) => b.id === p.id) || null))
    : base.providers;
  const cliSources = {
    agy: normalizeCLISource(cfg?.cliSources?.agy, "agy"),
    codex: normalizeCLISource(cfg?.cliSources?.codex, "codex")
  };
  const d = cfg?.defaults || {};
  const validStrat = new Set(["auto", "page_batch", "prefetch", "single"]);
  const normalized = {
    version: 4,
    defaults: {
      defaultModel: String(d.defaultModel || "").trim(),
      defaultEffort: normalizeEffortValue(d.defaultEffort, false, "low"),
      translationModel: String(d.translationModel || "follow_default").trim() || "follow_default",
      translationEffort: normalizeEffortValue(d.translationEffort, true, "follow_default"),
      translationStrategy: validStrat.has(d.translationStrategy) ? d.translationStrategy : "auto",
      askModel: String(d.askModel || "follow_default").trim() || "follow_default",
      askEffort: normalizeEffortValue(d.askEffort, true, "medium"),
      classifyModel: String(d.classifyModel || "follow_default").trim() || "follow_default",
      classifyEffort: normalizeEffortValue(d.classifyEffort, true, "follow_default")
    },
    cliSources,
    providers
  };
  try {
    Zotero.Prefs.set(BACKEND_CONFIG_PREF_KEY, JSON.stringify(normalized), true);
  } catch (_) {}
  return normalized;
}

function getProviderById(cfg, providerId) {
  return (cfg?.providers || []).find((p) => p.id === providerId) || null;
}

function getProviderEnabledKeys(provider) {
  if (!provider || provider.enabled === false) return [];
  return (provider.apiKeys || []).filter((k) => k && k.enabled && String(k.value || "").trim().length > 0);
}

function getConfiguredDirectProviders(cfg) {
  return (cfg?.providers || []).filter((p) => p.enabled !== false && getProviderEnabledKeys(p).length > 0);
}

function getProviderAllModels(provider) {
  const seen = new Set();
  const all = [];
  const customSet = new Set(provider?.customModels || []);
  const push = (id) => {
    const clean = String(id || "").trim();
    if (clean && !seen.has(clean)) {
      seen.add(clean);
      all.push(clean);
    }
  };
  for (const m of provider?.enabledModels || []) push(m);
  for (const m of provider?.fetchedModels || []) push(m);
  for (const m of provider?.customModels || []) push(m);
  const enabledSet = new Set(provider?.enabledModels || []);
  return all.map((id) => ({ id, enabled: enabledSet.has(id), custom: customSet.has(id) }));
}

function getCLISourceAllModels(cliSrc, cliId) {
  const def = BUILTIN_CLI_SOURCES[cliId];
  const seen = new Set();
  const all = [];
  const customSet = new Set(cliSrc?.customModels || []);
  const push = (id) => {
    const clean = String(id || "").trim();
    if (clean && !seen.has(clean)) {
      seen.add(clean);
      all.push(clean);
    }
  };
  for (const m of def?.defaultModels || []) push(m);
  for (const m of cliSrc?.fetchedModels || []) push(m);
  for (const m of cliSrc?.enabledModels || []) push(m);
  for (const m of cliSrc?.customModels || []) push(m);
  const enabledSet = new Set(cliSrc?.enabledModels || []);
  return all.map((id) => ({ id, enabled: enabledSet.has(id), custom: customSet.has(id) }));
}

class LectorLLMError extends Error {
  constructor(message, meta = {}) {
    super(message);
    this.name = "LectorLLMError";
    this.code = meta.code || "unknown"; // "rate_limit" | "auth_error" | "unconfigured" | "model_error" | "network" | "unknown"
    this.status = meta.status || 0;
    this.providerId = meta.providerId || "";
    this.providerName = meta.providerName || "";
    this.sourceKind = meta.sourceKind || "";
    this.modelId = meta.modelId || "";
    this.rawDetail = meta.rawDetail || message;
  }
}

function classifyLLMError(err, fallbackMeta = {}) {
  if (err instanceof LectorLLMError) return err;
  const raw = String(err?.message || err || "请求失败");
  const lower = raw.toLowerCase();
  let code = fallbackMeta.code || "unknown";
  if (lower.includes("尚未配置") || lower.includes("未配置")) code = "unconfigured";
  else if (/\b(401|403)\b|unauthorized|invalid.*api.*key|authentication|未登录|login/i.test(lower)) code = "auth_error";
  else if (/\b(429|503|504|408)\b|rate.?limit|quota|too many|timeout|超时|限流/i.test(lower)) code = "rate_limit";
  else if (/\b404\b|model.*not.*found|does not exist/i.test(lower)) code = "model_error";
  return new LectorLLMError(raw, {
    code,
    providerId: fallbackMeta.providerId || "",
    providerName: fallbackMeta.providerName || "",
    sourceKind: fallbackMeta.sourceKind || "",
    modelId: fallbackMeta.modelId || "",
    rawDetail: raw
  });
}

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatLectorErrorSummary(err) {
  const e = err instanceof LectorLLMError ? err : classifyLLMError(err);
  const prov = e.providerName || (e.providerId === "deepseek" ? "DeepSeek" : (e.providerId === "agy" ? "Antigravity CLI" : (e.providerId === "codex" ? "Codex CLI" : "")));
  const model = e.modelId || "";
  if (e.code === "unconfigured") {
    return {
      code: "unconfigured",
      title: "尚未配置可用模型",
      rawDetail: e.rawDetail || e.message,
      providerId: e.providerId,
      providerName: prov,
      modelId: model,
      isAuth: false,
      isUnconfigured: true
    };
  }
  if (e.code === "auth_error") {
    return {
      code: "auth_error",
      title: e.sourceKind === "cli"
        ? `${prov || "本机 CLI"} 未登录或无权限`
        : `${prov || "供应商"} 密钥无效或已过期`,
      rawDetail: e.rawDetail || e.message,
      providerId: e.providerId,
      providerName: prov,
      modelId: model,
      isAuth: true,
      isUnconfigured: false
    };
  }
  if (e.code === "rate_limit") {
    return {
      code: "rate_limit",
      title: `${model || prov || "当前模型"} 限流或响应超时`,
      rawDetail: e.rawDetail || e.message,
      providerId: e.providerId,
      providerName: prov,
      modelId: model,
      isAuth: false,
      isUnconfigured: false
    };
  }
  if (e.code === "model_error") {
    return {
      code: "model_error",
      title: `${model || "该模型"} 不存在或无权限`,
      rawDetail: e.rawDetail || e.message,
      providerId: e.providerId,
      providerName: prov,
      modelId: model,
      isAuth: false,
      isUnconfigured: false
    };
  }
  const cleanMsg = String(e.message || "请求失败").replace(/^[^：:]+[：:]\s*/, "").slice(0, 64);
  return {
    code: e.code || "unknown",
    title: `${model || prov || "请求"} 异常：${cleanMsg}`,
    rawDetail: e.rawDetail || e.message,
    providerId: e.providerId,
    providerName: prov,
    modelId: model,
    isAuth: false,
    isUnconfigured: false
  };
}

function parseUnifiedModelKey(key) {
  const s = String(key || "").trim();
  if (!s || s === "follow_default" || s === "follow_translation") return null;
  if (s.startsWith("cli::")) {
    const rest = s.slice(5);
    const sep = rest.indexOf("::");
    if (sep > 0) return { kind: "cli", sourceId: rest.slice(0, sep), modelId: rest.slice(sep + 2) };
  }
  if (s.startsWith("api::")) {
    const rest = s.slice(5);
    const sep = rest.indexOf("::");
    if (sep > 0) return { kind: "api", sourceId: rest.slice(0, sep), modelId: rest.slice(sep + 2) };
  }
  if (s.startsWith("direct::")) {
    const rest = s.slice(8);
    const sep = rest.indexOf("::");
    if (sep > 0) return { kind: "api", sourceId: rest.slice(0, sep), modelId: rest.slice(sep + 2) };
  }
  for (const suf of ["-xhigh", "-high", "-medium", "-low"]) {
    if (s.endsWith(suf)) {
      const fam = s.slice(0, -suf.length);
      if (AGY_MODEL_FAMILIES.some((m) => m.id === fam)) {
        return { kind: "cli", sourceId: "agy", modelId: fam };
      }
    }
  }
  if (AGY_MODEL_FAMILIES.some((m) => m.id === s)) {
    return { kind: "cli", sourceId: "agy", modelId: s };
  }
  return null;
}

function inferDirectModelCapability(modelId) {
  return { tag: "", efforts: ALL_EFFORTS.slice(), defaultEffort: "low", effortMode: "api_param" };
}

function buildDirectModelsEndpoint(baseUrl) {
  const clean = String(baseUrl || "").trim().replace(/\/+$/, "");
  if (!clean) throw new LectorLLMError("请先填写 API Base URL", { code: "unconfigured" });
  const stripped = clean.replace(/\/chat\/completions$/i, "");
  if (/\/models$/i.test(stripped)) return stripped;
  return `${stripped}/models`;
}

async function fetchProviderModelsFromAPI(provider, explicitKey = "") {
  if (!provider?.baseUrl || !provider.baseUrl.trim()) {
    throw new LectorLLMError("请先填写 Base URL", { code: "unconfigured", providerId: provider?.id, providerName: provider?.name });
  }
  const endpoint = buildDirectModelsEndpoint(provider.baseUrl);
  const firstKey = explicitKey || getProviderEnabledKeys(provider)[0]?.value || provider.apiKeys?.[0]?.value || "";
  const headers = { "Accept": "application/json" };
  if (firstKey) headers["Authorization"] = `Bearer ${firstKey.trim()}`;
  const fetchFn = getPrivilegedFetch();
  const resp = await fetchFn(endpoint, { method: "GET", headers });
  const data = await resp.json().catch(() => ({}));
  if (!resp.ok) {
    const msg = data?.error?.message || data?.message || `HTTP ${resp.status}`;
    throw new LectorLLMError(`拉取模型失败：${msg}`, {
      code: resp.status === 401 || resp.status === 403 ? "auth_error" : "network",
      status: resp.status,
      providerId: provider.id,
      providerName: provider.name,
      rawDetail: `HTTP ${resp.status} · ${msg}`
    });
  }
  const rawArr = Array.isArray(data?.data) ? data.data : (Array.isArray(data?.models) ? data.models : []);
  const seen = new Set();
  const ids = [];
  for (const item of rawArr) {
    const id = typeof item === "string" ? item.trim() : String(item?.id || item?.name || "").trim();
    if (id && !seen.has(id)) {
      seen.add(id);
      ids.push(id);
    }
  }
  ids.sort((a, b) => a.localeCompare(b));
  return ids;
}

// Per-key runtime cooldown on 401/402/403/429 (90s)
const _apiKeyCooldownUntil = new Map();
const API_KEY_COOLDOWN_MS = 90 * 1000;

async function probeSingleAPIKey(baseUrl, apiKeyValue) {
  const cleanUrl = String(baseUrl || "").trim();
  if (!/^https?:\/\//i.test(cleanUrl)) {
    return { status: "err", msg: "Base URL 格式无效" };
  }
  const fetchFn = getPrivilegedFetch();
  const endpoint = buildDirectModelsEndpoint(cleanUrl);
  try {
    const resp = await fetchFn(endpoint, {
      method: "GET",
      headers: {
        "Accept": "application/json",
        "Authorization": `Bearer ${String(apiKeyValue || "").trim()}`
      }
    });
    if (resp.ok) return { status: "ok" };
    const data = await resp.json().catch(() => ({}));
    const rawMsg = data?.error?.message || data?.message || `HTTP ${resp.status}`;
    if (resp.status === 401 || resp.status === 403) return { status: "err", msg: `${resp.status} 密钥无效` };
    if (resp.status === 402) return { status: "err", msg: "402 余额不足" };
    if (resp.status === 429) return { status: "err", msg: "429 触发限流" };
    if (resp.status === 404) {
      // Some OpenAI-compatible gateways disable GET /models; treat 404 on /models as reachable unless auth fails
      return { status: "ok" };
    }
    return { status: "err", msg: `${resp.status} ${String(rawMsg).slice(0, 40)}` };
  } catch (err) {
    return { status: "err", msg: String(err?.message || "无法连接").slice(0, 50) };
  }
}

async function testProviderConnection(provider) {
  const activeKeys = getProviderEnabledKeys(provider);
  const cleanUrl = String(provider?.baseUrl || "").trim();
  if (!cleanUrl || activeKeys.length === 0) {
    return { tone: "err", text: "请先填写 Base URL 并启用至少一个密钥", keyResults: {} };
  }
  if (!/^https?:\/\//i.test(cleanUrl)) {
    const keyResults = {};
    for (const k of activeKeys) keyResults[k.id] = { status: "err", msg: "Base URL 格式无效" };
    return { tone: "err", text: "无法连接：Base URL 格式无效", keyResults };
  }
  const keyResults = {};
  let okCount = 0;
  await Promise.all(
    activeKeys.map(async (k) => {
      const res = await probeSingleAPIKey(cleanUrl, k.value);
      keyResults[k.id] = res;
      if (res.status === "ok") {
        okCount += 1;
        _apiKeyCooldownUntil.delete(k.id);
      }
    })
  );
  if (okCount === activeKeys.length) {
    return {
      tone: "ok",
      text: activeKeys.length === 1 ? "接口与密钥连通" : `${okCount}/${activeKeys.length} 个密钥均连通`,
      keyResults
    };
  }
  if (okCount > 0) {
    return {
      tone: "warn",
      text: `${okCount}/${activeKeys.length} 个密钥可用（${activeKeys.length - okCount} 个无效）`,
      keyResults
    };
  }
  return { tone: "err", text: "全部密钥无效或无法连接", keyResults };
}

async function testSingleModelReachability(cfg, kind, sourceId, modelId) {
  try {
    if (kind === "cli") {
      const cliSrc = cfg.cliSources?.[sourceId];
      if (sourceId === "agy") {
        await callAntigravityCLI(cliSrc, "Reply OK only.", "ping", modelId, "low");
      } else {
        await callCodexCLI(cliSrc, "Reply OK only.", "ping", modelId, "low");
      }
      return { status: "ok" };
    }
    const provider = getProviderById(cfg, sourceId);
    await callDirectChatCompletion(provider, "Reply OK only.", "ping", modelId, "off", 6);
    return { status: "ok" };
  } catch (err) {
    const e = classifyLLMError(err, { sourceKind: kind, providerId: sourceId, modelId });
    return { status: "err", msg: e.rawDetail || e.message || "模型不可达" };
  }
}

// MARK: - Native Zotero Subprocess Engine (Cross-Platform agy & codex CLI)

function getZoteroSubprocess() {
  if (typeof Subprocess !== "undefined") return Subprocess;
  try {
    return ChromeUtils.importESModule("resource://gre/modules/Subprocess.sys.mjs").Subprocess;
  } catch (_) {}
  try {
    return ChromeUtils.import("resource://gre/modules/Subprocess.jsm").Subprocess;
  } catch (_) {}
  return null;
}

function isWindowsOS() {
  try {
    return Services?.appinfo?.OS === "WINNT";
  } catch (_) {
    return false;
  }
}

function getUserHomeDir(env) {
  return env?.HOME || env?.USERPROFILE || "";
}

function expandHomePath(p, env) {
  const s = String(p || "").trim();
  if (!s) return "";
  if (s.startsWith("~/") || s === "~") {
    const home = getUserHomeDir(env);
    return home ? home + s.slice(1) : s;
  }
  return s;
}

async function buildEnrichedCLIEnv() {
  const sp = getZoteroSubprocess();
  const env = sp?.getEnvironment ? Object.assign({}, sp.getEnvironment()) : {};
  const isWin = isWindowsOS();
  const sep = isWin ? ";" : ":";
  const pathKey = Object.keys(env).find((k) => k.toLowerCase() === "path") || "PATH";
  const home = getUserHomeDir(env);
  const extras = [];

  if (isWin) {
    if (env.APPDATA) extras.push(`${env.APPDATA}\\npm`);
    if (env.LOCALAPPDATA) extras.push(`${env.LOCALAPPDATA}\\Programs\\antigravity`);
    if (home) extras.push(`${home}\\.local\\bin`);
  } else {
    if (home) {
      extras.push(`${home}/.local/bin`, `${home}/.npm-global/bin`, `${home}/.volta/bin`, `${home}/.bun/bin`);
      // Include latest nvm node bin if present so npm-installed codex works from GUI Zotero
      if (typeof IOUtils !== "undefined" && typeof PathUtils !== "undefined") {
        try {
          const nvmRoot = PathUtils.join(home, ".nvm", "versions", "node");
          if (await IOUtils.exists(nvmRoot)) {
            const entries = await IOUtils.getChildren(nvmRoot);
            entries.sort().reverse();
            for (const dir of entries.slice(0, 3)) {
              extras.push(PathUtils.join(dir, "bin"));
            }
          }
        } catch (_) {}
      }
    }
    extras.push("/opt/homebrew/bin", "/usr/local/bin", "/usr/bin", "/bin");
  }

  const existing = String(env[pathKey] || "").split(sep).filter(Boolean);
  const merged = [];
  const seen = new Set();
  for (const dir of [...extras, ...existing]) {
    if (dir && !seen.has(dir)) {
      seen.add(dir);
      merged.push(dir);
    }
  }
  env[pathKey] = merged.join(sep);
  return env;
}

const _cliDetectCache = {
  agy: { checked: false, found: false, path: "", customPath: "" },
  codex: { checked: false, found: false, path: "", customPath: "" }
};

async function detectCLIBinary(cliType, customPath = "", force = false) {
  const def = BUILTIN_CLI_SOURCES[cliType];
  if (!def) return { found: false, path: "" };
  const cache = _cliDetectCache[cliType];
  const cleanCustom = String(customPath || "").trim();
  if (!force && cache.checked && cache.customPath === cleanCustom) {
    return { found: cache.found, path: cache.path };
  }

  const sp = getZoteroSubprocess();
  if (!sp) {
    cache.checked = true;
    cache.found = false;
    cache.path = "";
    cache.customPath = cleanCustom;
    return { found: false, path: "" };
  }

  const env = await buildEnrichedCLIEnv();
  let resolved = "";

  const tryPath = async (candidate) => {
    const p = expandHomePath(candidate, env);
    if (!p) return "";
    try {
      if (typeof IOUtils !== "undefined" && (await IOUtils.exists(p))) return p;
    } catch (_) {}
    return "";
  };

  if (cleanCustom) {
    resolved = await tryPath(cleanCustom);
  }

  if (!resolved && typeof sp.pathSearch === "function") {
    try {
      const found = await sp.pathSearch(def.binaryName, env);
      if (found) resolved = String(found);
    } catch (_) {}
  }

  if (!resolved && !isWindowsOS()) {
    const home = getUserHomeDir(env);
    const fallbacks = [
      home ? `${home}/.local/bin/${def.binaryName}` : "",
      `/opt/homebrew/bin/${def.binaryName}`,
      `/usr/local/bin/${def.binaryName}`
    ];
    for (const f of fallbacks) {
      resolved = await tryPath(f);
      if (resolved) break;
    }
  }

  cache.checked = true;
  cache.found = !!resolved;
  cache.path = resolved;
  cache.customPath = cleanCustom;
  return { found: cache.found, path: cache.path };
}

function getCLIDetectSnapshot(cliType) {
  return _cliDetectCache[cliType] || { checked: false, found: false, path: "" };
}

async function ensureCLIWorkdir() {
  const dataDir = LocalPaperStore.getDataDir();
  if (!dataDir || typeof PathUtils === "undefined" || typeof IOUtils === "undefined") return null;
  const wd = PathUtils.join(dataDir, "cli-workdir");
  try {
    await IOUtils.makeDirectory(wd, { ignoreExisting: true, createAncestors: true });
    return wd;
  } catch (_) {
    return null;
  }
}

function resolveAgyConcreteModelId(familyOrFull, effort) {
  const trimmed = String(familyOrFull || "").trim();
  if (!trimmed) return "gemini-4-hydrogen-low";
  let base = trimmed;
  let embedded = "";
  for (const suf of ["-xhigh", "-high", "-medium", "-low"]) {
    if (base.endsWith(suf)) {
      base = base.slice(0, -suf.length);
      embedded = suf.slice(1);
      break;
    }
  }
  const fam = AGY_MODEL_FAMILIES.find((m) => m.id === base);
  if (fam) {
    const desired = (effort && effort !== "off") ? String(effort).toLowerCase() : (embedded || fam.defaultEffort);
    const eff = fam.efforts.includes(desired) ? desired : fam.defaultEffort;
    return `${fam.id}-${eff}`;
  }
  return trimmed;
}

async function readPipeAll(pipe) {
  let out = "";
  try {
    let chunk;
    while ((chunk = await pipe.readString())) {
      out += chunk;
    }
  } catch (_) {}
  return out;
}

async function callAntigravityCLI(cliSrc, systemPrompt, userPrompt, modelId, effort) {
  const sp = getZoteroSubprocess();
  if (!sp) throw new Error("当前 Zotero 环境不支持本机 CLI 子进程调用");
  const det = await detectCLIBinary("agy", cliSrc?.binaryPath || "", false);
  if (!det.found || !det.path) {
    throw new LectorLLMError("未检测到本机 agy CLI，请在左侧「供应商」核对路径或改用 API", {
      code: "unconfigured",
      sourceKind: "cli",
      providerId: "agy",
      providerName: "Antigravity CLI",
      modelId: modelId || ""
    });
  }

  const env = await buildEnrichedCLIEnv();
  const workdir = await ensureCLIWorkdir();
  const concreteModel = resolveAgyConcreteModelId(modelId, effort);
  const combinedPrompt = `<SYSTEM_INSTRUCTIONS>\n${systemPrompt}\n</SYSTEM_INSTRUCTIONS>\n\n<USER_TASK>\n${userPrompt}\n</USER_TASK>`;

  const proc = await sp.call({
    command: det.path,
    arguments: [
      "--output-format", "stream-json",
      "--disable-slash-commands",
      "--model", concreteModel,
      `-p=${combinedPrompt}`
    ],
    workdir: workdir || undefined,
    environment: env,
    stderr: "pipe"
  });
  try { await proc.stdin.close(); } catch (_) {}

  const [stdoutRaw, stderrRaw, waitRes] = await Promise.all([
    readPipeAll(proc.stdout),
    readPipeAll(proc.stderr),
    proc.wait()
  ]);

  let streamedText = "";
  let fallbackResponse = "";
  let failureMsg = "";

  for (const line of stdoutRaw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    let obj = null;
    try { obj = JSON.parse(trimmed); } catch (_) { continue; }
    if (obj?.event === "step_update" && obj?.step_update?.step_type === "agent_response") {
      if (typeof obj.step_update.text_delta === "string") {
        streamedText += obj.step_update.text_delta;
      }
    } else if (obj?.event === "result" && obj?.result) {
      const status = String(obj.result.status || "SUCCESS");
      if (status !== "SUCCESS") {
        failureMsg = obj.result.error || obj.result.response || `CLI 返回状态 ${status}`;
      } else if (typeof obj.result.response === "string" && obj.result.response) {
        fallbackResponse = obj.result.response;
      }
    }
  }

  const finalText = (streamedText || fallbackResponse).trim();
  if (failureMsg) {
    throw classifyLLMError(new Error(`Antigravity CLI 调用失败：${failureMsg}`), {
      sourceKind: "cli",
      providerId: "agy",
      providerName: "Antigravity CLI",
      modelId: modelId || ""
    });
  }
  if (!finalText) {
    const errDetail = stderrRaw.trim().slice(0, 260) || `退出码 ${waitRes?.exitCode ?? "?"}`;
    throw classifyLLMError(new Error(`Antigravity CLI 返回为空：${errDetail}`), {
      sourceKind: "cli",
      providerId: "agy",
      providerName: "Antigravity CLI",
      modelId: modelId || ""
    });
  }
  return finalText;
}

async function fetchAgyModelsFromCLI(cliSrc) {
  const sp = getZoteroSubprocess();
  if (!sp) throw new Error("当前 Zotero 环境不支持子进程调用");
  const det = await detectCLIBinary("agy", cliSrc?.binaryPath || "", true);
  if (!det.found || !det.path) throw new Error("未检测到本机 agy CLI");
  const env = await buildEnrichedCLIEnv();
  const proc = await sp.call({
    command: det.path,
    arguments: ["models"],
    environment: env,
    stderr: "pipe"
  });
  try { await proc.stdin.close(); } catch (_) {}
  const [stdoutRaw, stderrRaw] = await Promise.all([
    readPipeAll(proc.stdout),
    readPipeAll(proc.stderr),
    proc.wait()
  ]);
  const families = [];
  const seen = new Set();
  for (const rawLine of stdoutRaw.split(/\r?\n/)) {
    const cleanLine = rawLine.replace(/\x1b\[[0-9;]*[a-zA-Z]/g, "").trim();
    const m = cleanLine.match(/^([a-z0-9][a-z0-9._-]+)\s+/i);
    if (!m) continue;
    let id = m[1];
    if (id.includes("orchestrator")) continue;
    for (const suf of ["-xhigh", "-high", "-medium", "-low"]) {
      if (id.endsWith(suf)) {
        id = id.slice(0, -suf.length);
        break;
      }
    }
    if (id && !seen.has(id)) {
      seen.add(id);
      families.push(id);
    }
  }
  if (!families.length && stderrRaw.trim()) {
    throw new Error(stderrRaw.trim().slice(0, 200));
  }
  return families;
}

async function callCodexCLI(cliSrc, systemPrompt, userPrompt, modelId, effort) {
  const sp = getZoteroSubprocess();
  if (!sp) throw new Error("当前 Zotero 环境不支持本机 CLI 子进程调用");
  const det = await detectCLIBinary("codex", cliSrc?.binaryPath || "", false);
  if (!det.found || !det.path) {
    throw new LectorLLMError("未检测到本机 codex CLI，请在左侧「供应商」核对路径或改用 API", {
      code: "unconfigured",
      sourceKind: "cli",
      providerId: "codex",
      providerName: "Codex CLI",
      modelId: modelId || ""
    });
  }

  const env = await buildEnrichedCLIEnv();
  const workdir = await ensureCLIWorkdir();
  const combinedPrompt = `<SYSTEM_INSTRUCTIONS>\n${systemPrompt}\n</SYSTEM_INSTRUCTIONS>\n\n<USER_TASK>\n${userPrompt}\n</USER_TASK>`;

  const args = ["exec", "--skip-git-repo-check", "--sandbox", "read-only", "--json"];
  if (modelId && String(modelId).trim()) {
    args.push("--model", String(modelId).trim());
  }
  const cleanEffort = String(effort || "").trim().toLowerCase();
  if (["low", "medium", "high", "xhigh"].includes(cleanEffort)) {
    args.push("-c", `model_reasoning_effort="${cleanEffort}"`);
  }
  args.push("-");

  const proc = await sp.call({
    command: det.path,
    arguments: args,
    workdir: workdir || undefined,
    environment: env,
    stderr: "pipe"
  });
  await proc.stdin.write(combinedPrompt);
  await proc.stdin.close();

  const [stdoutRaw, stderrRaw, waitRes] = await Promise.all([
    readPipeAll(proc.stdout),
    readPipeAll(proc.stderr),
    proc.wait()
  ]);

  let lastAgentMsg = "";
  let deltaText = "";
  let errText = "";

  for (const line of stdoutRaw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    let obj = null;
    try { obj = JSON.parse(trimmed); } catch (_) { continue; }
    if (obj?.type === "error" || obj?.type === "turn.failed") {
      errText = obj?.message || obj?.error?.message || errText;
    }
    if (obj?.type === "item.completed" && obj?.item) {
      const it = obj.item;
      if (it.type === "agent_message" || it.type === "message") {
        if (typeof it.text === "string" && it.text.trim()) {
          lastAgentMsg = it.text.trim();
        } else if (Array.isArray(it.content)) {
          const joined = it.content.map((c) => c?.text || "").join("").trim();
          if (joined) lastAgentMsg = joined;
        }
      }
    } else if (typeof obj?.delta === "string") {
      deltaText += obj.delta;
    }
  }

  const finalText = (lastAgentMsg || deltaText).trim();
  if (finalText) return finalText;
  const fallback = stdoutRaw.trim();
  if (waitRes?.exitCode === 0 && fallback && !fallback.startsWith("{")) return fallback;
  const detail = errText || stderrRaw.trim().slice(0, 260) || `退出码 ${waitRes?.exitCode ?? "?"}`;
  throw classifyLLMError(new Error(`Codex CLI 调用失败：${detail}`), {
    sourceKind: "cli",
    providerId: "codex",
    providerName: "Codex CLI",
    modelId: modelId || ""
  });
}

// Unified model catalog across ALL ready sources (equalized CLI + API, universal thinking effort)
function getUnifiedModelCatalog(cfg, includeUncheckedCLI = false) {
  const list = [];

  for (const cliId of ["agy", "codex"]) {
    const cliSrc = cfg.cliSources?.[cliId];
    const def = BUILTIN_CLI_SOURCES[cliId];
    const snap = getCLIDetectSnapshot(cliId);
    if (!cliSrc?.enabled) continue;
    if (!includeUncheckedCLI && snap.checked && !snap.found) continue;
    for (const modelId of cliSrc.enabledModels || []) {
      list.push({
        id: `cli::${cliId}::${modelId}`,
        rawModelId: modelId,
        name: modelId,
        fullName: modelId,
        sourceKind: "cli",
        sourceId: cliId,
        icon: def.icon,
        shortName: def.shortName,
        providerName: def.name,
        efforts: ALL_EFFORTS.slice(),
        defaultEffort: cliId === "codex" ? "medium" : "low",
        effortMode: cliId === "agy" ? "agy_suffix" : "codex_flag"
      });
    }
  }

  for (const p of getConfiguredDirectProviders(cfg)) {
    const models = p.enabledModels.length ? p.enabledModels : p.fetchedModels.slice(0, 3);
    for (const modelId of models) {
      const shortDisplay = modelId.includes("/") ? modelId.split("/").slice(1).join("/") : modelId;
      list.push({
        id: `api::${p.id}::${modelId}`,
        rawModelId: modelId,
        name: shortDisplay,
        fullName: modelId,
        sourceKind: "api",
        sourceId: p.id,
        icon: p.icon || "api",
        shortName: p.shortName || p.name,
        providerName: p.name,
        efforts: ALL_EFFORTS.slice(),
        defaultEffort: "low",
        effortMode: "api_param"
      });
    }
  }

  return list;
}

function getDuplicateModelNames(catalog) {
  const counts = new Map();
  for (const m of catalog || []) {
    counts.set(m.name, (counts.get(m.name) || 0) + 1);
  }
  const dups = new Set();
  for (const [k, v] of counts) {
    if (v > 1) dups.add(k);
  }
  return dups;
}

function resolveEffectiveSceneModelKey(cfg, sceneName = "translation") {
  const d = cfg?.defaults || {};
  const map = {
    default: d.defaultModel,
    translation: d.translationModel,
    ask: d.askModel,
    classify: d.classifyModel
  };
  const raw = map[sceneName];
  if (!raw || raw === "follow_default" || raw === "follow_translation") {
    return d.defaultModel || "";
  }
  return raw;
}

function resolveEffectiveSceneEffort(cfg, sceneName = "translation") {
  const d = cfg?.defaults || {};
  const baseEff = normalizeEffortValue(d.defaultEffort, false, "low");
  const map = {
    default: baseEff,
    translation: d.translationEffort,
    ask: d.askEffort,
    classify: d.classifyEffort
  };
  const raw = map[sceneName];
  if (!raw || raw === "follow_default") return baseEff;
  return normalizeEffortValue(raw, false, baseEff);
}

async function resolveSceneModelTarget(cfg, sceneName = "translation", explicitKey = "") {
  for (const cliId of ["agy", "codex"]) {
    if (cfg.cliSources?.[cliId]?.enabled && !_cliDetectCache[cliId].checked) {
      await detectCLIBinary(cliId, cfg.cliSources[cliId].binaryPath || "", false);
    }
  }
  const catalog = getUnifiedModelCatalog(cfg, false);

  const tryResolveKey = (k) => {
    if (!k) return null;
    const parsed = parseUnifiedModelKey(k);
    if (!parsed) return null;
    const exactId = `${parsed.kind}::${parsed.sourceId}::${parsed.modelId}`;
    const inCatalog = catalog.find((m) => m.id === exactId);
    if (inCatalog) return inCatalog;
    if (parsed.kind === "api") {
      const p = getProviderById(cfg, parsed.sourceId);
      if (p && p.enabled !== false && getProviderEnabledKeys(p).length > 0) {
        return {
          id: exactId,
          rawModelId: parsed.modelId,
          name: parsed.modelId,
          sourceKind: "api",
          sourceId: p.id,
          icon: p.icon || "api",
          shortName: p.shortName || p.name,
          providerName: p.name,
          efforts: ALL_EFFORTS.slice(),
          defaultEffort: "low",
          effortMode: "api_param"
        };
      }
    } else if (parsed.kind === "cli") {
      const snap = getCLIDetectSnapshot(parsed.sourceId);
      const def = BUILTIN_CLI_SOURCES[parsed.sourceId];
      if (cfg.cliSources?.[parsed.sourceId]?.enabled && snap.found) {
        return {
          id: exactId,
          rawModelId: parsed.modelId,
          name: parsed.modelId,
          sourceKind: "cli",
          sourceId: parsed.sourceId,
          icon: def?.icon || "api",
          shortName: def?.shortName || parsed.sourceId,
          providerName: def?.name || parsed.sourceId,
          efforts: ALL_EFFORTS.slice(),
          defaultEffort: parsed.sourceId === "codex" ? "medium" : "low",
          effortMode: parsed.sourceId === "agy" ? "agy_suffix" : "codex_flag"
        };
      }
    }
    return null;
  };

  if (explicitKey) {
    const hit = tryResolveKey(explicitKey);
    if (hit) return hit;
  }

  const sceneKey = resolveEffectiveSceneModelKey(cfg, sceneName);
  const sceneHit = tryResolveKey(sceneKey);
  if (sceneHit) return sceneHit;

  const defHit = tryResolveKey(cfg.defaults?.defaultModel);
  if (defHit) return defHit;

  if (catalog.length > 0) return catalog[0];
  throw new LectorLLMError("尚未配置可用模型，请打开左侧「供应商」接入本机 CLI 或 API", { code: "unconfigured" });
}

function getEffectiveTranslationStrategy(cfg) {
  const pref = cfg?.defaults?.translationStrategy || "auto";
  if (pref === "page_batch" || pref === "prefetch" || pref === "single") return pref;
  const tKey = resolveEffectiveSceneModelKey(cfg, "translation");
  const parsed = parseUnifiedModelKey(tKey);
  if (parsed) {
    return parsed.kind === "cli" ? "page_batch" : "prefetch";
  }
  if (cfg?.cliSources?.agy?.enabled && getCLIDetectSnapshot("agy").found) return "page_batch";
  if (cfg?.cliSources?.codex?.enabled && getCLIDetectSnapshot("codex").found) return "page_batch";
  return "prefetch";
}

async function callUnifiedLLM(cfg, sceneName, systemPrompt, userPrompt, explicitModelKey = "", explicitEffort = "") {
  const target = await resolveSceneModelTarget(cfg, sceneName, explicitModelKey);
  const eff = explicitEffort
    ? normalizeEffortValue(explicitEffort, false, "low")
    : resolveEffectiveSceneEffort(cfg, sceneName);

  try {
    if (target.sourceKind === "cli") {
      const cliSrc = cfg.cliSources?.[target.sourceId];
      if (target.sourceId === "agy") {
        return await callAntigravityCLI(cliSrc, systemPrompt, userPrompt, target.rawModelId, eff);
      }
      if (target.sourceId === "codex") {
        return await callCodexCLI(cliSrc, systemPrompt, userPrompt, target.rawModelId, eff);
      }
      throw new LectorLLMError(`不支持的 CLI 来源：${target.sourceId}`, { code: "unknown" });
    }

    const provider = getProviderById(cfg, target.sourceId);
    return await callDirectChatCompletion(provider, systemPrompt, userPrompt, target.rawModelId, eff);
  } catch (err) {
    throw classifyLLMError(err, {
      sourceKind: target.sourceKind,
      providerId: target.sourceId,
      providerName: target.providerName,
      modelId: target.rawModelId
    });
  }
}

function getPrivilegedFetch() {
  const win = Services.wm.getMostRecentWindow("navigator:browser");
  return win?.fetch ? win.fetch.bind(win) : fetch;
}

function getZoteroAddonManager() {
  if (typeof AddonManager !== "undefined") return AddonManager;
  try {
    return ChromeUtils.importESModule("resource://gre/modules/AddonManager.sys.mjs").AddonManager;
  } catch (_) {}
  try {
    return ChromeUtils.import("resource://gre/modules/AddonManager.jsm").AddonManager;
  } catch (_) {}
  return null;
}

function parseSemverParts(v) {
  const clean = String(v || "0").trim().replace(/^v/i, "");
  const m = clean.match(/^(\d+(?:\.\d+)*)(?:[-.]?(alpha|beta|rc|a|b)[.-]?(\d*))?/i);
  if (!m) return { nums: [0], preRank: 99, preNum: 0 };
  const nums = m[1].split(".").map((n) => parseInt(n, 10) || 0);
  if (!m[2]) return { nums, preRank: 99, preNum: 0 };
  const tag = m[2].toLowerCase();
  const preRank = tag === "alpha" || tag === "a" ? 1 : (tag === "beta" || tag === "b" ? 2 : 3);
  const preNum = parseInt(m[3] || "0", 10) || 0;
  return { nums, preRank, preNum };
}

function compareSemver(a, b) {
  const pa = parseSemverParts(a);
  const pb = parseSemverParts(b);
  const len = Math.max(pa.nums.length, pb.nums.length);
  for (let i = 0; i < len; i++) {
    const va = pa.nums[i] || 0;
    const vb = pb.nums[i] || 0;
    if (va > vb) return 1;
    if (va < vb) return -1;
  }
  if (pa.preRank !== pb.preRank) return pa.preRank > pb.preRank ? 1 : -1;
  if (pa.preNum !== pb.preNum) return pa.preNum > pb.preNum ? 1 : -1;
  return 0;
}

function loadUpdateChannel() {
  try {
    const saved = Zotero.Prefs.get(UPDATE_CHANNEL_PREF_KEY, true);
    if (saved === "beta" || saved === "stable") return saved;
  } catch (_) {}
  return "stable";
}

function saveUpdateChannel(ch) {
  const clean = ch === "beta" ? "beta" : "stable";
  try {
    Zotero.Prefs.set(UPDATE_CHANNEL_PREF_KEY, clean, true);
  } catch (_) {}
  return clean;
}

function loadTelemetryEnabled() {
  try {
    const val = Zotero.Prefs.get(TELEMETRY_ENABLED_PREF_KEY, true);
    if (val === false || val === "false" || val === 0) return false;
  } catch (_) {}
  return true;
}

function saveTelemetryEnabled(enabled) {
  const clean = Boolean(enabled);
  try {
    Zotero.Prefs.set(TELEMETRY_ENABLED_PREF_KEY, clean, true);
  } catch (_) {}
  if (!clean) LectorTelemetry.clearQueue();
  return clean;
}

function loadTelemetryNoticeAcked() {
  try {
    const val = Zotero.Prefs.get(TELEMETRY_NOTICE_ACK_PREF_KEY, true);
    return val === true || val === "true" || val === 1;
  } catch (_) {}
  return false;
}

function saveTelemetryNoticeAcked(acked) {
  try {
    Zotero.Prefs.set(TELEMETRY_NOTICE_ACK_PREF_KEY, Boolean(acked), true);
  } catch (_) {}
}

function getOrCreateTelemetryClientId() {
  try {
    const existing = String(Zotero.Prefs.get(TELEMETRY_CLIENT_ID_PREF_KEY, true) || "").trim();
    if (existing && existing.length >= 12) return existing;
  } catch (_) {}
  const rand = () => Math.floor(Math.random() * 0xffffffff).toString(16).padStart(8, "0");
  const created = `lc_${rand()}${rand()}`;
  try {
    Zotero.Prefs.set(TELEMETRY_CLIENT_ID_PREF_KEY, created, true);
  } catch (_) {}
  return created;
}

function detectTelemetryOsPlatform() {
  try {
    if (Zotero?.isMac) return "macos";
    if (Zotero?.isWin) return "windows";
    if (Zotero?.isLinux) return "linux";
  } catch (_) {}
  return "unknown";
}

function getTelemetryEnvMeta(displayMode = "") {
  let providerType = "unconfigured";
  let modelId = "";
  try {
    const cfg = loadBackendConfig();
    const key = resolveEffectiveSceneModelKey(cfg, "translation");
    if (key) {
      const parsed = parseUnifiedModelKey(key);
      providerType = parsed?.sourceId || parsed?.sourceType || "custom";
      modelId = parsed?.modelId || key;
    }
  } catch (_) {}
  let zoteroVersion = "";
  try {
    zoteroVersion = String(Zotero?.version || "");
  } catch (_) {}
  return {
    client_id: getOrCreateTelemetryClientId(),
    plugin_version: PLUGIN_VERSION,
    zotero_version: zoteroVersion,
    os_platform: detectTelemetryOsPlatform(),
    display_mode: displayMode || "",
    provider_type: providerType,
    model_id: modelId
  };
}

// Gecko-safe timeout wrapper: never pass sandbox AbortSignal into another ChromeWindow's fetch()
function fetchWithSafeTimeout(url, options, timeoutMs) {
  const fetchFn = getPrivilegedFetch();
  let timer = null;
  const timeoutPromise = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error("请求超时")), timeoutMs);
  });
  return Promise.race([fetchFn(url, options), timeoutPromise]).finally(() => {
    if (timer) clearTimeout(timer);
  });
}

const LectorTelemetry = {
  queue: [],
  flushing: false,
  flushTimer: null,

  clearQueue() {
    this.queue = [];
    if (this.flushTimer) {
      clearTimeout(this.flushTimer);
      this.flushTimer = null;
    }
  },

  track(eventName, props = {}, displayMode = "") {
    if (!loadTelemetryEnabled()) return;
    if (!eventName) return;
    const meta = getTelemetryEnvMeta(displayMode);
    this.queue.push({
      event_name: eventName,
      display_mode: meta.display_mode,
      provider_type: meta.provider_type,
      props: props && typeof props === "object" ? props : {}
    });
    if (this.queue.length > 30) {
      this.queue = this.queue.slice(-30);
    }
    if (this.queue.length >= 8) {
      this.flush(displayMode);
      return;
    }
    if (this.flushTimer) clearTimeout(this.flushTimer);
    this.flushTimer = setTimeout(() => {
      this.flushTimer = null;
      this.flush(displayMode);
    }, 4000);
  },

  async flush(displayMode = "") {
    if (this.flushTimer) {
      clearTimeout(this.flushTimer);
      this.flushTimer = null;
    }
    if (!loadTelemetryEnabled()) {
      this.queue = [];
      return;
    }
    if (this.flushing || !this.queue.length) return;
    const batch = this.queue.splice(0, 30);
    const meta = getTelemetryEnvMeta(displayMode);
    this.flushing = true;
    try {
      await fetchWithSafeTimeout(
        `${TELEMETRY_API_BASE}/v1/events`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            client_id: meta.client_id,
            plugin_version: meta.plugin_version,
            zotero_version: meta.zotero_version,
            os_platform: meta.os_platform,
            display_mode: meta.display_mode,
            provider_type: meta.provider_type,
            events: batch
          })
        },
        5000
      );
    } catch (err) {
      try { Zotero?.debug?.(`[Lector] telemetry flush skipped: ${err?.message || err}`); } catch (_) {}
    } finally {
      this.flushing = false;
      if (this.queue.length > 0 && !this.flushTimer) {
        this.flushTimer = setTimeout(() => {
          this.flushTimer = null;
          this.flush(displayMode);
        }, 4000);
      }
    }
  }
};

async function submitUserFeedbackToServer({
  category,
  source,
  note,
  includeContext,
  originalText,
  translationText,
  displayMode
}) {
  const meta = getTelemetryEnvMeta(displayMode);
  const resp = await fetchWithSafeTimeout(
    `${TELEMETRY_API_BASE}/v1/feedback`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        client_id: meta.client_id,
        category,
        source,
        note: String(note || "").trim(),
        include_context: Boolean(includeContext),
        original_text: includeContext ? String(originalText || "") : "",
        translation_text: includeContext ? String(translationText || "") : "",
        plugin_version: meta.plugin_version,
        zotero_version: meta.zotero_version,
        os_platform: meta.os_platform,
        model_id: meta.model_id,
        provider_type: meta.provider_type,
        display_mode: meta.display_mode
      })
    },
    10000
  );
  const data = await resp.json().catch(() => ({}));
  if (!resp.ok || !data?.ok) {
    throw new Error(data?.error || `HTTP ${resp.status}`);
  }
  return data;
}

async function fetchManifestUpdatesList(manifestUrl) {
  const fetchFn = getPrivilegedFetch();
  const resp = await fetchFn(`${manifestUrl}?t=${Date.now()}`, { method: "GET", cache: "no-store" });
  if (!resp.ok) {
    throw new Error(`检查更新失败 (HTTP ${resp.status})`);
  }
  const data = await resp.json();
  const updates = data?.addons?.[PLUGIN_ID]?.updates;
  return Array.isArray(updates) ? updates : [];
}

async function fetchLatestUpdateInfo(channel = null) {
  const activeChannel = channel || loadUpdateChannel();
  let updates = [];
  if (activeChannel === "beta") {
    const [stableRes, betaRes] = await Promise.allSettled([
      fetchManifestUpdatesList(UPDATE_MANIFEST_URL),
      fetchManifestUpdatesList(UPDATE_BETA_MANIFEST_URL)
    ]);
    if (stableRes.status === "fulfilled") updates.push(...stableRes.value);
    if (betaRes.status === "fulfilled") updates.push(...betaRes.value);
    if (!updates.length && stableRes.status === "rejected" && betaRes.status === "rejected") {
      throw betaRes.reason || stableRes.reason;
    }
  } else {
    updates = await fetchManifestUpdatesList(UPDATE_MANIFEST_URL);
  }

  if (!updates.length) {
    return { hasUpdate: false, latestVersion: PLUGIN_VERSION, updateLink: "", updateHash: "", channel: activeChannel };
  }
  let latest = updates[0];
  for (let i = 1; i < updates.length; i++) {
    if (compareSemver(updates[i]?.version, latest?.version) > 0) {
      latest = updates[i];
    }
  }
  const latestVersion = String(latest?.version || PLUGIN_VERSION);
  const hasUpdate = compareSemver(latestVersion, PLUGIN_VERSION) > 0 && !!latest?.update_link;
  return {
    hasUpdate,
    latestVersion,
    updateLink: String(latest?.update_link || ""),
    updateHash: String(latest?.update_hash || ""),
    channel: activeChannel
  };
}

async function installPluginUpdateInPlace(updateInfo) {
  if (!updateInfo?.updateLink) {
    throw new Error("缺少更新包下载地址");
  }
  const AM = getZoteroAddonManager();
  if (!AM || typeof AM.getInstallForURL !== "function") {
    throw new Error("当前 Zotero 版本不支持内置热更新，请手动下载安装包");
  }
  const opts = {};
  if (updateInfo.updateHash && /^sha(256|512):/i.test(updateInfo.updateHash)) {
    opts.hash = updateInfo.updateHash;
  }
  const install = await AM.getInstallForURL(updateInfo.updateLink, opts);
  if (!install) {
    throw new Error("无法创建插件安装任务");
  }
  await new Promise((resolve, reject) => {
    const listener = {
      onInstallEnded() {
        try { install.removeListener(listener); } catch (_) {}
        resolve();
      },
      onInstallFailed() {
        try { install.removeListener(listener); } catch (_) {}
        reject(new Error("安装失败，请稍后重试或前往发布页手动安装"));
      },
      onDownloadFailed() {
        try { install.removeListener(listener); } catch (_) {}
        reject(new Error("下载失败，请检查网络连接"));
      },
      onDownloadCancelled() {
        try { install.removeListener(listener); } catch (_) {}
        reject(new Error("更新已取消"));
      },
      onInstallCancelled() {
        try { install.removeListener(listener); } catch (_) {}
        reject(new Error("更新已取消"));
      }
    };
    install.addListener(listener);
    install.install();
  });
}

// Cross-platform per-paper JSON persistence inside Zotero data directory (macOS / Windows / Linux)
const LocalPaperStore = {
  memCache: new Map(),
  dirReady: false,

  hashKey(paperId) {
    const s = String(paperId || "default");
    let h1 = 0x811c9dc5;
    let h2 = 0x9e3779b9;
    for (let i = 0; i < s.length; i++) {
      const ch = s.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 0x01000193) >>> 0;
      h2 = Math.imul(h2 ^ (ch + i), 0x85ebca6b) >>> 0;
    }
    return `paper_${h1.toString(16).padStart(8, "0")}_${h2.toString(16).padStart(8, "0")}`;
  },

  emptyRecord() {
    return {
      glossary: "",
      progress: null,
      chunks: {},
      qaHistory: [],
      annotationIndex: {},
      sentenceFixes: []
    };
  },

  getDataDir() {
    try {
      if (typeof PathUtils !== "undefined" && Zotero?.DataDirectory?.dir) {
        return PathUtils.join(Zotero.DataDirectory.dir, "lector-data");
      }
    } catch (_) {}
    return null;
  },

  getFilePath(paperId) {
    const dir = this.getDataDir();
    if (!dir || typeof PathUtils === "undefined") return null;
    return PathUtils.join(dir, `${this.hashKey(paperId)}.json`);
  },

  async load(paperId) {
    const key = String(paperId || "default");
    if (this.memCache.has(key)) return this.memCache.get(key);
    let rec = this.emptyRecord();
    const fp = this.getFilePath(key);
    if (fp && typeof IOUtils !== "undefined") {
      try {
        if (await IOUtils.exists(fp)) {
          const raw = await IOUtils.readUTF8(fp);
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed === "object") {
            rec = Object.assign(this.emptyRecord(), parsed);
          }
        }
      } catch (_) {}
    }
    this.memCache.set(key, rec);
    return rec;
  },

  async save(paperId, rec) {
    const key = String(paperId || "default");
    this.memCache.set(key, rec);
    const dir = this.getDataDir();
    const fp = this.getFilePath(key);
    if (!dir || !fp || typeof IOUtils === "undefined") return;
    try {
      if (!this.dirReady) {
        await IOUtils.makeDirectory(dir, { ignoreExisting: true, createAncestors: true });
        this.dirReady = true;
      }
      await IOUtils.writeUTF8(fp, JSON.stringify(rec));
    } catch (_) {}
  }
};

function extractJsonObjectFromLLM(raw) {
  let s = String(raw || "").trim();
  s = s.replace(/<think>[\s\S]*?<\/think>/gi, "").trim();
  const fence = s.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fence && fence[1]) s = fence[1].trim();
  const start = s.indexOf("{");
  if (start < 0) return null;
  let depth = 0;
  let inStr = false;
  let escaped = false;
  for (let i = start; i < s.length; i++) {
    const ch = s[i];
    if (inStr) {
      if (escaped) {
        escaped = false;
      } else if (ch === "\\") {
        escaped = true;
      } else if (ch === '"') {
        inStr = false;
      }
    } else if (ch === '"') {
      inStr = true;
    } else if (ch === "{") {
      depth++;
    } else if (ch === "}") {
      depth--;
      if (depth === 0) {
        try {
          return JSON.parse(s.slice(start, i + 1));
        } catch (_) {
          break;
        }
      }
    }
  }
  const lastEnd = s.lastIndexOf("}");
  if (lastEnd > start) {
    try {
      return JSON.parse(s.slice(start, lastEnd + 1));
    } catch (_) {}
  }
  return null;
}

async function appendSegmentationFeedbackLog(entry) {
  const dir = LocalPaperStore.getDataDir();
  if (!dir || typeof PathUtils === "undefined" || typeof IOUtils === "undefined") return;
  try {
    await IOUtils.makeDirectory(dir, { ignoreExisting: true, createAncestors: true });
    const fp = PathUtils.join(dir, "segmentation-feedback.jsonl");
    const line = JSON.stringify(Object.assign({ timestamp: new Date().toISOString() }, entry)) + "\n";
    let existing = "";
    if (await IOUtils.exists(fp)) {
      existing = await IOUtils.readUTF8(fp);
    }
    await IOUtils.writeUTF8(fp, existing + line);
  } catch (_) {}
}

function buildDirectChatEndpoint(baseUrl) {
  const clean = String(baseUrl || "").trim().replace(/\/+$/, "");
  if (!clean) throw new Error("请先在侧边栏「设置」中填写 API Base URL");
  if (/\/chat\/completions$/i.test(clean)) return clean;
  return `${clean}/chat/completions`;
}

async function callDirectChatCompletion(provider, systemPrompt, userPrompt, modelId = "", effort = "", maxTokens = 0) {
  const activeKeys = getProviderEnabledKeys(provider);
  if (!provider || activeKeys.length === 0) {
    throw new LectorLLMError("未配置模型 API Key，请打开左侧「供应商」填入或启用本机 CLI", {
      code: "unconfigured",
      providerId: provider?.id || "",
      providerName: provider?.name || ""
    });
  }
  const endpoint = buildDirectChatEndpoint(provider.baseUrl);
  const model = String(modelId || provider.enabledModels?.[0] || "").trim();
  if (!model) {
    throw new LectorLLMError(`请先为 ${provider.name} 启用至少一个模型`, {
      code: "unconfigured",
      providerId: provider.id,
      providerName: provider.name
    });
  }
  const isFixedReasoning = /(?:reasoner|^o1\b|^o3\b|^o4\b|r1\b)/i.test(model);
  const cleanEffort = String(effort || "").trim().toLowerCase();
  const buildReqBody = (includeEffort) => {
    const body = {
      model,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt }
      ]
    };
    if (!isFixedReasoning) body.temperature = 0.2;
    if (maxTokens > 0) body.max_tokens = maxTokens;
    if (includeEffort && ["low", "medium", "high", "xhigh"].includes(cleanEffort)) {
      body.reasoning_effort = cleanEffort === "xhigh" ? "high" : cleanEffort;
    }
    return body;
  };

  // Order keys by user drag-priority, putting non-cooled-down keys first
  const now = Date.now();
  const orderedKeys = [
    ...activeKeys.filter((k) => (_apiKeyCooldownUntil.get(k.id) || 0) <= now),
    ...activeKeys.filter((k) => (_apiKeyCooldownUntil.get(k.id) || 0) > now)
  ];

  const fetchFn = getPrivilegedFetch();
  let lastErr = null;

  for (const keyObj of orderedKeys) {
    let tryEffort = ["low", "medium", "high", "xhigh"].includes(cleanEffort);
    for (let attempt = 0; attempt < 2; attempt++) {
      let resp;
      try {
        resp = await fetchFn(endpoint, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${keyObj.value.trim()}`
          },
          body: JSON.stringify(buildReqBody(tryEffort))
        });
      } catch (netErr) {
        lastErr = new LectorLLMError(`网络请求失败：${netErr?.message || "无法连接"}`, {
          code: "rate_limit",
          providerId: provider.id,
          providerName: provider.name,
          sourceKind: "api",
          modelId: model,
          rawDetail: String(netErr?.message || netErr)
        });
        break;
      }

      const data = await resp.json().catch(() => ({}));
      if (resp.ok) {
        _apiKeyCooldownUntil.delete(keyObj.id);
        const content = data?.choices?.[0]?.message?.content;
        if (typeof content !== "string" || !content.trim()) {
          throw new LectorLLMError("模型返回为空", {
            code: "unknown",
            providerId: provider.id,
            providerName: provider.name,
            sourceKind: "api",
            modelId: model
          });
        }
        return content.trim();
      }

      const rawMsg = data?.error?.message || data?.message || `HTTP ${resp.status}`;
      // Auto-retry once without reasoning_effort if endpoint rejects unknown parameter (HTTP 400)
      if (resp.status === 400 && tryEffort && /reasoning_effort|unknown|unrecognized|extra_forbidden|not supported/i.test(rawMsg)) {
        tryEffort = false;
        continue;
      }

      const isAuth = resp.status === 401 || resp.status === 403;
      const isQuotaOrRate = resp.status === 402 || resp.status === 429 || resp.status === 503 || resp.status === 504;
      const isModelErr = resp.status === 404;

      lastErr = new LectorLLMError(`${provider.name} 请求失败：${rawMsg}`, {
        code: isAuth ? "auth_error" : (isQuotaOrRate ? "rate_limit" : (isModelErr ? "model_error" : "unknown")),
        status: resp.status,
        providerId: provider.id,
        providerName: provider.name,
        sourceKind: "api",
        modelId: model,
        rawDetail: `HTTP ${resp.status} · ${rawMsg}`
      });

      if (isAuth || isQuotaOrRate) {
        _apiKeyCooldownUntil.set(keyObj.id, Date.now() + API_KEY_COOLDOWN_MS);
        break; // silently fail over to next enabled key
      }
      // Non-key error (e.g. 404 model not found) -> no point retrying other keys
      throw lastErr;
    }
  }

  throw lastErr || new LectorLLMError("API 请求失败", { code: "unknown", providerId: provider.id, providerName: provider.name, modelId: model });
}

function buildDirectContextBlock({ sentence, title, glossary, surroundingParagraph }) {
  const parts = [];
  if (title) parts.push(`【当前论文】\n${title}`);
  if (glossary) parts.push(`【本文领域与术语表】\n${glossary}`);
  if (surroundingParagraph) parts.push(`【所在页面/段落语境】\n${String(surroundingParagraph).slice(0, 1500)}`);
  if (sentence) parts.push(`【当前句子】\n${sentence}`);
  return parts.join("\n\n");
}

function normalizeDirectChunksResult(parsed, fallbackSentence) {
  const enChunks = Array.isArray(parsed?.enChunks) && parsed.enChunks.length
    ? parsed.enChunks.map((c, idx) => ({
        id: Number(c.id) || idx + 1,
        text: String(c.text || ""),
        role: String(c.role || "core")
      }))
    : [{ id: 1, text: String(fallbackSentence || ""), role: "core" }];
  const zhOrder = Array.isArray(parsed?.zhOrder) && parsed.zhOrder.length
    ? parsed.zhOrder.map((z, idx) => ({
        id: Number(z.id) || idx + 1,
        text: String(z.text || "")
      }))
    : [{ id: 1, text: "" }];
  const pronounNote = typeof parsed?.pronounNote === "string" && parsed.pronounNote.trim()
    ? parsed.pronounNote.trim()
    : null;
  return { enChunks, zhOrder, pronounNote };
}

async function directBackendHandle(path, method, payload, cfg) {
  const body = payload || {};
  const paperId = body.pdfPath || body.title || "default";

  if (path === "/api/health") {
    return { ok: true, version: PLUGIN_VERSION };
  }

  if (path === "/api/models") {
    for (const cliId of ["agy", "codex"]) {
      if (cfg.cliSources?.[cliId]?.enabled) {
        await detectCLIBinary(cliId, cfg.cliSources[cliId].binaryPath || "", false);
      }
    }
    const models = getUnifiedModelCatalog(cfg, false);
    return { models, defaultModel: models[0]?.id || "", defaultEffort: models[0]?.defaultEffort || "low" };
  }

  if (path === "/api/paper/progress/get") {
    const rec = await LocalPaperStore.load(paperId);
    if (rec.progress && rec.progress.sentenceText) {
      return Object.assign({ found: true }, rec.progress);
    }
    return { found: false };
  }

  if (path === "/api/paper/progress/save") {
    const rec = await LocalPaperStore.load(paperId);
    rec.progress = {
      pageNumber: Number(body.pageNumber) || 1,
      sentenceIdx: Number(body.sentenceIdx) || 0,
      sentenceText: String(body.sentenceText || "")
    };
    await LocalPaperStore.save(paperId, rec);
    return { ok: true };
  }

  if (path === "/api/paper/glossary") {
    const rec = await LocalPaperStore.load(paperId);
    rec.glossary = String(body.glossary || "");
    await LocalPaperStore.save(paperId, rec);
    return { ok: true };
  }

  if (path === "/api/paper/load") {
    const rec = await LocalPaperStore.load(paperId);
    if (!body.refreshGlossary && rec.glossary && rec.glossary.trim()) {
      return { ok: true, glossary: rec.glossary, pageCount: Number(body.pageCount) || 0 };
    }
    const sys = `你是一名学术论文术语提炼助手。根据论文标题与开头节选，提炼一份简短精准的领域与术语对照表。
硬性要求：
1. 全程简体中文，不要寒暄，不要反问，总字数不超过 200 字。
2. 严格按以下格式输出：
领域：<一句话概括细分领域>
术语表：
- <英文术语> = <最贴合本领域的中文译法>
（列出 6～12 个本文高频或容易机械直译的术语，例如 Agent = 智能体，Grounding = 对齐/落地，Trace = 运行轨迹。）`;
    const user = `论文标题：${body.title || "未知论文"}\n\n论文开头节选：\n${String(body.openingExcerpt || "").slice(0, 3500)}`;
    try {
      const glossary = await callUnifiedLLM(cfg, "translation", sys, user);
      rec.glossary = glossary;
      await LocalPaperStore.save(paperId, rec);
      return { ok: true, glossary, pageCount: Number(body.pageCount) || 0 };
    } catch (err) {
      if (body.refreshGlossary || body.strictGlossaryError) throw err;
      return { ok: true, glossary: rec.glossary || "", pageCount: Number(body.pageCount) || 0 };
    }
  }

  if (path === "/api/sentence/chunks") {
    const sentence = String(body.sentence || "").trim();
    const rec = await LocalPaperStore.load(paperId);
    const cacheKey = `v2::${sentence}`;
    if (!body.forceRefresh && rec.chunks && rec.chunks[cacheKey]) {
      return Object.assign({ cached: true }, rec.chunks[cacheKey]);
    }
    const sys = `你是英文学术论文的“中英意群色彩对齐器”。
目标：把【当前句子】切分成 2～6 个语法意群，让前端用相同颜色同时标注英文原文与自然语序的中文译文，帮读者一眼看懂英文语序如何重排为中文语序。
严格规则：
1. enChunks 必须按英文原文先后顺序连续切分，每项含 id（从 1 开始递增）、text（严格保留原文拼写与标点，拼接后完整覆盖原句）、role（"core"|"modifier"|"clause"|"connector"）。
2. zhOrder 必须按 100% 顺畅自然的中文语序排列，通过 id 指回它所翻译的英文意群，严格遵守本文术语表。
3. 若句中包含行内数学变量或符号（如 r、R_q、B_q、K_min），在 zhOrder 中一律用紧凑 LaTeX $...$ 包裹（如 $r$、$R_q$、$\\mathcal{B}_q$、$K_{\\min}$），禁止拆成带空格的 K min；标点符号紧贴前文不留多余空格。
4. 如句中有易混淆代词（it/this/they/the former），在 pronounNote 中用 ≤25 字点明指代对象，否则设为 null。
5. 只输出合法 JSON，不写任何多余解释：
{"enChunks":[{"id":1,"text":"...","role":"core"},{"id":2,"text":"...","role":"modifier"}],"zhOrder":[{"id":2,"text":"..."},{"id":1,"text":"..."}],"pronounNote":null}`;
    const user = buildDirectContextBlock({
      sentence,
      title: body.title,
      glossary: rec.glossary,
      surroundingParagraph: body.surroundingParagraph
    });
    const raw = await callUnifiedLLM(cfg, "translation", sys, user);
    const parsed = extractJsonObjectFromLLM(raw);
    if (!parsed) throw new Error("模型返回格式无法解析");
    const result = normalizeDirectChunksResult(parsed, sentence);
    rec.chunks[cacheKey] = result;
    await LocalPaperStore.save(paperId, rec);
    return result;
  }

  if (path === "/api/sentences/batch-chunks") {
    const sentences = Array.isArray(body.sentences) ? body.sentences.map((s) => String(s || "").trim()).filter(Boolean) : [];
    const rec = await LocalPaperStore.load(paperId);
    const outMap = new Map();
    const pending = [];
    for (const s of sentences) {
      const cacheKey = `v2::${s}`;
      if (rec.chunks && rec.chunks[cacheKey]) {
        outMap.set(s, rec.chunks[cacheKey]);
      } else {
        pending.push(s);
      }
    }
    if (pending.length > 0) {
      const sys = `你是英文学术论文的“批量中英意群色彩对齐器”。你会一次性收到多条连续的英文论文句子，请为每一条生成独立的意群对齐结果。
严格规则：
1. 对每条句子（按 index 0, 1, 2... 对应）：
   - enChunks 按英文原文顺序连续切分 2～6 块，保留原文拼写和标点，id 从 1 开始，role 为 "core"|"modifier"|"clause"|"connector"。
   - zhOrder 按 100% 自然流畅的中文语序重排，通过 id 对应英文块，严格遵循术语表；行内数学变量用紧凑 $...$ 包裹，标点紧贴前文不留空格。
   - pronounNote：有易错代词时用 ≤25 字点明指代，否则 null。
2. 必须覆盖待对齐列表中的每一条句子，只输出合法 JSON 对象，禁止任何解释文字：
{"results":[{"index":0,"enChunks":[{"id":1,"text":"...","role":"core"}],"zhOrder":[{"id":1,"text":"..."}],"pronounNote":null}]}`;
      const sections = [];
      if (body.title) sections.push(`【当前论文】\n${body.title}`);
      if (rec.glossary) sections.push(`【本文领域与术语表】\n${rec.glossary}`);
      if (body.surroundingParagraph) sections.push(`【所在页面/段落语境】\n${String(body.surroundingParagraph).slice(0, 1800)}`);
      sections.push(`【待对齐句子列表】\n${pending.map((s, idx) => `[${idx}] ${s}`).join("\n")}`);
      const raw = await callUnifiedLLM(cfg, "translation", sys, sections.join("\n\n"));
      const parsed = extractJsonObjectFromLLM(raw);
      if (Array.isArray(parsed?.results)) {
        for (const item of parsed.results) {
          const idx = Number(item.index);
          if (Number.isInteger(idx) && idx >= 0 && idx < pending.length) {
            const sent = pending[idx];
            const resObj = normalizeDirectChunksResult(item, sent);
            rec.chunks[`v2::${sent}`] = resObj;
            outMap.set(sent, resObj);
          }
        }
        await LocalPaperStore.save(paperId, rec);
      }
    }
    const items = [];
    for (const s of sentences) {
      const r = outMap.get(s);
      if (r) items.push(Object.assign({ sentence: s }, r));
    }
    return { items };
  }

  if (path === "/api/sentence/ask") {
    const rec = await LocalPaperStore.load(paperId);
    const sys = `你是英文学术论文的精读问答助手。用户正在阅读论文中的【当前句子】，对其中的词义、表达、语法、背后含义或上下文逻辑提出了具体疑问。
你需要同时给出两部分输出：
1. answer（正常解答）：站在帮助用户彻底理解的角度，清晰、自然地解答疑问。可以结合本文术语表与上下文，必要时举简明恰当的例子或拆解逻辑帮助理解；分段清晰，不写寒暄，不在结尾反问用户，也不擅自总结整篇论文。
2. annotation（快速添加到 Zotero 的精简注释建议）：面向日后回看论文时一眼唤醒记忆。
   - anchorText：必须从【当前句子】中逐字原样截取最恰当的英文词组、短语或核心分句，以便高亮锚定到 PDF 原文上。
   - note：极度凝练的中文回看注释（建议 15～65 字），去掉举例、铺垫和过渡语。
   - category：必须严格从以下 5 个语义类别中选择一个："vocab"（词义表达）、"syntax"（句式逻辑）、"concept"（核心方法）、"insight"（关键要点）、"caveat"（局限疑点）。
   - tags：1～2 个简短中文标签数组（不含 # 号），首标签对应类别，若为熟词生义可补充 "熟词生义"。
3. 数学变量与符号规范：answer 中行内数学变量直接用紧凑 $...$ 包裹，不要在 $...$ 外面套反引号；annotation.note 写入 Zotero 纯文本注释，使用简洁纯文本或 Unicode 符号，不要写 $...$ 或 LaTeX 反斜杠。
4. 只输出合法 JSON，禁止多余文字：
{"answer":"详细的中文解答","annotation":{"anchorText":"从原句逐字截取的词组或分句","note":"极简回看注释","category":"vocab","tags":["词义表达"]}}`;
    const parts = [
      buildDirectContextBlock({
        sentence: body.sentence,
        title: body.title,
        glossary: rec.glossary,
        surroundingParagraph: body.surroundingParagraph
      })
    ];
    if (body.translation) parts.push(`【当前句子参考译文】\n${body.translation}`);
    if (Array.isArray(body.history) && body.history.length) {
      const hTxt = body.history.slice(-4).map((t) => `问：${t.question}\n答：${t.answer}`).join("\n---\n");
      parts.push(`【本句此前的追问记录】\n${hTxt}`);
    }
    parts.push(`【用户的当前疑问】\n${body.question || ""}`);

    const raw = await callUnifiedLLM(cfg, "ask", sys, parts.join("\n\n"), body.model || "", body.effort || "");
    const parsed = extractJsonObjectFromLLM(raw);
    const answer = typeof parsed?.answer === "string" && parsed.answer.trim() ? parsed.answer.trim() : raw;
    const validCats = new Set(["vocab", "syntax", "concept", "insight", "caveat"]);
    let annotation = null;
    if (parsed?.annotation && typeof parsed.annotation.note === "string" && parsed.annotation.note.trim()) {
      const cat = validCats.has(parsed.annotation.category) ? parsed.annotation.category : "insight";
      annotation = {
        anchorText: String(parsed.annotation.anchorText || ""),
        note: String(parsed.annotation.note || "").trim(),
        category: cat,
        tags: Array.isArray(parsed.annotation.tags) ? parsed.annotation.tags.map(String) : []
      };
    }

    const qaId = Date.now() + Math.floor(Math.random() * 1000);
    rec.qaHistory.push({
      id: qaId,
      pageNumber: Number(body.pageNumber) || 1,
      sentenceIdx: Number(body.sentenceIdx) || 0,
      sentenceText: String(body.sentence || "").trim(),
      question: String(body.question || ""),
      answer,
      annotation,
      savedAnnotationKey: null,
      createdAt: Math.floor(Date.now() / 1000)
    });
    await LocalPaperStore.save(paperId, rec);
    return { qaId, answer, annotation };
  }

  if (path === "/api/qa/history/get") {
    const rec = await LocalPaperStore.load(paperId);
    return { items: rec.qaHistory || [] };
  }

  if (path === "/api/qa/history/clear") {
    const rec = await LocalPaperStore.load(paperId);
    const target = String(body.sentenceText || "").trim();
    rec.qaHistory = (rec.qaHistory || []).filter((it) => it.sentenceText !== target);
    await LocalPaperStore.save(paperId, rec);
    return { ok: true };
  }

  if (path === "/api/qa/history/mark-annotated") {
    const rec = await LocalPaperStore.load(paperId);
    const targetId = String(body.id ?? body.qaId ?? "");
    for (const it of rec.qaHistory || []) {
      if (String(it.id) === targetId) {
        it.savedAnnotationKey = String(body.annotationKey || "");
        if (it.annotation) {
          if (typeof body.note === "string" && body.note.trim()) it.annotation.note = body.note.trim();
          if (typeof body.category === "string" && body.category.trim()) it.annotation.category = body.category.trim();
          if (Array.isArray(body.tags)) it.annotation.tags = body.tags.map(String);
        }
      }
    }
    await LocalPaperStore.save(paperId, rec);
    return { ok: true };
  }

  if (path === "/api/annotations/index/get") {
    const rec = await LocalPaperStore.load(paperId);
    const mapObj = rec.annotationIndex || {};
    const items = Object.keys(mapObj).map((k) => Object.assign({ key: k }, mapObj[k]));
    return { items };
  }

  if (path === "/api/annotations/index/upsert") {
    const rec = await LocalPaperStore.load(paperId);
    if (!rec.annotationIndex) rec.annotationIndex = {};
    for (const it of body.items || []) {
      if (it.key && it.category) {
        rec.annotationIndex[it.key] = {
          category: it.category,
          tags: Array.isArray(it.tags) ? it.tags : [],
          source: it.source || "lector"
        };
      }
    }
    await LocalPaperStore.save(paperId, rec);
    return { ok: true };
  }

  if (path === "/api/annotations/classify") {
    const rec = await LocalPaperStore.load(paperId);
    const items = Array.isArray(body.items) ? body.items : [];
    const results = [];
    const validCats = new Set(["vocab", "syntax", "concept", "insight", "caveat"]);
    const sys = `你是英文学术论文注释归类器。请把每条手动 PDF 文本注释归类到最贴切的语义类别中：
- "vocab"：生词、熟词生义、固定搭配、词义解释
- "syntax"：长难句结构、代词指代、上下文逻辑
- "concept"：论文专有术语定义、核心机制、算法或创新方法
- "insight"：重要结论、实验发现、设计直觉或核心观点
- "caveat"：局限性、前提假设、边界条件、易混辨析或存疑点
规则：对输入列表中每一条 key 返回对应条目；tags 返回 1～2 个简短中文标签（不含 # 号）。只输出合法 JSON：
{"results":[{"key":"ABC12345","category":"concept","tags":["核心方法"]}]}`;
    for (let i = 0; i < items.length; i += 15) {
      const slice = items.slice(i, i + 15);
      const lines = slice.map((it) => {
        const t = String(it.text || "").slice(0, 240).replace(/\n/g, " ");
        const c = String(it.comment || "").slice(0, 220).replace(/\n/g, " ");
        return c ? `- key=${it.key} | 原文: ${t} | 批注: ${c}` : `- key=${it.key} | 原文: ${t}`;
      });
      const parts = [];
      if (body.title) parts.push(`【当前论文】\n${body.title}`);
      if (rec.glossary) parts.push(`【本文领域与术语表】\n${rec.glossary}`);
      parts.push(`【待归类注释列表】\n${lines.join("\n")}`);
      const raw = await callUnifiedLLM(cfg, "classify", sys, parts.join("\n\n"));
      const parsed = extractJsonObjectFromLLM(raw);
      for (const r of parsed?.results || []) {
        if (r.key) {
          const cat = validCats.has(r.category) ? r.category : "insight";
          const tags = Array.isArray(r.tags) ? r.tags.map(String) : [];
          results.push({ key: String(r.key), category: cat, tags });
          if (!rec.annotationIndex) rec.annotationIndex = {};
          rec.annotationIndex[String(r.key)] = { category: cat, tags, source: "manual_indexed" };
        }
      }
    }
    await LocalPaperStore.save(paperId, rec);
    return { results };
  }

  if (path === "/api/segmentation/fixes/get") {
    const rec = await LocalPaperStore.load(paperId);
    return { fixes: rec.sentenceFixes || [] };
  }

  if (path === "/api/segmentation/fix") {
    const rec = await LocalPaperStore.load(paperId);
    if (!Array.isArray(rec.sentenceFixes)) rec.sentenceFixes = [];
    const corrected = String(body.correctedText || body.fixedText || "").trim();
    const fixObj = {
      pageNumber: Number(body.pageNumber) || 1,
      fixType: String(body.fixType || body.mode || "replace"),
      originalText: String(body.originalText || ""),
      correctedText: corrected,
      rawStart: Number(body.rawStart ?? body.startOffset ?? 0),
      rawEnd: Number(body.rawEnd ?? body.endOffset ?? 0)
    };
    rec.sentenceFixes = rec.sentenceFixes.filter(
      (f) => !(Number(f.pageNumber) === fixObj.pageNumber && f.correctedText === fixObj.correctedText)
    );
    rec.sentenceFixes.push(fixObj);
    await LocalPaperStore.save(paperId, rec);
    if (body.diagnostic) {
      appendSegmentationFeedbackLog({
        pdfPath: body.pdfPath || "",
        title: body.title || "",
        pageNumber: fixObj.pageNumber,
        fixType: fixObj.fixType,
        originalText: fixObj.originalText,
        correctedText: fixObj.correctedText,
        diagnostic: body.diagnostic
      }).catch(() => {});
    }
    return { ok: true };
  }

  return { ok: true };
}

// MARK: - Unified In-Plugin Backend Entry (Pure Zotero Plugin, Zero External Daemon Required)

async function daemonRequest(path, method = "GET", payload = null) {
  const cfg = loadBackendConfig();
  return await directBackendHandle(path, method, payload, cfg);
}

// MARK: - Math Typography & Kinsoku (No Line-Start Punctuation) Renderer

// Glues closing/ending punctuation to the preceding character via U+2060 WORD JOINER so punctuation NEVER wraps to line start
function applyKinsokuJoiners(text) {
  let s = text;
  // Remove stray spaces before CJK/ASCII punctuation
  s = s.replace(/\s+([，。；：、！？,.;:!?）)》】\]])/g, "$1");
  // Insert WORD JOINER before any closing/ending punctuation so line breaks cannot isolate it at start of next line
  s = s.replace(/([^\s\u2060])([，。；：、！？,.;:!?）)》】\]])/g, "$1\u2060$2");
  return s;
}

function createMathSpan(doc, rawExpr) {
  let expr = rawExpr.trim();
  // Strip sizing & spacing commands first
  expr = expr.replace(/\\(?:left|right|bigl|bigr|Bigl|Bigr|biggl|biggr|big|Big|bigg|Bigg)\b/g, "");
  expr = expr.replace(/\\(?:quad|qquad)/g, " ");
  expr = expr.replace(/\\[,;: ]/g, "\u2009");
  expr = expr.replace(/\\!/g, "");
  // Escaped LaTeX punctuation (fixes \{ \} \| \_ \% etc.)
  expr = expr.replace(/\\([{}%&#_$])/g, "$1");
  expr = expr.replace(/\\\|/g, "‖");
  // Common wrappers: \mathcal, \mathbb, \mathrm, \text, \mathbf, \frac, accents
  expr = expr.replace(/\\mathcal\{([A-Z])\}/g, (_, ch) => MATHCAL_MAP[ch] || ch);
  expr = expr.replace(/\\mathbb\{([A-Z])\}/g, (_, ch) => MATHBB_MAP[ch] || ch);
  expr = expr.replace(/\\(?:mathrm|text|operatorname|mathbf|boldsymbol|mathsf|mathtt)\{([^}]+)\}/g, "$1");
  expr = expr.replace(/\\hat\{([^}]+)\}/g, "$1\u0302");
  expr = expr.replace(/\\bar\{([^}]+)\}/g, "$1\u0304");
  expr = expr.replace(/\\tilde\{([^}]+)\}/g, "$1\u0303");
  expr = expr.replace(/\\vec\{([^}]+)\}/g, "$1\u20D7");
  expr = expr.replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, "$1/$2");
  // Known Greek & operator commands, fallback to bare name
  expr = expr.replace(/\\([a-zA-Z]+)/g, (m) => LATEX_SYMBOLS[m] || m.slice(1));

  const mathEl = doc.createElement("span");
  mathEl.style.cssText =
    'font-family:"STIX Two Math","STIXGeneral","Latin Modern Math","Times New Roman",Georgia,serif;font-style:italic;font-size:1.05em;letter-spacing:0.015em;padding:0 1.5px;white-space:nowrap;';

  // Parse simple subscripts _{...} / _x and superscripts ^{...} / ^x
  const tokenRe = /(_\{[^}]+\}|_[A-Za-z0-9]+|\^\{[^}]+\}|\^[A-Za-z0-9]+)/g;
  let lastIdx = 0;
  let match;

  const appendStyledTokens = (targetEl, str) => {
    if (!str) return;
    const parts = str.split(/([A-Za-z]+|[0-9]+|[^A-Za-z0-9]+)/).filter(Boolean);
    for (const p of parts) {
      if (/^[0-9]+$/.test(p) || UPRIGHT_MATH_WORDS.has(p) || /^[()\[\]|{}‖.,;:!?=+\-*/≤≥≠≈→←⇒↔∈∉⊂⊆∪∩∑∏∀∃∞±×·\s\u2009]+$/.test(p)) {
        const up = doc.createElement("span");
        up.style.fontStyle = "normal";
        up.textContent = p;
        targetEl.appendChild(up);
      } else {
        targetEl.appendChild(doc.createTextNode(p));
      }
    }
  };

  while ((match = tokenRe.exec(expr)) !== null) {
    if (match.index > lastIdx) {
      appendStyledTokens(mathEl, expr.slice(lastIdx, match.index));
    }
    const tok = match[0];
    const isSub = tok.startsWith("_");
    let inner = tok.slice(1);
    if (inner.startsWith("{") && inner.endsWith("}")) inner = inner.slice(1, -1);

    const scriptEl = doc.createElement(isSub ? "sub" : "sup");
    scriptEl.style.cssText = `font-size:0.74em;line-height:0;vertical-align:${isSub ? "-0.22em" : "0.35em"};`;
    appendStyledTokens(scriptEl, inner);
    mathEl.appendChild(scriptEl);
    lastIdx = tokenRe.lastIndex;
  }
  if (lastIdx < expr.length) {
    appendStyledTokens(mathEl, expr.slice(lastIdx));
  }
  return mathEl;
}

function appendRichMathChinese(doc, container, rawText, isFirstChunk) {
  // Leading punctuation on a non-first chunk shouldn't break onto a new line
  let text = applyKinsokuJoiners(rawText);
  if (!isFirstChunk && /^[，。；：、！？,.;:!?）)》】\]]/.test(text)) {
    container.appendChild(doc.createTextNode("\u2060"));
  }

  // Split by explicit $...$ inline math expressions first
  const parts = text.split(/(\$[^$]+\$)/g);
  for (const part of parts) {
    if (!part) continue;
    if (part.startsWith("$") && part.endsWith("$") && part.length >= 3) {
      container.appendChild(createMathSpan(doc, part.slice(1, -1)));
      continue;
    }

    // Also auto-style bare academic math variables adjacent to Chinese (skipping list markers like (i) or (a))
    const bareMathRe = /(?<=[\u4e00-\u9fff\s])([A-Za-z](?:_[A-Za-z0-9]+|\^[A-Za-z0-9]+)?)(?=[\u4e00-\u9fff\s\u2060，。；：、！？,.;:!?）)]|$)/g;
    let last = 0;
    let m;
    while ((m = bareMathRe.exec(part)) !== null) {
      if (m.index > last) {
        container.appendChild(doc.createTextNode(part.slice(last, m.index)));
      }
      container.appendChild(createMathSpan(doc, m[1]));
      last = bareMathRe.lastIndex;
    }
    if (last < part.length) {
      container.appendChild(doc.createTextNode(part.slice(last)));
    }
  }
}

// MARK: - Academic Body-Only Sentence Extraction (Excludes Display Math Equations!)

function normalizeLigatures(s) {
  return s
    .replace(/\uFB00/g, "ff")
    .replace(/\uFB01/g, "fi")
    .replace(/\uFB02/g, "fl")
    .replace(/\uFB03/g, "ffi")
    .replace(/\uFB04/g, "ffl")
    .replace(/\u00A0/g, " ");
}

function isDisplayMathLine(lineText) {
  const t = lineText.trim();
  if (!t) return false;
  // Strong math operators rarely appearing in pure prose lines
  const strongMathOps = (t.match(/[→←⇒⇔≤≥≠≈∈∉∑∏∫∀∃∞∪∩⊂⊆{}|]/g) || []).length;
  const words = t.match(/[A-Za-z]{3,}/g) || [];
  if (strongMathOps >= 1 && words.length <= 4) return true;
  if (strongMathOps >= 2 && words.length <= 6) return true;
  // Equation lines like "f(x, y) = ..." or "Reject(r), otherwise."
  if (/^[A-Za-z0-9_\\]+\([^)]*\)\s*[=→≤≥]/.test(t) && words.length <= 5) return true;
  if (/^(?:\(\d+\)|\[\d+\])$/.test(t)) return true;
  // High ratio of symbols/single letters compared to normal 3+ letter English words
  const tokens = t.split(/\s+/).filter(Boolean);
  if (tokens.length >= 2 && words.length <= 2 && /[=<>≤≥→()|,]/.test(t)) return true;
  return false;
}

function isSectionHeadingLine(lineText, lineHeight, medianBodyHeight) {
  const t = lineText.trim();
  if (!t) return false;
  // Numbered headings like "3 TraceDance", "3.1 Problem Formulation", "A.2 Implementation Details"
  if (/^(?:[A-Z]|\d+)(?:\.\d+)*\.?\s+[A-Z][A-Za-z0-9\s:–—-]{1,70}$/.test(t) && !/[.?!]$/.test(t)) {
    return true;
  }
  // Named standalone headings
  if (/^(?:Abstract|Introduction|Background|Related Work|Method|Methodology|Experiments?|Evaluation|Results?|Discussion|Limitations?|Conclusion|Conclusions|References|Bibliography|Acknowledgments?|Appendix)\.?$/i.test(t)) {
    return true;
  }
  // Visually larger font than body prose without terminal sentence punctuation
  if (medianBodyHeight > 0 && lineHeight > medianBodyHeight * 1.16 && t.length < 95 && !/[.?!]$/.test(t)) {
    return true;
  }
  return false;
}

function isLikelyBodySentence(text) {
  const t = text.trim();
  if (t.length < 20) return false;
  if (/@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/.test(t)) return false;
  if (/^(?:arXiv:|Preprint\.|Published as|Proceedings of|Copyright|©|\*\s*Equal contribution|†|‡)/i.test(t)) return false;
  if (/\b(?:University|Institute of Technology|Department of|School of Computer|Equal contribution|Corresponding author)\b/i.test(t) && t.split(/\s+/).length < 22) {
    return false;
  }
  if (/^(?:\d+(?:\.\d+)*\.?\s+)?[A-Z][A-Za-z\s-]{2,45}$/.test(t) && !/[.?!:]$/.test(t)) return false;
  if (isDisplayMathLine(t)) return false;

  const words = t.match(/[A-Za-z]{2,}/g) || [];
  if (words.length < 5) return false;

  const nonLetter = (t.match(/[0-9=+\-*/<>^_{}|\\→≤≥]/g) || []).length;
  if (nonLetter / t.length > 0.28) return false;

  return true;
}

function isCaptionStartLine(lineText) {
  return /^(?:Figure|Fig\.|Table|Algorithm)\s+\d+[\s.:—-]/i.test(lineText.trim());
}

function computeLineWideGapCount(line, medianBodyHeight) {
  if (typeof line.wideGapCount === "number") return line.wideGapCount;
  if (!Array.isArray(line.entries) || line.entries.length < 2) return 0;
  let wideGapCount = 0;
  const sortedEntries = line.entries
    .filter((e) => e.rect && e.rect.width > 0)
    .slice()
    .sort((a, b) => a.rect.left - b.rect.left);
  for (let i = 1; i < sortedEntries.length; i++) {
    const gap = sortedEntries[i].rect.left - sortedEntries[i - 1].rect.right;
    if (gap > Math.max(medianBodyHeight * 2.2, 24)) {
      wideGapCount++;
    }
  }
  return wideGapCount;
}

function getLineSkipReasons(line, lineText, medianBodyHeight, pageWidth) {
  const reasons = [];
  const t = (lineText || "").trim();
  const wideGapCount = computeLineWideGapCount(line, medianBodyHeight);
  if (!t) {
    reasons.push("empty");
    return { reasons, wideGapCount };
  }

  if (isDisplayMathLine(t)) {
    reasons.push("display_math");
  }

  if (/^(?:[A-Z]|\d+)(?:\.\d+)*\.?\s+[A-Z][A-Za-z0-9\s:–—-]{1,70}$/.test(t) && !/[.?!]$/.test(t)) {
    reasons.push("section_heading_numbered");
  } else if (/^(?:Abstract|Introduction|Background|Related Work|Method|Methodology|Experiments?|Evaluation|Results?|Discussion|Limitations?|Conclusion|Conclusions|References|Bibliography|Acknowledgments?|Appendix)\.?$/i.test(t)) {
    reasons.push("section_heading_named");
  } else if (medianBodyHeight > 0 && line.height > medianBodyHeight * 1.16 && t.length < 95 && !/[.?!]$/.test(t)) {
    reasons.push("section_heading_large_font");
  }

  if (!isCaptionStartLine(t)) {
    const words = t.match(/[A-Za-z]{2,}/g) || [];
    const lineWidth = line.right - line.left;
    if (medianBodyHeight > 0 && line.height < medianBodyHeight * 0.84 && words.length < 11) {
      reasons.push("diagram_small_font");
    }
    if (wideGapCount >= 2 || (wideGapCount >= 1 && words.length <= 7 && !/[.?!]$/.test(t))) {
      reasons.push("diagram_wide_gap");
    }
    if (pageWidth > 200 && lineWidth < pageWidth * 0.36 && words.length <= 5 && !/[.?!]$/.test(t)) {
      reasons.push("diagram_narrow_box");
    }
  }

  return { reasons, wideGapCount };
}

function classifyPageLines(lines, lineTexts, medianBodyHeight, pageWidth) {
  const lineReasons = [];
  const wideGapCounts = [];
  const skipFlags = [];

  for (let idx = 0; idx < lines.length; idx++) {
    const { reasons, wideGapCount } = getLineSkipReasons(lines[idx], lineTexts[idx], medianBodyHeight, pageWidth);
    lineReasons.push(reasons);
    wideGapCounts.push(wideGapCount);
    skipFlags.push(reasons.length > 0);
  }

  // Suppress contiguous clusters of >= 3 short unpunctuated lines (vector diagram labels)
  let runStart = -1;
  for (let i = 0; i <= lines.length; i++) {
    const t = i < lines.length ? lineTexts[i] : "";
    const isShortNoPeriod =
      i < lines.length &&
      !isCaptionStartLine(t) &&
      (skipFlags[i] || (t.length < 52 && !/[.?!]$/.test(t)));

    if (isShortNoPeriod) {
      if (runStart < 0) runStart = i;
    } else {
      if (runStart >= 0 && i - runStart >= 3) {
        for (let k = runStart; k < i; k++) {
          skipFlags[k] = true;
          if (!lineReasons[k].includes("short_cluster>=3")) {
            lineReasons[k].push("short_cluster>=3");
          }
        }
      }
      runStart = -1;
    }
  }

  return { skipFlags, lineReasons, wideGapCounts };
}

function collectSpansFromCharMap(charMap, startIdx, endIdx) {
  const spanSet = new Set();
  const spans = [];
  if (!charMap || !charMap.length) return spans;
  const from = Math.max(0, startIdx);
  const to = Math.min(endIdx, charMap.length);
  for (let k = from; k < to; k++) {
    const sp = charMap[k]?.span;
    if (sp && !spanSet.has(sp)) {
      spanSet.add(sp);
      spans.push(sp);
    }
  }
  return spans;
}

function buildPageSentenceIndex(pageEl) {
  const textLayer = pageEl?.querySelector(".textLayer");
  if (!textLayer) return null;

  const doc = pageEl.ownerDocument;
  const pageRect = pageEl.getBoundingClientRect();
  const pageNumber = Number(pageEl.getAttribute("data-page-number") || "1");

  const walker = doc.createTreeWalker(textLayer, 4);
  const rawEntries = [];
  let node;
  while ((node = walker.nextNode())) {
    if (!node.nodeValue || !node.nodeValue.trim()) continue;
    const parentEl = node.parentElement;
    let rect = null;
    if (parentEl && pageRect.height > 100) {
      rect = parentEl.getBoundingClientRect();
      // Skip vertical arXiv margin stamps
      if (rect.width > 0 && rect.height > rect.width * 2.2 && node.nodeValue.trim().length > 3) continue;
      // Skip running header / footer
      const relTop = (rect.top - pageRect.top) / pageRect.height;
      const relBottom = (rect.bottom - pageRect.top) / pageRect.height;
      if (relBottom < 0.048 || relTop > 0.952) continue;
    }
    rawEntries.push({ node, span: parentEl, rect });
  }
  if (!rawEntries.length) return null;

  // Group text nodes into visual lines
  const lines = [];
  for (const entry of rawEntries) {
    const r = entry.rect;
    const lastLine = lines[lines.length - 1];
    if (
      lastLine &&
      r &&
      lastLine.rect &&
      Math.abs(r.top - lastLine.rect.top) < Math.max(r.height, lastLine.rect.height, 10) * 0.65 &&
      Math.abs(r.left - lastLine.right) < pageRect.width * 0.35
    ) {
      lastLine.entries.push(entry);
      lastLine.right = Math.max(lastLine.right, r.right);
      lastLine.bottom = Math.max(lastLine.bottom, r.bottom);
    } else {
      lines.push({
        entries: [entry],
        rect: r,
        top: r ? r.top : 0,
        bottom: r ? r.bottom : 0,
        left: r ? r.left : 0,
        right: r ? r.right : 0,
        height: r ? Math.max(r.height, 10) : 12
      });
    }
  }

  // Estimate median body line height on this page (preferring wider prose-like lines)
  const wideLineHeights = lines
    .filter((l) => l.right - l.left > pageRect.width * 0.32 && l.height >= 7 && l.height <= 22)
    .map((l) => l.height)
    .sort((a, b) => a - b);
  const allValidHeights = lines.map((l) => l.height).filter((h) => h >= 7 && h <= 22).sort((a, b) => a - b);
  const heightSample = wideLineHeights.length >= 4 ? wideLineHeights : allValidHeights;
  const medianBodyHeight = heightSample.length ? heightSample[Math.floor(heightSample.length * 0.5)] : 12;

  const lineTexts = lines.map((l) => l.entries.map((e) => normalizeLigatures(e.node.nodeValue || "")).join(" ").trim());
  const { skipFlags, lineReasons, wideGapCounts } = classifyPageLines(lines, lineTexts, medianBodyHeight, pageRect.width);

  // Build BOTH:
  // 1) Unfiltered rawChars / rawCharMap (so even missed/skipped lines can be fixed & highlighted!)
  // 2) Filtered body-prose chars / charMap + charToRawIdx mapping
  const rawChars = [];
  const rawCharMap = [];
  const chars = [];
  const charMap = [];
  const charToRawIdx = [];
  const forcedBreakIndices = new Set();
  const hardDiscardBeforeIndices = new Set();
  const lineDiagnostics = [];

  let prevLineBottom = null;
  let prevLineHeight = medianBodyHeight;
  let skippedNonProseSinceLast = false;

  for (let lIdx = 0; lIdx < lines.length; lIdx++) {
    const line = lines[lIdx];
    const lineText = lineTexts[lIdx];
    const isSkipped = skipFlags[lIdx];
    const isCapStart = isCaptionStartLine(lineText);
    const verticalGap = prevLineBottom !== null && line.rect ? line.top - prevLineBottom : 0;
    const isLargeGap = verticalGap > prevLineHeight * 1.15;
    let triggeredForcedBreak = false;

    if (!isSkipped && (skippedNonProseSinceLast || isLargeGap || isCapStart) && chars.length > 0) {
      forcedBreakIndices.add(chars.length);
      triggeredForcedBreak = true;
      if (isCapStart) {
        hardDiscardBeforeIndices.add(chars.length);
      }
    }

    const rawLineStart = rawChars.length;
    if (!isSkipped) {
      skippedNonProseSinceLast = false;
    } else {
      skippedNonProseSinceLast = true;
    }

    for (const entry of line.entries) {
      const tNode = entry.node;
      const spanEl = entry.span;
      const rawOriginal = tNode.nodeValue || "";
      const raw = normalizeLigatures(rawOriginal);
      const rawLen = Math.max(1, rawOriginal.length);

      // Append to unfiltered rawChars
      if (rawChars.length > 0) {
        const prevRaw = rawChars[rawChars.length - 1];
        if (prevRaw === "-" && /^[a-z]/.test(raw) && rawChars.length > rawLineStart) {
          rawChars.pop();
          rawCharMap.pop();
        } else if (!/\s/.test(prevRaw) && !/^\s/.test(raw)) {
          rawChars.push(" ");
          rawCharMap.push(rawCharMap[rawCharMap.length - 1]);
        }
      }

      // Append to filtered prose chars if line is not skipped
      if (!isSkipped && chars.length > 0) {
        const prevChar = chars[chars.length - 1];
        if (prevChar === "-" && /^[a-z]/.test(raw) && !forcedBreakIndices.has(chars.length)) {
          chars.pop();
          charMap.pop();
          charToRawIdx.pop();
        } else if (!/\s/.test(prevChar) && !/^\s/.test(raw)) {
          chars.push(" ");
          charMap.push(charMap[charMap.length - 1]);
          charToRawIdx.push(Math.max(0, rawChars.length - 1));
        }
      }

      for (let i = 0; i < raw.length; i++) {
        const ch = raw[i];
        const mappedOffset = Math.min(Math.floor((i * rawLen) / Math.max(1, raw.length)), rawLen - 1);
        const posObj = { node: tNode, span: spanEl, offset: mappedOffset, len: rawLen };

        if (/\s/.test(ch)) {
          if (rawChars.length > 0 && rawChars[rawChars.length - 1] !== " ") {
            rawChars.push(" ");
            rawCharMap.push(posObj);
          }
          if (!isSkipped && chars.length > 0 && chars[chars.length - 1] !== " ") {
            chars.push(" ");
            charMap.push(posObj);
            charToRawIdx.push(Math.max(0, rawChars.length - 1));
          }
        } else {
          rawChars.push(ch);
          rawCharMap.push(posObj);
          if (!isSkipped) {
            chars.push(ch);
            charMap.push(posObj);
            charToRawIdx.push(rawChars.length - 1);
          }
        }
      }
    }

    const rawLineEnd = rawChars.length;
    lineDiagnostics.push({
      idx: lIdx,
      text: lineText,
      left: Math.round((line.left - pageRect.left) * 10) / 10,
      right: Math.round((line.right - pageRect.left) * 10) / 10,
      top: Math.round((line.top - pageRect.top) * 10) / 10,
      bottom: Math.round((line.bottom - pageRect.top) * 10) / 10,
      height: Math.round(line.height * 10) / 10,
      wideGapCount: wideGapCounts[lIdx],
      skipped: isSkipped,
      skipReasons: lineReasons[lIdx],
      isCaptionStart: isCapStart,
      forcedBreak: triggeredForcedBreak,
      rawStart: rawLineStart,
      rawEnd: rawLineEnd
    });

    if (!isSkipped && line.rect) {
      prevLineBottom = line.bottom;
      prevLineHeight = line.height;
    }
  }

  const rawFullText = rawChars.join("");
  const fullText = chars.join("");
  if (rawFullText.trim().length < 10) return null;

  let bodyStartOffset = 0;
  if (pageNumber === 1) {
    const abstractMatch = /\bAbstract\b[\s.:—-]*/i.exec(fullText);
    if (abstractMatch && abstractMatch.index < fullText.length * 0.6) {
      bodyStartOffset = abstractMatch.index + abstractMatch[0].length;
    } else {
      const introMatch = /\b1\.?\s+Introduction\b[\s.:—-]*/i.exec(fullText);
      if (introMatch && introMatch.index < fullText.length * 0.6) {
        bodyStartOffset = introMatch.index + introMatch[0].length;
      }
    }
  }

  let bodyEndOffset = fullText.length;
  if (pageNumber > 1) {
    const refMatch = /\b(?:References|Bibliography)\b\s+\[?\d/i.exec(fullText);
    if (refMatch && refMatch.index > 80) {
      bodyEndOffset = refMatch.index;
    }
  }

  const abbrevRe = /(?:e\.g|i\.e|et\s+al|Fig|Figs|Eq|Eqs|Sec|Secs|Tab|vs|Dr|Prof|Ref|No|Vol|pp|cf|etc|al|resp|App)\.$/i;
  const sentences = [];
  let segStart = bodyStartOffset;
  while (segStart < bodyEndOffset && /\s/.test(fullText[segStart])) segStart++;

  const pushCandidate = (candStart, candEnd) => {
    const candidate = fullText.slice(candStart, candEnd).trim();
    if (!isLikelyBodySentence(candidate)) return;
    const trimmedStart = fullText.indexOf(candidate, candStart);
    const start = trimmedStart >= 0 ? trimmedStart : candStart;
    const end = start + candidate.length;

    const rawStart = charToRawIdx[start] ?? 0;
    const rawEnd = (charToRawIdx[Math.max(start, Math.min(end - 1, charToRawIdx.length - 1))] ?? rawStart) + 1;
    const spans = collectSpansFromCharMap(charMap, start, end);

    sentences.push({
      text: candidate,
      start,
      end,
      rawStart,
      rawEnd,
      isRaw: false,
      isFixed: false,
      pageNumber,
      pageEl,
      spans
    });
  };

  for (let i = segStart; i < bodyEndOffset; i++) {
    if (forcedBreakIndices.has(i) && i > segStart) {
      const chunkBefore = fullText.slice(segStart, i).trim();
      const forceBeforeCaption = hardDiscardBeforeIndices.has(i);
      if (/[.?!:]$/.test(chunkBefore)) {
        pushCandidate(segStart, i);
        segStart = i;
        while (segStart < bodyEndOffset && /\s/.test(fullText[segStart])) segStart++;
        continue;
      } else if (forceBeforeCaption || chunkBefore.length < 90) {
        segStart = i;
        while (segStart < bodyEndOffset && /\s/.test(fullText[segStart])) segStart++;
        continue;
      }
    }

    const ch = fullText[i];
    if (ch !== "." && ch !== "?" && ch !== "!") continue;

    const next = fullText[i + 1] || "";
    if (ch === "." && i > 0 && /\d/.test(fullText[i - 1]) && /\d/.test(next)) continue;

    let endIdx = i + 1;
    while (endIdx < bodyEndOffset && /["')\]\d,]/.test(fullText[endIdx])) endIdx++;

    const boundaryChar = fullText[endIdx] || "";
    if (boundaryChar && !/\s/.test(boundaryChar)) continue;

    if (ch === "." && abbrevRe.test(fullText.slice(Math.max(0, i - 10), i + 1))) continue;

    const lookahead = fullText.slice(endIdx, bodyEndOffset).trimStart();
    if (lookahead.length > 0 && !/^[A-Z0-9"(\[]/.test(lookahead) && ch === ".") continue;

    pushCandidate(segStart, endIdx);
    segStart = endIdx;
    while (segStart < bodyEndOffset && /\s/.test(fullText[segStart])) segStart++;
  }

  if (segStart < bodyEndOffset) {
    pushCandidate(segStart, bodyEndOffset);
  }

  return {
    pageEl,
    pageNumber,
    pageWidth: Math.round(pageRect.width * 10) / 10,
    pageHeight: Math.round(pageRect.height * 10) / 10,
    medianBodyHeight: Math.round(medianBodyHeight * 10) / 10,
    fullText,
    charMap,
    rawFullText,
    rawCharMap,
    lineDiagnostics,
    sentences,
    textLayerRef: textLayer
  };
}

function getSurroundingParagraph(pageIndex, sentenceIdx) {
  const s = pageIndex.sentences;
  const from = Math.max(0, sentenceIdx - 2);
  const to = Math.min(s.length - 1, sentenceIdx + 2);
  return s.slice(from, to + 1).map((x) => x.text).join(" ");
}

function findChunkRangeInSentence(sentenceText, chunkText, searchFrom) {
  if (!chunkText) return null;
  const cleanChunk = chunkText.trim();
  if (!cleanChunk) return null;

  const direct = sentenceText.indexOf(cleanChunk, searchFrom);
  if (direct >= 0) return { start: direct, end: direct + cleanChunk.length };

  const lowerSent = sentenceText.toLowerCase();
  const lowerChunk = cleanChunk.toLowerCase();
  const ci = lowerSent.indexOf(lowerChunk, searchFrom);
  if (ci >= 0) return { start: ci, end: ci + lowerChunk.length };

  const sentNormChars = [];
  const sentOrigIdx = [];
  for (let i = searchFrom; i < sentenceText.length; i++) {
    const ch = sentenceText[i].toLowerCase();
    if (/[a-z0-9]/.test(ch)) {
      sentNormChars.push(ch);
      sentOrigIdx.push(i);
    }
  }
  const sentNorm = sentNormChars.join("");
  const chunkNorm = lowerChunk.replace(/[^a-z0-9]/g, "");
  if (chunkNorm.length >= 2) {
    const hit = sentNorm.indexOf(chunkNorm);
    if (hit >= 0) {
      return {
        start: sentOrigIdx[hit],
        end: sentOrigIdx[Math.min(hit + chunkNorm.length - 1, sentOrigIdx.length - 1)] + 1
      };
    }
    const headLen = Math.min(10, Math.floor(chunkNorm.length / 2));
    const tailLen = Math.min(8, Math.floor(chunkNorm.length / 2));
    if (headLen >= 3) {
      const hHit = sentNorm.indexOf(chunkNorm.slice(0, headLen));
      if (hHit >= 0) {
        const tHit = tailLen >= 3 ? sentNorm.indexOf(chunkNorm.slice(-tailLen), hHit) : -1;
        const endNormIdx = tHit >= hHit ? tHit + tailLen - 1 : Math.min(hHit + chunkNorm.length - 1, sentOrigIdx.length - 1);
        return { start: sentOrigIdx[hHit], end: sentOrigIdx[endNormIdx] + 1 };
      }
    }
  }
  return null;
}

// MARK: - Per-Reader Minimalist Immersive Controller

class LectorReaderController {
  constructor(reader) {
    this.reader = reader;
    this.enabled = false;
    this.displayMode = this.loadDisplayMode(); // "subtitle" | "inline"
    this.pdfPath = null;
    this.paperTitle = "";
    this.glossary = "";
    this.totalPages = 0;

    this.pageIndex = null;
    this.pageIndexCache = new WeakMap();
    this.currentSentenceIdx = -1;
    this.activePageNumber = 1;
    this.activeSentenceText = "";
    this.activeSentenceObj = null;
    this.activeSentenceRects = [];
    this.activeParagraph = "";
    this.activeEnChunks = [];
    this.activeZhOrder = [];
    this.activePronounNote = null;
    this.isLoadingCurrent = false;
    this.currentErrorMsg = null;
    this.currentErrorObj = null;
    this.chunkOverlayMap = new Map();
    this.activeGutterEl = null;

    // Hover preview & zoom redraw watchers
    this.hoveredPageEl = null;
    this.hoveredSentenceIdx = -1;
    this._hoverRafPending = false;
    this._pointerDownPos = null;
    this._zoomObserver = null;
    this._zoomRedrawTimer = null;
    this._zoomRetryTimer = null;
    this._boundResize = null;
    this._boundEventBusTextLayer = null;
    this._boundEventBusScale = null;
    this._attachedEventBus = null;
    this._lastPageDims = "";
    this._scrollAnimRaf = null;
    this.isScrolledAway = false;
    this._scrollAwayEl = null;
    this._boundScrollAway = null;
    this._scrollAwayRaf = null;

    // In-memory cache backed by persistent SQLite cache on LectorDaemon
    this.chunkCache = new Map();
    this.inflightPrefetch = new Set();

    this.cardEl = null;
    this.inlineBubbleEl = null;
    this.drawerEl = null;
    this.jumpMenuEl = null;
    this.askPanelEl = null;
    this.toolbarBtn = null;

    // Per-sentence Q&A history (backed by LocalPaperStore) & unified 3+3 sidebar state
    this.askHistoryMap = new Map();
    this.sidebarMode = this.loadSidebarMode(); // "ask" | "annotations" | "glossary" | "providers" | "models" | "about"
    this.askTab = "current"; // "current" | "all"
    this.annotationSubTab = "list"; // "list" | "styles"
    this.annotationFilterCat = "all"; // "all" | categoryId | "unmanaged"
    this.glossaryEditing = false;
    this.glossaryLoading = false;
    this.glossaryStatusMsg = "";
    this.glossaryErrorObj = null;
    this.updateInfo = null; // { hasUpdate, latestVersion, updateLink, updateHash }
    this.updateChecking = false;
    this.updateInstalling = false;
    this.updateStatusMsg = "";
    this.qaLoadedForPath = null;
    this.askLoadingSentence = null;
    this.askInputDraft = "";
    this.availableModels = [];
    this.selectedAskModel = this.loadAskModel();
    this.selectedAskEffort = this.loadAskEffort();
    this.modelsLoaded = false;

    // Providers / Models / Modal / Popover unified UI state
    this.providerSearch = "";
    this.defaultsShowScenes = true;
    this.activePop = null;
    this.popSearch = "";
    this.popProvider = "all";
    this.modalKind = null; // "provider" | "custom_provider" | null
    this.modalProviderId = null;
    this.modalShowAdvanced = false;
    this.modalModelSearch = "";
    this.modalNewModelDraft = "";
    this.modalAddingKey = false;
    this.modalEditingKeyId = null;
    this.modalCopiedKeyId = null;
    this.modalDragKeyId = null;
    this.modalError = "";
    this.cliDetecting = false;
    this.connTesting = false;
    this.connTestResult = null;
    this.keyTestResults = {};
    this.modelTesting = false;
    this.modelTestResults = {};
    this.modelRefreshing = false;
    this.modelRefreshDone = false;
    this.customDraft = { name: "", baseUrl: "", apiKey: "", initialModel: "" };
    this.customTesting = false;
    this.customTestResult = null;

    this.annotationStyleConfig = this.loadAnnotationStyleConfig();
    this.annotationIndexMap = new Map(); // annotationKey -> { category, tags, source }
    this.annotationIndexLoadedForPath = null;
    this.readoptBusyMsg = "";
    this.readoptStatusMsg = "";
    this.readoptErrorObj = null;
    this.readoptDoneCount = 0;
    this.readoptTotalCount = 0;
    this.readoptCancelled = false;
    this._anchorPreviewLayer = null;
    this._boundDocClickClosePop = null;
    this._boundWinResizeClosePop = null;

    // Manual sentence-fix mode & persisted per-page fixes
    this.fixSelectionMode = false;
    this.fixBannerEl = null;
    this.paperFixesByPage = new Map();
    this.fixesLoadedForPath = null;

    this._boundPointerDown = null;
    this._boundPointerUp = null;
    this._boundPointerMove = null;
    this._boundKeyDown = null;
    this._boundGlobalKeyDown = null;
    this._attachedPrimaryDoc = null;
    this._attachedReaderDoc = null;
    this._attachedMainWin = null;
  }

  loadDisplayMode() {
    try {
      const saved = Zotero.Prefs.get(DISPLAY_MODE_PREF_KEY, true);
      if (saved === "inline" || saved === "subtitle") return saved;
    } catch (_) {}
    return "inline";
  }

  saveDisplayMode(mode) {
    this.displayMode = mode;
    try {
      Zotero.Prefs.set(DISPLAY_MODE_PREF_KEY, mode, true);
    } catch (_) {}
  }

  loadSidebarMode() {
    try {
      const saved = Zotero.Prefs.get(SIDEBAR_MODE_PREF_KEY, true);
      if (saved === "settings") return "providers";
      if (["ask", "annotations", "glossary", "providers", "models", "about"].includes(saved)) return saved;
    } catch (_) {}
    return "ask";
  }

  saveSidebarMode(mode) {
    const normalized = mode === "settings" ? "providers" : mode;
    if (!["ask", "annotations", "glossary", "providers", "models", "about"].includes(normalized)) return;
    this.sidebarMode = normalized;
    try {
      Zotero.Prefs.set(SIDEBAR_MODE_PREF_KEY, normalized, true);
    } catch (_) {}
  }

  loadAskSidebarWidth() {
    try {
      const saved = Number(Zotero.Prefs.get(ASK_WIDTH_PREF_KEY, true));
      if (Number.isFinite(saved) && saved >= 336 && saved <= 640) return Math.round(saved);
    } catch (_) {}
    return 420;
  }

  saveAskSidebarWidth(width) {
    const clamped = Math.max(336, Math.min(640, Math.round(width)));
    try {
      Zotero.Prefs.set(ASK_WIDTH_PREF_KEY, clamped, true);
    } catch (_) {}
    return clamped;
  }

  loadAskModel() {
    try {
      const saved = Zotero.Prefs.get(ASK_MODEL_PREF_KEY, true);
      if (saved && typeof saved === "string" && saved.trim()) {
        const parsed = parseUnifiedModelKey(saved.trim());
        if (parsed) return `${parsed.kind}::${parsed.sourceId}::${parsed.modelId}`;
        return saved.trim();
      }
    } catch (_) {}
    return DEFAULT_ASK_MODELS[0].id;
  }

  loadAskEffort() {
    try {
      const cfg = loadBackendConfig();
      const eff = resolveEffectiveSceneEffort(cfg, "ask");
      if (eff && THINKING_EFFORT_META[eff]) return eff;
      const saved = Zotero.Prefs.get(ASK_EFFORT_PREF_KEY, true);
      if (saved && THINKING_EFFORT_META[saved]) return saved;
    } catch (_) {}
    return "medium";
  }

  syncCatalogFromConfig(cfg = null) {
    const c = cfg || loadBackendConfig();
    const catalog = getUnifiedModelCatalog(c, false);
    this.availableModels = catalog;
    const effAskKey = resolveEffectiveSceneModelKey(c, "ask");
    if (effAskKey && catalog.some((m) => m.id === effAskKey)) {
      this.selectedAskModel = effAskKey;
    } else if (catalog.length > 0) {
      this.selectedAskModel = catalog[0].id;
    } else {
      this.selectedAskModel = "";
    }
    this.selectedAskEffort = resolveEffectiveSceneEffort(c, "ask");
    return catalog;
  }

  saveAskModel(modelId) {
    if (!modelId) return;
    this.selectedAskModel = modelId;
    try {
      const cfg = loadBackendConfig();
      cfg.defaults.askModel = modelId;
      saveBackendConfig(cfg);
      Zotero.Prefs.set(ASK_MODEL_PREF_KEY, modelId, true);
    } catch (_) {}
  }

  saveAskEffort(effort) {
    if (!effort || !THINKING_EFFORT_META[effort]) return;
    this.selectedAskEffort = effort;
    try {
      const cfg = loadBackendConfig();
      cfg.defaults.askEffort = effort;
      saveBackendConfig(cfg);
      Zotero.Prefs.set(ASK_EFFORT_PREF_KEY, effort, true);
    } catch (_) {}
  }

  getSelectedAskModelMeta() {
    const cfg = loadBackendConfig();
    const effKey = resolveEffectiveSceneModelKey(cfg, "ask");
    return (
      this.availableModels.find((m) => m.id === effKey) ||
      this.availableModels.find((m) => m.id === this.selectedAskModel) ||
      this.availableModels[0] ||
      null
    );
  }

  getEffectiveAskEffort() {
    const cfg = loadBackendConfig();
    return resolveEffectiveSceneEffort(cfg, "ask");
  }

  async loadAvailableModels(forceCLIProbe = false) {
    if (this.modelsLoaded && !forceCLIProbe) {
      this.syncCatalogFromConfig();
      return;
    }
    try {
      const cfg = loadBackendConfig();
      await Promise.all([
        detectCLIBinary("agy", cfg.cliSources?.agy?.binaryPath || "", forceCLIProbe),
        detectCLIBinary("codex", cfg.cliSources?.codex?.binaryPath || "", forceCLIProbe)
      ]);
      this.syncCatalogFromConfig(cfg);
      this.modelsLoaded = true;
      if (this.askPanelEl) {
        this.renderAskPanelContent(false);
      }
      if (this.modalKind) {
        this.renderLectorModal(false);
      }
    } catch (_) {}
  }

  getSelectedAskModelLabel() {
    const found = this.availableModels.find((m) => m.id === this.selectedAskModel);
    return found ? found.name : (this.availableModels.length ? this.availableModels[0].name : "未配置模型");
  }

  loadAnnotationStyleConfig() {
    try {
      const raw = Zotero.Prefs.get(ANNOTATION_STYLE_PREF_KEY, true);
      if (raw && typeof raw === "string") {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.categories) {
          const base = cloneTemplateConfig(parsed.templateId === "custom" ? "default" : parsed.templateId);
          base.templateId = parsed.templateId || "default";
          for (const cat of ANNOTATION_CATEGORIES) {
            const c = parsed.categories[cat.id];
            if (c && (c.type === "highlight" || c.type === "underline") && typeof c.color === "string") {
              base.categories[cat.id] = {
                type: c.type,
                color: c.color,
                defaultTag: (c.defaultTag || base.categories[cat.id].defaultTag).trim()
              };
            }
          }
          return base;
        }
      }
    } catch (_) {}
    return cloneTemplateConfig("default");
  }

  saveAnnotationStyleConfig(cfg) {
    this.annotationStyleConfig = cfg;
    try {
      Zotero.Prefs.set(ANNOTATION_STYLE_PREF_KEY, JSON.stringify(cfg), true);
    } catch (_) {}
  }

  getStyleForCategory(catId) {
    const id = ANNOTATION_CATEGORIES.some((c) => c.id === catId) ? catId : "insight";
    return this.annotationStyleConfig.categories[id] || ANNOTATION_STYLE_TEMPLATES.default.categories[id];
  }

  getCategoryMeta(catId) {
    return ANNOTATION_CATEGORIES.find((c) => c.id === catId) || ANNOTATION_CATEGORIES[3];
  }

  getAllKnownCategoryTags() {
    const set = new Set();
    for (const tplKey of Object.keys(ANNOTATION_STYLE_TEMPLATES)) {
      const cats = ANNOTATION_STYLE_TEMPLATES[tplKey].categories;
      for (const cid of Object.keys(cats)) {
        if (cats[cid]?.defaultTag) set.add(cats[cid].defaultTag);
      }
    }
    for (const cat of ANNOTATION_CATEGORIES) {
      set.add(cat.label);
      const cur = this.annotationStyleConfig?.categories?.[cat.id]?.defaultTag;
      if (cur) set.add(cur);
    }
    return set;
  }

  inferCategoryFromTagList(tagNames) {
    if (!Array.isArray(tagNames) || !tagNames.length) return null;
    for (const cat of ANNOTATION_CATEGORIES) {
      const defTag = this.annotationStyleConfig?.categories?.[cat.id]?.defaultTag || cat.label;
      if (tagNames.includes(defTag) || tagNames.includes(cat.label)) {
        return cat.id;
      }
    }
    if (tagNames.includes("熟词生义")) return "vocab";
    return null;
  }

  async loadPaperAnnotationIndex(force = false) {
    if (!this.pdfPath) return;
    if (!force && this.annotationIndexLoadedForPath === this.pdfPath) return;
    try {
      const res = await daemonRequest("/api/annotations/index/get", "POST", { pdfPath: this.pdfPath });
      const nextMap = new Map();
      for (const item of res?.items || []) {
        if (item.key && item.category) {
          nextMap.set(item.key, {
            category: item.category,
            tags: Array.isArray(item.tags) ? item.tags : [],
            source: item.source || "lector"
          });
        }
      }
      this.annotationIndexMap = nextMap;
      this.annotationIndexLoadedForPath = this.pdfPath;
      if (this.askPanelEl && this.sidebarMode === "annotations") {
        this.renderAskPanelContent(false);
      }
    } catch (_) {}
  }

  scanCurrentPaperTextAnnotations() {
    const attachment = this.reader?._item;
    if (!attachment || typeof attachment.getAnnotations !== "function") {
      return { total: 0, indexed: [], unmanaged: [], allItems: [] };
    }
    const all = attachment.getAnnotations() || [];
    const indexed = [];
    const unmanaged = [];
    const allItems = [];
    for (const item of all) {
      if (!item || item.deleted || item.annotationIsExternal) continue;
      if (item.annotationType !== "highlight" && item.annotationType !== "underline") continue;
      const key = item.key;
      const tagNames = (item.getTags?.() || []).map((t) => t.tag).filter(Boolean);
      const fromIndex = this.annotationIndexMap.get(key);
      const inferredCat = fromIndex?.category || this.inferCategoryFromTagList(tagNames);
      let pageIndex = 0;
      try {
        const pos = typeof item.annotationPosition === "string"
          ? JSON.parse(item.annotationPosition)
          : item.annotationPosition;
        if (pos && Number.isFinite(Number(pos.pageIndex))) {
          pageIndex = Number(pos.pageIndex);
        }
      } catch (_) {}
      const pageLabel = String(item.annotationPageLabel || pageIndex + 1);
      const sortIndex = String(item.annotationSortIndex || `${String(pageIndex).padStart(5, "0")}|000000|00000`);
      const baseRecord = {
        item,
        key,
        type: item.annotationType || "highlight",
        color: item.annotationColor || "#ffd400",
        text: item.annotationText || "",
        comment: item.annotationComment || "",
        tagNames,
        pageIndex,
        pageLabel,
        sortIndex,
        category: inferredCat || null,
        fromIndex: !!fromIndex
      };
      allItems.push(baseRecord);
      if (inferredCat) {
        indexed.push(baseRecord);
      } else {
        unmanaged.push(baseRecord);
      }
    }
    allItems.sort((a, b) => a.sortIndex.localeCompare(b.sortIndex));
    return { total: allItems.length, indexed, unmanaged, allItems };
  }

  async reclassifySingleAnnotation(record, newCategory) {
    const attachment = this.reader?._item;
    if (!attachment || !record?.item || !newCategory) return;
    const style = this.getStyleForCategory(newCategory);
    const mergedTags = this.mergeTagsWithCategory(record.tagNames || [], newCategory, []);
    const json = Zotero.Annotations.toJSONSync(record.item);
    json.type = style.type;
    json.color = style.color;
    json.tags = mergedTags.map((name) => ({ name }));
    await Zotero.Annotations.saveFromJSON(attachment, json);

    this.annotationIndexMap.set(record.key, {
      category: newCategory,
      tags: mergedTags,
      source: "manual_reclassified"
    });
    if (this.pdfPath) {
      daemonRequest("/api/annotations/index/upsert", "POST", {
        pdfPath: this.pdfPath,
        items: [{ key: record.key, category: newCategory, tags: mergedTags, source: "manual_reclassified" }]
      }).catch(() => {});
    }
    if (this.askPanelEl && this.sidebarMode === "annotations") {
      this.renderAskPanelContent(false);
    }
  }

  navigateToAnnotation(record) {
    if (!record) return;
    try {
      if (this.reader && typeof this.reader.navigate === "function" && record.key) {
        this.reader.navigate({ annotationID: record.key });
        return;
      }
    } catch (_) {}
    try {
      const pdfViewer = this.primaryWin?.PDFViewerApplication?.pdfViewer;
      if (pdfViewer && Number.isFinite(record.pageIndex)) {
        pdfViewer.currentPageNumber = record.pageIndex + 1;
      }
    } catch (_) {}
  }

  parseGlossaryContent(rawText) {
    const lines = String(rawText || "").split(/\r?\n/);
    let domain = "";
    const entries = [];
    const notes = [];

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line) continue;
      if (/^领域[：:]/.test(line)) {
        domain = line.replace(/^领域[：:]\s*/, "").trim();
        continue;
      }
      if (/^术语表[：:]?\s*$/.test(line)) {
        continue;
      }
      const stripped = line.replace(/^[-*•]\s*/, "");
      const eqMatch = stripped.match(/^(.+?)\s*=\s*(.+)$/);
      if (eqMatch) {
        entries.push({ term: eqMatch[1].trim(), meaning: eqMatch[2].trim() });
        continue;
      }
      const colonMatch = stripped.match(/^([A-Za-z0-9][^：:]{0,60})[：:]\s*(.+)$/);
      if (colonMatch) {
        entries.push({ term: colonMatch[1].trim(), meaning: colonMatch[2].trim() });
        continue;
      }
      notes.push(stripped);
    }
    return { domain, entries, notes };
  }

  getTotalPdfPages() {
    try {
      const app = this.primaryWin?.PDFViewerApplication;
      const n = Number(app?.pagesCount || app?.pdfViewer?.pagesCount || app?.pdfDocument?.numPages || 0);
      if (Number.isFinite(n) && n > 0) {
        this.totalPages = n;
        return n;
      }
    } catch (_) {}
    try {
      const pDoc = this.primaryDoc;
      if (pDoc) {
        const allPages = pDoc.querySelectorAll(".page").length;
        if (allPages > 0) {
          this.totalPages = Math.max(this.totalPages || 0, allPages);
          return this.totalPages;
        }
      }
    } catch (_) {}
    return this.totalPages || 0;
  }

  async extractOpeningPdfExcerpt() {
    const knownPages = this.getTotalPdfPages();
    try {
      const pdfDoc = this.primaryWin?.PDFViewerApplication?.pdfDocument;
      if (pdfDoc && typeof pdfDoc.getPage === "function") {
        const pageCount = Number(pdfDoc.numPages) || knownPages || 0;
        const maxPages = Math.min(2, pageCount || 1);
        const chunks = [];
        for (let p = 1; p <= maxPages; p++) {
          try {
            const page = await pdfDoc.getPage(p);
            const tc = await page.getTextContent();
            const items = tc?.items || [];
            let pageTxt = "";
            for (let i = 0; i < items.length; i++) {
              const s = items[i]?.str || "";
              if (s) pageTxt += (pageTxt ? " " : "") + s;
            }
            if (pageTxt.trim()) chunks.push(pageTxt.trim());
          } catch (_) {}
        }
        if (chunks.length) {
          return { excerpt: chunks.join("\n\n").slice(0, 3500), pageCount };
        }
      }
    } catch (_) {}
    try {
      const pDoc = this.primaryDoc;
      if (pDoc) {
        const textLayers = pDoc.querySelectorAll(".page .textLayer");
        const chunks = [];
        for (let i = 0; i < Math.min(2, textLayers.length); i++) {
          const t = (textLayers[i].textContent || "").trim();
          if (t) chunks.push(t);
        }
        const realPageCount = this.getTotalPdfPages() || pDoc.querySelectorAll(".page").length || 0;
        return { excerpt: chunks.join("\n\n").slice(0, 3500), pageCount: realPageCount };
      }
    } catch (_) {}
    return { excerpt: "", pageCount: knownPages || 0 };
  }

  async ensureGlossaryLoaded(forceRefresh = false) {
    if (this.glossaryLoading) return;
    if (!forceRefresh && this.glossary && this.glossary.trim()) return;
    await this.ensurePaperInfo();
    if (!this.pdfPath) return;

    this.glossaryLoading = true;
    this.glossaryStatusMsg = "";
    this.glossaryErrorObj = null;
    if (this.askPanelEl && this.sidebarMode === "glossary") {
      this.renderAskPanelContent(false);
    }
    try {
      const { excerpt, pageCount } = await this.extractOpeningPdfExcerpt();
      const res = await daemonRequest("/api/paper/load", "POST", {
        pdfPath: this.pdfPath,
        title: this.paperTitle,
        openingExcerpt: excerpt,
        pageCount,
        refreshGlossary: !!forceRefresh,
        strictGlossaryError: true
      });
      this.glossary = res.glossary || "";
      if (res.pageCount) this.totalPages = res.pageCount;
      this.glossaryErrorObj = null;
      if (forceRefresh) {
        this.glossaryStatusMsg = "已更新术语表";
      }
    } catch (err) {
      this.glossaryErrorObj = classifyLLMError(err);
      this.glossaryStatusMsg = "";
    } finally {
      this.glossaryLoading = false;
      if (this.askPanelEl && this.sidebarMode === "glossary") {
        this.renderAskPanelContent(false);
      }
    }
  }

  mergeTagsWithCategory(existingTagNames, categoryId, extraTags = []) {
    const knownCatTags = this.getAllKnownCategoryTags();
    const style = this.getStyleForCategory(categoryId);
    const preserved = [];
    const seen = new Set();

    const pushUnique = (t) => {
      const clean = String(t || "").trim().replace(/^#+/, "");
      if (!clean || seen.has(clean)) return;
      seen.add(clean);
      preserved.push(clean);
    };

    if (style.defaultTag) pushUnique(style.defaultTag);
    for (const t of extraTags || []) {
      const clean = String(t || "").trim().replace(/^#+/, "");
      if (!clean || knownCatTags.has(clean)) continue;
      pushUnique(clean);
    }
    for (const t of existingTagNames || []) {
      const clean = String(t || "").trim().replace(/^#+/, "");
      if (!clean || knownCatTags.has(clean)) continue;
      pushUnique(clean);
    }
    return preserved;
  }

  async readoptPaperAnnotations(includeUnmanaged = true) {
    const attachment = this.reader?._item;
    if (!attachment || this.readoptBusyMsg) return;

    this.readoptStatusMsg = "";
    this.readoptErrorObj = null;
    this.readoptCancelled = false;
    await this.loadPaperAnnotationIndex(true);
    const scan = this.scanCurrentPaperTextAnnotations();
    if (scan.total === 0) {
      this.readoptStatusMsg = "当前论文暂无可更新的文本注释";
      if (this.askPanelEl) this.renderAskPanelContent(false);
      return;
    }

    const indexedTargets = [];
    const newIndexRecords = [];

    for (const entry of scan.indexed) {
      const mergedTags = this.mergeTagsWithCategory(entry.tagNames, entry.category, []);
      indexedTargets.push({ item: entry.item, key: entry.key, category: entry.category, tags: mergedTags });
      if (!entry.fromIndex) {
        newIndexRecords.push({ key: entry.key, category: entry.category, tags: mergedTags, source: "tag_inferred" });
      }
    }

    let newlyIndexedCount = 0;
    let updatedCount = 0;
    const totalUnmanaged = includeUnmanaged ? scan.unmanaged.length : 0;
    this.readoptDoneCount = 0;
    this.readoptTotalCount = totalUnmanaged;

    try {
      if (newIndexRecords.length > 0 && this.pdfPath) {
        for (const r of newIndexRecords) {
          this.annotationIndexMap.set(r.key, { category: r.category, tags: r.tags, source: r.source });
        }
        await daemonRequest("/api/annotations/index/upsert", "POST", {
          pdfPath: this.pdfPath,
          items: newIndexRecords
        }).catch(() => {});
      }

      // Apply current template style to already-indexed annotations first
      for (const t of indexedTargets) {
        const style = this.getStyleForCategory(t.category);
        const json = Zotero.Annotations.toJSONSync(t.item);
        json.type = style.type;
        json.color = style.color;
        json.tags = t.tags.map((name) => ({ name }));
        await Zotero.Annotations.saveFromJSON(attachment, json);
        updatedCount++;
      }

      // Classify unmanaged annotations in resumable batches of 8, persisting each batch immediately
      if (includeUnmanaged && scan.unmanaged.length > 0) {
        const batchSize = 8;
        for (let offset = 0; offset < scan.unmanaged.length; offset += batchSize) {
          if (this.readoptCancelled) break;
          const slice = scan.unmanaged.slice(offset, offset + batchSize);
          this.readoptBusyMsg = `正在归类旧注释 (${this.readoptDoneCount}/${totalUnmanaged})`;
          if (this.askPanelEl) this.renderAskPanelContent(false);

          const res = await daemonRequest("/api/annotations/classify", "POST", {
            pdfPath: this.pdfPath || "",
            title: this.paperTitle || "",
            items: slice.map((u) => ({ key: u.key, text: u.text, comment: u.comment }))
          });
          const byKey = new Map();
          for (const r of res?.results || []) {
            if (r.key && r.category) byKey.set(r.key, r);
          }

          for (const u of slice) {
            const hit = byKey.get(u.key);
            const cat = hit?.category || "insight";
            const extra = Array.isArray(hit?.tags) ? hit.tags : [];
            const mergedTags = this.mergeTagsWithCategory(u.tagNames, cat, extra);
            const style = this.getStyleForCategory(cat);
            const json = Zotero.Annotations.toJSONSync(u.item);
            json.type = style.type;
            json.color = style.color;
            json.tags = mergedTags.map((name) => ({ name }));
            await Zotero.Annotations.saveFromJSON(attachment, json);

            this.annotationIndexMap.set(u.key, { category: cat, tags: mergedTags, source: "manual_indexed" });
            newlyIndexedCount++;
            updatedCount++;
            this.readoptDoneCount++;
          }
        }
      }

      if (this.readoptCancelled) {
        this.readoptStatusMsg = `已停止归类（已保留 ${this.readoptDoneCount}/${totalUnmanaged}）`;
      } else {
        this.readoptErrorObj = null;
        LectorTelemetry.track("feature_used", { feature: "re_adopt" }, this.displayMode);
        this.readoptStatusMsg =
          newlyIndexedCount > 0
            ? `已更新 ${updatedCount} 条注释，其中新纳管 ${newlyIndexedCount} 条`
            : `已按当前样式更新 ${updatedCount} 条注释`;
      }
    } catch (err) {
      this.readoptErrorObj = classifyLLMError(err);
      LectorTelemetry.track("error_occurred", { scene: "classify", error_type: this.readoptErrorObj?.kind || "unknown" }, this.displayMode);
      this.readoptStatusMsg = "";
    } finally {
      this.readoptBusyMsg = "";
      if (this.askPanelEl) this.renderAskPanelContent(false);
    }
  }

  get readerDoc() {
    return this.reader?._iframeWindow?.document || null;
  }

  get primaryWin() {
    const direct = this.reader?._internalReader?._primaryView?._iframeWindow;
    if (direct) return direct;
    const iframe = this.readerDoc?.querySelector("iframe");
    return iframe?.contentWindow || null;
  }

  get primaryDoc() {
    return this.primaryWin?.document || null;
  }

  isThisReaderTabActive() {
    try {
      const win = this.reader?._window || Services.wm.getMostRecentWindow("navigator:browser");
      const selectedID = win?.Zotero_Tabs?.selectedID;
      if (selectedID && this.reader._tabID) {
        return selectedID === this.reader._tabID;
      }
    } catch (_) {}
    const rect = this.reader?._iframe?.getBoundingClientRect?.();
    return !rect || (rect.width > 0 && rect.height > 0);
  }

  getOrBuildPageIndex(pageEl, forceRebuild = false) {
    if (!pageEl) return null;
    const textLayer = pageEl.querySelector(".textLayer");
    if (!textLayer) return null;
    if (!forceRebuild) {
      const cached = this.pageIndexCache.get(pageEl);
      if (cached && cached.textLayerRef === textLayer && (cached.sentences.length > 0 || cached.rawFullText?.length > 10)) {
        this.applySavedFixesToPageIndex(cached);
        return cached;
      }
    }
    const built = buildPageSentenceIndex(pageEl);
    if (built) {
      this.applySavedFixesToPageIndex(built);
      this.pageIndexCache.set(pageEl, built);
    }
    return built;
  }

  async loadPaperQAHistory() {
    if (!this.pdfPath || this.qaLoadedForPath === this.pdfPath) return;
    try {
      const res = await daemonRequest("/api/qa/history/get", "POST", { pdfPath: this.pdfPath });
      const items = res?.items || [];
      const nextMap = new Map();

      for (const item of items) {
        const key = (item.sentenceText || "").trim();
        if (!key) continue;
        if (!nextMap.has(key)) nextMap.set(key, []);
        const cleanNote = item.annotation && item.annotation.note ? this.sanitizePlainAnnotationNote(item.annotation.note) : undefined;
        const cat = item.annotation?.category || "insight";
        const tags = Array.isArray(item.annotation?.tags) && item.annotation.tags.length
          ? item.annotation.tags
          : [this.getStyleForCategory(cat).defaultTag];
        nextMap.get(key).push({
          id: item.id,
          question: item.question || "",
          answer: item.answer || "",
          annotation: item.annotation && item.annotation.note ? item.annotation : null,
          editableNote: cleanNote,
          category: cat,
          editableTags: tags.slice(),
          savedNoteSnapshot: item.savedAnnotationKey ? (cleanNote || "") : null,
          savedCategorySnapshot: item.savedAnnotationKey ? cat : null,
          savedTagsSnapshot: item.savedAnnotationKey ? tags.join("|") : null,
          savedAnnotationKey: item.savedAnnotationKey || null,
          pending: false,
          error: null,
          sentenceText: key,
          pageNumber: Number(item.pageNumber) || 1,
          sentenceIdx: Number(item.sentenceIdx) || 0,
          createdAt: Number(item.createdAt) || 0
        });
      }

      // Preserve any in-flight pending turns if user started asking while history loaded
      for (const [k, turns] of this.askHistoryMap.entries()) {
        const pendingTurns = turns.filter((t) => t.pending);
        if (pendingTurns.length) {
          if (!nextMap.has(k)) nextMap.set(k, []);
          nextMap.get(k).push(...pendingTurns);
        }
      }

      this.askHistoryMap = nextMap;
      this.qaLoadedForPath = this.pdfPath;
      if (this.askPanelEl && this.sidebarMode === "ask") {
        this.renderAskPanelContent(false);
      }
      this.updateAskToggleButtonState();
    } catch (_) {}
  }

  getPersistedQASentenceGroups() {
    const groups = [];
    for (const [sentenceText, turns] of this.askHistoryMap.entries()) {
      const validTurns = turns.filter((t) => !t.error && (t.answer || t.pending));
      if (!validTurns.length) continue;
      const first = validTurns[0];
      const last = validTurns[validTurns.length - 1];
      groups.push({
        sentenceText,
        pageNumber: first.pageNumber || 1,
        sentenceIdx: typeof first.sentenceIdx === "number" ? first.sentenceIdx : 0,
        turns: validTurns,
        hasAnnotation: validTurns.some((t) => !!t.savedAnnotationKey),
        lastCreatedAt: last.createdAt || 0
      });
    }
    groups.sort((a, b) => a.pageNumber - b.pageNumber || a.sentenceIdx - b.sentenceIdx || a.lastCreatedAt - b.lastCreatedAt);
    return groups;
  }

  async loadPaperSentenceFixes() {
    if (!this.pdfPath || this.fixesLoadedForPath === this.pdfPath) return;
    try {
      const res = await daemonRequest("/api/segmentation/fixes/get", "POST", { pdfPath: this.pdfPath });
      const byPage = new Map();
      const fixes = res?.fixes || [];
      for (const f of fixes) {
        const p = Number(f.pageNumber) || 1;
        if (!byPage.has(p)) byPage.set(p, []);
        byPage.get(p).push(f);
      }
      this.paperFixesByPage = byPage;
      this.fixesLoadedForPath = this.pdfPath;
      if (this.pageIndex) {
        this.applySavedFixesToPageIndex(this.pageIndex);
        this.updatePositionDisplay();
      }
    } catch (_) {}
  }

  applySavedFixesToPageIndex(idxObj) {
    if (!idxObj || idxObj._appliedFixVersion === this.fixesLoadedForPath && idxObj._appliedFixCount === (this.paperFixesByPage.get(idxObj.pageNumber)?.length || 0)) {
      return;
    }
    const fixes = this.paperFixesByPage.get(idxObj.pageNumber);
    idxObj._appliedFixVersion = this.fixesLoadedForPath;
    idxObj._appliedFixCount = fixes ? fixes.length : 0;
    if (!fixes || !fixes.length || !idxObj.rawFullText) return;

    for (const f of fixes) {
      if (!f.correctedText) continue;
      let hit = null;
      if (
        typeof f.rawStart === "number" &&
        typeof f.rawEnd === "number" &&
        f.rawStart >= 0 &&
        f.rawEnd <= idxObj.rawFullText.length &&
        f.rawEnd > f.rawStart
      ) {
        const directSlice = idxObj.rawFullText.slice(f.rawStart, f.rawEnd).trim();
        if (directSlice === f.correctedText.trim()) {
          hit = { start: f.rawStart, end: f.rawEnd };
        }
      }
      if (!hit) {
        hit = findChunkRangeInSentence(idxObj.rawFullText, f.correctedText, 0);
      }
      if (hit) {
        this.patchSentenceIntoPageIndex(idxObj, hit.start, hit.end);
      }
    }
  }

  async ensurePaperInfo() {
    if (this.pdfPath) return;
    try {
      const item = this.reader._item;
      this.pdfPath = await item.getFilePathAsync();
      let parent = null;
      if (item.parentItemID) {
        parent = Zotero.Items.get(item.parentItemID);
      }
      this.paperTitle = parent?.getField("title") || item.getField("title") || "";
    } catch (e) {
      Zotero.logError(e);
    }
  }

  initReaderShortcuts() {
    this.attachGlobalShortcut();
  }

  attachGlobalShortcut() {
    const mainWin = this.reader?._window || Services.wm.getMostRecentWindow("navigator:browser");
    if (!mainWin || this._attachedMainWin === mainWin) return;
    this._attachedMainWin = mainWin;

    this._boundGlobalKeyDown = (ev) => {
      if (!this.isThisReaderTabActive()) return;
      this.handleKeyEvent(ev);
    };
    mainWin.addEventListener("keydown", this._boundGlobalKeyDown, true);
  }

  detachGlobalShortcut() {
    if (this._attachedMainWin && this._boundGlobalKeyDown) {
      this._attachedMainWin.removeEventListener("keydown", this._boundGlobalKeyDown, true);
    }
    this._attachedMainWin = null;
    this._boundGlobalKeyDown = null;
  }

  handleKeyEvent(ev) {
    if (ev.key === "Escape" && (this.activePop || this.modalKind)) {
      ev.preventDefault();
      ev.stopPropagation();
      if (this.activePop) this.closeLectorPopover();
      else if (this.modalKind) this.closeLectorModal();
      return;
    }

    const tag = (ev.target?.tagName || "").toUpperCase();
    if (tag === "INPUT" || tag === "TEXTAREA" || ev.target?.isContentEditable) return;
    if (this.modalKind) return;

    if (ev.altKey && !ev.metaKey && !ev.ctrlKey && (ev.key === "l" || ev.key === "L" || ev.code === "KeyL")) {
      ev.preventDefault();
      ev.stopPropagation();
      this.toggle();
      return;
    }

    if (!this.enabled) return;
    if (ev.metaKey || ev.ctrlKey) return;

    const isNext =
      ev.key === "ArrowRight" ||
      ev.key === "j" ||
      ev.key === "J" ||
      ev.key === "]" ||
      (ev.altKey && ev.key === "ArrowDown");

    const isPrev =
      ev.key === "ArrowLeft" ||
      ev.key === "k" ||
      ev.key === "K" ||
      ev.key === "[" ||
      (ev.altKey && ev.key === "ArrowUp");

    if (isNext) {
      ev.preventDefault();
      ev.stopPropagation();
      this.stepSentence(1);
    } else if (isPrev) {
      ev.preventDefault();
      ev.stopPropagation();
      this.stepSentence(-1);
    } else if (ev.key === "g" || ev.key === "G") {
      ev.preventDefault();
      ev.stopPropagation();
      this.locateActiveSentence();
    } else if (ev.key === "Escape") {
      ev.preventDefault();
      ev.stopPropagation();
      if (this.activePop) {
        this.closeLectorPopover();
      } else if (this.modalKind) {
        this.closeLectorModal();
      } else if (this.fixSelectionMode) {
        this.exitFixSelectionMode();
      } else if (this.askPanelEl) {
        this.closeAskPanel();
      } else if (this.jumpMenuEl) {
        this.closeJumpMenu();
      } else if (this.drawerEl) {
        this.closeDrawer();
      } else {
        this.disable();
      }
    }
  }

  async toggle() {
    if (this.enabled) {
      this.disable();
    } else {
      await this.enable();
    }
  }

  async enable() {
    this.enabled = true;
    this._sessionStats = {
      startedAt: Date.now(),
      sentencesRead: 0,
      cacheHits: 0,
      cacheMisses: 0,
      modeSwitches: 0
    };
    LectorTelemetry.track("session_start", {}, this.displayMode);
    this.updateEntryButtonsState();
    await this.ensurePaperInfo();
    this.injectUIStyles();
    this.getTotalPdfPages();
    this.mountFloatingCard();
    this.openAskPanel("last");
    this.attachPDFInteractions();
    this.attachZoomWatcher();
    this.attachScrollAwayWatcher();
    this.attachGlobalShortcut();
    this.maybeCheckForUpdatesSilently();

    if (this.pdfPath) {
      await this.loadPaperSentenceFixes();
      this.loadPaperQAHistory();
      this.loadPaperAnnotationIndex();
      this.extractOpeningPdfExcerpt()
        .then(({ excerpt, pageCount }) =>
          daemonRequest("/api/paper/load", "POST", {
            pdfPath: this.pdfPath,
            title: this.paperTitle,
            openingExcerpt: excerpt,
            pageCount
          })
        )
        .then((res) => {
          this.glossary = res.glossary || "";
          const realPages = this.getTotalPdfPages();
          if (realPages > 0) this.totalPages = realPages;
          else if (res.pageCount) this.totalPages = Math.max(this.totalPages || 0, Number(res.pageCount) || 0);
          this.updatePositionDisplay();
          if (this.askPanelEl && this.sidebarMode === "glossary" && !this.glossaryEditing) {
            this.renderAskPanelContent(false);
          }
        })
        .catch(() => {});
    }

    // 1. Determine whether we have a saved reading position (in-memory first, otherwise persisted in SQLite)
    let savedTarget = this.activeSentenceText
      ? { pageNumber: this.activePageNumber, sentenceIdx: this.currentSentenceIdx, sentenceText: this.activeSentenceText }
      : null;

    let targetToResume = savedTarget;
    if (!targetToResume && this.pdfPath) {
      try {
        const p = await daemonRequest("/api/paper/progress/get", "POST", { pdfPath: this.pdfPath });
        if (p && p.found && p.sentenceText) {
          targetToResume = {
            pageNumber: Number(p.pageNumber) || 1,
            sentenceIdx: Number(p.sentenceIdx) || 0,
            sentenceText: p.sentenceText
          };
        }
      } catch (_) {}
    }

    if (!this.enabled) return;

    if (targetToResume) {
      this.resumeAtSavedPosition(targetToResume);
      return;
    }

    // No prior reading progress for this paper -> start cleanly at sentence 1 of the visible page
    const activateFirstVisible = (attempt = 0) => {
      if (!this.enabled) return;
      const visiblePage = this.getMostVisiblePageElement();
      const visibleIdx = visiblePage ? this.getOrBuildPageIndex(visiblePage, true) : null;
      if (!visibleIdx || !visibleIdx.sentences.length) {
        if (attempt < 12) setTimeout(() => activateFirstVisible(attempt + 1), 120);
        return;
      }
      this.pageIndex = visibleIdx;
      this.currentSentenceIdx = -1;
      this.activeSentenceText = "";
      this.activateSentence(0, false);
    };
    activateFirstVisible(0);
  }

  resumeAtSavedPosition(target) {
    const pDoc = this.primaryDoc;
    if (!pDoc) return;
    const pageEl = pDoc.querySelector(`.page[data-page-number="${target.pageNumber}"]`);
    if (!pageEl) return;

    const scrollEl = this.findScrollContainer(pageEl);
    // If target page is not rendered yet, jump scroll container near it instantaneously so PDF.js builds .textLayer
    const existingIdx = this.getOrBuildPageIndex(pageEl, true);
    if ((!existingIdx || !existingIdx.sentences.length) && scrollEl) {
      const pageTop = this.getPageTopInContainer(pageEl, scrollEl);
      const pageH = pageEl.getBoundingClientRect().height || pageEl.offsetHeight || 1000;
      const ratio = target.sentenceIdx > 0 ? Math.min(0.85, target.sentenceIdx / 25) : 0.2;
      this.animateScrollTop(scrollEl, pageTop + pageH * ratio - scrollEl.clientHeight * 0.34, true);
    }

    const tryResume = (attempt = 0) => {
      if (!this.enabled) return;
      const idxObj = this.getOrBuildPageIndex(pageEl, true);
      if (idxObj && idxObj.sentences.length) {
        this.pageIndex = idxObj;
        let matchIdx = idxObj.sentences.findIndex((s) => s.text === target.sentenceText);
        if (matchIdx < 0 && target.sentenceIdx >= 0 && target.sentenceIdx < idxObj.sentences.length) {
          matchIdx = target.sentenceIdx;
        }
        if (matchIdx < 0) matchIdx = 0;

        this.activateSentence(matchIdx, true);
        return;
      }
      if (attempt < 15) {
        setTimeout(() => tryResume(attempt + 1), 120);
      }
    };
    tryResume(0);
  }

  persistCurrentProgress() {
    if (!this.pdfPath || !this.activeSentenceText) return;
    daemonRequest("/api/paper/progress/save", "POST", {
      pdfPath: this.pdfPath,
      pageNumber: this.activePageNumber || 1,
      sentenceIdx: Math.max(0, this.currentSentenceIdx),
      sentenceText: this.activeSentenceText
    }).catch(() => {});
  }

  disable() {
    if (this.enabled && this._sessionStats) {
      const st = this._sessionStats;
      const durationSec = Math.max(0, Math.round((Date.now() - st.startedAt) / 1000));
      LectorTelemetry.track(
        "session_end",
        {
          duration_sec: durationSec,
          sentences_read: st.sentencesRead,
          cache_hits: st.cacheHits,
          cache_misses: st.cacheMisses,
          mode_switches: st.modeSwitches
        },
        this.displayMode
      );
      LectorTelemetry.flush(this.displayMode);
      this._sessionStats = null;
    }
    this.enabled = false;
    this.isScrolledAway = false;
    this.exitFixSelectionMode();
    this.detachZoomWatcher();
    this.detachScrollAwayWatcher();
    this.clearHoverOverlay();
    this.clearAnchorPreviewOverlay();
    this.clearInlineBubble();
    this.clearPDFOverlays();
    this.detachPDFInteractions();
    if (this.cardEl) {
      this.cardEl.remove();
      this.cardEl = null;
    }
    this.closeAskPanel();
    this.closeJumpMenu();
    this.closeDrawer();
    this.updateEntryButtonsState();
  }

  destroy() {
    this.disable();
    this.detachGlobalShortcut();
  }

  updateEntryButtonsState() {
    if (this.toolbarBtn) {
      this.toolbarBtn.classList.toggle("active", this.enabled);
      this.toolbarBtn.setAttribute("aria-pressed", this.enabled ? "true" : "false");
    }
  }

  // MARK: - Automatic Redraw After PDF Zoom / Resize / TextLayer Rebuild!

  attachZoomWatcher() {
    this.detachZoomWatcher();
    const pDoc = this.primaryDoc;
    const pWin = this.primaryWin;
    if (!pDoc || !pWin) return;

    const viewer = pDoc.getElementById("viewer") || pDoc.body;
    if (!viewer) return;

    const scheduleRedraw = (delayMs = 90) => {
      if (!this.enabled || !this.activeSentenceText) return;
      if (this._zoomRedrawTimer) pWin.clearTimeout(this._zoomRedrawTimer);
      this._zoomRedrawTimer = pWin.setTimeout(() => {
        this._zoomRedrawTimer = null;
        this.restoreOverlaysAfterZoomOrRender(0);
      }, delayMs);
    };

    // 1. Official PDF.js EventBus hooks (fires the exact moment zoom/textLayer finishes!)
    try {
      const bus = pWin.PDFViewerApplication?.eventBus;
      if (bus && typeof bus.on === "function") {
        this._attachedEventBus = bus;
        this._boundEventBusTextLayer = (ev) => {
          if (!this.enabled || !this.activeSentenceText) return;
          const activePage = this.activePageNumber || this.pageIndex?.pageNumber || 1;
          if (!ev?.pageNumber || Number(ev.pageNumber) === Number(activePage)) {
            scheduleRedraw(40);
          }
        };
        this._boundEventBusScale = () => {
          if (!this.enabled || !this.activeSentenceText) return;
          this._lastPageDims = "";
          scheduleRedraw(140);
        };
        bus.on("textlayerrendered", this._boundEventBusTextLayer);
        bus.on("pagerendered", this._boundEventBusTextLayer);
        bus.on("scalechanging", this._boundEventBusScale);
      }
    } catch (_) {}

    // 2. MutationObserver fallback (watches #viewer --scale-factor, .page resize, .textLayer span population & bubble removal)
    try {
      const MO = pWin.MutationObserver || MutationObserver;
      this._zoomObserver = new MO((mutations) => {
        if (!this.enabled || !this.activeSentenceText) return;
        for (let i = 0; i < mutations.length; i++) {
          const m = mutations[i];
          const target = m.target;
          // Ignore our own overlay / bubble insertions so we never trigger infinite loops!
          if (
            target?.classList?.contains?.("lector-overlay-layer") ||
            target?.classList?.contains?.("lector-hover-layer") ||
            target?.classList?.contains?.("lector-anchor-preview-layer") ||
            target?.closest?.(".lector-inline-bubble")
          ) {
            continue;
          }
          if (m.type === "attributes" && (target === viewer || target?.classList?.contains?.("page"))) {
            scheduleRedraw(120);
            return;
          }
          if (m.type === "childList") {
            if (target?.classList?.contains?.("textLayer") && m.addedNodes.length > 0) {
              scheduleRedraw(60);
              return;
            }
            for (let j = 0; j < m.addedNodes.length; j++) {
              const n = m.addedNodes[j];
              if (n?.classList?.contains?.("textLayer") || n?.classList?.contains?.("canvasWrapper")) {
                scheduleRedraw(90);
                return;
              }
            }
            for (let j = 0; j < m.removedNodes.length; j++) {
              const n = m.removedNodes[j];
              if (n?.classList?.contains?.("lector-overlay-layer") || n?.classList?.contains?.("lector-inline-bubble")) {
                scheduleRedraw(120);
                return;
              }
            }
          }
        }
      });
      this._zoomObserver.observe(viewer, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ["style", "data-loaded"]
      });
    } catch (_) {}

    this._boundResize = () => {
      this._lastPageDims = "";
      scheduleRedraw(120);
    };
    pWin.addEventListener("resize", this._boundResize);
  }

  detachZoomWatcher() {
    if (this._attachedEventBus && typeof this._attachedEventBus.off === "function") {
      try {
        if (this._boundEventBusTextLayer) {
          this._attachedEventBus.off("textlayerrendered", this._boundEventBusTextLayer);
          this._attachedEventBus.off("pagerendered", this._boundEventBusTextLayer);
        }
        if (this._boundEventBusScale) {
          this._attachedEventBus.off("scalechanging", this._boundEventBusScale);
        }
      } catch (_) {}
    }
    this._attachedEventBus = null;
    this._boundEventBusTextLayer = null;
    this._boundEventBusScale = null;

    if (this._zoomObserver) {
      try {
        this._zoomObserver.disconnect();
      } catch (_) {}
      this._zoomObserver = null;
    }
    if (this._zoomRedrawTimer && this.primaryWin) {
      this.primaryWin.clearTimeout(this._zoomRedrawTimer);
      this._zoomRedrawTimer = null;
    }
    if (this._zoomRetryTimer && this.primaryWin) {
      this.primaryWin.clearTimeout(this._zoomRetryTimer);
      this._zoomRetryTimer = null;
    }
    if (this._boundResize && this.primaryWin) {
      this.primaryWin.removeEventListener("resize", this._boundResize);
      this._boundResize = null;
    }
  }

  attachScrollAwayWatcher() {
    this.detachScrollAwayWatcher();
    const pDoc = this.primaryDoc;
    const pWin = this.primaryWin;
    if (!pDoc || !pWin) return;
    const container =
      pDoc.getElementById("viewerContainer") ||
      this.findScrollContainer(pDoc.querySelector(".page"));
    if (!container) return;

    this._scrollAwayEl = container;
    this._boundScrollAway = () => {
      if (!this.enabled || !this.activeSentenceText) return;
      if (this._scrollAwayRaf) return;
      this._scrollAwayRaf = pWin.requestAnimationFrame(() => {
        this._scrollAwayRaf = null;
        this.checkActiveSentenceVisibility();
      });
    };
    container.addEventListener("scroll", this._boundScrollAway, { passive: true });
  }

  detachScrollAwayWatcher() {
    if (this._scrollAwayRaf && this.primaryWin) {
      try { this.primaryWin.cancelAnimationFrame(this._scrollAwayRaf); } catch (_) {}
      this._scrollAwayRaf = null;
    }
    if (this._scrollAwayEl && this._boundScrollAway) {
      try { this._scrollAwayEl.removeEventListener("scroll", this._boundScrollAway); } catch (_) {}
    }
    this._scrollAwayEl = null;
    this._boundScrollAway = null;
  }

  checkActiveSentenceVisibility() {
    if (!this.enabled || !this.activeSentenceText) {
      if (this.isScrolledAway) {
        this.isScrolledAway = false;
        this.updateReturnPillUI();
      }
      return;
    }
    const pDoc = this.primaryDoc;
    if (!pDoc) return;
    const targetPageNum = this.activePageNumber || this.pageIndex?.pageNumber || 1;
    const pageEl =
      (this.activeSentenceObj?.pageEl?.isConnected ? this.activeSentenceObj.pageEl : null) ||
      pDoc.querySelector(`.page[data-page-number="${targetPageNum}"]`);
    const scrollEl = this._scrollAwayEl?.isConnected ? this._scrollAwayEl : this.findScrollContainer(pageEl);
    if (!pageEl || !scrollEl) return;

    const sRect = scrollEl.getBoundingClientRect();
    const pRect = pageEl.getBoundingClientRect();
    let away = false;

    if (pRect.bottom < sRect.top + 16 || pRect.top > sRect.bottom - 16) {
      away = true;
    } else if (this.activeSentenceRects && this.activeSentenceRects.length > 0 && pageEl.offsetHeight > 0) {
      const scaleY = pRect.height / pageEl.offsetHeight;
      let minTop = Infinity;
      let maxBot = -Infinity;
      for (let i = 0; i < this.activeSentenceRects.length; i++) {
        const r = this.activeSentenceRects[i];
        if (r.top < minTop) minTop = r.top;
        if (r.top + r.height > maxBot) maxBot = r.top + r.height;
      }
      if (isFinite(minTop)) {
        const absTop = pRect.top + minTop * scaleY;
        const absBot = pRect.top + maxBot * scaleY;
        if (absBot < sRect.top + 14 || absTop > sRect.bottom - 24) {
          away = true;
        }
      }
    }

    if (away !== this.isScrolledAway) {
      this.isScrolledAway = away;
      this.updateReturnPillUI();
    }
  }

  updateReturnPillUI() {
    const pill = this.cardEl?.querySelector("#lector-return-pill");
    if (!pill) return;
    if (this.isScrolledAway && this.activeSentenceText) {
      const pageNum = this.activePageNumber || this.pageIndex?.pageNumber || 1;
      const sentNum = Math.max(1, (this.currentSentenceIdx >= 0 ? this.currentSentenceIdx + 1 : 1));
      pill.style.display = "inline-flex";
      const meta = pill.querySelector("[data-ret-meta]");
      if (meta) meta.textContent = `P.${pageNum} · 第 ${sentNum} 句`;
    } else {
      pill.style.display = "none";
    }
  }

  restoreOverlaysAfterZoomOrRender(attempt = 0) {
    if (!this.enabled || !this.activeSentenceText) return;
    const pDoc = this.primaryDoc;
    const pWin = this.primaryWin;
    if (!pDoc) return;

    if (this._zoomRetryTimer && pWin) {
      pWin.clearTimeout(this._zoomRetryTimer);
      this._zoomRetryTimer = null;
    }

    const targetPageNum = this.activePageNumber || this.pageIndex?.pageNumber || 1;
    const pageEl = pDoc.querySelector(`.page[data-page-number="${targetPageNum}"]`);
    if (!pageEl) return;

    const scheduleRetry = () => {
      if (attempt < 16 && pWin && this.enabled) {
        this._zoomRetryTimer = pWin.setTimeout(() => {
          this._zoomRetryTimer = null;
          this.restoreOverlaysAfterZoomOrRender(attempt + 1);
        }, 120);
      }
    };

    const textLayer = pageEl.querySelector(".textLayer");
    if (!textLayer || !textLayer.childNodes.length) {
      // PDF.js is still asynchronously rebuilding textLayer after zoom -> retry until ready!
      scheduleRetry();
      return;
    }

    const dims = `${pageEl.offsetWidth}x${pageEl.offsetHeight}`;
    const overlayMissing = !pageEl.querySelector(".lector-overlay-layer");
    const bubbleMissing = this.displayMode === "inline" && !pageEl.querySelector(".lector-inline-bubble");

    if (!overlayMissing && !bubbleMissing && dims === this._lastPageDims) {
      return;
    }

    // Force-rebuild index against the newly zoomed/rendered textLayer spans and redraw 0ms from cached chunks!
    const idxObj = this.getOrBuildPageIndex(pageEl, true);
    if (!idxObj || !idxObj.sentences.length) {
      scheduleRetry();
      return;
    }
    this._lastPageDims = dims;
    this.pageIndex = idxObj;

    let matchIdx = idxObj.sentences.findIndex((s) => s.text === this.activeSentenceText);
    let sentObj = matchIdx >= 0 ? idxObj.sentences[matchIdx] : null;
    if (!sentObj) {
      const hit = findChunkRangeInSentence(idxObj.rawFullText || idxObj.fullText, this.activeSentenceText, 0);
      if (hit) {
        const useRaw = !!idxObj.rawFullText;
        const srcText = useRaw ? idxObj.rawFullText : idxObj.fullText;
        sentObj = {
          text: srcText.slice(hit.start, hit.end),
          start: hit.start,
          end: hit.end,
          rawStart: hit.start,
          rawEnd: hit.end,
          isRaw: useRaw,
          pageNumber: idxObj.pageNumber,
          pageEl
        };
      }
    }
    if (!sentObj) {
      scheduleRetry();
      return;
    }

    if (matchIdx >= 0) this.currentSentenceIdx = matchIdx;
    this.activeSentenceObj = sentObj;

    if (this.activeEnChunks.length > 0) {
      this.drawColoredChunkOverlays(sentObj, this.activeEnChunks);
    } else {
      this.drawNeutralSentenceHighlight(sentObj, false);
    }
    this.renderTranslationOutput();
    this.checkActiveSentenceVisibility();
  }

  // MARK: - Minimalist Styles + Static Tailwind v4 Stylesheet Injection

  ensureTailwindStyleInjected() {
    const rDoc = this.readerDoc;
    if (!rDoc || !rDoc.head) return;
    let twEl = rDoc.getElementById("lector-tw-styles");
    if (!twEl) {
      twEl = rDoc.createElement("style");
      twEl.id = "lector-tw-styles";
      rDoc.head.appendChild(twEl);
    }
    if (LECTOR_TW_CSS && twEl.textContent !== LECTOR_TW_CSS) {
      twEl.textContent = LECTOR_TW_CSS;
    }
  }

  injectUIStyles() {
    const rDoc = this.readerDoc;
    if (!rDoc || !rDoc.head) return;
    this.ensureTailwindStyleInjected();
    if (rDoc.getElementById("lector-ui-styles")) return;
    const style = rDoc.createElement("style");
    style.id = "lector-ui-styles";
    style.textContent = `
      @keyframes lector-shimmer {
        0% { background-position: 200% 0; }
        100% { background-position: -200% 0; }
      }
      @keyframes lector-dot-pulse {
        0%, 80%, 100% { opacity: 0.25; transform: scale(0.78); }
        40% { opacity: 1; transform: scale(1); }
      }
      @keyframes lector-spin {
        to { transform: rotate(360deg); }
      }
      .lector-skeleton-wrap {
        display: flex;
        flex-direction: column;
        gap: 7px;
        padding: 3px 0;
      }
      .lector-loading-row {
        display: inline-flex;
        align-items: center;
        gap: 7px;
        font-size: 11.5px;
        line-height: 1.3;
      }
      .lector-loading-dot {
        width: 6px;
        height: 6px;
        border-radius: 50%;
        background: #2563EB;
        flex-shrink: 0;
        animation: lector-dot-pulse 1.25s ease-in-out infinite;
      }
      .lector-shimmer-text {
        font-weight: 500;
        letter-spacing: 0.01em;
        background: linear-gradient(90deg, #6B7280 20%, #111827 50%, #6B7280 80%);
        background-size: 200% 100%;
        -webkit-background-clip: text;
        background-clip: text;
        color: transparent;
        animation: lector-shimmer 1.6s ease-in-out infinite;
      }
      .lector-skeleton-bar {
        height: 10px;
        border-radius: 6px;
        background: linear-gradient(90deg, rgba(148, 163, 184, 0.16) 25%, rgba(148, 163, 184, 0.34) 50%, rgba(148, 163, 184, 0.16) 75%);
        background-size: 200% 100%;
        animation: lector-shimmer 1.35s ease-in-out infinite;
      }
      .lector-spinner {
        display: inline-block;
        width: 12px;
        height: 12px;
        border: 1.8px solid rgba(148, 163, 184, 0.32);
        border-top-color: currentColor;
        border-radius: 50%;
        vertical-align: -2px;
        animation: lector-spin 0.72s linear infinite;
      }
      body.lector-ask-sidebar-open #split-view,
      body.lector-ask-sidebar-open .split-view {
        inset-inline-end: var(--lector-ask-width, 420px) !important;
      }
      body.lector-ask-sidebar-open #lector-floating-card,
      body.lector-ask-sidebar-open #lector-jump-menu {
        left: calc((100vw - var(--lector-ask-width, 420px)) / 2) !important;
        max-width: calc(100vw - var(--lector-ask-width, 420px) - 36px) !important;
      }
      body.sidebar-open.lector-ask-sidebar-open #lector-floating-card,
      body.sidebar-open.lector-ask-sidebar-open #lector-jump-menu {
        left: calc(50vw + var(--sidebar-width, 240px) / 2 - var(--lector-ask-width, 420px) / 2) !important;
        max-width: calc(100vw - var(--sidebar-width, 240px) - var(--lector-ask-width, 420px) - 36px) !important;
      }
      #lector-floating-card {
        position: fixed;
        bottom: 16px;
        left: 50%;
        transform: translateX(-50%);
        width: min(700px, calc(100vw - 44px));
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 14px;
        background: transparent;
        border: none;
        box-shadow: none;
        pointer-events: none;
        z-index: 99999;
        transition: left 0.14s ease;
      }
      #lector-floating-card.lector-compact-bar {
        width: max-content;
        max-width: calc(100vw - 44px);
        gap: 12px;
      }
      #lector-dock-shell {
        width: 100%;
        background: var(--lector-bg-popover);
        color: var(--lector-text);
        border: 1px solid var(--lector-border);
        border-radius: 13px;
        box-shadow: var(--lector-shadow-popover);
        overflow: hidden;
        pointer-events: auto;
      }
      #lector-floating-card.lector-compact-bar #lector-dock-shell {
        width: max-content;
        border-radius: 12px;
      }
      #lector-return-pill {
        pointer-events: auto;
        display: none;
        align-items: center;
        gap: 6px;
        height: 30px;
        padding: 0 12px;
        border-radius: 999px;
        border: 1px solid var(--lector-border);
        background: var(--lector-bg-popover);
        color: var(--lector-text);
        box-shadow: var(--lector-shadow-popover);
        font-size: 12px;
        font-weight: 500;
        cursor: pointer;
        transition: border-color 0.14s ease, transform 0.14s ease;
      }
      #lector-return-pill:hover {
        border-color: var(--lector-border-focus);
      }
      #lector-ask-panel {
        position: fixed;
        top: 41px;
        right: 0;
        bottom: 0;
        width: var(--lector-ask-width, 420px);
        display: flex;
        flex-direction: row;
        background-color: var(--lector-bg);
        color: var(--lector-text);
        border-left: 1px solid var(--lector-hairline);
        z-index: 25;
        font-size: 13px;
        line-height: 1.5;
        box-sizing: border-box;
      }
      .lector-ask-resizer {
        position: absolute;
        left: -3px;
        top: 0;
        bottom: 0;
        width: 6px;
        cursor: ew-resize;
        z-index: 30;
      }
      .lector-ask-resizer:hover::after,
      .lector-ask-resizer.resizing::after {
        content: "";
        position: absolute;
        left: 2px;
        top: 0;
        bottom: 0;
        width: 2px;
        background: rgba(37, 99, 235, 0.55);
      }
      .lector-progress-track {
        width: 100%;
        height: 2px;
        background: rgba(128, 128, 128, 0.12);
        overflow: hidden;
      }
      .lector-progress-fill {
        height: 100%;
        width: 0%;
        background: #2563EB;
        transition: width 0.2s ease;
      }
      .lector-topbar {
        display: flex;
        align-items: center;
        gap: 6px;
        padding: 6px 12px;
        border-bottom: 1px solid rgba(128, 128, 128, 0.12);
        user-select: none;
      }
      #lector-floating-card.lector-compact-bar .lector-topbar { border-bottom: none; }
      .lector-btn {
        border: none;
        background: rgba(128, 128, 128, 0.11);
        color: inherit;
        padding: 3px 8px;
        border-radius: 6px;
        font-size: 11.5px;
        cursor: pointer;
        line-height: 1.4;
      }
      .lector-btn:hover { opacity: 0.82; }
      .lector-btn-active { background: rgba(37, 99, 235, 0.16) !important; color: #2563EB !important; font-weight: 600; }
      .lector-btn-primary { background: #2563EB !important; color: #FFF !important; font-weight: 600; }
      .lector-pos-pill {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        border: none;
        background: rgba(37, 99, 235, 0.08);
        color: #111827;
        padding: 3px 10px;
        border-radius: 999px;
        font-size: 12px;
        font-variant-numeric: tabular-nums;
        cursor: pointer;
      }
      .lector-pos-pill:hover { opacity: 0.85; }
      .lector-pos-sep { opacity: 0.35; }
      .lector-pos-strong { font-weight: 600; color: #2563EB; }
      .lector-body { position: relative; padding: 12px 16px 14px; max-height: 30vh; overflow-y: auto; }
      .lector-sub-toolbar {
        position: absolute;
        right: 12px;
        bottom: 10px;
        opacity: 0;
        pointer-events: none;
        transform: translateY(3px);
        transition: opacity 0.14s ease, transform 0.14s ease;
        z-index: 5;
      }
      .lector-body:hover .lector-sub-toolbar {
        opacity: 1;
        pointer-events: auto;
        transform: translateY(0);
      }
      .lector-sub-toolbar-inner {
        display: inline-flex;
        align-items: center;
        gap: 2px;
        padding: 2px;
        border-radius: 8px;
        background: var(--lector-bg-popover);
        border: 1px solid var(--lector-border);
        box-shadow: var(--lector-shadow-popover);
      }
      .lector-ask-ai-prose {
        font-size: 14px;
        line-height: 1.72;
        line-break: strict;
        word-break: break-word;
        color: var(--lector-text);
      }
      .lector-ask-ai-prose p { margin: 0 0 10px 0; }
      .lector-ask-ai-prose p:last-child { margin-bottom: 0; }
      .lector-ask-ann-section {
        margin-top: 12px;
        padding-top: 10px;
        border-top: 1px dashed var(--lector-border);
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .lector-ask-ann-top {
        display: flex;
        align-items: center;
        gap: 6px;
        margin: 0;
      }
      .lector-cat-wrap { position: relative; }
      .lector-cat-trigger {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        border: none;
        background: transparent;
        color: inherit;
        padding: 3px 6px;
        margin-left: -6px;
        border-radius: 7px;
        font-size: 12.5px;
        font-weight: 600;
        cursor: pointer;
        transition: background 0.12s ease;
      }
      .lector-cat-trigger:hover { background: var(--lector-bg-hover); }
      .lector-cat-swatch {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 14px;
        height: 14px;
        border-radius: 3px;
        font-size: 10px;
        font-weight: 700;
        flex-shrink: 0;
      }
      .lector-cat-menu {
        position: absolute;
        top: calc(100% + 4px);
        left: 0;
        width: 242px;
        background: var(--lector-bg-popover);
        color: var(--lector-text);
        border: 1px solid var(--lector-border);
        border-radius: 11px;
        padding: 5px;
        box-shadow: var(--lector-shadow-popover);
        z-index: 70;
      }
      .lector-cat-opt {
        width: 100%;
        border: none;
        background: transparent;
        color: inherit;
        padding: 7px 8px;
        border-radius: 7px;
        display: flex;
        align-items: center;
        gap: 8px;
        cursor: pointer;
        text-align: left;
      }
      .lector-cat-opt:hover { background: var(--lector-bg-hover); }
      .lector-cat-opt.selected { background: var(--lector-accent-soft); }
      .lector-tag-row { display: flex; flex-wrap: wrap; align-items: center; gap: 5px; margin: 0; }
      .lector-tag-chip {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        padding: 2px 7px;
        border-radius: 999px;
        background: var(--lector-bg-hover);
        border: 1px solid var(--lector-hairline);
        color: var(--lector-text-secondary);
        font-size: 11.5px;
        line-height: 1.4;
      }
      .lector-tag-del { border: none; background: transparent; color: inherit; opacity: 0.6; cursor: pointer; padding: 0; font-size: 11px; line-height: 1; }
      .lector-tag-del:hover { opacity: 1; }
      .lector-tag-add-input {
        width: 82px;
        padding: 1.5px 6px;
        border-radius: 999px;
        border: 1px solid var(--lector-border-focus);
        background: var(--lector-bg-control);
        color: var(--lector-text);
        font-size: 11.5px;
        outline: none;
      }
      .lector-ask-anchor-pill {
        align-self: flex-start;
        max-width: 100%;
        padding: 3px 8px;
        margin: 0;
        border-radius: 6px;
        font-size: 13px;
        line-height: 1.5;
        word-break: break-word;
        cursor: default;
        box-sizing: border-box;
      }
      .lector-ask-ann-input {
        display: block;
        width: 100%;
        box-sizing: border-box;
        margin: 0;
        padding: 4px 6px;
        border-radius: 7px;
        border: 1px solid transparent;
        background: transparent;
        color: inherit;
        font-size: 13.5px;
        line-height: 1.65;
        white-space: pre-wrap;
        word-break: break-word;
        outline: none;
        transition: background 0.12s ease, border-color 0.12s ease;
      }
      .lector-ask-ann-input:hover { background: var(--lector-bg-hover); }
      .lector-ask-ann-input:focus { background: var(--lector-bg-control); border-color: var(--lector-border-focus); }
      .lector-ask-ann-error { font-size: 11.5px; color: var(--lector-danger); margin: 0; }
      .lector-ask-btn-saved {
        background: rgba(16, 185, 129, 0.16) !important;
        color: var(--lector-live) !important;
        font-weight: 600;
        cursor: default !important;
      }
      .lector-muted { color: var(--lector-text-muted); font-size: 11.5px; }
      #lector-jump-menu {
        position: fixed;
        bottom: 70px;
        left: 50%;
        transform: translateX(-50%);
        width: min(480px, calc(100vw - 60px));
        max-height: 44vh;
        background: var(--lector-bg-popover);
        color: var(--lector-text);
        border: 1px solid var(--lector-border);
        border-radius: 12px;
        box-shadow: var(--lector-shadow-popover);
        z-index: 100001;
        overflow: hidden;
        display: flex;
        flex-direction: column;
      }
      #lector-fix-banner {
        position: fixed;
        top: 52px;
        left: 50%;
        transform: translateX(-50%);
        display: inline-flex;
        align-items: center;
        gap: 8px;
        padding: 5px 12px;
        border-radius: 999px;
        background: rgba(37, 99, 235, 0.94);
        color: #FFFFFF;
        font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "PingFang SC", sans-serif;
        font-size: 12px;
        font-weight: 500;
        box-shadow: 0 8px 22px rgba(37, 99, 235, 0.34);
        z-index: 100003;
        user-select: none;
      }
      #lector-fix-banner button {
        border: none;
        background: rgba(255, 255, 255, 0.22);
        color: #FFFFFF;
        padding: 1px 7px;
        border-radius: 999px;
        font-size: 11px;
        cursor: pointer;
      }
      #lector-fix-banner button:hover { background: rgba(255, 255, 255, 0.34); }
      @media (prefers-color-scheme: dark) {
        .lector-skeleton-bar {
          background: linear-gradient(90deg, rgba(255, 255, 255, 0.08) 25%, rgba(255, 255, 255, 0.18) 50%, rgba(255, 255, 255, 0.08) 75%) !important;
          background-size: 200% 100% !important;
        }
        .lector-shimmer-text {
          background: linear-gradient(90deg, #9CA3AF 20%, #F9FAFB 50%, #9CA3AF 80%) !important;
          background-size: 200% 100% !important;
          -webkit-background-clip: text !important;
          background-clip: text !important;
          color: transparent !important;
        }
        .lector-loading-dot { background: #60A5FA !important; }
        .lector-btn { background: rgba(255, 255, 255, 0.09); color: #F3F4F6; }
      }
    `;
    rDoc.head.appendChild(style);
  }

  // MARK: - Direct Click-to-Sentence + Hover Preview + Capture-Phase Shortcuts

  attachPDFInteractions() {
    const pDoc = this.primaryDoc;
    const rDoc = this.readerDoc;
    if (!pDoc) return;
    if (this._attachedPrimaryDoc === pDoc) return;
    this.detachPDFInteractions();
    this._attachedPrimaryDoc = pDoc;
    this._attachedReaderDoc = rDoc;

    this._boundPointerDown = (ev) => {
      if (!this.enabled || ev.button !== 0) return;
      if (ev.target?.closest?.(".lector-inline-bubble")) return;
      this._pointerDownPos = { x: ev.clientX, y: ev.clientY };
    };

    this._boundPointerUp = (ev) => {
      if (!this.enabled || ev.button !== 0 || !this._pointerDownPos) return;
      if (ev.target?.closest?.(".lector-inline-bubble")) {
        this._pointerDownPos = null;
        return;
      }
      const dist = Math.hypot(ev.clientX - this._pointerDownPos.x, ev.clientY - this._pointerDownPos.y);
      this._pointerDownPos = null;

      if (this.fixSelectionMode) {
        setTimeout(() => {
          if (!this.fixSelectionMode) return;
          const sel = pDoc.getSelection();
          const txt = sel ? sel.toString().trim() : "";
          if (txt.length >= 4) {
            let range = null;
            try {
              if (sel.rangeCount > 0) range = sel.getRangeAt(0).cloneRange();
              sel.removeAllRanges();
            } catch (_) {}
            this.exitFixSelectionMode();
            this.applySentenceFixFromSelection(txt, range);
          }
        }, 15);
        return;
      }

      if (dist > 5) return;
      const sel = pDoc.getSelection();
      if (sel && sel.toString().trim().length > 2) return;

      const hit = this.hitTestSentenceAtPoint(pDoc, ev.clientX, ev.clientY);
      if (hit) {
        this.closeJumpMenu();
        this.clearHoverOverlay();
        this.pageIndex = hit.pageIndex;
        this.activateSentence(hit.sentenceIdx);
      }
    };

    this._boundPointerMove = (ev) => {
      if (!this.enabled || this._hoverRafPending || ev.buttons !== 0 || this.fixSelectionMode) return;
      if (ev.target?.closest?.(".lector-inline-bubble")) {
        this.clearHoverOverlay();
        return;
      }
      this._hoverRafPending = true;
      const x = ev.clientX;
      const y = ev.clientY;
      const raf = this.primaryWin?.requestAnimationFrame || ((fn) => setTimeout(fn, 16));
      raf(() => {
        this._hoverRafPending = false;
        if (!this.enabled) return;
        const hit = this.hitTestSentenceAtPoint(pDoc, x, y);
        if (!hit) {
          this.clearHoverOverlay();
          return;
        }
        if (this.pageIndex && hit.pageIndex.pageNumber === this.pageIndex.pageNumber && hit.sentenceIdx === this.currentSentenceIdx) {
          this.clearHoverOverlay();
          return;
        }
        if (this.hoveredPageEl === hit.pageIndex.pageEl && this.hoveredSentenceIdx === hit.sentenceIdx) {
          return;
        }
        this.drawHoverPreview(hit.pageIndex, hit.sentenceIdx);
      });
    };

    this._boundKeyDown = (ev) => {
      this.handleKeyEvent(ev);
    };

    pDoc.addEventListener("pointerdown", this._boundPointerDown, true);
    pDoc.addEventListener("pointerup", this._boundPointerUp, true);
    pDoc.addEventListener("pointermove", this._boundPointerMove, true);
    pDoc.addEventListener("keydown", this._boundKeyDown, true);
    rDoc?.addEventListener("keydown", this._boundKeyDown, true);
  }

  detachPDFInteractions() {
    if (this._attachedPrimaryDoc) {
      if (this._boundPointerDown) this._attachedPrimaryDoc.removeEventListener("pointerdown", this._boundPointerDown, true);
      if (this._boundPointerUp) this._attachedPrimaryDoc.removeEventListener("pointerup", this._boundPointerUp, true);
      if (this._boundPointerMove) this._attachedPrimaryDoc.removeEventListener("pointermove", this._boundPointerMove, true);
      if (this._boundKeyDown) this._attachedPrimaryDoc.removeEventListener("keydown", this._boundKeyDown, true);
    }
    if (this._attachedReaderDoc && this._boundKeyDown) {
      this._attachedReaderDoc.removeEventListener("keydown", this._boundKeyDown, true);
    }
    this._attachedPrimaryDoc = null;
    this._attachedReaderDoc = null;
  }

  hitTestSentenceAtPoint(pDoc, clientX, clientY) {
    const pages = pDoc.querySelectorAll(".page[data-page-number]");
    let targetPage = null;
    for (let i = 0; i < pages.length; i++) {
      const r = pages[i].getBoundingClientRect();
      if (clientX >= r.left && clientX <= r.right && clientY >= r.top && clientY <= r.bottom) {
        targetPage = pages[i];
        break;
      }
    }
    if (!targetPage) return null;

    const idxObj = this.getOrBuildPageIndex(targetPage);
    if (!idxObj || !idxObj.sentences.length) return null;

    let bestSentenceIdx = -1;
    let bestDist = Infinity;

    for (let sIdx = 0; sIdx < idxObj.sentences.length; sIdx++) {
      const sent = idxObj.sentences[sIdx];
      for (let k = 0; k < sent.spans.length; k++) {
        const r = sent.spans[k].getBoundingClientRect();
        if (!r || r.width <= 1 || r.height <= 1) continue;

        if (clientX >= r.left - 6 && clientX <= r.right + 6 && clientY >= r.top - 5 && clientY <= r.bottom + 5) {
          return { pageIndex: idxObj, sentenceIdx: sIdx };
        }

        const dx = clientX < r.left ? r.left - clientX : clientX > r.right ? clientX - r.right : 0;
        const dy = clientY < r.top ? r.top - clientY : clientY > r.bottom ? clientY - r.bottom : 0;
        const d = Math.hypot(dx, dy);
        if (d < bestDist && d <= 14) {
          bestDist = d;
          bestSentenceIdx = sIdx;
        }
      }
    }

    if (bestSentenceIdx >= 0) {
      return { pageIndex: idxObj, sentenceIdx: bestSentenceIdx };
    }
    return null;
  }

  clearHoverOverlay() {
    const pDoc = this.primaryDoc;
    if (pDoc) {
      const layers = pDoc.querySelectorAll(".lector-hover-layer");
      for (let i = 0; i < layers.length; i++) layers[i].remove();
    }
    this.hoveredPageEl = null;
    this.hoveredSentenceIdx = -1;
  }

  drawHoverPreview(idxObj, sentenceIdx) {
    this.clearHoverOverlay();
    const sent = idxObj.sentences[sentenceIdx];
    if (!sent) return;

    this.hoveredPageEl = idxObj.pageEl;
    this.hoveredSentenceIdx = sentenceIdx;

    const prevPageIndex = this.pageIndex;
    this.pageIndex = idxObj;
    const rects = this.getRectsForRange(sent.pageEl, sent.start, sent.end, !!sent.isRaw);
    this.pageIndex = prevPageIndex;

    if (!rects.length) return;
    const pDoc = sent.pageEl.ownerDocument;
    const layer = pDoc.createElement("div");
    layer.className = "lector-hover-layer";
    layer.style.cssText =
      "position:absolute !important;left:0 !important;top:0 !important;width:100% !important;height:100% !important;pointer-events:none !important;z-index:990 !important;overflow:visible !important;";

    for (let i = 0; i < rects.length; i++) {
      const r = rects[i];
      const div = pDoc.createElement("div");
      div.style.cssText = [
        "position:absolute",
        "pointer-events:none",
        "box-sizing:border-box",
        "border-radius:3px",
        `left:${r.left}px`,
        `top:${r.top}px`,
        `width:${r.width}px`,
        `height:${Math.max(r.height, 12)}px`,
        "background:rgba(107, 114, 128, 0.10)",
        "border-bottom:1.5px dashed rgba(37, 99, 235, 0.45)"
      ].join(";");
      layer.appendChild(div);
    }
    sent.pageEl.appendChild(layer);
  }

  getMostVisiblePageElement() {
    const pDoc = this.primaryDoc;
    if (!pDoc) return null;
    const nodeList = pDoc.querySelectorAll(".page[data-page-number]");
    if (!nodeList || !nodeList.length) return null;

    const midY = (this.primaryWin?.innerHeight || 800) * 0.4;
    let bestPage = nodeList[0];
    let bestDist = Infinity;

    for (let i = 0; i < nodeList.length; i++) {
      const p = nodeList[i];
      const r = p.getBoundingClientRect();
      if (r.height === 0) continue;
      const dist = r.top <= midY && r.bottom >= midY ? 0 : Math.min(Math.abs(r.top - midY), Math.abs(r.bottom - midY));
      if (dist < bestDist) {
        bestDist = dist;
        bestPage = p;
      }
    }
    return bestPage;
  }

  // Dynamically finds the real scrollable container ancestor (100% Xray-safe, never assumes an element ID).
  findScrollContainer(startEl) {
    const pWin = this.primaryWin;
    const pDoc = this.primaryDoc;
    let cur = startEl?.parentElement;
    while (cur && cur !== pDoc?.documentElement) {
      if (cur.scrollHeight > cur.clientHeight + 20) {
        try {
          const cs = pWin?.getComputedStyle?.(cur);
          const ov = cs?.overflowY || "";
          if (ov === "auto" || ov === "scroll" || ov === "overlay") {
            return cur;
          }
        } catch (_) {
          return cur;
        }
      }
      cur = cur.parentElement;
    }
    return pDoc?.getElementById("viewerContainer") || pDoc?.scrollingElement || pDoc?.documentElement;
  }

  // Xray-safe smooth scroll using ONLY primitive scrollTop assignments (never passes sandbox objects to scrollTo/scrollIntoView).
  animateScrollTop(scrollEl, targetTop, instant = false) {
    if (!scrollEl) return;
    const pWin = this.primaryWin;
    if (this._scrollAnimRaf && pWin?.cancelAnimationFrame) {
      pWin.cancelAnimationFrame(this._scrollAnimRaf);
      this._scrollAnimRaf = null;
    }

    const maxScroll = Math.max(0, scrollEl.scrollHeight - scrollEl.clientHeight);
    const clampedTarget = Math.max(0, Math.min(maxScroll, Math.round(targetTop)));
    const startTop = scrollEl.scrollTop;
    const delta = clampedTarget - startTop;

    if (instant || Math.abs(delta) < 3 || !pWin?.requestAnimationFrame) {
      scrollEl.scrollTop = clampedTarget;
      return;
    }

    const duration = 190;
    const startTime = Date.now();
    const step = () => {
      const elapsed = Date.now() - startTime;
      const t = Math.min(1, elapsed / duration);
      // Cubic ease-out
      const eased = 1 - Math.pow(1 - t, 3);
      scrollEl.scrollTop = Math.round(startTop + delta * eased);
      if (t < 1) {
        this._scrollAnimRaf = pWin.requestAnimationFrame(step);
      } else {
        this._scrollAnimRaf = null;
      }
    };
    this._scrollAnimRaf = pWin.requestAnimationFrame(step);
  }

  // Computes exact vertical offset of a page inside scrollEl via live bounding rects (safe since we own the scroll animation).
  getPageTopInContainer(pageEl, scrollEl) {
    if (!pageEl || !scrollEl) return 0;
    return scrollEl.scrollTop + (pageEl.getBoundingClientRect().top - scrollEl.getBoundingClientRect().top);
  }

  // Scrolls the EXACT sentence highlight rects into the upper-middle (~34% from viewport top).
  scrollSentenceRectsToUpperMiddle(pageEl, rects, force = false, instant = false) {
    if (!pageEl || !pageEl.isConnected || !rects || !rects.length) return;
    const scrollEl = this.findScrollContainer(pageEl);
    if (!scrollEl) return;

    const pageRect = pageEl.getBoundingClientRect();
    const scrollRect = scrollEl.getBoundingClientRect();
    const scaleY = pageEl.offsetHeight > 0 ? pageRect.height / pageEl.offsetHeight : 1;

    let minTop = Infinity;
    let maxBottom = -Infinity;
    for (let i = 0; i < rects.length; i++) {
      const r = rects[i];
      if (r.top < minTop) minTop = r.top;
      if (r.top + r.height > maxBottom) maxBottom = r.top + r.height;
    }
    if (!isFinite(minTop)) return;

    // Sentence position relative to visible top of scroll container
    const relTop = (pageRect.top - scrollRect.top) + minTop * scaleY;
    const relBottom = (pageRect.top - scrollRect.top) + maxBottom * scaleY;
    const winH = scrollEl.clientHeight || this.primaryWin?.innerHeight || 800;

    const minComfortTop = winH * 0.22;
    const maxComfortBottom = winH * 0.58;

    if (!force && relTop >= minComfortTop && relBottom <= maxComfortBottom) {
      return;
    }

    const desiredTop = winH * 0.34;
    const targetScrollTop = scrollEl.scrollTop + (relTop - desiredTop);
    this.animateScrollTop(scrollEl, targetScrollTop, instant);
  }

  // MARK: - Locate / Snap-Back to Active Sentence

  locateActiveSentence() {
    if (!this.activeSentenceText) return;
    const pDoc = this.primaryDoc;
    if (!pDoc) return;

    if (this.activeSentenceObj?.pageEl?.isConnected && this.activeSentenceRects?.length > 0) {
      const layer = this.activeSentenceObj.pageEl.querySelector(".lector-overlay-layer");
      if (layer) {
        this.scrollSentenceRectsToUpperMiddle(this.activeSentenceObj.pageEl, this.activeSentenceRects, true, false);
        this.pulseActiveGutter();
        this.isScrolledAway = false;
        this.updateReturnPillUI();
        return;
      }
    }

    const targetPageNum = this.activePageNumber || this.pageIndex?.pageNumber || 1;
    const pageEl = pDoc.querySelector(`.page[data-page-number="${targetPageNum}"]`);
    if (!pageEl) return;
    const scrollEl = this.findScrollContainer(pageEl);
    if (!scrollEl) return;

    const pageTop = this.getPageTopInContainer(pageEl, scrollEl);
    const pageH = pageEl.getBoundingClientRect().height || pageEl.offsetHeight || 1000;
    const ratio = this.pageIndex?.sentences?.length ? Math.max(0, this.currentSentenceIdx / this.pageIndex.sentences.length) : 0.3;
    this.animateScrollTop(scrollEl, pageTop + pageH * ratio - scrollEl.clientHeight * 0.34, true);

    const tryRestore = (attempt = 0) => {
      const idxObj = this.getOrBuildPageIndex(pageEl, true);
      if (idxObj && idxObj.sentences.length) {
        this.pageIndex = idxObj;
        let matchIdx = idxObj.sentences.findIndex((s) => s.text === this.activeSentenceText);
        if (matchIdx < 0 && this.currentSentenceIdx >= 0 && this.currentSentenceIdx < idxObj.sentences.length) {
          matchIdx = this.currentSentenceIdx;
        }
        if (matchIdx >= 0) {
          this.currentSentenceIdx = matchIdx;
          this.activeSentenceObj = idxObj.sentences[matchIdx];
          if (this.activeEnChunks.length > 0) {
            this.drawColoredChunkOverlays(this.activeSentenceObj, this.activeEnChunks);
          } else {
            this.drawNeutralSentenceHighlight(this.activeSentenceObj, false);
          }
          this.renderTranslationOutput();
          this.scrollSentenceRectsToUpperMiddle(this.activeSentenceObj.pageEl, this.activeSentenceRects, true, false);
          this.pulseActiveGutter();
          return;
        }
      }
      if (attempt < 12) {
        setTimeout(() => tryRestore(attempt + 1), 100);
      }
    };
    tryRestore(0);
  }

  pulseActiveGutter() {
    const bar = this.activeGutterEl;
    if (!bar || !bar.isConnected) return;
    bar.style.transition = "transform 0.18s ease, box-shadow 0.18s ease";
    bar.style.transform = "scaleX(2.0)";
    bar.style.boxShadow = "0 0 10px rgba(37, 99, 235, 0.75)";
    setTimeout(() => {
      if (bar.isConnected) {
        bar.style.transform = "scaleX(1)";
        bar.style.boxShadow = "none";
      }
    }, 360);
  }

  // MARK: - Sentence Stepping & Force Retranslate

  stepSentence(delta) {
    this.attachPDFInteractions();
    if (!this.pageIndex || !this.pageIndex.pageEl?.isConnected) {
      const visiblePage = this.getMostVisiblePageElement();
      if (!visiblePage) return;
      this.pageIndex = this.getOrBuildPageIndex(visiblePage);
      this.currentSentenceIdx = -1;
    }

    if (!this.pageIndex || !this.pageIndex.sentences.length) return;

    let nextIdx = this.currentSentenceIdx + delta;
    let crossedPage = false;

    if (nextIdx >= this.pageIndex.sentences.length) {
      const nextPageNum = this.pageIndex.pageNumber + 1;
      this.stepIntoPage(nextPageNum, true);
      return;
    } else if (nextIdx < 0) {
      const prevPageNum = this.pageIndex.pageNumber - 1;
      if (prevPageNum >= 1) {
        this.stepIntoPage(prevPageNum, false);
        return;
      }
      nextIdx = 0;
    }

    this.activateSentence(nextIdx, crossedPage);
  }

  // Cleanly steps into an adjacent page (first sentence if moving forward, last sentence if moving backward),
  // scrolling the EXACT target sentence to 34% of viewport with zero competing page scroll animations!
  stepIntoPage(targetPageNum, goToFirst) {
    const pDoc = this.primaryDoc;
    if (!pDoc) return;
    const targetPageEl = pDoc.querySelector(`.page[data-page-number="${targetPageNum}"]`);
    if (!targetPageEl) return;

    const immediateIndex = this.getOrBuildPageIndex(targetPageEl);
    if (immediateIndex && immediateIndex.sentences.length) {
      this.pageIndex = immediateIndex;
      const targetIdx = goToFirst ? 0 : immediateIndex.sentences.length - 1;
      this.activateSentence(targetIdx, true);
      return;
    }

    // Target page textLayer not rendered yet -> nudge container instantaneously so PDF.js renders it, then jump to exact sentence
    const scrollEl = this.findScrollContainer(targetPageEl);
    if (scrollEl) {
      const pageTop = this.getPageTopInContainer(targetPageEl, scrollEl);
      const pageH = targetPageEl.getBoundingClientRect().height || targetPageEl.offsetHeight || 1000;
      const approxY = goToFirst ? pageTop + 60 : pageTop + pageH - scrollEl.clientHeight * 0.5;
      this.animateScrollTop(scrollEl, approxY, true);
    }

    const waitRender = (attempt = 0) => {
      const idxObj = this.getOrBuildPageIndex(targetPageEl, true);
      if (idxObj && idxObj.sentences.length) {
        this.pageIndex = idxObj;
        const targetIdx = goToFirst ? 0 : idxObj.sentences.length - 1;
        this.activateSentence(targetIdx, true);
        return;
      }
      if (attempt < 12) {
        setTimeout(() => waitRender(attempt + 1), 100);
      }
    };
    waitRender(0);
  }

  async activateSentence(sentenceIdx, forceScrollToCenter = false) {
    if (!this.pageIndex || sentenceIdx < 0 || sentenceIdx >= this.pageIndex.sentences.length) return;
    this.currentSentenceIdx = sentenceIdx;
    const sent = this.pageIndex.sentences[sentenceIdx];
    this.activePageNumber = sent.pageNumber;
    this.activeSentenceText = sent.text;
    this.activeSentenceObj = sent;
    this.activeParagraph = getSurroundingParagraph(this.pageIndex, sentenceIdx);
    this.currentErrorMsg = null;
    this._lastPageDims = `${sent.pageEl.offsetWidth}x${sent.pageEl.offsetHeight}`;

    this.updatePositionDisplay();
    this.isScrolledAway = false;
    this.updateReturnPillUI();
    if (!this._scrollAwayEl || !this._scrollAwayEl.isConnected) {
      this.attachScrollAwayWatcher();
    }
    this.persistCurrentProgress();
    this.drawNeutralSentenceHighlight(sent, true, forceScrollToCenter);
    if (this.askPanelEl && this.sidebarMode === "ask") this.renderAskPanelContent();

    const cfg = loadBackendConfig();
    const strategy = getEffectiveTranslationStrategy(cfg);

    const cached = this.chunkCache.get(sent.text);
    if (this._sessionStats) this._sessionStats.sentencesRead += 1;
    if (cached) {
      if (this._sessionStats) this._sessionStats.cacheHits += 1;
      this.applyChunkResult(cached, sent);
      if (strategy === "prefetch") {
        this.triggerBatchPrefetch(sentenceIdx + 1);
      }
      return;
    }
    if (this._sessionStats) this._sessionStats.cacheMisses += 1;

    if (strategy === "page_batch") {
      await this.fetchPageBatchAndRender(sentenceIdx, sent);
      return;
    }

    if (strategy === "prefetch") {
      this.triggerBatchPrefetch(sentenceIdx + 1);
    }
    await this.fetchSingleAndRender(sent.text, this.activeParagraph, sent, false);
  }

  async fetchPageBatchAndRender(startIdx, sentenceObj) {
    const targetSentence = sentenceObj.text;
    const paperId = this.pdfPath || this.paperTitle || "default";

    // 1. Hydrate from local persistent store first (0ms, zero LLM call if already cached on disk)
    try {
      const rec = await LocalPaperStore.load(paperId);
      if (rec?.chunks && this.pageIndex?.sentences?.length) {
        for (const s of this.pageIndex.sentences) {
          const hit = rec.chunks[`v2::${s.text}`];
          if (hit && hit.enChunks?.length && !this.chunkCache.has(s.text)) {
            this.chunkCache.set(s.text, hit);
          }
        }
      }
    } catch (_) {}

    const diskCached = this.chunkCache.get(targetSentence);
    if (diskCached) {
      if (this.activeSentenceText === targetSentence) {
        this.applyChunkResult(diskCached, sentenceObj);
      }
      return;
    }

    // 2. Gather current sentence + up to 11 following uncached sentences on this page -> ONE batch call ("多量少次")
    const batchSentences = [targetSentence];
    const seen = new Set([targetSentence]);
    if (this.pageIndex?.sentences?.length) {
      for (let i = startIdx + 1; i < this.pageIndex.sentences.length && batchSentences.length < 12; i++) {
        const st = this.pageIndex.sentences[i].text;
        if (st && !seen.has(st) && !this.chunkCache.has(st) && !this.inflightPrefetch.has(st)) {
          seen.add(st);
          batchSentences.push(st);
        }
      }
    }

    for (const s of batchSentences) this.inflightPrefetch.add(s);

    this.activeEnChunks = [];
    this.activeZhOrder = [];
    this.activePronounNote = null;
    this.isLoadingCurrent = true;
    this.currentErrorMsg = null;
    this.renderTranslationOutput();

    try {
      if (batchSentences.length === 1) {
        await this.fetchSingleAndRender(targetSentence, this.activeParagraph, sentenceObj, false);
        return;
      }

      const res = await daemonRequest("/api/sentences/batch-chunks", "POST", {
        pdfPath: this.pdfPath || "",
        title: this.paperTitle || "",
        sentences: batchSentences,
        surroundingParagraph: this.activeParagraph || ""
      });
      const items = res?.items || [];
      for (const item of items) {
        if (item.sentence && item.enChunks?.length) {
          this.chunkCache.set(item.sentence, {
            enChunks: item.enChunks,
            zhOrder: item.zhOrder || [],
            pronounNote: item.pronounNote || null
          });
        }
      }

      const curHit = this.chunkCache.get(targetSentence);
      if (curHit) {
        if (this.activeSentenceText === targetSentence) {
          this.isLoadingCurrent = false;
          this.applyChunkResult(curHit, sentenceObj);
        }
      } else if (this.activeSentenceText === targetSentence) {
        // Fallback if model omitted current sentence in batch output
        await this.fetchSingleAndRender(targetSentence, this.activeParagraph, sentenceObj, false);
      }
    } catch (err) {
      if (this.activeSentenceText === targetSentence) {
        this.isLoadingCurrent = false;
        this.currentErrorObj = classifyLLMError(err);
        this.currentErrorMsg = this.currentErrorObj.message;
        LectorTelemetry.track("error_occurred", { scene: "translate", error_type: this.currentErrorObj?.kind || "unknown" }, this.displayMode);
        this.renderTranslationOutput();
      }
    } finally {
      for (const s of batchSentences) this.inflightPrefetch.delete(s);
    }
  }

  async retranslateCurrent() {
    if (!this.activeSentenceText) return;
    LectorTelemetry.track("feature_used", { feature: "retranslate" }, this.displayMode);
    this.chunkCache.delete(this.activeSentenceText);
    await this.fetchSingleAndRender(this.activeSentenceText, this.activeParagraph, this.activeSentenceObj, true);
  }

  // MARK: - Quick Sentence Fix (Missed Sentence / Over-Selection) + Silent Diagnostic Feedback

  enterFixSelectionMode() {
    if (!this.enabled) return;
    LectorTelemetry.track("feature_used", { feature: "fix_sentence" }, this.displayMode);
    this.exitFixSelectionMode();
    this.fixSelectionMode = true;
    this.clearHoverOverlay();
    this.closeJumpMenu();

    const rDoc = this.readerDoc;
    if (rDoc) {
      const banner = rDoc.createElement("div");
      banner.id = "lector-fix-banner";
      const text = rDoc.createElement("span");
      text.textContent = "在 PDF 上拖选正确句子范围（松手即生效）";
      const cancelBtn = rDoc.createElement("button");
      cancelBtn.textContent = "取消";
      cancelBtn.onclick = () => this.exitFixSelectionMode();
      banner.append(text, cancelBtn);
      rDoc.body.appendChild(banner);
      this.fixBannerEl = banner;
    }
  }

  exitFixSelectionMode() {
    this.fixSelectionMode = false;
    if (this.fixBannerEl) {
      this.fixBannerEl.remove();
      this.fixBannerEl = null;
    }
  }

  patchSentenceIntoPageIndex(idxObj, rawStart, rawEnd) {
    if (!idxObj || !idxObj.rawFullText || rawEnd <= rawStart) return null;
    const rawSlice = idxObj.rawFullText.slice(rawStart, rawEnd);
    const trimmed = rawSlice.trim();
    if (!trimmed) return null;

    const leadingWs = rawSlice.indexOf(trimmed);
    const cleanRawStart = rawStart + Math.max(0, leadingWs);
    const cleanRawEnd = cleanRawStart + trimmed.length;

    const fixedSent = {
      text: trimmed,
      start: cleanRawStart,
      end: cleanRawEnd,
      rawStart: cleanRawStart,
      rawEnd: cleanRawEnd,
      isRaw: true,
      isFixed: true,
      pageNumber: idxObj.pageNumber,
      pageEl: idxObj.pageEl,
      spans: collectSpansFromCharMap(idxObj.rawCharMap, cleanRawStart, cleanRawEnd)
    };

    const overlaps = [];
    const nonOverlaps = [];
    for (let i = 0; i < idxObj.sentences.length; i++) {
      const s = idxObj.sentences[i];
      const sStart = typeof s.rawStart === "number" ? s.rawStart : 0;
      const sEnd = typeof s.rawEnd === "number" ? s.rawEnd : 0;
      if (sStart < cleanRawEnd && sEnd > cleanRawStart) {
        overlaps.push({ idx: i, sent: s, sStart, sEnd });
      } else {
        nonOverlaps.push(s);
      }
    }

    // Snapshot nearby original sentences before patching (for diagnostics)
    const beforeSentences = [];
    for (let i = 0; i < idxObj.sentences.length; i++) {
      const s = idxObj.sentences[i];
      const sStart = typeof s.rawStart === "number" ? s.rawStart : 0;
      const sEnd = typeof s.rawEnd === "number" ? s.rawEnd : 0;
      if (sEnd >= cleanRawStart - 220 && sStart <= cleanRawEnd + 220) {
        beforeSentences.push({ text: s.text, rawStart: sStart, rawEnd: sEnd });
      }
    }

    let fixType = "insert";
    let issueType = "missed_sentence";
    let originalText = "";

    if (overlaps.length > 0) {
      fixType = "replace";
      originalText = overlaps.map((o) => o.sent.text).join(" ");
      if (overlaps.length === 1) {
        const origLen = overlaps[0].sent.text.length;
        if (trimmed.length < origLen - 4) {
          issueType = "over_selected";
        } else if (trimmed.length > origLen + 4) {
          issueType = "under_selected";
        } else {
          issueType = "boundary_shift";
        }
      } else {
        issueType = "split_or_merge";
      }

      // If trimming an over-selected / merged block leaves a valid standalone body sentence before or after, preserve it!
      const unionStart = Math.min(...overlaps.map((o) => o.sStart));
      const unionEnd = Math.max(...overlaps.map((o) => o.sEnd));

      const tryKeepRemainder = (rStart, rEnd) => {
        if (rEnd - rStart < 20) return;
        const slice = idxObj.rawFullText.slice(rStart, rEnd);
        const t = slice.trim();
        if (!isLikelyBodySentence(t)) return;
        const lead = slice.indexOf(t);
        const s0 = rStart + Math.max(0, lead);
        const s1 = s0 + t.length;
        nonOverlaps.push({
          text: t,
          start: s0,
          end: s1,
          rawStart: s0,
          rawEnd: s1,
          isRaw: true,
          isFixed: false,
          pageNumber: idxObj.pageNumber,
          pageEl: idxObj.pageEl,
          spans: collectSpansFromCharMap(idxObj.rawCharMap, s0, s1)
        });
      };

      if (cleanRawStart - unionStart >= 20) tryKeepRemainder(unionStart, cleanRawStart);
      if (unionEnd - cleanRawEnd >= 20) tryKeepRemainder(cleanRawEnd, unionEnd);
    }

    nonOverlaps.push(fixedSent);
    nonOverlaps.sort((a, b) => (a.rawStart ?? 0) - (b.rawStart ?? 0));
    idxObj.sentences = nonOverlaps;

    const fixedIdx = idxObj.sentences.indexOf(fixedSent);
    return { fixedIdx, fixedSent, fixType, issueType, originalText, beforeSentences };
  }

  collectLineDiagnosticsAroundRange(idxObj, rawStart, rawEnd) {
    const allLines = idxObj?.lineDiagnostics || [];
    if (!allLines.length) return [];

    let minTop = Infinity;
    let maxBottom = -Infinity;
    for (let i = 0; i < allLines.length; i++) {
      const l = allLines[i];
      if (l.rawEnd > rawStart && l.rawStart < rawEnd) {
        if (l.top < minTop) minTop = l.top;
        if (l.bottom > maxBottom) maxBottom = l.bottom;
      }
    }

    if (!isFinite(minTop)) {
      return allLines.slice(0, 12);
    }

    return allLines.filter((l) => l.bottom >= minTop - 110 && l.top <= maxBottom + 110);
  }

  async applySentenceFixFromSelection(rawSelectedText, domRange = null) {
    if (!this.enabled) {
      await this.enable();
    }

    const cleaned = normalizeLigatures(String(rawSelectedText || "")).replace(/\s+/g, " ").trim();
    if (cleaned.length < 4) return;

    const pDoc = this.primaryDoc;
    if (!pDoc) {
      await this.analyzeManualSelection(cleaned);
      return;
    }

    const candidates = [];
    if (domRange) {
      try {
        const container = domRange.startContainer?.nodeType === 1 ? domRange.startContainer : domRange.startContainer?.parentElement;
        const rangePage = container?.closest?.(".page[data-page-number]");
        if (rangePage) candidates.push(rangePage);
      } catch (_) {}
    }
    const vis = this.getMostVisiblePageElement();
    if (vis && !candidates.includes(vis)) candidates.push(vis);
    const allPages = pDoc.querySelectorAll(".page[data-page-number]");
    for (let i = 0; i < allPages.length; i++) {
      if (!candidates.includes(allPages[i])) candidates.push(allPages[i]);
    }

    let matchedIdxObj = null;
    let matchedHit = null;
    for (const pageEl of candidates) {
      const idxObj = this.getOrBuildPageIndex(pageEl);
      if (!idxObj || !idxObj.rawFullText) continue;
      const hit = findChunkRangeInSentence(idxObj.rawFullText, cleaned, 0);
      if (hit) {
        matchedIdxObj = idxObj;
        matchedHit = hit;
        break;
      }
    }

    if (!matchedIdxObj || !matchedHit) {
      await this.analyzeManualSelection(cleaned);
      return;
    }

    const patched = this.patchSentenceIntoPageIndex(matchedIdxObj, matchedHit.start, matchedHit.end);
    if (!patched || patched.fixedIdx < 0) {
      await this.analyzeManualSelection(cleaned);
      return;
    }

    // Update local in-memory fix map so zoom/rebuild immediately preserves this fix
    const pNum = matchedIdxObj.pageNumber;
    const existingFixes = (this.paperFixesByPage.get(pNum) || []).filter(
      (f) => !(f.rawStart < patched.fixedSent.rawEnd && f.rawEnd > patched.fixedSent.rawStart)
    );
    existingFixes.push({
      pageNumber: pNum,
      fixType: patched.fixType,
      originalText: patched.originalText,
      correctedText: patched.fixedSent.text,
      rawStart: patched.fixedSent.rawStart,
      rawEnd: patched.fixedSent.rawEnd
    });
    this.paperFixesByPage.set(pNum, existingFixes);
    matchedIdxObj._appliedFixCount = existingFixes.length;

    // Silently persist fix + rich geometric diagnostics for future segmentation optimization
    const nearbyLines = this.collectLineDiagnosticsAroundRange(matchedIdxObj, patched.fixedSent.rawStart, patched.fixedSent.rawEnd);
    daemonRequest("/api/segmentation/fix", "POST", {
      pdfPath: this.pdfPath || "",
      pageNumber: pNum,
      paperTitle: this.paperTitle || "",
      pluginVersion: PLUGIN_VERSION,
      fixType: patched.fixType,
      issueType: patched.issueType,
      originalText: patched.originalText,
      correctedText: patched.fixedSent.text,
      rawStart: patched.fixedSent.rawStart,
      rawEnd: patched.fixedSent.rawEnd,
      diagnostics: {
        pageWidth: matchedIdxObj.pageWidth,
        pageHeight: matchedIdxObj.pageHeight,
        medianBodyHeight: matchedIdxObj.medianBodyHeight,
        beforeSentences: patched.beforeSentences,
        nearbyLines
      }
    }).catch(() => {});

    this.pageIndex = matchedIdxObj;
    this.activateSentence(patched.fixedIdx, false);
  }

  async analyzeManualSelection(text) {
    if (!this.enabled) {
      this.enabled = true;
      this.updateEntryButtonsState();
      await this.ensurePaperInfo();
      this.injectUIStyles();
      this.mountFloatingCard();
      this.attachPDFInteractions();
      this.attachZoomWatcher();
      this.attachGlobalShortcut();
    }

    const cleaned = text.replace(/\s+/g, " ").trim();
    this.activeSentenceText = cleaned;
    this.currentErrorMsg = null;

    let locatedObj = null;
    const pDoc = this.primaryDoc;
    if (pDoc) {
      const candidates = [];
      const vis = this.getMostVisiblePageElement();
      if (vis) candidates.push(vis);
      const allPages = pDoc.querySelectorAll(".page[data-page-number]");
      for (let i = 0; i < allPages.length; i++) {
        if (allPages[i] !== vis) candidates.push(allPages[i]);
      }

      for (const pageEl of candidates) {
        const idxObj = this.getOrBuildPageIndex(pageEl);
        if (!idxObj) continue;
        const srcText = idxObj.rawFullText || idxObj.fullText;
        const hit = findChunkRangeInSentence(srcText, cleaned, 0);
        if (hit) {
          this.pageIndex = idxObj;
          this.activePageNumber = idxObj.pageNumber;
          this._lastPageDims = `${pageEl.offsetWidth}x${pageEl.offsetHeight}`;
          const useRaw = !!idxObj.rawFullText;
          locatedObj = {
            text: srcText.slice(hit.start, hit.end),
            start: hit.start,
            end: hit.end,
            rawStart: hit.start,
            rawEnd: hit.end,
            isRaw: useRaw,
            pageNumber: idxObj.pageNumber,
            pageEl
          };
          const sIdx = idxObj.sentences.findIndex((s) => {
            const s0 = useRaw ? (s.rawStart ?? 0) : s.start;
            const s1 = useRaw ? (s.rawEnd ?? 0) : s.end;
            return hit.start >= s0 - 5 && hit.start <= s1;
          });
          if (sIdx >= 0) {
            this.currentSentenceIdx = sIdx;
            this.activeParagraph = getSurroundingParagraph(idxObj, sIdx);
            this.triggerBatchPrefetch(sIdx + 1);
          }
          break;
        }
      }
    }

    this.activeSentenceObj = locatedObj;
    this.updatePositionDisplay();
    if (locatedObj) {
      this.drawNeutralSentenceHighlight(locatedObj, true);
    } else {
      this.clearPDFOverlays();
      this.clearInlineBubble();
    }

    const cached = this.chunkCache.get(cleaned);
    if (cached) {
      this.applyChunkResult(cached, locatedObj);
      return;
    }

    await this.fetchSingleAndRender(cleaned, this.activeParagraph, locatedObj, false);
  }

  triggerBatchPrefetch(startIdx) {
    const cfg = loadBackendConfig();
    if (getEffectiveTranslationStrategy(cfg) !== "prefetch") return;
    if (!this.pageIndex || !this.pageIndex.sentences.length) return;
    const toFetch = [];
    for (let i = startIdx; i < Math.min(startIdx + 3, this.pageIndex.sentences.length); i++) {
      const sText = this.pageIndex.sentences[i].text;
      if (!this.chunkCache.has(sText) && !this.inflightPrefetch.has(sText)) {
        toFetch.push(sText);
        this.inflightPrefetch.add(sText);
      }
    }
    if (!toFetch.length) return;

    const para = getSurroundingParagraph(this.pageIndex, Math.min(startIdx, this.pageIndex.sentences.length - 1));
    daemonRequest("/api/sentences/batch-chunks", "POST", {
      pdfPath: this.pdfPath || "",
      title: this.paperTitle || "",
      sentences: toFetch,
      surroundingParagraph: para
    })
      .then((res) => {
        const items = res.items || [];
        for (const item of items) {
          if (item.sentence && item.enChunks?.length) {
            this.chunkCache.set(item.sentence, {
              enChunks: item.enChunks,
              zhOrder: item.zhOrder || [],
              pronounNote: item.pronounNote || null
            });
            if (this.activeSentenceText === item.sentence && this.activeEnChunks.length === 0) {
              this.applyChunkResult(this.chunkCache.get(item.sentence), this.activeSentenceObj);
            }
          }
        }
      })
      .catch(() => {})
      .finally(() => {
        for (const s of toFetch) this.inflightPrefetch.delete(s);
      });
  }

  async fetchSingleAndRender(sentence, surroundingParagraph, sentenceObj, forceRefresh) {
    this.activeEnChunks = [];
    this.activeZhOrder = [];
    this.activePronounNote = null;
    this.isLoadingCurrent = true;
    this.currentErrorMsg = null;
    this.renderTranslationOutput();

    try {
      const res = await daemonRequest("/api/sentence/chunks", "POST", {
        pdfPath: this.pdfPath || "",
        title: this.paperTitle || "",
        sentence,
        surroundingParagraph,
        forceRefresh
      });
      const result = {
        enChunks: res.enChunks || [],
        zhOrder: res.zhOrder || [],
        pronounNote: res.pronounNote || null
      };
      this.chunkCache.set(sentence, result);

      if (this.activeSentenceText !== sentence) return;
      this.isLoadingCurrent = false;
      this.applyChunkResult(result, sentenceObj);
    } catch (err) {
      if (this.activeSentenceText === sentence) {
        this.isLoadingCurrent = false;
        this.currentErrorObj = classifyLLMError(err);
        this.currentErrorMsg = this.currentErrorObj.message;
        LectorTelemetry.track("error_occurred", { scene: "translate", error_type: this.currentErrorObj?.kind || "unknown" }, this.displayMode);
        this.renderTranslationOutput();
      }
    }
  }

  applyChunkResult(result, sentenceObj) {
    this.isLoadingCurrent = false;
    this.currentErrorMsg = null;
    this.currentErrorObj = null;
    this.activeEnChunks = result.enChunks || [];
    this.activeZhOrder = result.zhOrder || [];
    this.activePronounNote = result.pronounNote || null;

    if (sentenceObj && this.pageIndex) {
      this.drawColoredChunkOverlays(sentenceObj, this.activeEnChunks);
    }
    this.renderTranslationOutput();
  }

  // MARK: - Vivid PDF Overlays + Left Active Gutter Anchor

  clearPDFOverlays() {
    const pDoc = this.primaryDoc;
    if (pDoc) {
      const layers = pDoc.querySelectorAll(".lector-overlay-layer");
      for (let i = 0; i < layers.length; i++) layers[i].remove();
    }
    this.chunkOverlayMap.clear();
    this.activeGutterEl = null;
  }

  clearInlineBubble() {
    const pDoc = this.primaryDoc;
    if (pDoc) {
      const bubbles = pDoc.querySelectorAll(".lector-inline-bubble");
      for (let i = 0; i < bubbles.length; i++) bubbles[i].remove();
    }
    this.inlineBubbleEl = null;
  }

  ensureOverlayLayer(pageEl) {
    let layer = pageEl.querySelector(".lector-overlay-layer");
    if (!layer) {
      layer = pageEl.ownerDocument.createElement("div");
      layer.className = "lector-overlay-layer";
      layer.style.cssText =
        "position:absolute !important;left:0 !important;top:0 !important;width:100% !important;height:100% !important;pointer-events:none !important;z-index:999 !important;overflow:visible !important;";
      pageEl.appendChild(layer);
    }
    return layer;
  }

  appendActiveGutterBar(layer, pDoc, allRects) {
    if (!allRects.length) return;
    let minLeft = Infinity;
    let minTop = Infinity;
    let maxBottom = -Infinity;
    for (let i = 0; i < allRects.length; i++) {
      const r = allRects[i];
      if (r.left < minLeft) minLeft = r.left;
      if (r.top < minTop) minTop = r.top;
      if (r.top + r.height > maxBottom) maxBottom = r.top + r.height;
    }
    const bar = pDoc.createElement("div");
    bar.style.cssText = [
      "position:absolute",
      "pointer-events:none",
      `left:${Math.max(2, minLeft - 8)}px`,
      `top:${minTop}px`,
      "width:3px",
      `height:${Math.max(12, maxBottom - minTop)}px`,
      "border-radius:999px",
      "background:#2563EB",
      "opacity:0.88"
    ].join(";");
    layer.appendChild(bar);
    this.activeGutterEl = bar;
  }

  drawNeutralSentenceHighlight(sentenceObj, shouldScroll = true, forceScroll = false) {
    this.clearPDFOverlays();
    if (!this.pageIndex) return;
    const rects = this.getRectsForRange(sentenceObj.pageEl, sentenceObj.start, sentenceObj.end, !!sentenceObj.isRaw);
    this.activeSentenceRects = rects;
    if (!rects.length) return;

    const layer = this.ensureOverlayLayer(sentenceObj.pageEl);
    const pDoc = sentenceObj.pageEl.ownerDocument;
    this.appendActiveGutterBar(layer, pDoc, rects);

    for (let i = 0; i < rects.length; i++) {
      const r = rects[i];
      const div = pDoc.createElement("div");
      div.style.cssText = [
        "position:absolute",
        "pointer-events:none",
        "box-sizing:border-box",
        "border-radius:3px",
        `left:${r.left}px`,
        `top:${r.top}px`,
        `width:${r.width}px`,
        `height:${Math.max(r.height, 12)}px`,
        "background:rgba(37, 99, 235, 0.11)",
        "border-bottom:2.5px solid rgba(37, 99, 235, 0.60)"
      ].join(";");
      layer.appendChild(div);
    }

    if (shouldScroll) {
      this.scrollSentenceRectsToUpperMiddle(sentenceObj.pageEl, rects, forceScroll, false);
    }
  }

  drawColoredChunkOverlays(sentenceObj, enChunks) {
    this.clearPDFOverlays();
    if (!this.pageIndex || !enChunks.length) return;

    const layer = this.ensureOverlayLayer(sentenceObj.pageEl);
    const pDoc = sentenceObj.pageEl.ownerDocument;
    const sentenceText = sentenceObj.text;

    let cursor = 0;
    const allRects = [];

    for (const chunk of enChunks) {
      const pal = paletteForID(chunk.id);
      const found =
        findChunkRangeInSentence(sentenceText, chunk.text, cursor) ||
        findChunkRangeInSentence(sentenceText, chunk.text, 0);
      if (!found) continue;
      if (found.end > cursor) cursor = found.end;

      const absStart = sentenceObj.start + found.start;
      const absEnd = sentenceObj.start + found.end;
      const rects = this.getRectsForRange(sentenceObj.pageEl, absStart, absEnd, !!sentenceObj.isRaw);

      const els = [];
      for (let i = 0; i < rects.length; i++) {
        const r = rects[i];
        allRects.push(r);
        const div = pDoc.createElement("div");
        div.style.cssText = [
          "position:absolute",
          "pointer-events:none",
          "box-sizing:border-box",
          "border-radius:3px",
          "transition:background 0.12s ease, border-bottom-width 0.12s ease",
          `left:${r.left}px`,
          `top:${r.top}px`,
          `width:${r.width}px`,
          `height:${Math.max(r.height, 12)}px`,
          `background:${pal.bg}`,
          `border-bottom:2.5px solid ${pal.color}`
        ].join(";");
        layer.appendChild(div);
        els.push(div);
      }
      this.chunkOverlayMap.set(chunk.id, els);
    }

    if (allRects.length > 0) {
      this.activeSentenceRects = allRects;
    }
    this.appendActiveGutterBar(layer, pDoc, allRects);
  }

  highlightChunkOnPDF(chunkId, active) {
    const els = this.chunkOverlayMap.get(chunkId) || [];
    const pal = paletteForID(chunkId);
    for (const el of els) {
      el.style.background = active ? pal.activeBg : pal.bg;
      el.style.borderBottomWidth = active ? "3.5px" : "2.5px";
    }
  }

  getRectsForRange(pageEl, startIdx, endIdx, useRawMap = false) {
    if (!this.pageIndex || startIdx >= endIdx) return [];
    const map = useRawMap && this.pageIndex.rawCharMap ? this.pageIndex.rawCharMap : this.pageIndex.charMap;
    if (!map || !map.length) return [];
    const clampedStart = Math.max(0, Math.min(startIdx, map.length - 1));
    const clampedEnd = Math.max(clampedStart, Math.min(endIdx - 1, map.length - 1));
    const sPos = map[clampedStart];
    const ePos = map[clampedEnd];
    if (!sPos || !ePos) return [];

    const pageRect = pageEl.getBoundingClientRect();
    const scaleX = pageEl.offsetWidth > 0 ? pageRect.width / pageEl.offsetWidth : 1;
    const scaleY = pageEl.offsetHeight > 0 ? pageRect.height / pageEl.offsetHeight : 1;

    const rangeRects = [];
    try {
      const range = pageEl.ownerDocument.createRange();
      const startOff = Math.max(0, Math.min(sPos.offset, sPos.node.nodeValue.length));
      const endOff = Math.max(0, Math.min(ePos.offset + 1, ePos.node.nodeValue.length));
      range.setStart(sPos.node, startOff);
      range.setEnd(ePos.node, endOff);

      const rectList = range.getClientRects();
      if (rectList && rectList.length > 0) {
        for (let i = 0; i < rectList.length; i++) {
          const r = rectList[i];
          if (r && r.width > 1 && r.height > 2) {
            rangeRects.push({
              left: (r.left - pageRect.left) / scaleX,
              top: (r.top - pageRect.top) / scaleY,
              width: r.width / scaleX,
              height: r.height / scaleY
            });
          }
        }
      }
    } catch (_) {}

    if (rangeRects.length > 0) {
      return this.mergeAdjacentLineRects(rangeRects);
    }

    const spanGroups = [];
    let currentGroup = null;
    for (let i = clampedStart; i <= clampedEnd; i++) {
      const entry = map[i];
      if (!entry || !entry.span) continue;
      if (!currentGroup || currentGroup.span !== entry.span) {
        currentGroup = { span: entry.span, minOff: entry.offset, maxOff: entry.offset, len: entry.len };
        spanGroups.push(currentGroup);
      } else {
        if (entry.offset < currentGroup.minOff) currentGroup.minOff = entry.offset;
        if (entry.offset > currentGroup.maxOff) currentGroup.maxOff = entry.offset;
      }
    }

    const fallbackRects = [];
    for (const g of spanGroups) {
      const r = g.span.getBoundingClientRect();
      if (!r || r.width <= 1 || r.height <= 2) continue;
      const startFrac = Math.max(0, Math.min(1, g.minOff / Math.max(1, g.len)));
      const endFrac = Math.max(startFrac + 0.05, Math.min(1, (g.maxOff + 1) / Math.max(1, g.len)));
      const left = (r.left + r.width * startFrac - pageRect.left) / scaleX;
      const width = (r.width * (endFrac - startFrac)) / scaleX;
      fallbackRects.push({
        left,
        top: (r.top - pageRect.top) / scaleY,
        width: Math.max(width, 4),
        height: r.height / scaleY
      });
    }

    return this.mergeAdjacentLineRects(fallbackRects);
  }

  mergeAdjacentLineRects(rects) {
    if (rects.length <= 1) return rects;
    const merged = [Object.assign({}, rects[0])];
    for (let i = 1; i < rects.length; i++) {
      const cur = rects[i];
      const last = merged[merged.length - 1];
      const sameLine = Math.abs(cur.top - last.top) < Math.max(last.height, cur.height) * 0.55;
      const closeX = cur.left <= last.left + last.width + 8 && cur.left >= last.left - 4;
      if (sameLine && closeX) {
        const right = Math.max(last.left + last.width, cur.left + cur.width);
        const bottom = Math.max(last.top + last.height, cur.top + cur.height);
        last.left = Math.min(last.left, cur.left);
        last.top = Math.min(last.top, cur.top);
        last.width = right - last.left;
        last.height = bottom - last.top;
      } else {
        merged.push(Object.assign({}, cur));
      }
    }
    return merged;
  }

  // MARK: - Math-Aware + Kinsoku-Safe Translation Content Builder

  buildLoadingIndicator(doc, variant = "translation") {
    const wrap = doc.createElement("div");
    wrap.className = "lector-skeleton-wrap";

    const statusRow = doc.createElement("div");
    statusRow.className = "lector-loading-row";

    if (variant === "ask") {
      const dots = doc.createElement("div");
      dots.className = "lector-dots-row";
      for (let i = 0; i < 3; i++) {
        const d = doc.createElement("span");
        d.className = "lector-dot";
        dots.appendChild(d);
      }
      const label = doc.createElement("span");
      label.className = "lector-shimmer-text";
      label.textContent = "正在生成解答";
      setTimeout(() => {
        if (label.isConnected) label.textContent = "正在整理讲解与注释";
      }, 4000);

      statusRow.append(dots, label);

      const b1 = doc.createElement("div");
      b1.className = "lector-skeleton-bar";
      b1.style.width = "88%";
      const b2 = doc.createElement("div");
      b2.className = "lector-skeleton-bar";
      b2.style.width = "62%";
      wrap.append(statusRow, b1, b2);
      return wrap;
    }

    const dot = doc.createElement("span");
    dot.className = "lector-loading-dot";
    const label = doc.createElement("span");
    label.className = "lector-shimmer-text";
    label.textContent = variant === "glossary" ? "正在提取术语表" : "正在翻译";
    statusRow.append(dot, label);

    const bar1 = doc.createElement("div");
    bar1.className = "lector-skeleton-bar";
    bar1.style.cssText = "width:236px;max-width:92%;";

    const bar2 = doc.createElement("div");
    bar2.className = "lector-skeleton-bar";
    bar2.style.cssText = "width:152px;max-width:60%;";

    wrap.append(statusRow, bar1, bar2);
    return wrap;
  }

  buildButtonSpinner(doc) {
    const sp = doc.createElement("span");
    sp.className = "lector-spinner";
    return sp;
  }

  buildTranslationContentNodes(doc) {
    const frag = doc.createDocumentFragment();

    if (this.isLoadingCurrent) {
      frag.appendChild(this.buildLoadingIndicator(doc, "translation"));
      return frag;
    }

    if (this.currentErrorObj || this.currentErrorMsg) {
      const info = formatLectorErrorSummary(this.currentErrorObj || this.currentErrorMsg);
      const wrap = doc.createElement("div");
      wrap.style.cssText = "display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:2px 0;font-size:12.5px;";

      const left = doc.createElement("div");
      left.style.cssText = "display:inline-flex;align-items:center;gap:7px;min-width:0;opacity:0.88;";
      if (!info.isUnconfigured) {
        const dot = doc.createElement("span");
        dot.style.cssText = "width:6px;height:6px;border-radius:999px;background:#EF4444;flex-shrink:0;";
        left.appendChild(dot);
      }
      const msg = doc.createElement("span");
      msg.style.cssText = "overflow:hidden;text-overflow:ellipsis;";
      msg.textContent = info.isUnconfigured ? "尚未配置翻译模型" : info.title;
      left.appendChild(msg);

      const actions = doc.createElement("div");
      actions.style.cssText = "display:inline-flex;align-items:center;gap:4px;flex-shrink:0;";

      const makeQuietBtn = (text, isAccent = false) => {
        const b = doc.createElement("button");
        b.style.cssText = `display:inline-flex;align-items:center;gap:3px;height:24px;padding:0 8px;border-radius:6px;border:none;background:transparent;color:${isAccent ? "#3B82F6" : "inherit"};font-size:12px;font-weight:500;cursor:pointer;pointer-events:auto;`;
        b.onmouseenter = () => { b.style.background = "rgba(128,128,128,0.14)"; };
        b.onmouseleave = () => { b.style.background = "transparent"; };
        b.textContent = text;
        return b;
      };

      if (info.isUnconfigured) {
        const goBtn = makeQuietBtn("配置供应商", true);
        goBtn.onclick = (ev) => {
          ev.stopPropagation();
          this.openAskPanel("providers");
        };
        actions.appendChild(goBtn);
      } else {
        if (info.isAuth) {
          const cfgBtn = makeQuietBtn("去配置", true);
          cfgBtn.onclick = (ev) => {
            ev.stopPropagation();
            this.openAskPanel("providers");
            if (info.providerId) this.openProviderModal(info.providerId);
          };
          actions.appendChild(cfgBtn);
        } else {
          const retryBtn = makeQuietBtn("重试", false);
          retryBtn.onclick = (ev) => {
            ev.stopPropagation();
            this.retranslateCurrent();
          };
          actions.appendChild(retryBtn);
        }

        const swBtn = makeQuietBtn("换模型 ▾", false);
        swBtn.onclick = (ev) => {
          ev.stopPropagation();
          const cfg = loadBackendConfig();
          const transKey = resolveEffectiveSceneModelKey(cfg, "translation");
          this.openLectorPopover(
            {
              id: "tc-sw",
              kind: "model",
              align: "right",
              placement: "top",
              current: transKey,
              withEffort: true,
              effortValue: resolveEffectiveSceneEffort(cfg, "translation"),
              onEffort: (val) => {
                const c = loadBackendConfig();
                c.defaults.translationEffort = val;
                saveBackendConfig(c);
                if (this.askPanelEl && this.sidebarMode === "models") this.renderAskPanelContent(false);
              },
              onSelect: (val) => {
                const c = loadBackendConfig();
                c.defaults.translationModel = val;
                saveBackendConfig(c);
                this.syncCatalogFromConfig(c);
                if (this.askPanelEl && this.sidebarMode === "models") this.renderAskPanelContent(false);
                this.retranslateCurrent();
              }
            },
            ev.currentTarget
          );
        };
        actions.appendChild(swBtn);
      }

      wrap.append(left, actions);
      frag.appendChild(wrap);
      return frag;
    }

    const enById = new Map();
    for (const c of this.activeEnChunks) enById.set(c.id, c.text);

    const flow = doc.createElement("div");
    flow.style.cssText = "font-size:14.5px;line-height:2.0;line-break:strict;word-break:normal;overflow-wrap:break-word;";

    this.activeZhOrder.forEach((zhItem, idx) => {
      const pal = paletteForID(zhItem.id);
      const enText = enById.get(zhItem.id) || "";
      const span = doc.createElement("span");
      span.style.cssText = [
        "display:inline",
        "padding:1px 4px",
        "margin:0 1px",
        "border-radius:4px",
        "box-decoration-break:clone",
        "-webkit-box-decoration-break:clone",
        "transition:background 0.12s ease",
        `background:${pal.bg}`,
        `border-bottom:2.5px solid ${pal.color}`
      ].join(";");
      if (enText) span.title = enText;

      appendRichMathChinese(doc, span, zhItem.text || "", idx === 0);

      span.onmouseenter = () => {
        span.style.background = pal.activeBg;
        this.highlightChunkOnPDF(zhItem.id, true);
      };
      span.onmouseleave = () => {
        span.style.background = pal.bg;
        this.highlightChunkOnPDF(zhItem.id, false);
      };
      flow.appendChild(span);
    });
    frag.appendChild(flow);

    if (this.activePronounNote) {
      const note = doc.createElement("div");
      note.style.cssText = "color:#6B7280;font-size:11.5px;margin-top:4px;line-break:strict;";
      appendRichMathChinese(doc, note, `↪ ${this.activePronounNote}`, true);
      frag.appendChild(note);
    }

    return frag;
  }

  injectPDFInlineStyles(pDoc) {
    if (!pDoc || !pDoc.head || pDoc.getElementById("lector-pdf-inline-styles")) return;
    const style = pDoc.createElement("style");
    style.id = "lector-pdf-inline-styles";
    style.textContent = `
      @keyframes lector-shimmer {
        0% { background-position: 200% 0; }
        100% { background-position: -200% 0; }
      }
      @keyframes lector-dot-pulse {
        0%, 80%, 100% { opacity: 0.25; transform: scale(0.78); }
        40% { opacity: 1; transform: scale(1); }
      }
      .lector-inline-bubble .lector-skeleton-wrap {
        display: flex;
        flex-direction: column;
        gap: 7px;
        padding: 3px 2px;
      }
      .lector-inline-bubble .lector-loading-row {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        font-size: 11.5px;
        line-height: 1.3;
      }
      .lector-inline-bubble .lector-loading-dot {
        width: 6px;
        height: 6px;
        border-radius: 50%;
        background: #2563EB;
        flex-shrink: 0;
        animation: lector-dot-pulse 1.25s ease-in-out infinite;
      }
      .lector-inline-bubble.lector-dark .lector-loading-dot {
        background: #60A5FA;
      }
      .lector-inline-bubble .lector-shimmer-text {
        font-weight: 500;
        background: linear-gradient(90deg, #6B7280 20%, #111827 50%, #6B7280 80%);
        background-size: 200% 100%;
        -webkit-background-clip: text;
        background-clip: text;
        color: transparent;
        animation: lector-shimmer 1.6s ease-in-out infinite;
      }
      .lector-inline-bubble.lector-dark .lector-shimmer-text {
        background: linear-gradient(90deg, #9CA3AF 20%, #F9FAFB 50%, #9CA3AF 80%);
        background-size: 200% 100%;
        -webkit-background-clip: text;
        background-clip: text;
        color: transparent;
      }
      .lector-inline-bubble .lector-skeleton-bar {
        height: 10px;
        border-radius: 6px;
        background: linear-gradient(90deg, rgba(148, 163, 184, 0.16) 25%, rgba(148, 163, 184, 0.34) 50%, rgba(148, 163, 184, 0.16) 75%);
        background-size: 200% 100%;
        animation: lector-shimmer 1.35s ease-in-out infinite;
      }
      .lector-inline-bubble.lector-dark .lector-skeleton-bar {
        background: linear-gradient(90deg, rgba(255, 255, 255, 0.08) 25%, rgba(255, 255, 255, 0.19) 50%, rgba(255, 255, 255, 0.08) 75%);
        background-size: 200% 100%;
      }
      .lector-inline-bubble .lector-hover-toolbar {
        position: absolute;
        right: 6px;
        top: -31px;
        padding-bottom: 6px;
        display: flex;
        align-items: center;
        opacity: 0;
        pointer-events: none;
        transform: translateY(3px);
        transition: opacity 0.14s ease, transform 0.14s ease;
        z-index: 1010;
      }
      .lector-inline-bubble .lector-hover-toolbar.lector-toolbar-below {
        top: auto;
        bottom: -31px;
        padding-bottom: 0;
        padding-top: 6px;
        transform: translateY(-3px);
      }
      .lector-inline-bubble:hover .lector-hover-toolbar {
        opacity: 1;
        pointer-events: auto;
        transform: translateY(0);
      }
      .lector-hover-toolbar-inner {
        display: inline-flex;
        align-items: center;
        gap: 3px;
        padding: 3px 5px;
        border-radius: 8px;
        background: rgba(255, 255, 255, 0.97);
        color: #111827;
        border: 1px solid rgba(17, 24, 39, 0.14);
        box-shadow: 0 4px 14px rgba(15, 23, 42, 0.15);
        backdrop-filter: blur(10px);
      }
      .lector-inline-bubble.lector-dark .lector-hover-toolbar-inner {
        background: rgba(34, 37, 45, 0.97);
        color: #F3F4F6;
        border-color: rgba(255, 255, 255, 0.16);
        box-shadow: 0 4px 16px rgba(0, 0, 0, 0.45);
      }
      .lector-ht-btn {
        border: none;
        background: transparent;
        color: inherit;
        padding: 2px 7px;
        border-radius: 5px;
        font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "PingFang SC", sans-serif;
        font-size: 11.5px;
        font-weight: 500;
        line-height: 1.4;
        cursor: pointer;
        white-space: nowrap;
        transition: background 0.12s ease, color 0.12s ease;
      }
      .lector-ht-btn:hover {
        background: rgba(37, 99, 235, 0.14);
        color: #2563EB;
      }
      .lector-ht-btn-primary {
        background: rgba(37, 99, 235, 0.11);
        color: #2563EB;
      }
      .lector-inline-bubble.lector-dark .lector-ht-btn-primary {
        background: rgba(59, 130, 246, 0.22);
        color: #93C5FD;
      }
      .lector-inline-bubble.lector-dark .lector-ht-btn:hover {
        background: rgba(59, 130, 246, 0.32);
        color: #BFDBFE;
      }
    `;
    pDoc.head.appendChild(style);
  }

  getJoinedCurrentTranslation() {
    if (!this.activeZhOrder || !this.activeZhOrder.length) return "";
    return this.activeZhOrder.map((z) => z.text || "").join("");
  }

  copyCurrentTranslation(btnEl) {
    const text = this.getJoinedCurrentTranslation();
    if (!text) return;
    try {
      const clipboardHelper = Components.classes["@mozilla.org/widget/clipboardhelper;1"].getService(
        Components.interfaces.nsIClipboardHelper
      );
      clipboardHelper.copyString(text);
    } catch (_) {
      try {
        this.reader?._iframeWindow?.navigator?.clipboard?.writeText?.(text);
      } catch (__) {}
    }
    if (btnEl) {
      const prev = btnEl.textContent;
      btnEl.textContent = "已复制";
      setTimeout(() => {
        if (btnEl.isConnected) btnEl.textContent = prev;
      }, 1100);
    }
  }

  buildHoverToolbarElement(doc, isSubtitle, placeBelow = false) {
    const wrap = doc.createElement("div");
    wrap.className = isSubtitle
      ? "lector-sub-toolbar"
      : `lector-hover-toolbar${placeBelow ? " lector-toolbar-below" : ""}`;

    const inner = doc.createElement("div");
    inner.className = isSubtitle ? "lector-sub-toolbar-inner" : "lector-hover-toolbar-inner";

    const btnBase = isSubtitle
      ? "h-[24px] px-2 rounded-[6px] border-0 bg-transparent text-lector-secondary hover:bg-lector-hover hover:text-lector-text text-[11.5px] cursor-pointer transition-colors"
      : "lector-ht-btn";
    const btnPrimary = isSubtitle
      ? "h-[24px] px-2 rounded-[6px] border-0 bg-lector-accent-soft text-lector-accent text-[11.5px] font-medium cursor-pointer"
      : "lector-ht-btn lector-ht-btn-primary";

    const askBtn = doc.createElement("button");
    askBtn.className = btnPrimary;
    askBtn.textContent = "询问";
    askBtn.title = "针对这句话提问，并可一键生成精简 Zotero 注释";
    askBtn.onclick = (ev) => {
      ev.stopPropagation();
      this.openAskPanel();
    };

    const retransBtn = doc.createElement("button");
    retransBtn.className = btnBase;
    retransBtn.textContent = "重译";
    retransBtn.title = "重新翻译当前句";
    retransBtn.onclick = (ev) => {
      ev.stopPropagation();
      this.retranslateCurrent();
    };

    const fixBtn = doc.createElement("button");
    fixBtn.className = btnBase;
    fixBtn.textContent = "重选范围";
    fixBtn.title = "断句有误时，在 PDF 上重新拖选正确的句子范围";
    fixBtn.onclick = (ev) => {
      ev.stopPropagation();
      this.enterFixSelectionMode();
    };

    const copyBtn = doc.createElement("button");
    copyBtn.className = btnBase;
    copyBtn.textContent = "复制";
    copyBtn.title = "复制译文";
    copyBtn.onclick = (ev) => {
      ev.stopPropagation();
      this.copyCurrentTranslation(copyBtn);
    };

    const fbBtn = doc.createElement("button");
    fbBtn.className = btnBase;
    fbBtn.textContent = "反馈";
    fbBtn.title = "反馈译文、公式或分句问题";
    fbBtn.onclick = (ev) => {
      ev.stopPropagation();
      this.openFeedbackModal("sentence_toolbar");
    };

    inner.append(askBtn, retransBtn, fixBtn, copyBtn, fbBtn);
    wrap.appendChild(inner);
    return wrap;
  }

  renderInlineBubbleOnPDF() {
    this.clearInlineBubble();
    const sent = this.activeSentenceObj;
    const rects = this.activeSentenceRects;
    if (!sent || !sent.pageEl?.isConnected || !rects || !rects.length) return;

    const pageEl = sent.pageEl;
    const pDoc = pageEl.ownerDocument;
    this.injectPDFInlineStyles(pDoc);

    const pageW = pageEl.offsetWidth || pageEl.getBoundingClientRect().width || 800;
    const pageH = pageEl.offsetHeight || pageEl.getBoundingClientRect().height || 1050;

    let minLeft = Infinity;
    let maxRight = -Infinity;
    let minTop = Infinity;
    let maxBottom = -Infinity;
    for (let i = 0; i < rects.length; i++) {
      const r = rects[i];
      if (r.left < minLeft) minLeft = r.left;
      if (r.left + r.width > maxRight) maxRight = r.left + r.width;
      if (r.top < minTop) minTop = r.top;
      if (r.top + r.height > maxBottom) maxBottom = r.top + r.height;
    }

    // Adapt width naturally to the prose column width so Chinese wraps cleanly without awkward short breaks
    const colWidth = Math.max(300, maxRight - minLeft);
    const bubbleWidth = Math.min(Math.max(colWidth, 340), pageW - 28);
    const clampedLeft = Math.max(14, Math.min(minLeft, pageW - bubbleWidth - 14));

    const placeAbove = maxBottom > pageH * 0.76 && minTop > 120;
    const isDark = this.reader?._iframeWindow?.matchMedia?.("(prefers-color-scheme: dark)")?.matches;

    const bubble = pDoc.createElement("div");
    bubble.className = `lector-inline-bubble${isDark ? " lector-dark" : ""}`;
    bubble.style.cssText = [
      "position:absolute",
      `left:${clampedLeft}px`,
      placeAbove ? `bottom:${Math.max(8, pageH - minTop + 7)}px` : `top:${maxBottom + 7}px`,
      `max-width:${bubbleWidth}px`,
      "min-width:240px",
      "width:fit-content",
      "box-sizing:border-box",
      "padding:8px 12px",
      "border-radius:10px",
      "z-index:1005",
      "pointer-events:auto",
      "overflow:visible",
      "font-family:-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'PingFang SC', sans-serif",
      isDark
        ? "background:rgba(28, 30, 36, 0.96);color:#F3F4F6;border:1px solid rgba(255,255,255,0.16);box-shadow:0 8px 24px rgba(0,0,0,0.42);"
        : "background:rgba(255, 255, 255, 0.96);color:#111827;border:1px solid rgba(37,99,235,0.22);box-shadow:0 8px 24px rgba(15,23,42,0.14);",
      "backdrop-filter:blur(10px)"
    ].join(";");

    bubble.appendChild(this.buildTranslationContentNodes(pDoc));
    if (this.activeSentenceText && !this.isLoadingCurrent) {
      const toolbarBelow = !placeAbove && maxBottom < 38;
      bubble.appendChild(this.buildHoverToolbarElement(pDoc, false, toolbarBelow));
    }
    pageEl.appendChild(bubble);
    this.inlineBubbleEl = bubble;
  }

  // MARK: - Sentence Jump Menu

  closeJumpMenu() {
    if (this.jumpMenuEl) {
      this.jumpMenuEl.remove();
      this.jumpMenuEl = null;
    }
  }

  toggleJumpMenu() {
    if (this.jumpMenuEl) {
      this.closeJumpMenu();
      return;
    }
    const rDoc = this.readerDoc;
    if (!rDoc) return;

    const visiblePage = this.getMostVisiblePageElement();
    const targetIdx = (visiblePage && this.getOrBuildPageIndex(visiblePage)) || this.pageIndex;
    if (!targetIdx || !targetIdx.sentences.length) return;

    this.renderJumpMenu(targetIdx);
  }

  renderJumpMenu(idxObj) {
    this.closeJumpMenu();
    const rDoc = this.readerDoc;
    if (!rDoc) return;

    const menu = rDoc.createElement("div");
    menu.id = "lector-jump-menu";
    menu.className = "lector-scope";
    menu.style.bottom = this.displayMode === "subtitle" ? "168px" : "70px";

    const header = rDoc.createElement("div");
    header.className = "h-[36px] shrink-0 px-3 border-b border-lector-hairline flex items-center justify-between gap-2 text-[12px] select-none";
    header.innerHTML = `
      <div class="inline-flex items-center gap-1">
        <button id="ljm-prev" class="${LECTOR_CLS.btnGhost} h-[24px] px-1.5 text-[11.5px]">${LECTOR_SVG.prev}<span>上页</span></button>
        <span class="font-medium text-lector-text px-1">第 ${idxObj.pageNumber} 页 <span class="text-lector-muted font-normal">(${idxObj.sentences.length} 句)</span></span>
        <button id="ljm-next" class="${LECTOR_CLS.btnGhost} h-[24px] px-1.5 text-[11.5px]"><span>下页</span>${LECTOR_SVG.next}</button>
      </div>
      <button id="ljm-close" class="${LECTOR_CLS.btnIcon}" title="关闭">${LECTOR_SVG.close}</button>
    `;
    header.querySelector("#ljm-prev").onclick = () => this.jumpMenuSwitchPage(idxObj.pageNumber - 1);
    header.querySelector("#ljm-next").onclick = () => this.jumpMenuSwitchPage(idxObj.pageNumber + 1);
    header.querySelector("#ljm-close").onclick = () => this.closeJumpMenu();
    menu.appendChild(header);

    const list = rDoc.createElement("div");
    list.className = "p-1.5 overflow-y-auto space-y-0.5";

    idxObj.sentences.forEach((sent, sIdx) => {
      const isCurrent = this.pageIndex && this.pageIndex.pageNumber === idxObj.pageNumber && this.currentSentenceIdx === sIdx;
      const row = rDoc.createElement("button");
      row.className = `w-full px-2.5 py-2 rounded-[7px] border-0 flex items-baseline gap-2 text-left text-[12px] cursor-pointer transition-colors ${isCurrent ? "bg-lector-accent-soft text-lector-text font-medium" : "bg-transparent text-lector-secondary hover:bg-lector-hover hover:text-lector-text"}`;

      const num = rDoc.createElement("span");
      num.className = "font-mono-code text-[11px] text-lector-muted shrink-0";
      num.textContent = `${sIdx + 1}.`;

      const preview = rDoc.createElement("span");
      preview.className = "truncate font-serif-paper";
      preview.textContent = sent.text.length > 105 ? sent.text.slice(0, 105) + "…" : sent.text;

      row.append(num, preview);
      row.onclick = () => {
        this.closeJumpMenu();
        this.pageIndex = idxObj;
        this.activateSentence(sIdx, true);
      };
      list.appendChild(row);
    });

    menu.appendChild(list);
    rDoc.body.appendChild(menu);
    this.jumpMenuEl = menu;
  }

  jumpMenuSwitchPage(targetPageNum) {
    if (targetPageNum < 1) return;
    const pDoc = this.primaryDoc;
    if (!pDoc) return;
    const pageEl = pDoc.querySelector(`.page[data-page-number="${targetPageNum}"]`);
    if (!pageEl) return;
    const scrollEl = this.findScrollContainer(pageEl);
    if (scrollEl) {
      this.animateScrollTop(scrollEl, this.getPageTopInContainer(pageEl, scrollEl) - 20, true);
    }

    const tryOpen = (attempt = 0) => {
      const idxObj = this.getOrBuildPageIndex(pageEl);
      if (idxObj && idxObj.sentences.length) {
        this.renderJumpMenu(idxObj);
      } else if (attempt < 8) {
        setTimeout(() => tryOpen(attempt + 1), 120);
      }
    };
    tryOpen(0);
  }

  // MARK: - Floating Reading Navigation Dock (Option B: Stacked Return Pill + Top Full-Paper Progress Line)

  mountFloatingCard() {
    const rDoc = this.readerDoc;
    if (!rDoc) return;
    if (this.cardEl) this.cardEl.remove();

    const card = rDoc.createElement("div");
    card.id = "lector-floating-card";
    card.className = "lector-scope";
    rDoc.body.appendChild(card);
    this.cardEl = card;
    this.renderCardShell();
  }

  setDisplayMode(mode) {
    const clean = mode === "subtitle" ? "subtitle" : "inline";
    if (clean === this.displayMode) return;
    this.saveDisplayMode(clean);
    this.closeJumpMenu();
    this.renderCardShell();
    this.renderTranslationOutput();
  }

  toggleDisplayMode() {
    this.setDisplayMode(this.displayMode === "subtitle" ? "inline" : "subtitle");
  }

  updatePositionDisplay() {
    const posBtn = this.cardEl?.querySelector("#lector-step-counter");
    const progressFill = this.cardEl?.querySelector("#lector-progress-fill");
    const progressTrack = this.cardEl?.querySelector("#lector-progress-track");
    if (!posBtn) return;

    if (this.pageIndex && this.currentSentenceIdx >= 0) {
      const curPage = this.pageIndex.pageNumber || 1;
      const realTotalPages = Math.max(this.getTotalPdfPages(), curPage);
      const sentTotal = this.pageIndex.sentences.length;
      const sentNum = this.currentSentenceIdx + 1;
      const pageTotalHtml = realTotalPages > 0 ? `<span class="text-lector-muted">/${realTotalPages}</span>` : "";

      posBtn.innerHTML =
        `<span class="font-mono-code">第 ${curPage}${pageTotalHtml} 页</span>` +
        `<span class="text-lector-muted">·</span>` +
        `<span class="font-mono-code">第 <span class="text-lector-accent font-semibold">${sentNum}</span><span class="text-lector-muted">/${sentTotal}</span> 句</span>` +
        `<span class="text-lector-muted">${LECTOR_SVG.chevron}</span>`;

      if (progressFill && realTotalPages > 0) {
        const pageFrac = sentTotal > 0 ? Math.min(1, sentNum / sentTotal) : 0;
        const wholePct = Math.max(1, Math.min(100, Math.round((((curPage - 1) + pageFrac) / realTotalPages) * 1000) / 10));
        progressFill.style.width = `${wholePct}%`;
        if (progressTrack) progressTrack.title = `全文阅读进度 ${Math.round(wholePct)}%`;
      }
    } else {
      posBtn.innerHTML = `<span class="text-lector-secondary">本页句子</span><span class="text-lector-muted">${LECTOR_SVG.chevron}</span>`;
      if (progressFill) progressFill.style.width = "0%";
    }
    this.updateReturnPillUI();
  }

  renderCardShell() {
    if (!this.cardEl) return;
    const rDoc = this.readerDoc;
    const isInline = this.displayMode === "inline";
    this.cardEl.className = isInline ? "lector-scope lector-compact-bar" : "lector-scope";
    this.cardEl.innerHTML = "";

    // 1. Independent Floating Return Pill (stacked cleanly 12–14px ABOVE the dock, only visible when scrolled away)
    const retPill = rDoc.createElement("button");
    retPill.id = "lector-return-pill";
    retPill.title = "回到当前伴读句子 (G)";
    retPill.innerHTML = `
      <span class="text-lector-accent inline-flex items-center">${LECTOR_SVG.arrowUp}</span>
      <span>回到当前句</span>
      <span data-ret-meta class="font-mono-code text-[11px] text-lector-muted"></span>
    `;
    retPill.onclick = () => this.locateActiveSentence();

    // 2. Main Dock Shell (Top 2px Full-Paper Progress Line + Centered Nav Row + Optional Subtitle Body)
    const shell = rDoc.createElement("div");
    shell.id = "lector-dock-shell";

    const track = rDoc.createElement("div");
    track.id = "lector-progress-track";
    track.className = "w-full h-[2px] bg-lector-hairline overflow-hidden shrink-0";
    const fill = rDoc.createElement("div");
    fill.id = "lector-progress-fill";
    fill.className = "h-full bg-lector-accent transition-[width] duration-200";
    fill.style.width = "0%";
    track.appendChild(fill);

    const navRow = rDoc.createElement("div");
    navRow.className = `flex items-center justify-center gap-1 h-[36px] px-2 select-none ${isInline ? "" : "border-b border-lector-hairline"}`;

    const prevBtn = rDoc.createElement("button");
    prevBtn.className = "inline-flex items-center gap-1 h-[26px] px-2 rounded-[7px] border-0 bg-transparent text-[12px] text-lector-secondary hover:bg-lector-hover hover:text-lector-text cursor-pointer transition-colors whitespace-nowrap";
    prevBtn.title = "上一句 (← / K)";
    prevBtn.innerHTML = `${LECTOR_SVG.prev}<span>上一句</span>`;
    prevBtn.onclick = () => this.stepSentence(-1);

    const posBtn = rDoc.createElement("button");
    posBtn.id = "lector-step-counter";
    posBtn.className = "inline-flex items-center gap-1.5 h-[26px] px-2.5 rounded-[7px] border-0 bg-lector-hover hover:bg-lector-active text-[12px] text-lector-text cursor-pointer transition-colors whitespace-nowrap";
    posBtn.title = "点击展开本页句子目录";
    posBtn.onclick = () => this.toggleJumpMenu();

    const nextBtn = rDoc.createElement("button");
    nextBtn.className = "inline-flex items-center gap-1 h-[26px] px-2 rounded-[7px] border-0 bg-transparent text-[12px] text-lector-secondary hover:bg-lector-hover hover:text-lector-text cursor-pointer transition-colors whitespace-nowrap";
    nextBtn.title = "下一句 (→ / J)";
    nextBtn.innerHTML = `<span>下一句</span>${LECTOR_SVG.next}`;
    nextBtn.onclick = () => this.stepSentence(1);

    navRow.append(prevBtn, posBtn, nextBtn);

    const body = rDoc.createElement("div");
    body.className = "lector-body";
    body.id = "lector-card-body";
    if (isInline) {
      body.style.display = "none";
    }

    shell.append(track, navRow, body);
    this.cardEl.append(retPill, shell);
    this.updatePositionDisplay();
  }

  renderTranslationOutput() {
    this.updatePositionDisplay();
    const body = this.cardEl?.querySelector("#lector-card-body");

    if (this.displayMode === "inline") {
      if (body) body.style.display = "none";
      if (this.activeSentenceObj && this.activeSentenceRects.length > 0) {
        this.renderInlineBubbleOnPDF();
        return;
      }
      this.clearInlineBubble();
      if (body) {
        body.style.display = "block";
        body.innerHTML = "";
        body.appendChild(this.buildTranslationContentNodes(this.readerDoc));
        if (this.activeSentenceText && !this.isLoadingCurrent) {
          body.appendChild(this.buildHoverToolbarElement(this.readerDoc, true));
        }
      }
      return;
    }

    this.clearInlineBubble();
    if (!body) return;
    body.style.display = "block";
    body.innerHTML = "";
    if (!this.activeSentenceText && !this.isLoadingCurrent && !this.currentErrorMsg) return;
    body.appendChild(this.buildTranslationContentNodes(this.readerDoc));
    if (this.activeSentenceText && !this.isLoadingCurrent) {
      body.appendChild(this.buildHoverToolbarElement(this.readerDoc, true));
    }
  }

  // MARK: - Sentence Ask Panel & Quick Native Zotero PDF Annotation

  updateAskToggleButtonState() {
    const btn = this.cardEl?.querySelector("#lector-ask-toggle-btn");
    if (!btn) return;
    btn.className = this.askPanelEl ? "lector-btn lector-btn-active" : "lector-btn";
  }

  closeAskPanel() {
    this.clearAnchorPreviewOverlay();
    this.closeLectorPopover();
    this.closeLectorModal(true);
    const rDoc = this.readerDoc;
    const wasOpen = !!this.askPanelEl;
    if (this.askPanelEl) {
      this.askPanelEl.remove();
      this.askPanelEl = null;
    }
    if (rDoc?.body) {
      rDoc.body.classList.remove("lector-ask-sidebar-open");
      const mRoot = rDoc.getElementById("lector-modal-root");
      if (mRoot) mRoot.remove();
      const pRoot = rDoc.getElementById("lector-portal-root");
      if (pRoot) pRoot.remove();
    }
    this.detachGlobalPopoverDismissListeners();
    this.updateAskToggleButtonState();
    if (wasOpen && this.enabled) {
      setTimeout(() => this.restoreOverlaysAfterZoomOrRender(), 180);
    }
  }

  openAskPanel(target = "current") {
    if (target === "last") {
      if (this.sidebarMode === "ask" && this.askTab === "current" && !this.activeSentenceText && !this.enabled) {
        this.askTab = "all";
      }
    } else if (target === "annotations" || target === "styles") {
      this.saveSidebarMode("annotations");
      if (target === "styles") this.annotationSubTab = "styles";
    } else if (target === "glossary") {
      this.saveSidebarMode("glossary");
    } else if (target === "settings" || target === "providers") {
      this.saveSidebarMode("providers");
    } else if (target === "models") {
      this.saveSidebarMode("models");
    } else if (target === "about") {
      this.saveSidebarMode("about");
    } else {
      this.saveSidebarMode("ask");
      this.askTab = target === "all" ? "all" : "current";
      if (this.askTab === "current" && !this.activeSentenceText) {
        this.askTab = "all";
      }
    }

    this.injectUIStyles();
    this.closeJumpMenu();
    this.closeDrawer();

    const rDoc = this.readerDoc;
    if (!rDoc) return;

    const width = this.loadAskSidebarWidth();
    rDoc.documentElement.style.setProperty("--lector-ask-width", `${width}px`);
    rDoc.body.classList.add("lector-ask-sidebar-open");

    const isNewlyOpened = !this.askPanelEl || !this.askPanelEl.isConnected;
    if (isNewlyOpened) {
      const panel = rDoc.createElement("div");
      panel.id = "lector-ask-panel";
      panel.className = "lector-scope";
      rDoc.body.appendChild(panel);
      this.askPanelEl = panel;
    }

    this.attachGlobalPopoverDismissListeners();
    this.updateAskToggleButtonState();
    this.loadPaperQAHistory();
    this.loadPaperAnnotationIndex(this.sidebarMode === "annotations");
    this.loadAvailableModels();
    if (this.sidebarMode === "glossary") {
      this.ensureGlossaryLoaded(false);
    }
    this.renderAskPanelContent(this.sidebarMode === "ask" && this.askTab === "current");
    if (isNewlyOpened) {
      setTimeout(() => this.restoreOverlaysAfterZoomOrRender(), 180);
    }
  }

  attachGlobalPopoverDismissListeners() {
    const rDoc = this.readerDoc;
    const rWin = this.reader?._iframeWindow || rDoc?.defaultView;
    if (!rDoc || this._boundDocClickClosePop) return;
    this._boundDocClickClosePop = () => {
      if (this.activePop) this.closeLectorPopover();
    };
    this._boundWinResizeClosePop = () => {
      if (this.activePop) this.closeLectorPopover();
    };
    rDoc.addEventListener("click", this._boundDocClickClosePop, false);
    rWin?.addEventListener?.("resize", this._boundWinResizeClosePop, false);
  }

  detachGlobalPopoverDismissListeners() {
    const rDoc = this.readerDoc;
    const rWin = this.reader?._iframeWindow || rDoc?.defaultView;
    if (this._boundDocClickClosePop && rDoc) {
      rDoc.removeEventListener("click", this._boundDocClickClosePop, false);
    }
    if (this._boundWinResizeClosePop && rWin) {
      rWin.removeEventListener("resize", this._boundWinResizeClosePop, false);
    }
    this._boundDocClickClosePop = null;
    this._boundWinResizeClosePop = null;
  }

  attachAskSidebarResizer(panel, rDoc) {
    const resizer = rDoc.createElement("div");
    resizer.className = "lector-ask-resizer";
    resizer.title = "拖动调整侧边栏宽度";

    resizer.onpointerdown = (ev) => {
      if (ev.button !== 0) return;
      ev.preventDefault();
      ev.stopPropagation();
      resizer.classList.add("resizing");
      const rWin = this.reader?._iframeWindow || rDoc.defaultView;
      let latestWidth = this.loadAskSidebarWidth();

      const onMove = (moveEv) => {
        const winW = rWin?.innerWidth || 1200;
        latestWidth = Math.max(336, Math.min(640, Math.round(winW - moveEv.clientX)));
        rDoc.documentElement.style.setProperty("--lector-ask-width", `${latestWidth}px`);
      };
      const onUp = () => {
        resizer.classList.remove("resizing");
        rWin?.removeEventListener?.("pointermove", onMove, true);
        rWin?.removeEventListener?.("pointerup", onUp, true);
        this.saveAskSidebarWidth(latestWidth);
        setTimeout(() => this.restoreOverlaysAfterZoomOrRender(), 120);
      };
      rWin?.addEventListener?.("pointermove", onMove, true);
      rWin?.addEventListener?.("pointerup", onUp, true);
    };

    panel.appendChild(resizer);
  }

  sanitizePlainAnnotationNote(rawNote) {
    let s = String(rawNote || "").trim();
    s = s.replace(/`\$([^$]+)\$`/g, "$1").replace(/\$([^$]+)\$/g, (_, inner) => {
      let expr = inner.trim();
      expr = expr.replace(/\\(?:left|right|bigl|bigr|Bigl|Bigr|big|Big)\b/g, "");
      expr = expr.replace(/\\([{}%&#_$])/g, "$1");
      expr = expr.replace(/\\mathcal\{([A-Z])\}/g, (__, ch) => MATHCAL_MAP[ch] || ch);
      expr = expr.replace(/\\mathbb\{([A-Z])\}/g, (__, ch) => MATHBB_MAP[ch] || ch);
      expr = expr.replace(/\\(?:mathrm|text|operatorname|mathbf|boldsymbol)\{([^}]+)\}/g, "$1");
      expr = expr.replace(/\\([a-zA-Z]+)/g, (m) => LATEX_SYMBOLS[m] || m.slice(1));
      expr = expr.replace(/[_^]\{([^}]+)\}/g, (m, g) => m[0] + g);
      return expr;
    });
    return s;
  }

  appendFormattedAnswerText(doc, container, rawText) {
    const cleaned = String(rawText || "").replace(/`(\$[^$]+\$)`/g, "$1");
    const paragraphs = cleaned.split(/\n{2,}/).filter((p) => p.trim());
    if (!paragraphs.length) return;

    for (const para of paragraphs) {
      const pEl = doc.createElement("p");
      const lines = para.split("\n");
      lines.forEach((line, lineIdx) => {
        if (lineIdx > 0) pEl.appendChild(doc.createElement("br"));
        const boldParts = line.split(/(\*\*[^*]+\*\*)/g);
        boldParts.forEach((seg, segIdx) => {
          if (!seg) return;
          if (seg.startsWith("**") && seg.endsWith("**") && seg.length > 4) {
            const strong = doc.createElement("strong");
            appendRichMathChinese(doc, strong, seg.slice(2, -2), segIdx === 0);
            pEl.appendChild(strong);
          } else {
            appendRichMathChinese(doc, pEl, seg, segIdx === 0);
          }
        });
      });
      container.appendChild(pEl);
    }
  }

  clearSentenceQAHistory(sentenceText) {
    if (!sentenceText) return;
    this.askHistoryMap.delete(sentenceText);
    if (this.pdfPath) {
      daemonRequest("/api/qa/history/clear", "POST", {
        pdfPath: this.pdfPath,
        sentenceText
      }).catch(() => {});
    }
    if (this.askPanelEl) {
      this.renderAskPanelContent(this.askTab === "current");
    }
  }

  // MARK: - Unified Component Factories (Trigger Formatters, Portal Popover & Animated Modals)

  isProviderReady(cfg, group, id) {
    if (group === "pro") {
      const cli = cfg.cliSources?.[id];
      const snap = getCLIDetectSnapshot(id);
      return !!(cli?.enabled && snap.found);
    }
    const p = getProviderById(cfg, id);
    return !!(p && p.enabled !== false && getProviderEnabledKeys(p).length > 0);
  }

  formatModelTriggerHtml(cfg, catalog, key, includeFollow = false, effortRaw = null) {
    const resolvedEffId = effortRaw
      ? (effortRaw === "follow_default" ? normalizeEffortValue(cfg?.defaults?.defaultEffort, false, "low") : normalizeEffortValue(effortRaw, false, "low"))
      : null;
    const effMeta = resolvedEffId ? THINKING_EFFORT_META[resolvedEffId] : null;
    const effHtml = effMeta
      ? `<span class="text-[11.5px] text-lector-muted shrink-0 ml-0.5">${escapeHtml(effMeta.label)}</span>`
      : "";

    if (includeFollow && (!key || key === "follow_default" || key === "follow_translation")) {
      const defKey = cfg?.defaults?.defaultModel || "";
      const base = catalog.find((x) => x.id === defKey) || catalog[0] || null;
      const defEff = normalizeEffortValue(cfg?.defaults?.defaultEffort, false, "low");
      const effOverridden = effortRaw && effortRaw !== "follow_default" && resolvedEffId !== defEff;
      return `<span class="inline-flex items-center gap-1.5 min-w-0 truncate">
        ${base ? getProviderLogoHtml(base.icon, 14) : ""}
        <span class="text-lector-secondary shrink-0">跟随默认</span>
        ${base ? `<span class="font-mono-code text-[11px] text-lector-muted truncate">(${escapeHtml(base.name)}${effOverridden ? "" : (effMeta ? ` · ${escapeHtml(effMeta.label)}` : "")})</span>` : ""}
        ${effOverridden ? effHtml : ""}
      </span>`;
    }

    const dups = getDuplicateModelNames(catalog);
    const m = catalog.find((x) => x.id === key) || catalog[0] || null;
    if (!m) {
      return `<span class="text-lector-muted truncate">未启用模型</span>`;
    }
    return `<span class="inline-flex items-center gap-1.5 min-w-0 overflow-hidden">
      ${getProviderLogoHtml(m.icon, 14)}
      <span class="font-mono-code text-[12px] truncate">${escapeHtml(m.name)}</span>
      ${dups.has(m.name) ? `<span class="text-[11px] text-lector-muted shrink-0">· ${escapeHtml(m.shortName)}</span>` : ""}
      ${effHtml}
    </span>`;
  }

  getAnchorRectInReaderDoc(anchorEl) {
    const rDoc = this.readerDoc;
    const raw = anchorEl.getBoundingClientRect();
    if (!rDoc || anchorEl.ownerDocument === rDoc) {
      return { left: raw.left, right: raw.right, top: raw.top, bottom: raw.bottom, width: raw.width, height: raw.height };
    }
    // Anchor lives inside the PDF primaryView iframe -> translate into readerDoc viewport coords
    try {
      const iframes = rDoc.querySelectorAll("iframe");
      for (let i = 0; i < iframes.length; i++) {
        if (iframes[i].contentDocument === anchorEl.ownerDocument) {
          const fr = iframes[i].getBoundingClientRect();
          return {
            left: fr.left + raw.left,
            right: fr.left + raw.right,
            top: fr.top + raw.top,
            bottom: fr.top + raw.bottom,
            width: raw.width,
            height: raw.height
          };
        }
      }
    } catch (_) {}
    return { left: raw.left, right: raw.right, top: raw.top, bottom: raw.bottom, width: raw.width, height: raw.height };
  }

  openLectorPopover(popCfg, anchorEl) {
    if (!anchorEl) return;
    this.injectUIStyles();
    this.attachGlobalPopoverDismissListeners();
    if (this.activePop && this.activePop.id === popCfg.id) {
      this.closeLectorPopover();
      return;
    }
    this.activePop = Object.assign({}, popCfg, { rect: this.getAnchorRectInReaderDoc(anchorEl) });
    this.popSearch = "";
    this.popProvider = "all";
    this.renderLectorPopover();
  }

  closeLectorPopover() {
    this.activePop = null;
    const rDoc = this.readerDoc;
    const portal = rDoc?.getElementById("lector-portal-root");
    if (portal) portal.innerHTML = "";
  }

  renderLectorPopover() {
    const rDoc = this.readerDoc;
    if (!rDoc || !rDoc.body) return;
    let portal = rDoc.getElementById("lector-portal-root");
    if (!portal) {
      portal = rDoc.createElement("div");
      portal.id = "lector-portal-root";
      portal.className = "lector-scope";
      rDoc.body.appendChild(portal);
    }

    const pop = this.activePop;
    if (!pop) {
      portal.innerHTML = "";
      return;
    }

    const rWin = this.reader?._iframeWindow || rDoc.defaultView;
    const winW = rWin?.innerWidth || 1200;
    const winH = rWin?.innerHeight || 800;
    const width = pop.kind === "model" ? 272 : (pop.kind === "strategy" ? 276 : 206);
    const r = pop.rect;
    let left = pop.align === "right" ? r.right - width : r.left;
    left = Math.max(8, Math.min(left, winW - width - 8));

    let placement = pop.placement || "bottom";
    if (placement === "bottom" && winH - r.bottom < 250 && r.top > 260) placement = "top";
    if (placement === "top" && r.top < 250 && winH - r.bottom > 260) placement = "bottom";

    const posStyle = placement === "top"
      ? `position:fixed;z-index:100040;left:${Math.round(left)}px;bottom:${Math.max(8, Math.round(winH - r.top + 6))}px;width:${width}px;`
      : `position:fixed;z-index:100040;left:${Math.round(left)}px;top:${Math.max(8, Math.round(r.bottom + 6))}px;width:${width}px;`;

    let inner = "";
    if (pop.kind === "model") {
      const cfg = loadBackendConfig();
      const all = getUnifiedModelCatalog(cfg, false);
      const provTabs = [];
      const seenP = new Set();
      for (const m of all) {
        const pk = `${m.sourceKind}:${m.sourceId}`;
        if (!seenP.has(pk)) {
          seenP.add(pk);
          provTabs.push({ key: pk, name: m.shortName });
        }
      }
      const kw = this.popSearch.trim().toLowerCase();
      const filtered = all.filter((m) => {
        const pk = `${m.sourceKind}:${m.sourceId}`;
        return (
          (this.popProvider === "all" || pk === this.popProvider) &&
          (!kw || m.name.toLowerCase().includes(kw) || m.providerName.toLowerCase().includes(kw))
        );
      });
      const groups = new Map();
      for (const m of filtered) {
        const pk = `${m.sourceKind}:${m.sourceId}`;
        if (!groups.has(pk)) groups.set(pk, { name: m.providerName, icon: m.icon, items: [] });
        groups.get(pk).items.push(m);
      }

      let listHtml = "";
      if (pop.includeFollow && !kw && this.popProvider === "all") {
        const sel = !pop.current || pop.current === "follow_default";
        listHtml += `<button data-pv="follow_default" class="w-full h-[30px] px-2 rounded-[6px] border-0 flex items-center justify-between text-left text-[12.5px] cursor-pointer ${sel ? "bg-lector-accent-soft text-lector-text" : "bg-transparent text-lector-text hover:bg-lector-hover"}">
          <span>跟随默认</span>${sel ? `<span class="text-lector-accent">${LECTOR_SVG.check}</span>` : ""}
        </button>`;
      }
      for (const [, g] of groups) {
        listHtml += `<div class="px-2 pt-2 pb-1 first:pt-1 text-[11px] font-medium text-lector-muted flex items-center gap-1.5 select-none">
          ${getProviderLogoHtml(g.icon, 13)}<span>${escapeHtml(g.name)}</span>
        </div>`;
        listHtml += g.items.map((m) => {
          const sel = pop.current === m.id;
          return `<button data-pv="${escapeHtml(m.id)}" class="w-full h-[30px] px-2 rounded-[6px] border-0 flex items-center justify-between gap-2 text-left cursor-pointer ${sel ? "bg-lector-accent-soft text-lector-text" : "bg-transparent text-lector-text hover:bg-lector-hover"}">
            <span class="font-mono-code text-[12px] truncate">${escapeHtml(m.name)}</span>
            ${sel ? `<span class="text-lector-accent shrink-0">${LECTOR_SVG.check}</span>` : ""}
          </button>`;
        }).join("");
      }

      inner = `
        <div class="p-1.5 border-b border-lector-hairline space-y-1.5">
          <input id="lector-pop-search" class="${LECTOR_CLS.input} h-[27px] w-full text-[12px]" placeholder="搜索模型" value="${escapeHtml(this.popSearch)}" />
          ${provTabs.length > 1 ? `
            <div class="flex items-center gap-0.5 overflow-x-auto">
              <button data-pf="all" class="h-[22px] px-2 rounded-[6px] border-0 text-[11.5px] cursor-pointer shrink-0 ${this.popProvider === "all" ? "bg-lector-active text-lector-text font-medium" : "bg-transparent text-lector-secondary hover:bg-lector-hover hover:text-lector-text"}">全部</button>
              ${provTabs.map((t) => `<button data-pf="${escapeHtml(t.key)}" class="h-[22px] px-2 rounded-[6px] border-0 text-[11.5px] cursor-pointer shrink-0 ${this.popProvider === t.key ? "bg-lector-active text-lector-text font-medium" : "bg-transparent text-lector-secondary hover:bg-lector-hover hover:text-lector-text"}">${escapeHtml(t.name)}</button>`).join("")}
            </div>` : ""}
        </div>
        <div class="p-1 max-h-[210px] overflow-y-auto">${listHtml || `<div class="py-5 text-center text-[12px] text-lector-muted">无匹配模型</div>`}</div>
        ${pop.withEffort ? `
          <div class="px-2 py-2 border-t border-lector-hairline flex items-center justify-between gap-2">
            <span class="text-[11.5px] text-lector-muted shrink-0">思考强度</span>
            <div class="inline-flex items-center gap-0.5 p-0.5 rounded-[7px] bg-lector-hover">
              ${ALL_EFFORTS.map((eid) => {
                const em = THINKING_EFFORT_META[eid];
                return `<button data-pe="${eid}" class="h-[22px] px-2 rounded-[5px] border-0 text-[11.5px] cursor-pointer transition-colors ${pop.effortValue === eid ? "bg-lector-popover text-lector-accent font-medium shadow-sm" : "bg-transparent text-lector-secondary hover:text-lector-text"}">${em.label}</button>`;
              }).join("")}
            </div>
          </div>` : ""}
      `;
    } else if (pop.kind === "strategy") {
      inner = `<div class="p-1.5 space-y-0.5">${TRANSLATION_STRATEGIES.map((s) => {
        const sel = pop.current === s.id;
        return `<button data-pv="${s.id}" class="w-full px-2.5 py-2 rounded-[7px] border-0 flex items-start justify-between gap-2 text-left cursor-pointer ${sel ? "bg-lector-accent-soft text-lector-text" : "bg-transparent text-lector-text hover:bg-lector-hover"}">
          <span class="min-w-0">
            <span class="block text-[12.5px] ${sel ? "font-medium" : ""}">${s.label}</span>
            <span class="block text-[11px] text-lector-muted leading-[1.4] mt-0.5">${s.desc}</span>
          </span>
          ${sel ? `<span class="text-lector-accent shrink-0 mt-0.5">${LECTOR_SVG.check}</span>` : ""}
        </button>`;
      }).join("")}</div>`;
    } else if (pop.kind === "ann_cat") {
      inner = `<div class="p-1">${ANNOTATION_CATEGORIES.map((c) => {
        const st = this.getStyleForCategory(c.id);
        const sel = pop.current === c.id;
        return `<button data-pv="${c.id}" class="w-full h-[30px] px-2 rounded-[6px] border-0 flex items-center justify-between text-[12.5px] cursor-pointer ${sel ? "bg-lector-accent-soft text-lector-text" : "bg-transparent text-lector-text hover:bg-lector-hover"}">
          <span class="inline-flex items-center gap-2"><span class="w-2 h-2 rounded-full shrink-0" style="background:${st.color};"></span><span>${c.label}</span></span>
          ${sel ? `<span class="text-lector-accent">${LECTOR_SVG.check}</span>` : ""}
        </button>`;
      }).join("")}</div>`;
    }

    portal.innerHTML = `<div class="rounded-[12px] border border-lector-border bg-lector-popover text-lector-text l-popover-shadow overflow-hidden flex flex-col" style="${posStyle}">${inner}</div>`;

    const ps = portal.querySelector("#lector-pop-search");
    if (ps) {
      ps.onclick = (e) => e.stopPropagation();
      ps.oninput = (e) => {
        this.popSearch = e.target.value;
        const pos = e.target.selectionStart;
        this.renderLectorPopover();
        const next = rDoc.getElementById("lector-pop-search");
        if (next) { next.focus(); next.setSelectionRange(pos, pos); }
      };
    }
    portal.querySelectorAll("[data-pf]").forEach((b) => {
      b.onclick = (e) => {
        e.stopPropagation();
        this.popProvider = b.getAttribute("data-pf") || "all";
        this.renderLectorPopover();
      };
    });
    portal.querySelectorAll("[data-pe]").forEach((b) => {
      b.onclick = (e) => {
        e.stopPropagation();
        const val = b.getAttribute("data-pe");
        if (!val) return;
        pop.effortValue = val;
        if (typeof pop.onEffort === "function") pop.onEffort(val);
        this.renderLectorPopover();
      };
    });
    portal.querySelectorAll("[data-pv]").forEach((b) => {
      b.onclick = (e) => {
        e.stopPropagation();
        const val = b.getAttribute("data-pv");
        const fn = pop.onSelect;
        this.closeLectorPopover();
        if (typeof fn === "function") fn(val);
      };
    });
  }

  // MARK: - Smooth Animated Modal Layer (Provider Detail & Custom API Creation)

  openProviderModal(pid) {
    this.closeLectorPopover();
    this.injectUIStyles();
    this.modalKind = "provider";
    this.modalProviderId = pid;
    this.modalShowAdvanced = false;
    this.modalModelSearch = "";
    this.modalNewModelDraft = "";
    this.modalAddingKey = false;
    this.modalEditingKeyId = null;
    this.modalCopiedKeyId = null;
    this.modalDragKeyId = null;
    this.modalError = "";
    this.cliDetecting = false;
    this.connTesting = false;
    this.connTestResult = null;
    this.keyTestResults = {};
    this.modelTesting = false;
    this.modelTestResults = {};
    this.modelRefreshing = false;
    this.modelRefreshDone = false;
    this.renderLectorModal(true);
  }

  openCustomProviderModal() {
    this.closeLectorPopover();
    this.injectUIStyles();
    this.modalKind = "custom_provider";
    this.modalProviderId = null;
    this.customDraft = { name: "", baseUrl: "", apiKey: "", initialModel: "" };
    this.modalError = "";
    this.customTesting = false;
    this.customTestResult = null;
    this.renderLectorModal(true);
  }

  openFeedbackModal(source = "about_dialog") {
    this.closeLectorPopover();
    this.injectUIStyles();
    const isSentence = source === "sentence_toolbar" && !!this.activeSentenceText;
    this.modalKind = "feedback";
    this.modalProviderId = null;
    this.feedbackDraft = {
      source: isSentence ? "sentence_toolbar" : "about_dialog",
      category: isSentence ? "translation" : "suggestion",
      note: "",
      includeContext: false,
      originalText: isSentence ? this.activeSentenceText : "",
      translationText: isSentence ? this.getJoinedCurrentTranslation() : "",
      submitting: false,
      submitted: false,
      error: ""
    };
    this.renderLectorModal(true);
  }

  closeLectorModal(immediate = false) {
    this.modalKind = null;
    this.modalProviderId = null;
    const rDoc = this.readerDoc;
    const scrim = rDoc?.getElementById("lector-modal-root");
    if (!scrim) return;
    scrim.classList.remove("open");
    if (immediate) {
      const panel = scrim.querySelector("#lector-modal-panel");
      if (panel) panel.innerHTML = "";
    } else {
      setTimeout(() => {
        if (!this.modalKind) {
          const panel = scrim.querySelector("#lector-modal-panel");
          if (panel) panel.innerHTML = "";
        }
      }, 190);
    }
  }

  ensureModalRoot() {
    const rDoc = this.readerDoc;
    if (!rDoc || !rDoc.body) return null;
    let scrim = rDoc.getElementById("lector-modal-root");
    if (!scrim) {
      scrim = rDoc.createElement("div");
      scrim.id = "lector-modal-root";
      scrim.className = "lector-scope l-modal-scrim";
      const panel = rDoc.createElement("div");
      panel.id = "lector-modal-panel";
      panel.className = "l-modal-panel";
      scrim.appendChild(panel);
      scrim.onclick = (e) => {
        if (e.target === scrim) this.closeLectorModal();
      };
      rDoc.body.appendChild(scrim);
    }
    return scrim;
  }

  renderLectorModal(animateOpen = false) {
    const rDoc = this.readerDoc;
    const scrim = this.ensureModalRoot();
    if (!rDoc || !scrim) return;
    const panel = scrim.querySelector("#lector-modal-panel");
    if (!panel) return;

    if (!this.modalKind) {
      scrim.classList.remove("open");
      return;
    }

    const rWin = this.reader?._iframeWindow || rDoc.defaultView;

    // ─── MODAL A: CREATE CUSTOM API PROVIDER ──────────────────────────
    if (this.modalKind === "custom_provider") {
      panel.innerHTML = `
        <div class="h-[46px] shrink-0 px-4 border-b border-lector-hairline flex items-center justify-between gap-2">
          <span class="text-[13.5px] font-semibold">自定义 API 供应商</span>
          <button id="lm-close" class="${LECTOR_CLS.btnIcon}" title="关闭">${LECTOR_SVG.close}</button>
        </div>
        <div class="flex-1 overflow-y-auto px-4 py-4 space-y-3.5">
          <div class="space-y-1.5">
            <label class="block text-[12px] text-lector-secondary">名称</label>
            <input id="lcp-name" class="${LECTOR_CLS.input} w-full" placeholder="输入名称" value="${escapeHtml(this.customDraft.name)}" />
          </div>
          <div class="space-y-1.5">
            <label class="block text-[12px] text-lector-secondary">Base URL</label>
            <input id="lcp-url" class="${LECTOR_CLS.input} font-mono-code text-[12px] w-full" placeholder="接口地址" value="${escapeHtml(this.customDraft.baseUrl)}" />
          </div>
          <div class="space-y-1.5">
            <label class="block text-[12px] text-lector-secondary">API Key</label>
            <input id="lcp-key" type="password" class="${LECTOR_CLS.input} font-mono-code text-[12px] w-full" placeholder="粘贴密钥" value="${escapeHtml(this.customDraft.apiKey)}" />
          </div>
          <div class="space-y-1.5">
            <label class="block text-[12px] text-lector-secondary">初始模型</label>
            <input id="lcp-model" class="${LECTOR_CLS.input} font-mono-code text-[12px] w-full" placeholder="选填" value="${escapeHtml(this.customDraft.initialModel)}" />
          </div>
          ${this.modalError ? `<div class="text-[12px] text-lector-danger">${escapeHtml(this.modalError)}</div>` : ""}
          ${this.customTestResult ? `
            <div class="flex items-center gap-1.5 text-[12px] ${this.customTestResult.ok ? "text-lector-live" : "text-lector-danger"}">
              <span class="w-1.5 h-1.5 rounded-full shrink-0 ${this.customTestResult.ok ? "bg-lector-live" : "bg-lector-danger"}"></span>
              <span>${escapeHtml(this.customTestResult.text)}</span>
            </div>` : ""}
        </div>
        <div class="px-4 py-3 border-t border-lector-hairline flex items-center justify-between gap-2 shrink-0">
          <button id="lcp-test" class="${LECTOR_CLS.btnGhost} -ml-2" ${this.customTesting ? "disabled" : ""}>${this.customTesting ? "测试中..." : "测试连接"}</button>
          <div class="flex items-center gap-2">
            <button id="lcp-cancel" class="${LECTOR_CLS.btnGhost}">取消</button>
            <button id="lcp-save" class="${LECTOR_CLS.btnSoft} text-lector-accent">添加供应商</button>
          </div>
        </div>
      `;

      panel.querySelector("#lm-close").onclick = () => this.closeLectorModal();
      panel.querySelector("#lcp-cancel").onclick = () => this.closeLectorModal();
      panel.querySelector("#lcp-name").oninput = (e) => { this.customDraft.name = e.target.value; };
      panel.querySelector("#lcp-url").oninput = (e) => { this.customDraft.baseUrl = e.target.value; this.customTestResult = null; };
      panel.querySelector("#lcp-key").oninput = (e) => { this.customDraft.apiKey = e.target.value; this.customTestResult = null; };
      panel.querySelector("#lcp-model").oninput = (e) => { this.customDraft.initialModel = e.target.value; this.customTestResult = null; };

      panel.querySelector("#lcp-test").onclick = async () => {
        const url = this.customDraft.baseUrl.trim();
        const key = this.customDraft.apiKey.trim();
        const initM = this.customDraft.initialModel.trim();
        this.modalError = "";
        if (!url || !key) {
          this.customTestResult = { ok: false, text: "请先填写 Base URL 和 API Key" };
          this.renderLectorModal(false);
          return;
        }
        this.customTesting = true;
        this.customTestResult = null;
        this.renderLectorModal(false);
        try {
          const probe = await probeSingleAPIKey(url, key);
          if (probe.status !== "ok") {
            this.customTestResult = { ok: false, text: `无法连接：${probe.msg || "请检查接口与密钥"}` };
          } else if (initM) {
            const tempProv = {
              id: "temp",
              name: this.customDraft.name.trim() || "自定义 API",
              baseUrl: url,
              enabled: true,
              apiKeys: [{ id: "tk", label: "temp", value: key, enabled: true }],
              enabledModels: [initM]
            };
            try {
              await callDirectChatCompletion(tempProv, "Reply OK only.", "ping", initM, "off", 6);
              this.customTestResult = { ok: true, text: `接口与模型 ${initM} 均连通` };
            } catch (mErr) {
              this.customTestResult = { ok: false, text: `接口连通，但模型不可用：${(mErr.message || "").slice(0, 48)}` };
            }
          } else {
            this.customTestResult = { ok: true, text: "接口与密钥连通" };
          }
        } catch (err) {
          this.customTestResult = { ok: false, text: err.message || "测试失败" };
        } finally {
          this.customTesting = false;
          if (this.modalKind === "custom_provider") this.renderLectorModal(false);
        }
      };

      panel.querySelector("#lcp-save").onclick = () => {
        const name = this.customDraft.name.trim();
        const url = this.customDraft.baseUrl.trim();
        const key = this.customDraft.apiKey.trim();
        const initM = this.customDraft.initialModel.trim();
        if (!name || !url) {
          this.modalError = "请填写名称和接口地址";
          this.renderLectorModal(false);
          return;
        }
        const cfg = loadBackendConfig();
        const id = "custom_" + Date.now().toString(36);
        cfg.providers.push({
          id,
          name,
          shortName: name.slice(0, 8),
          icon: "api",
          baseUrl: url,
          keyUrl: "",
          apiKeys: key ? [{ id: "k_" + Date.now().toString(36), label: "默认账号", value: key, enabled: true }] : [],
          enabled: true,
          enabledModels: initM ? [initM] : [],
          fetchedModels: [],
          customModels: initM ? [initM] : [],
          custom: true
        });
        saveBackendConfig(cfg);
        this.syncCatalogFromConfig(cfg);
        if (this.askPanelEl) this.renderAskPanelContent(false);
        this.openProviderModal(id);
      };
    }

    // ─── MODAL B: PROVIDER DETAIL (Pro CLI & Multi-Key API) ───────────
    if (this.modalKind === "provider") {
      const cfg = loadBackendConfig();
      const isPro = this.modalProviderId === "agy" || this.modalProviderId === "codex";
      const cliDef = isPro ? BUILTIN_CLI_SOURCES[this.modalProviderId] : null;
      const cliSrc = isPro ? cfg.cliSources?.[this.modalProviderId] : null;
      const apiProv = !isPro ? getProviderById(cfg, this.modalProviderId) : null;

      if ((isPro && !cliSrc) || (!isPro && !apiProv)) {
        this.closeLectorModal();
        return;
      }

      const pName = isPro ? cliDef.name : apiProv.name;
      const pIcon = isPro ? cliDef.icon : (apiProv.icon || "api");
      const pEnabled = isPro ? !!cliSrc.enabled : apiProv.enabled !== false;
      const ready = this.isProviderReady(cfg, isPro ? "pro" : "api", this.modalProviderId);
      const snap = isPro ? getCLIDetectSnapshot(this.modalProviderId) : null;

      const allModels = isPro ? getCLISourceAllModels(cliSrc, this.modalProviderId) : getProviderAllModels(apiProv);
      const kw = this.modalModelSearch.trim().toLowerCase();
      const visibleModels = allModels.filter((m) => !kw || m.id.toLowerCase().includes(kw));
      const enabledCount = allModels.filter((m) => m.enabled).length;
      const allVisibleOn = visibleModels.length > 0 && visibleModels.every((m) => m.enabled);

      const commitConfig = (nextCfg) => {
        saveBackendConfig(nextCfg);
        this.syncCatalogFromConfig(nextCfg);
        if (this.askPanelEl) this.renderAskPanelContent(false);
      };

      panel.innerHTML = `
        <div class="h-[46px] shrink-0 px-4 border-b border-lector-hairline flex items-center justify-between gap-2">
          <div class="flex items-center gap-2 min-w-0">
            ${getProviderLogoHtml(pIcon, 16)}
            <span class="text-[13.5px] font-semibold truncate">${escapeHtml(pName)}</span>
            ${ready ? `<span class="w-1.5 h-1.5 rounded-full bg-lector-live shrink-0"></span>` : ""}
          </div>
          <div class="flex items-center gap-2 shrink-0">
            <button id="lm-en" class="l-sw ${pEnabled ? "on" : ""}" title="启用或停用"><span class="l-sw-dot"></span></button>
            <button id="lm-close" class="${LECTOR_CLS.btnIcon}" title="关闭">${LECTOR_SVG.close}</button>
          </div>
        </div>

        <div class="flex-1 overflow-y-auto px-4 py-3.5 space-y-4">
          ${isPro ? `
            <section class="border-b border-lector-hairline pb-3.5 space-y-2.5">
              <div class="flex items-center justify-between gap-3">
                <div class="flex items-center gap-2 min-w-0">
                  <span class="text-[12.5px] text-lector-secondary shrink-0">本机 CLI</span>
                  <span class="inline-flex items-center gap-1.5 text-[12.5px] ${this.cliDetecting ? "text-lector-muted" : (snap.found ? "text-lector-live" : "text-lector-warn")}">
                    <span class="w-1.5 h-1.5 rounded-full ${this.cliDetecting ? "bg-lector-muted" : (snap.found ? "bg-lector-live" : "bg-lector-warn")}"></span>
                    ${this.cliDetecting ? "检测中" : (snap.found ? "已就绪" : "未检测到")}
                  </span>
                </div>
                <div class="flex items-center gap-1 shrink-0">
                  <button id="lm-detect" class="${LECTOR_CLS.btnGhost} h-[26px] px-2 text-[11.5px]" ${this.cliDetecting ? "disabled" : ""}>检测</button>
                  <button id="lm-adv-tog" class="${LECTOR_CLS.btnGhost} h-[26px] px-1.5 text-[11.5px]">
                    <span>高级</span>
                    <span class="transition-transform ${this.modalShowAdvanced ? "rotate-90" : ""}">${LECTOR_SVG.chevronRight}</span>
                  </button>
                </div>
              </div>
              ${this.modalShowAdvanced || !snap.found ? `
                <div class="pt-1 space-y-1.5">
                  <input id="lm-bin" class="${LECTOR_CLS.input} font-mono-code text-[12px] w-full" placeholder="自定义命令路径" value="${escapeHtml(cliSrc.binaryPath || "")}" />
                  ${snap.found && snap.path ? `<div class="font-mono-code text-[11px] text-lector-muted truncate">当前：${escapeHtml(cliSrc.binaryPath || snap.path)}</div>` : ""}
                </div>
              ` : ""}
            </section>
          ` : `
            <section class="border-b border-lector-hairline pb-3.5 space-y-3">
              <div class="space-y-1.5">
                <div class="flex items-center justify-between gap-2">
                  <span class="text-[12.5px] text-lector-secondary shrink-0">Base URL</span>
                  <div class="flex items-center gap-1.5 flex-1 max-w-[278px]">
                    <input id="lm-url" class="${LECTOR_CLS.input} font-mono-code text-[12px] flex-1 min-w-0" placeholder="接口地址" value="${escapeHtml(apiProv.baseUrl || "")}" />
                    <button id="lm-test-conn" class="${LECTOR_CLS.btnSoft} h-[30px] px-2.5 shrink-0" ${this.connTesting ? "disabled" : ""}>${this.connTesting ? "测试中" : "测试连接"}</button>
                  </div>
                </div>
                ${this.connTestResult ? `
                  <div class="flex items-center justify-end gap-1.5 text-[11.5px] ${this.connTestResult.tone === "ok" ? "text-lector-live" : (this.connTestResult.tone === "warn" ? "text-lector-warn" : "text-lector-danger")}">
                    <span class="w-1.5 h-1.5 rounded-full shrink-0 ${this.connTestResult.tone === "ok" ? "bg-lector-live" : (this.connTestResult.tone === "warn" ? "bg-lector-warn" : "bg-lector-danger")}"></span>
                    <span>${escapeHtml(this.connTestResult.text)}</span>
                  </div>` : ""}
              </div>

              <div class="space-y-1.5">
                <div class="flex items-center justify-between gap-2">
                  <div class="flex items-center gap-2">
                    <span class="text-[12px] font-medium text-lector-secondary">API 密钥 <span class="text-lector-muted font-normal">(${(apiProv.apiKeys || []).length})</span></span>
                    ${apiProv.keyUrl ? `<a id="lm-get-key" href="${escapeHtml(apiProv.keyUrl)}" class="inline-flex items-center gap-0.5 text-[11.5px] text-lector-muted hover:text-lector-accent no-underline transition-colors cursor-pointer"><span>获取密钥</span>${LECTOR_SVG.ext}</a>` : ""}
                  </div>
                  <button id="lm-add-key" class="${LECTOR_CLS.btnIcon}" title="添加密钥">${LECTOR_SVG.plus}</button>
                </div>

                ${this.modalAddingKey ? `
                  <div class="py-1.5 space-y-1.5">
                    <div class="flex items-center gap-1.5">
                      <input id="lnk-label" class="${LECTOR_CLS.input} w-[104px] text-[12px]" placeholder="备注名" />
                      <input id="lnk-val" type="password" class="${LECTOR_CLS.input} font-mono-code text-[12px] flex-1 min-w-0" placeholder="粘贴 API Key" />
                    </div>
                    <div class="flex items-center justify-end gap-1.5">
                      <button id="lnk-cnl" class="${LECTOR_CLS.btnGhost} h-[26px]">取消</button>
                      <button id="lnk-ok" class="${LECTOR_CLS.btnSoft} h-[26px]">保存</button>
                    </div>
                  </div>
                ` : ""}

                <div id="lm-key-list">
                  ${(apiProv.apiKeys || []).length === 0
                    ? `<div class="py-3 text-[12px] text-lector-muted">尚未添加密钥，点击右上角 + 添加</div>`
                    : apiProv.apiKeys.map((k) => {
                      if (this.modalEditingKeyId === k.id) {
                        return `
                          <div class="py-2 border-t border-lector-hairline first:border-t-0 space-y-1.5">
                            <div class="flex items-center gap-1.5">
                              <input id="lek-label" class="${LECTOR_CLS.input} w-[104px] text-[12px]" placeholder="备注名" value="${escapeHtml(k.label || "")}" />
                              <input id="lek-val" class="${LECTOR_CLS.input} font-mono-code text-[12px] flex-1 min-w-0" placeholder="API Key" value="${escapeHtml(k.value)}" />
                            </div>
                            <div class="flex items-center justify-end gap-1.5">
                              <button id="lek-cnl" class="${LECTOR_CLS.btnGhost} h-[26px]">取消</button>
                              <button id="lek-ok" class="${LECTOR_CLS.btnSoft} h-[26px]">保存</button>
                            </div>
                          </div>`;
                      }
                      const copied = this.modalCopiedKeyId === k.id;
                      const kres = this.keyTestResults[k.id];
                      const kDot = kres
                        ? (kres.status === "testing"
                          ? `<span class="w-1.5 h-1.5 rounded-full bg-lector-muted animate-pulse shrink-0" title="测试中"></span>`
                          : (kres.status === "ok"
                            ? `<span class="w-1.5 h-1.5 rounded-full bg-lector-live shrink-0" title="密钥可用"></span>`
                            : `<span class="w-1.5 h-1.5 rounded-full bg-lector-danger shrink-0" title="${escapeHtml(kres.msg || "密钥无效")}"></span>`))
                        : "";
                      return `
                        <div draggable="true" data-key-row="${escapeHtml(k.id)}" class="hover-row h-[36px] border-t border-lector-hairline first:border-t-0 flex items-center justify-between gap-2 transition-colors">
                          <div class="flex items-center gap-1.5 min-w-0">
                            <span class="text-lector-muted cursor-grab active:cursor-grabbing shrink-0 flex items-center" title="拖拽调整调用顺序">${LECTOR_SVG.grip}</span>
                            ${kDot}
                            <span class="text-[12px] ${kres && kres.status === "err" ? "text-lector-danger" : "text-lector-text"} shrink-0 max-w-[74px] truncate" ${kres && kres.status === "err" ? `title="${escapeHtml(kres.msg || "密钥无效")}"` : ""}>${escapeHtml(k.label || "未命名")}</span>
                            <span class="font-mono-code text-[11.5px] text-lector-muted truncate">${escapeHtml(maskApiKey(k.value))}</span>
                            <div class="inline-flex items-center gap-0.5 shrink-0">
                              <button data-key-copy="${escapeHtml(k.id)}" class="${LECTOR_CLS.btnIcon} w-[22px] h-[22px] ${copied ? "text-lector-live" : ""}" title="${copied ? "已复制" : "复制密钥"}">${copied ? LECTOR_SVG.check : LECTOR_SVG.copy}</button>
                              <button data-key-edit="${escapeHtml(k.id)}" class="${LECTOR_CLS.btnIcon} w-[22px] h-[22px]" title="修改备注或密钥">${LECTOR_SVG.edit}</button>
                            </div>
                          </div>
                          <div class="flex items-center gap-1.5 shrink-0">
                            <button data-key-tog="${escapeHtml(k.id)}" class="l-sw ${k.enabled ? "on" : ""}" title="启用或停用"><span class="l-sw-dot"></span></button>
                            <button data-key-del="${escapeHtml(k.id)}" class="${LECTOR_CLS.btnIcon} w-[22px] h-[22px] row-reveal hover:text-lector-danger" title="删除密钥">${LECTOR_SVG.close}</button>
                          </div>
                        </div>`;
                    }).join("")}
                </div>
              </div>
            </section>
          `}

          <section class="space-y-3">
            <div class="flex items-center justify-between gap-2">
              <div class="flex items-center gap-2">
                <span class="text-[12px] font-semibold text-lector-secondary">模型 <span class="text-lector-muted font-normal">${enabledCount}/${allModels.length}</span></span>
                ${this.modelRefreshDone ? `<span class="text-[11px] text-lector-muted">已更新</span>` : ""}
              </div>
              <div class="flex items-center gap-1">
                <button id="lm-test-models" class="${LECTOR_CLS.btnGhost} h-[26px] px-1.5 text-[11.5px]" ${this.modelTesting || enabledCount === 0 ? "disabled" : ""} title="验证已启用模型的可达性">${this.modelTesting ? "测试中" : "测试模型"}</button>
                <button id="lm-toggle-all" class="${LECTOR_CLS.btnGhost} h-[26px] px-1.5 text-[11.5px]">${allVisibleOn ? "全不选" : "全选"}</button>
                <button id="lm-sync" class="${LECTOR_CLS.btnIcon}" title="重新获取模型列表">
                  <span class="${this.modelRefreshing ? "spin-once inline-flex" : "inline-flex"}">${LECTOR_SVG.refresh}</span>
                </button>
              </div>
            </div>

            <input id="lm-ms" class="${LECTOR_CLS.input} w-full h-[29px] text-[12px]" placeholder="筛选模型" value="${escapeHtml(this.modalModelSearch)}" />

            <div class="max-h-[190px] overflow-y-auto py-0.5">
              ${visibleModels.length === 0
                ? `<div class="py-4 text-center text-[12px] text-lector-muted">无匹配模型</div>`
                : `<div class="flex flex-wrap gap-1.5">
                    ${visibleModels.map((m) => {
                      const res = this.modelTestResults[m.id];
                      const isErr = res && res.status === "err";
                      const isOk = res && res.status === "ok";
                      const isTesting = res && res.status === "testing";
                      const pillCls = isErr
                        ? "bg-lector-control border-lector-danger text-lector-danger"
                        : (m.enabled
                          ? "bg-lector-accent-soft border-lector-focus text-lector-accent"
                          : "bg-lector-control border-lector-border text-lector-secondary hover:text-lector-text hover:border-lector-focus");
                      return `
                        <div class="hover-row inline-flex items-center max-w-full rounded-full border transition-colors ${pillCls}" ${isErr ? `title="${escapeHtml(res.msg || "模型不可用")}"` : (isOk ? `title="模型可达"` : "")}>
                          <button data-mtog="${escapeHtml(m.id)}" class="inline-flex items-center gap-1.5 h-[28px] pl-2.5 ${m.custom ? "pr-1" : "pr-2.5"} border-0 bg-transparent text-inherit cursor-pointer min-w-0">
                            ${m.enabled && !isErr ? `<span class="shrink-0 flex items-center">${LECTOR_SVG.check}</span>` : ""}
                            <span class="font-mono-code text-[12px] truncate">${escapeHtml(m.id)}</span>
                            ${isTesting ? `<span class="w-1.5 h-1.5 rounded-full bg-lector-muted animate-pulse shrink-0"></span>` : ""}
                            ${isOk ? `<span class="w-1.5 h-1.5 rounded-full bg-lector-live shrink-0"></span>` : ""}
                            ${isErr ? `<span class="w-1.5 h-1.5 rounded-full bg-lector-danger shrink-0"></span>` : ""}
                          </button>
                          ${m.custom ? `<button data-mdel="${escapeHtml(m.id)}" class="inline-flex items-center justify-center w-[20px] h-[20px] mr-1 rounded-full border-0 bg-transparent text-lector-muted hover:text-lector-text hover:bg-lector-hover cursor-pointer shrink-0" title="移除">${LECTOR_SVG.close}</button>` : ""}
                        </div>`;
                    }).join("")}
                  </div>`}
            </div>

            <div class="flex items-center gap-1.5 pt-0.5">
              <input id="lm-newm" class="${LECTOR_CLS.input} font-mono-code text-[12px] flex-1 min-w-0 h-[30px]" placeholder="添加模型 ID" value="${escapeHtml(this.modalNewModelDraft)}" />
              <button id="lm-okm" class="${LECTOR_CLS.btnSoft} h-[30px]">添加</button>
            </div>

            ${!isPro && apiProv.custom ? `<div class="pt-2 border-t border-lector-hairline"><button id="lm-delp" class="${LECTOR_CLS.btnGhost} text-lector-danger -ml-2">删除此供应商</button></div>` : ""}
          </section>
        </div>
      `;

      panel.querySelector("#lm-close").onclick = () => this.closeLectorModal();
      panel.querySelector("#lm-en").onclick = () => {
        const next = loadBackendConfig();
        if (isPro) next.cliSources[this.modalProviderId].enabled = !next.cliSources[this.modalProviderId].enabled;
        else {
          const target = getProviderById(next, this.modalProviderId);
          if (target) target.enabled = target.enabled === false;
        }
        commitConfig(next);
        this.renderLectorModal(false);
      };

      if (isPro) {
        panel.querySelector("#lm-detect").onclick = async () => {
          this.cliDetecting = true;
          this.renderLectorModal(false);
          try {
            const latest = loadBackendConfig();
            await detectCLIBinary(this.modalProviderId, latest.cliSources[this.modalProviderId].binaryPath || "", true);
            this.syncCatalogFromConfig(latest);
            if (this.askPanelEl) this.renderAskPanelContent(false);
          } catch (_) {}
          this.cliDetecting = false;
          if (this.modalKind === "provider" && this.modalProviderId === cliDef.id) this.renderLectorModal(false);
        };
        panel.querySelector("#lm-adv-tog").onclick = () => {
          this.modalShowAdvanced = !this.modalShowAdvanced;
          this.renderLectorModal(false);
        };
        const binInput = panel.querySelector("#lm-bin");
        if (binInput) {
          binInput.oninput = (e) => {
            const next = loadBackendConfig();
            next.cliSources[this.modalProviderId].binaryPath = e.target.value.trim();
            saveBackendConfig(next);
          };
        }
      } else {
        const getKeyLink = panel.querySelector("#lm-get-key");
        if (getKeyLink) {
          getKeyLink.onclick = (e) => {
            e.preventDefault();
            openExternalURL(apiProv.keyUrl);
          };
        }
        panel.querySelector("#lm-url").oninput = (e) => {
          const next = loadBackendConfig();
          const t = getProviderById(next, this.modalProviderId);
          if (t) t.baseUrl = e.target.value.trim();
          saveBackendConfig(next);
          this.connTestResult = null;
          this.keyTestResults = {};
        };
        panel.querySelector("#lm-test-conn").onclick = async () => {
          const latest = loadBackendConfig();
          const t = getProviderById(latest, this.modalProviderId);
          const activeKeys = getProviderEnabledKeys(t);
          if (!t?.baseUrl?.trim() || activeKeys.length === 0) {
            this.connTestResult = { tone: "err", text: "请先填写 Base URL 并启用至少一个密钥" };
            this.keyTestResults = {};
            this.renderLectorModal(false);
            return;
          }
          this.connTesting = true;
          this.connTestResult = null;
          this.keyTestResults = {};
          for (const k of activeKeys) this.keyTestResults[k.id] = { status: "testing" };
          this.renderLectorModal(false);

          const res = await testProviderConnection(t);
          LectorTelemetry.track("provider_configured", { success: res?.tone === "ok" }, this.displayMode);
          this.connTesting = false;
          this.connTestResult = { tone: res.tone, text: res.text };
          this.keyTestResults = res.keyResults || {};
          if (this.modalKind === "provider" && this.modalProviderId === t.id) this.renderLectorModal(false);
        };
        panel.querySelector("#lm-add-key").onclick = () => {
          this.modalAddingKey = !this.modalAddingKey;
          this.modalEditingKeyId = null;
          this.renderLectorModal(false);
        };
        const nkOk = panel.querySelector("#lnk-ok");
        if (nkOk) {
          nkOk.onclick = () => {
            const val = panel.querySelector("#lnk-val").value.trim();
            const label = panel.querySelector("#lnk-label").value.trim();
            if (!val) return;
            const next = loadBackendConfig();
            const t = getProviderById(next, this.modalProviderId);
            if (!t) return;
            if (!Array.isArray(t.apiKeys)) t.apiKeys = [];
            t.apiKeys.push({
              id: "k_" + Date.now().toString(36),
              label: label || `账号 ${t.apiKeys.length + 1}`,
              value: val,
              enabled: true
            });
            this.modalAddingKey = false;
            commitConfig(next);
            this.renderLectorModal(false);
          };
          panel.querySelector("#lnk-cnl").onclick = () => {
            this.modalAddingKey = false;
            this.renderLectorModal(false);
          };
        }
        const ekOk = panel.querySelector("#lek-ok");
        if (ekOk) {
          ekOk.onclick = () => {
            const val = panel.querySelector("#lek-val").value.trim();
            const label = panel.querySelector("#lek-label").value.trim();
            const next = loadBackendConfig();
            const t = getProviderById(next, this.modalProviderId);
            const k = t?.apiKeys?.find((x) => x.id === this.modalEditingKeyId);
            if (k && val) {
              k.label = label || "未命名";
              k.value = val;
            }
            this.modalEditingKeyId = null;
            commitConfig(next);
            this.renderLectorModal(false);
          };
          panel.querySelector("#lek-cnl").onclick = () => {
            this.modalEditingKeyId = null;
            this.renderLectorModal(false);
          };
        }

        panel.querySelectorAll("[data-key-copy]").forEach((b) => {
          b.onclick = () => {
            const kid = b.getAttribute("data-key-copy");
            const k = (apiProv.apiKeys || []).find((x) => x.id === kid);
            if (!k) return;
            copyTextToClipboard(k.value);
            this.modalCopiedKeyId = k.id;
            this.renderLectorModal(false);
            setTimeout(() => {
              if (this.modalCopiedKeyId === k.id) {
                this.modalCopiedKeyId = null;
                if (this.modalKind === "provider" && this.modalProviderId === apiProv.id) this.renderLectorModal(false);
              }
            }, 1200);
          };
        });
        panel.querySelectorAll("[data-key-edit]").forEach((b) => {
          b.onclick = () => {
            this.modalEditingKeyId = b.getAttribute("data-key-edit");
            this.modalAddingKey = false;
            this.renderLectorModal(false);
          };
        });
        panel.querySelectorAll("[data-key-tog]").forEach((b) => {
          b.onclick = () => {
            const kid = b.getAttribute("data-key-tog");
            const next = loadBackendConfig();
            const t = getProviderById(next, this.modalProviderId);
            const k = t?.apiKeys?.find((x) => x.id === kid);
            if (k) k.enabled = !k.enabled;
            commitConfig(next);
            this.renderLectorModal(false);
          };
        });
        panel.querySelectorAll("[data-key-del]").forEach((b) => {
          b.onclick = () => {
            const kid = b.getAttribute("data-key-del");
            const next = loadBackendConfig();
            const t = getProviderById(next, this.modalProviderId);
            if (t) t.apiKeys = (t.apiKeys || []).filter((x) => x.id !== kid);
            commitConfig(next);
            this.renderLectorModal(false);
          };
        });
        // Gecko-safe drag-and-drop reorder for API keys
        panel.querySelectorAll("[data-key-row]").forEach((row) => {
          row.ondragstart = (e) => {
            const kid = row.getAttribute("data-key-row");
            this.modalDragKeyId = kid;
            row.style.opacity = "0.45";
            try {
              e.dataTransfer.effectAllowed = "move";
              e.dataTransfer.setData("text/plain", kid || "");
            } catch (_) {}
          };
          row.ondragend = () => {
            this.modalDragKeyId = null;
            row.style.opacity = "";
            panel.querySelectorAll("[data-key-row]").forEach((r) => { r.style.boxShadow = ""; });
          };
          row.ondragover = (e) => {
            e.preventDefault();
            const targetId = row.getAttribute("data-key-row");
            if (!this.modalDragKeyId || this.modalDragKeyId === targetId) return;
            row.style.boxShadow = "inset 0 2px 0 var(--lector-accent)";
          };
          row.ondragleave = () => { row.style.boxShadow = ""; };
          row.ondrop = (e) => {
            e.preventDefault();
            row.style.boxShadow = "";
            const fromId = this.modalDragKeyId;
            const toId = row.getAttribute("data-key-row");
            if (!fromId || !toId || fromId === toId) return;
            const next = loadBackendConfig();
            const t = getProviderById(next, this.modalProviderId);
            if (!t || !Array.isArray(t.apiKeys)) return;
            const fromIdx = t.apiKeys.findIndex((x) => x.id === fromId);
            const toIdx = t.apiKeys.findIndex((x) => x.id === toId);
            if (fromIdx < 0 || toIdx < 0) return;
            const [moved] = t.apiKeys.splice(fromIdx, 1);
            t.apiKeys.splice(toIdx, 0, moved);
            commitConfig(next);
            this.renderLectorModal(false);
          };
        });
      }

      // Models toolbar bindings (shared by Pro CLI and API providers)
      panel.querySelector("#lm-test-models").onclick = async () => {
        const latest = loadBackendConfig();
        const curList = isPro
          ? getCLISourceAllModels(latest.cliSources[this.modalProviderId], this.modalProviderId)
          : getProviderAllModels(getProviderById(latest, this.modalProviderId));
        const targets = curList.filter((m) => m.enabled);
        if (!targets.length) return;
        const pidSnapshot = this.modalProviderId;
        this.modelTesting = true;
        this.modelTestResults = {};
        for (const m of targets) this.modelTestResults[m.id] = { status: "testing" };
        this.renderLectorModal(false);

        await Promise.all(
          targets.map(async (m) => {
            const res = await testSingleModelReachability(latest, isPro ? "cli" : "api", pidSnapshot, m.id);
            this.modelTestResults[m.id] = res;
            if (this.modalKind === "provider" && this.modalProviderId === pidSnapshot) {
              this.renderLectorModal(false);
            }
          })
        );
        this.modelTesting = false;
        if (this.modalKind === "provider" && this.modalProviderId === pidSnapshot) {
          this.renderLectorModal(false);
        }
      };

      panel.querySelector("#lm-toggle-all").onclick = () => {
        const next = loadBackendConfig();
        const targetObj = isPro ? next.cliSources[this.modalProviderId] : getProviderById(next, this.modalProviderId);
        if (!targetObj) return;
        const set = new Set(targetObj.enabledModels || []);
        const turnOn = !allVisibleOn;
        for (const m of visibleModels) {
          if (turnOn) set.add(m.id);
          else set.delete(m.id);
        }
        targetObj.enabledModels = Array.from(set);
        commitConfig(next);
        this.renderLectorModal(false);
      };

      panel.querySelector("#lm-sync").onclick = async () => {
        const pidSnapshot = this.modalProviderId;
        this.modelRefreshing = true;
        this.modelRefreshDone = false;
        this.renderLectorModal(false);
        try {
          const next = loadBackendConfig();
          if (isPro) {
            if (pidSnapshot === "agy") {
              const ids = await fetchAgyModelsFromCLI(next.cliSources.agy);
              if (ids.length) next.cliSources.agy.fetchedModels = ids;
            } else {
              await detectCLIBinary("codex", next.cliSources.codex.binaryPath || "", true);
            }
          } else {
            const t = getProviderById(next, pidSnapshot);
            const ids = await fetchProviderModelsFromAPI(t);
            if (ids.length) {
              t.fetchedModels = ids;
              if (!t.enabledModels.length) t.enabledModels = ids.slice(0, 3);
            }
          }
          commitConfig(next);
          this.modelRefreshDone = true;
        } catch (err) {
          if (!isPro) {
            this.connTestResult = { tone: "err", text: err.message || "拉取模型失败" };
          }
        } finally {
          this.modelRefreshing = false;
          if (this.modalKind === "provider" && this.modalProviderId === pidSnapshot) {
            this.renderLectorModal(false);
          }
          setTimeout(() => {
            this.modelRefreshDone = false;
            if (this.modalKind === "provider" && this.modalProviderId === pidSnapshot) {
              this.renderLectorModal(false);
            }
          }, 1800);
        }
      };

      const newmInput = panel.querySelector("#lm-newm");
      const doAddModel = () => {
        const v = (newmInput?.value || "").trim();
        if (!v) return;
        const next = loadBackendConfig();
        const targetObj = isPro ? next.cliSources[this.modalProviderId] : getProviderById(next, this.modalProviderId);
        if (!targetObj) return;
        targetObj.customModels = normalizeStringList([...(targetObj.customModels || []), v]);
        targetObj.enabledModels = normalizeStringList([...(targetObj.enabledModels || []), v]);
        this.modalNewModelDraft = "";
        commitConfig(next);
        this.renderLectorModal(false);
      };
      if (newmInput) {
        newmInput.oninput = (e) => { this.modalNewModelDraft = e.target.value; };
        newmInput.onkeydown = (e) => {
          if (e.key === "Enter" && !e.isComposing) {
            e.preventDefault();
            doAddModel();
          }
        };
      }
      panel.querySelector("#lm-okm").onclick = doAddModel;

      const msInput = panel.querySelector("#lm-ms");
      if (msInput) {
        msInput.oninput = (e) => {
          this.modalModelSearch = e.target.value;
          const pos = e.target.selectionStart;
          this.renderLectorModal(false);
          const n = scrim.querySelector("#lm-ms");
          if (n) { n.focus(); n.setSelectionRange(pos, pos); }
        };
      }

      panel.querySelectorAll("[data-mtog]").forEach((b) => {
        b.onclick = () => {
          const mid = b.getAttribute("data-mtog");
          const next = loadBackendConfig();
          const targetObj = isPro ? next.cliSources[this.modalProviderId] : getProviderById(next, this.modalProviderId);
          if (!targetObj || !mid) return;
          const set = new Set(targetObj.enabledModels || []);
          if (set.has(mid)) set.delete(mid);
          else set.add(mid);
          targetObj.enabledModels = Array.from(set);
          commitConfig(next);
          this.renderLectorModal(false);
        };
      });

      panel.querySelectorAll("[data-mdel]").forEach((b) => {
        b.onclick = () => {
          const mid = b.getAttribute("data-mdel");
          const next = loadBackendConfig();
          const targetObj = isPro ? next.cliSources[this.modalProviderId] : getProviderById(next, this.modalProviderId);
          if (!targetObj || !mid) return;
          targetObj.customModels = (targetObj.customModels || []).filter((x) => x !== mid);
          targetObj.enabledModels = (targetObj.enabledModels || []).filter((x) => x !== mid);
          commitConfig(next);
          this.renderLectorModal(false);
        };
      });

      const delBtn = panel.querySelector("#lm-delp");
      if (delBtn) {
        delBtn.onclick = () => {
          const next = loadBackendConfig();
          next.providers = next.providers.filter((x) => x.id !== this.modalProviderId);
          commitConfig(next);
          this.closeLectorModal();
        };
      }
    }

    // ─── MODAL C: QUICK FEEDBACK (SENTENCE TOOLBAR / ABOUT) ───────────
    if (this.modalKind === "feedback" && this.feedbackDraft) {
      const fd = this.feedbackDraft;
      const isSentence = fd.source === "sentence_toolbar";
      const cats = isSentence
        ? [
            { id: "translation", label: "译文不准" },
            { id: "formula", label: "公式排版" },
            { id: "segmentation", label: "分句错位" },
            { id: "other", label: "其他" }
          ]
        : [
            { id: "suggestion", label: "功能建议" },
            { id: "bug", label: "功能异常" },
            { id: "translation", label: "译文不准" },
            { id: "other", label: "其他" }
          ];
      const meta = getTelemetryEnvMeta(this.displayMode);

      panel.innerHTML = `
        <div class="h-[46px] shrink-0 px-4 border-b border-lector-hairline flex items-center justify-between gap-2">
          <span class="text-[13.5px] font-semibold">${isSentence ? "反馈当前句问题" : "问题与建议"}</span>
          <button id="lfb-close" class="${LECTOR_CLS.btnIcon}" title="关闭">${LECTOR_SVG.close}</button>
        </div>
        ${fd.submitted
          ? `
            <div class="px-4 py-7 text-center space-y-2.5">
              <div class="inline-flex items-center justify-center w-9 h-9 rounded-full bg-lector-accent-soft text-lector-accent mx-auto">${LECTOR_SVG.check}</div>
              <div class="text-[13.5px] font-medium text-lector-text">已收到反馈，感谢你</div>
              <div class="text-[12px] text-lector-muted">开发者会第一时间查看并跟进改进</div>
              <div class="pt-2">
                <button id="lfb-done" class="${LECTOR_CLS.btnSoft} px-4">完成</button>
              </div>
            </div>
          `
          : `
            <div class="px-4 py-3.5 space-y-3.5 overflow-y-auto">
              <div class="space-y-1.5">
                <div class="text-[12px] text-lector-secondary">问题类型</div>
                <div class="flex flex-wrap gap-1.5">
                  ${cats.map((c) => `
                    <button data-fbcat="${c.id}" class="h-[28px] px-2.5 rounded-[7px] border text-[12px] cursor-pointer transition-colors ${fd.category === c.id ? "border-lector-accent bg-lector-accent-soft text-lector-accent font-medium" : "border-lector-border bg-lector-control text-lector-secondary hover:text-lector-text"}">${c.label}</button>
                  `).join("")}
                </div>
              </div>

              <div class="space-y-1.5">
                <div class="text-[12px] text-lector-secondary">补充说明</div>
                <textarea id="lfb-note" rows="3" class="w-full px-2.5 py-2 rounded-[8px] border border-lector-border bg-lector-control text-lector-text text-[12.5px] placeholder:text-lector-muted outline-none focus:border-lector-focus resize-none leading-[1.5]" placeholder="简述问题或建议">${escapeHtml(fd.note)}</textarea>
              </div>

              ${isSentence && fd.originalText ? `
                <label class="flex items-start gap-2 cursor-pointer select-none">
                  <input id="lfb-ctx" type="checkbox" class="mt-0.5 accent-blue-500 cursor-pointer" ${fd.includeContext ? "checked" : ""} />
                  <span class="text-[12px] text-lector-secondary leading-[1.45]">附带当前句原文与译文，帮助排查效果</span>
                </label>
                ${fd.includeContext ? `
                  <div class="px-2.5 py-2 rounded-[8px] border border-lector-hairline bg-lector-control text-[11.5px] text-lector-muted space-y-1 max-h-[110px] overflow-y-auto">
                    <div class="text-lector-secondary line-clamp-2">${escapeHtml(fd.originalText)}</div>
                    ${fd.translationText ? `<div class="line-clamp-2">${escapeHtml(fd.translationText)}</div>` : ""}
                  </div>
                ` : ""}
              ` : ""}

              ${fd.error ? `<div class="text-[12px] text-lector-danger">${escapeHtml(fd.error)}</div>` : ""}
            </div>
            <div class="px-4 py-3 border-t border-lector-hairline flex items-center justify-between gap-2">
              <span class="font-mono-code text-[11px] text-lector-muted truncate">v${escapeHtml(meta.plugin_version)}${meta.model_id ? ` · ${escapeHtml(meta.model_id)}` : ""}</span>
              <div class="flex items-center gap-2 shrink-0">
                <button id="lfb-cancel" class="${LECTOR_CLS.btnGhost}" ${fd.submitting ? "disabled" : ""}>取消</button>
                <button id="lfb-submit" class="${LECTOR_CLS.btnSoft} text-lector-accent" ${fd.submitting ? "disabled" : ""}>${fd.submitting ? "提交中..." : "提交反馈"}</button>
              </div>
            </div>
          `
        }
      `;

      panel.querySelector("#lfb-close").onclick = () => this.closeLectorModal();
      if (fd.submitted) {
        panel.querySelector("#lfb-done").onclick = () => this.closeLectorModal();
      } else {
        panel.querySelector("#lfb-cancel").onclick = () => this.closeLectorModal();
        panel.querySelectorAll("[data-fbcat]").forEach((b) => {
          b.onclick = () => {
            fd.category = b.getAttribute("data-fbcat");
            this.renderLectorModal(false);
          };
        });
        const noteEl = panel.querySelector("#lfb-note");
        if (noteEl) {
          noteEl.oninput = (e) => { fd.note = e.target.value; };
        }
        const ctxEl = panel.querySelector("#lfb-ctx");
        if (ctxEl) {
          ctxEl.onchange = (e) => {
            fd.includeContext = Boolean(e.target.checked);
            this.renderLectorModal(false);
          };
        }
        panel.querySelector("#lfb-submit").onclick = async () => {
          if (fd.submitting) return;
          if (!isSentence && !fd.note.trim()) {
            fd.error = "请填写简短说明后再提交";
            this.renderLectorModal(false);
            return;
          }
          fd.submitting = true;
          fd.error = "";
          this.renderLectorModal(false);
          try {
            await submitUserFeedbackToServer({
              category: fd.category,
              source: fd.source,
              note: fd.note,
              includeContext: fd.includeContext,
              originalText: fd.originalText,
              translationText: fd.translationText,
              displayMode: this.displayMode
            });
            fd.submitted = true;
          } catch (err) {
            fd.error = `提交失败，请稍后重试（${err?.message || "网络异常"}）`;
          } finally {
            fd.submitting = false;
            if (this.modalKind === "feedback") this.renderLectorModal(false);
          }
        };
      }
    }

    if (animateOpen && rWin?.requestAnimationFrame) {
      rWin.requestAnimationFrame(() => scrim.classList.add("open"));
    } else {
      scrim.classList.add("open");
    }
  }

  // MARK: - Single 52px 3+3 Peer Navigation Rail

  buildSidebarNavRail(rDoc) {
    const rail = rDoc.createElement("aside");
    rail.className = "w-[52px] shrink-0 h-full bg-lector-rail border-r border-lector-hairline py-2.5 px-[5px] flex flex-col items-center select-none";

    const topTabs = [
      { id: "ask", label: "询问", title: "针对论文句子提问与历史记录", icon: LECTOR_SVG.chat },
      { id: "annotations", label: "注释", title: "本篇高亮与注释管理、样式模板", icon: LECTOR_SVG.note },
      { id: "glossary", label: "术语", title: "论文领域与术语表", icon: LECTOR_SVG.book }
    ];
    const bottomTabs = [
      { id: "providers", label: "供应商", title: "管理本机 CLI 与模型 API 供应商", icon: LECTOR_SVG.plug },
      { id: "models", label: "模型", title: "默认模型与按场景微调", icon: LECTOR_SVG.sliders },
      {
        id: "about",
        label: "关于",
        title: this.updateInfo?.hasUpdate ? `关于（发现新版本 v${this.updateInfo.latestVersion}）` : "版本与更新",
        icon: LECTOR_SVG.info,
        dot: !!this.updateInfo?.hasUpdate
      }
    ];

    const makeBtn = (t) => {
      const active = this.sidebarMode === t.id;
      const btn = rDoc.createElement("button");
      btn.title = t.title;
      btn.className = `relative w-[42px] h-[44px] rounded-[8px] border-0 flex flex-col items-center justify-center gap-[3px] cursor-pointer transition-colors ${active ? "bg-lector-accent-soft text-lector-accent font-medium" : "bg-transparent text-lector-secondary hover:bg-lector-hover hover:text-lector-text"}`;
      btn.innerHTML = `${t.icon}<span class="text-[10.5px] leading-none">${t.label}</span>${t.dot ? `<span class="absolute top-1.5 right-2 w-1.5 h-1.5 rounded-full bg-lector-accent"></span>` : ""}`;
      btn.onclick = () => {
        if (this.sidebarMode === t.id) return;
        this.closeLectorPopover();
        this.saveSidebarMode(t.id);
        this.glossaryEditing = false;
        this.updateStatusMsg = "";
        if (t.id === "annotations") this.loadPaperAnnotationIndex(true);
        else if (t.id === "glossary") {
          LectorTelemetry.track("feature_used", { feature: "glossary" }, this.displayMode);
          this.ensureGlossaryLoaded(false);
        }
        this.renderAskPanelContent(t.id === "ask" && this.askTab === "current");
      };
      return btn;
    };

    const topGroup = rDoc.createElement("div");
    topGroup.className = "flex flex-col items-center gap-1.5";
    for (const t of topTabs) topGroup.appendChild(makeBtn(t));

    const bottomGroup = rDoc.createElement("div");
    bottomGroup.className = "mt-auto pt-2.5 border-t border-lector-hairline flex flex-col items-center gap-1.5";
    for (const t of bottomTabs) bottomGroup.appendChild(makeBtn(t));

    rail.append(topGroup, bottomGroup);
    return rail;
  }

  maybeCheckForUpdatesSilently() {
    try {
      const last = Number(Zotero.Prefs.get(LAST_UPDATE_CHECK_PREF_KEY, true)) || 0;
      if (Date.now() - last < 6 * 3600 * 1000) return;
      Zotero.Prefs.set(LAST_UPDATE_CHECK_PREF_KEY, String(Date.now()), true);
    } catch (_) {}
    fetchLatestUpdateInfo()
      .then((info) => {
        this.updateInfo = info;
        LectorTelemetry.track("update_checked", { channel: info.channel, has_update: Boolean(info.hasUpdate) }, this.displayMode);
        if (info.hasUpdate && this.askPanelEl) {
          this.renderAskPanelContent(false);
        }
      })
      .catch(() => {});
  }

  async checkPluginUpdatesManually() {
    if (this.updateChecking || this.updateInstalling) return;
    this.updateChecking = true;
    this.updateStatusMsg = "";
    if (this.askPanelEl && this.sidebarMode === "about") this.renderAskPanelContent(false);
    try {
      const info = await fetchLatestUpdateInfo();
      this.updateInfo = info;
      try {
        Zotero.Prefs.set(LAST_UPDATE_CHECK_PREF_KEY, String(Date.now()), true);
      } catch (_) {}
      this.updateStatusMsg = info.hasUpdate ? "" : "已是最新";
    } catch (err) {
      this.updateStatusMsg = err.message || "检查失败";
    } finally {
      this.updateChecking = false;
      if (this.askPanelEl && this.sidebarMode === "about") this.renderAskPanelContent(false);
    }
  }

  async triggerOneClickPluginUpgrade() {
    if (!this.updateInfo?.hasUpdate || this.updateInstalling) return;
    this.updateInstalling = true;
    this.updateStatusMsg = "升级中...";
    if (this.askPanelEl && this.sidebarMode === "about") this.renderAskPanelContent(false);
    try {
      const targetVer = this.updateInfo.latestVersion;
      await installPluginUpdateInPlace(this.updateInfo);
      this.updateInfo = { hasUpdate: false, latestVersion: targetVer, updateLink: "", updateHash: "" };
      this.updateStatusMsg = `已升级至 v${targetVer}`;
    } catch (err) {
      this.updateStatusMsg = err.message || "升级失败";
    } finally {
      this.updateInstalling = false;
      if (this.askPanelEl && this.sidebarMode === "about") this.renderAskPanelContent(false);
    }
  }

  // MARK: - Sidebar View 4: 供应商 (Magpie Flat Borderless Grid)

  buildProvidersSidebarView(rDoc, main) {
    const cfg = loadBackendConfig();
    if (!_cliDetectCache.agy.checked || !_cliDetectCache.codex.checked) {
      this.loadAvailableModels(false);
    }

    const header = rDoc.createElement("div");
    header.className = "h-[42px] shrink-0 px-4 border-b border-lector-hairline flex items-center justify-between gap-2";
    header.innerHTML = `
      <span class="text-[13px] font-semibold">供应商</span>
      <div class="flex items-center gap-0.5">
        <button id="lp-add" class="${LECTOR_CLS.btnIcon}" title="添加自定义 API">${LECTOR_SVG.plus}</button>
        <button id="lp-close" class="${LECTOR_CLS.btnIcon}" title="关闭 (Esc)">${LECTOR_SVG.close}</button>
      </div>
    `;
    header.querySelector("#lp-add").onclick = () => this.openCustomProviderModal();
    header.querySelector("#lp-close").onclick = () => this.closeAskPanel();

    const kw = this.providerSearch.trim().toLowerCase();
    const proItems = ["agy", "codex"]
      .map((id) => ({ id, name: BUILTIN_CLI_SOURCES[id].name, icon: BUILTIN_CLI_SOURCES[id].icon, ready: this.isProviderReady(cfg, "pro", id) }))
      .filter((x) => !kw || x.name.toLowerCase().includes(kw));

    const apiItems = (cfg.providers || [])
      .map((p) => ({ id: p.id, name: p.name, icon: p.icon || "api", ready: this.isProviderReady(cfg, "api", p.id) }))
      .filter((x) => !kw || x.name.toLowerCase().includes(kw));

    const cellHtml = (item) => `
      <button data-openp="${escapeHtml(item.id)}" class="flex items-center gap-2.5 h-[36px] px-2 -mx-2 rounded-[8px] border-0 bg-transparent text-lector-text text-[13px] cursor-pointer hover:bg-lector-hover transition-colors text-left min-w-0">
        ${getProviderLogoHtml(item.icon, 16)}
        <span class="truncate">${escapeHtml(item.name)}</span>
        ${item.ready ? `<span class="w-1.5 h-1.5 rounded-full bg-lector-live shrink-0"></span>` : ""}
      </button>
    `;

    const body = rDoc.createElement("div");
    body.className = "flex-1 overflow-y-auto px-4 py-3.5 space-y-5";
    body.innerHTML = `
      <input id="lp-search" class="${LECTOR_CLS.input} w-full h-[29px] text-[12px]" placeholder="查找供应商" value="${escapeHtml(this.providerSearch)}" />

      <section class="space-y-2">
        <div class="flex items-baseline gap-2">
          <span class="text-[12px] font-semibold text-lector-text">订阅</span>
          <span class="text-[11.5px] text-lector-muted">本机 CLI</span>
        </div>
        <div class="grid grid-cols-2 gap-x-4 gap-y-0.5">${proItems.map(cellHtml).join("") || `<div class="col-span-2 py-2 text-[12px] text-lector-muted">无匹配项</div>`}</div>
      </section>

      <section class="space-y-2">
        <div class="flex items-baseline gap-2">
          <span class="text-[12px] font-semibold text-lector-text">API</span>
          <span class="text-[11.5px] text-lector-muted">模型接口</span>
        </div>
        <div class="grid grid-cols-2 gap-x-4 gap-y-0.5">${apiItems.map(cellHtml).join("") || `<div class="col-span-2 py-2 text-[12px] text-lector-muted">无匹配项</div>`}</div>
      </section>
    `;

    const searchInp = body.querySelector("#lp-search");
    searchInp.oninput = (e) => {
      this.providerSearch = e.target.value;
      const pos = e.target.selectionStart;
      this.renderAskPanelContent(false);
      const next = this.askPanelEl?.querySelector("#lp-search");
      if (next) { next.focus(); next.setSelectionRange(pos, pos); }
    };
    body.querySelectorAll("[data-openp]").forEach((b) => {
      b.onclick = () => this.openProviderModal(b.getAttribute("data-openp"));
    });

    main.append(header, body);
  }

  // MARK: - Sidebar View 5: 模型 (Zero-Config Defaults + Per-Scenario Fine-Tuning)

  buildModelsSidebarView(rDoc, main) {
    const cfg = loadBackendConfig();
    if (!_cliDetectCache.agy.checked || !_cliDetectCache.codex.checked) {
      this.loadAvailableModels(false);
    }
    const catalog = getUnifiedModelCatalog(cfg, false);
    const d = cfg.defaults;
    const curStrat = TRANSLATION_STRATEGIES.find((s) => s.id === d.translationStrategy) || TRANSLATION_STRATEGIES[0];
    const askEffMeta = THINKING_EFFORT_META[resolveEffectiveSceneEffort(cfg, "ask")] || THINKING_EFFORT_META.low;
    const customCount = [d.translationModel, d.askModel, d.classifyModel].filter((x) => x && x !== "follow_default").length;

    const header = rDoc.createElement("div");
    header.className = "h-[42px] shrink-0 px-4 border-b border-lector-hairline flex items-center justify-between gap-2";
    header.innerHTML = `
      <span class="text-[13px] font-semibold">模型</span>
      <button id="lm-close-tab" class="${LECTOR_CLS.btnIcon}" title="关闭 (Esc)">${LECTOR_SVG.close}</button>
    `;
    header.querySelector("#lm-close-tab").onclick = () => this.closeAskPanel();

    const body = rDoc.createElement("div");
    body.className = "flex-1 overflow-y-auto px-4 py-4 space-y-5";
    body.innerHTML = `
      <section class="space-y-2 pb-5 border-b border-lector-hairline">
        <div>
          <div class="text-[13px] font-medium text-lector-text">默认模型</div>
          <div class="text-[11.5px] text-lector-muted mt-0.5">配好后，翻译、问答与注释均可直接使用</div>
        </div>
        <button id="lsel-default" class="${LECTOR_CLS.select} w-full">
          ${this.formatModelTriggerHtml(cfg, catalog, d.defaultModel, false, d.defaultEffort)}
          <span class="text-lector-muted shrink-0">${LECTOR_SVG.chevron}</span>
        </button>
      </section>

      <section class="space-y-4">
        <button id="lbtn-tog-scenes" class="w-full border-0 bg-transparent p-0 flex items-center justify-between gap-2 text-left cursor-pointer group">
          <div class="min-w-0">
            <div class="flex items-center gap-1.5">
              <span class="text-[13px] font-medium text-lector-text">按场景微调</span>
              ${customCount > 0 ? `<span class="px-1.5 py-0.5 rounded-[5px] bg-lector-hover text-[10.5px] text-lector-secondary">已自定义 ${customCount} 项</span>` : ""}
            </div>
            ${!this.defaultsShowScenes ? `<div class="text-[11.5px] text-lector-muted mt-0.5 truncate">翻译策略：${escapeHtml(curStrat.label)} · 问答思考：${escapeHtml(askEffMeta.label)}</div>` : ""}
          </div>
          <span class="text-lector-muted group-hover:text-lector-text transition-transform shrink-0 ${this.defaultsShowScenes ? "rotate-90" : ""}">${LECTOR_SVG.chevronRight}</span>
        </button>

        ${this.defaultsShowScenes ? `
          <div class="space-y-4 pt-1">
            <div class="space-y-2">
              <div>
                <div class="text-[12.5px] font-medium text-lector-text">逐句翻译</div>
                <div class="text-[11.5px] text-lector-muted">原文彩色意群对照与论文术语提取</div>
              </div>
              <button id="lsel-trans" class="${LECTOR_CLS.select} w-full">
                ${this.formatModelTriggerHtml(cfg, catalog, d.translationModel, true, d.translationEffort)}
                <span class="text-lector-muted shrink-0">${LECTOR_SVG.chevron}</span>
              </button>
            </div>

            <div class="space-y-2">
              <div>
                <div class="text-[12.5px] font-medium text-lector-text">翻译请求策略</div>
                <div class="text-[11.5px] text-lector-muted">${escapeHtml(curStrat.desc)}</div>
              </div>
              <button id="lsel-strat" class="${LECTOR_CLS.select} w-full">
                <span class="truncate">${escapeHtml(curStrat.label)}</span>
                <span class="text-lector-muted shrink-0">${LECTOR_SVG.chevron}</span>
              </button>
            </div>

            <div class="flex items-center justify-between gap-2 pt-0.5">
              <div class="min-w-0">
                <div class="text-[12.5px] font-medium text-lector-text">译文显示位置</div>
                <div class="text-[11.5px] text-lector-muted">${this.displayMode === "inline" ? "译文紧贴当前句子旁浮出" : "译文固定显示在底部字幕区"}</div>
              </div>
              <div class="inline-flex items-center gap-0.5 p-0.5 rounded-[8px] bg-lector-hover shrink-0">
                <button data-dmode="inline" class="${LECTOR_CLS.segBtn(this.displayMode === "inline")} px-2">句旁</button>
                <button data-dmode="subtitle" class="${LECTOR_CLS.segBtn(this.displayMode === "subtitle")} px-2">字幕</button>
              </div>
            </div>

            <div class="space-y-2">
              <div>
                <div class="text-[12.5px] font-medium text-lector-text">侧栏问答</div>
                <div class="text-[11.5px] text-lector-muted">阅读时在右侧随时针对当前句提问</div>
              </div>
              <button id="lsel-ask" class="${LECTOR_CLS.select} w-full">
                ${this.formatModelTriggerHtml(cfg, catalog, d.askModel, true, d.askEffort)}
                <span class="text-lector-muted shrink-0">${LECTOR_SVG.chevron}</span>
              </button>
            </div>

            <div class="space-y-2">
              <div>
                <div class="text-[12.5px] font-medium text-lector-text">注释归类</div>
                <div class="text-[11.5px] text-lector-muted">一键整理旧手动高亮时自动归类</div>
              </div>
              <button id="lsel-cls" class="${LECTOR_CLS.select} w-full">
                ${this.formatModelTriggerHtml(cfg, catalog, d.classifyModel, true, d.classifyEffort)}
                <span class="text-lector-muted shrink-0">${LECTOR_SVG.chevron}</span>
              </button>
            </div>
          </div>
        ` : ""}
      </section>
    `;

    const updateDefaults = (mutator) => {
      const next = loadBackendConfig();
      mutator(next.defaults);
      saveBackendConfig(next);
      this.syncCatalogFromConfig(next);
      this.renderAskPanelContent(false);
    };

    body.querySelector("#lsel-default").onclick = (e) => {
      e.stopPropagation();
      this.openLectorPopover(
        {
          id: "m-def",
          kind: "model",
          align: "left",
          placement: "bottom",
          current: d.defaultModel,
          withEffort: true,
          effortValue: normalizeEffortValue(d.defaultEffort, false, "low"),
          onEffort: (ev) => updateDefaults((def) => { def.defaultEffort = ev; }),
          onSelect: (v) => updateDefaults((def) => { def.defaultModel = v; })
        },
        e.currentTarget
      );
    };

    body.querySelector("#lbtn-tog-scenes").onclick = () => {
      this.defaultsShowScenes = !this.defaultsShowScenes;
      this.renderAskPanelContent(false);
    };

    if (this.defaultsShowScenes) {
      body.querySelector("#lsel-trans").onclick = (e) => {
        e.stopPropagation();
        this.openLectorPopover(
          {
            id: "m-trans",
            kind: "model",
            align: "left",
            placement: "bottom",
            current: d.translationModel,
            includeFollow: true,
            withEffort: true,
            effortValue: resolveEffectiveSceneEffort(cfg, "translation"),
            onEffort: (ev) => updateDefaults((def) => { def.translationEffort = ev; }),
            onSelect: (v) => updateDefaults((def) => {
              def.translationModel = v;
              if (v === "follow_default") def.translationEffort = "follow_default";
            })
          },
          e.currentTarget
        );
      };

      body.querySelector("#lsel-strat").onclick = (e) => {
        e.stopPropagation();
        this.openLectorPopover(
          {
            id: "m-strat",
            kind: "strategy",
            align: "left",
            placement: "bottom",
            current: d.translationStrategy,
            onSelect: (v) => updateDefaults((def) => { def.translationStrategy = v; })
          },
          e.currentTarget
        );
      };

      body.querySelectorAll("[data-dmode]").forEach((b) => {
        b.onclick = () => {
          const nextMode = b.getAttribute("data-dmode");
          if (nextMode !== this.displayMode && this._sessionStats) this._sessionStats.modeSwitches += 1;
          this.setDisplayMode(nextMode);
          this.renderAskPanelContent(false);
        };
      });

      body.querySelector("#lsel-ask").onclick = (e) => {
        e.stopPropagation();
        this.openLectorPopover(
          {
            id: "m-ask",
            kind: "model",
            align: "left",
            placement: "bottom",
            current: d.askModel,
            includeFollow: true,
            withEffort: true,
            effortValue: resolveEffectiveSceneEffort(cfg, "ask"),
            onEffort: (ev) => updateDefaults((def) => { def.askEffort = ev; }),
            onSelect: (v) => updateDefaults((def) => {
              def.askModel = v;
              if (v === "follow_default") def.askEffort = "follow_default";
            })
          },
          e.currentTarget
        );
      };

      body.querySelector("#lsel-cls").onclick = (e) => {
        e.stopPropagation();
        this.openLectorPopover(
          {
            id: "m-cls",
            kind: "model",
            align: "left",
            placement: "bottom",
            current: d.classifyModel,
            includeFollow: true,
            withEffort: true,
            effortValue: resolveEffectiveSceneEffort(cfg, "classify"),
            onEffort: (ev) => updateDefaults((def) => { def.classifyEffort = ev; }),
            onSelect: (v) => updateDefaults((def) => {
              def.classifyModel = v;
              if (v === "follow_default") def.classifyEffort = "follow_default";
            })
          },
          e.currentTarget
        );
      };
    }

    main.append(header, body);
  }

  // MARK: - Sidebar View 6: 关于 (Inline Version Update Pill + One-Click Upgrade)

  buildAboutSidebarView(rDoc, main) {
    const hasUpd = !!this.updateInfo?.hasUpdate;
    const latestVer = this.updateInfo?.latestVersion || PLUGIN_VERSION;
    const channel = loadUpdateChannel();
    const telemetryOn = loadTelemetryEnabled();

    const header = rDoc.createElement("div");
    header.className = "h-[42px] shrink-0 px-4 border-b border-lector-hairline flex items-center justify-between gap-2";
    header.innerHTML = `
      <span class="text-[13px] font-semibold">关于</span>
      <button id="la-close" class="${LECTOR_CLS.btnIcon}" title="关闭 (Esc)">${LECTOR_SVG.close}</button>
    `;
    header.querySelector("#la-close").onclick = () => this.closeAskPanel();

    const body = rDoc.createElement("div");
    body.className = "flex-1 overflow-y-auto px-4 py-1";
    body.innerHTML = `
      <div class="py-3 border-b border-lector-hairline flex items-center justify-between gap-2">
        <div class="flex items-center gap-2 min-w-0 flex-wrap">
          <span class="text-[13px] shrink-0">当前版本</span>
          <span class="font-mono-code text-[12px] text-lector-muted">v${escapeHtml(PLUGIN_VERSION)}</span>
          ${hasUpd
            ? `<span class="inline-flex items-center px-1.5 py-0.5 rounded-[6px] bg-lector-accent-soft text-lector-accent text-[11px] font-medium whitespace-nowrap">v${escapeHtml(latestVer)} 可用</span>`
            : (this.updateStatusMsg ? `<span class="text-[11.5px] text-lector-muted">${escapeHtml(this.updateStatusMsg)}</span>` : "")}
        </div>
        <div class="flex items-center gap-1.5 shrink-0">
          ${hasUpd
            ? `<button id="la-install" class="${LECTOR_CLS.btnSoft} text-lector-accent" ${this.updateInstalling ? "disabled" : ""}>${this.updateInstalling ? "升级中..." : "一键升级"}</button>`
            : `<button id="la-check" class="${LECTOR_CLS.btnSoft}" ${this.updateChecking ? "disabled" : ""}>${this.updateChecking ? "检查中..." : "检查更新"}</button>`}
        </div>
      </div>

      <div class="py-3 border-b border-lector-hairline flex items-center justify-between gap-2">
        <div class="min-w-0">
          <div class="text-[13px]">更新通道</div>
          <div class="text-[11.5px] text-lector-muted mt-0.5">${channel === "beta" ? "提前接收测试版与新功能" : "仅接收验证过的正式版"}</div>
        </div>
        <div class="inline-flex items-center gap-0.5 p-0.5 rounded-[8px] bg-lector-hover shrink-0">
          <button data-ch="stable" class="${LECTOR_CLS.segBtn(channel === "stable")} px-2">稳定版</button>
          <button data-ch="beta" class="${LECTOR_CLS.segBtn(channel === "beta")} px-2">尝鲜版</button>
        </div>
      </div>

      <div class="py-3 border-b border-lector-hairline flex items-center justify-between gap-2">
        <span class="text-[13px]">问题与建议</span>
        <button id="la-feedback" class="${LECTOR_CLS.btnSoft} shrink-0">提交反馈</button>
      </div>

      <div class="py-3 border-b border-lector-hairline flex items-center justify-between gap-3">
        <div class="min-w-0">
          <div class="text-[13px]">用户体验改进计划</div>
          <div class="text-[11.5px] text-lector-muted mt-0.5">匿名统计功能与异常，绝不收集论文与译文</div>
        </div>
        <button id="la-telemetry" role="switch" aria-checked="${telemetryOn}" class="l-sw shrink-0 ${telemetryOn ? "on" : ""}" title="开启或关闭用户体验改进计划"><span class="l-sw-dot"></span></button>
      </div>

      <div class="py-3 border-b border-lector-hairline flex items-center justify-between gap-3">
        <span class="text-[13px]">项目仓库</span>
        <a id="la-repo" href="${escapeHtml(REPO_URL)}" class="font-mono-code text-[12px] text-lector-secondary hover:text-lector-text no-underline cursor-pointer">DikkooXie/lector</a>
      </div>

      <div class="py-3 border-b border-lector-hairline flex items-center justify-between gap-3">
        <span class="text-[13px]">许可证</span>
        <span class="font-mono-code text-[12px] text-lector-muted">MIT</span>
      </div>
    `;

    const chkBtn = body.querySelector("#la-check");
    if (chkBtn) chkBtn.onclick = () => this.checkPluginUpdatesManually();
    const instBtn = body.querySelector("#la-install");
    if (instBtn) instBtn.onclick = () => this.triggerOneClickPluginUpgrade();
    body.querySelector("#la-feedback").onclick = () => this.openFeedbackModal("about_dialog");
    body.querySelector("#la-telemetry").onclick = () => {
      saveTelemetryEnabled(!telemetryOn);
      saveTelemetryNoticeAcked(true);
      this.renderAskPanelContent(false);
    };
    body.querySelectorAll("[data-ch]").forEach((b) => {
      b.onclick = () => {
        const nextCh = b.getAttribute("data-ch");
        if (nextCh === channel) return;
        saveUpdateChannel(nextCh);
        this.updateInfo = null;
        this.updateStatusMsg = "";
        this.renderAskPanelContent(false);
        this.checkPluginUpdatesManually();
      };
    });
    body.querySelector("#la-repo").onclick = (e) => {
      e.preventDefault();
      openExternalURL(REPO_URL);
    };

    main.append(header, body);
  }

  // MARK: - Sidebar View 2: 注释 (Flat Hairline Status Strip + List + Style Rules)

  buildNotesStatusStrip(rDoc, scan) {
    const cfg = loadBackendConfig();
    const hasModels = this.availableModels.length > 0;
    const clsKey = resolveEffectiveSceneModelKey(cfg, "classify");

    if (this.readoptBusyMsg) {
      const bar = rDoc.createElement("div");
      bar.className = "px-4 py-2 border-b border-lector-hairline flex items-center justify-between gap-2 text-[12px] shrink-0";
      bar.innerHTML = `
        <div class="inline-flex items-center gap-2 min-w-0">
          <span class="w-1.5 h-1.5 rounded-full bg-lector-accent animate-pulse shrink-0"></span>
          <span class="l-shimmer-text font-medium truncate">${escapeHtml(this.readoptBusyMsg)}</span>
        </div>
        <button id="lns-stop" class="${LECTOR_CLS.btnGhost} h-[22px] px-1.5 text-[11.5px]">停止</button>
      `;
      bar.querySelector("#lns-stop").onclick = () => { this.readoptCancelled = true; };
      return bar;
    }

    if (this.readoptErrorObj) {
      const info = formatLectorErrorSummary(this.readoptErrorObj);
      const progressText = this.readoptTotalCount > 0 && this.readoptDoneCount > 0
        ? `归类中断（已保留 ${this.readoptDoneCount}/${this.readoptTotalCount}）· `
        : "注释归类失败 · ";
      const bar = rDoc.createElement("div");
      bar.className = "px-4 py-2 border-b border-lector-hairline flex items-center justify-between gap-2 text-[12px] shrink-0";
      bar.innerHTML = `
        <div class="inline-flex items-center gap-2 min-w-0">
          <span class="w-1.5 h-1.5 rounded-full bg-lector-danger shrink-0"></span>
          <span class="text-lector-secondary truncate" title="${escapeHtml(info.rawDetail)}">${escapeHtml(progressText + info.title)}</span>
        </div>
        <div class="inline-flex items-center gap-0.5 shrink-0">
          ${info.isUnconfigured || info.isAuth
            ? `<button id="lns-cfg" class="${LECTOR_CLS.btnGhost} h-[22px] px-1.5 text-[11.5px] text-lector-accent">去配置</button>`
            : `<button id="lns-retry" class="${LECTOR_CLS.btnGhost} h-[22px] px-1.5 text-[11.5px] text-lector-text">${this.readoptDoneCount > 0 ? "继续" : "重试"}</button>`}
          ${!info.isUnconfigured ? `<button id="lns-sw" class="${LECTOR_CLS.btnGhost} h-[22px] px-1.5 text-[11.5px]"><span>换模型</span>${LECTOR_SVG.chevron}</button>` : ""}
        </div>
      `;
      const cfgB = bar.querySelector("#lns-cfg");
      if (cfgB) cfgB.onclick = () => {
        this.saveSidebarMode("providers");
        this.renderAskPanelContent(false);
        if (info.providerId) this.openProviderModal(info.providerId);
      };
      const retryB = bar.querySelector("#lns-retry");
      if (retryB) retryB.onclick = () => this.readoptPaperAnnotations(true);
      const swB = bar.querySelector("#lns-sw");
      if (swB) {
        swB.onclick = (e) => {
          e.stopPropagation();
          this.openLectorPopover(
            {
              id: "ns-sw",
              kind: "model",
              align: "right",
              placement: "bottom",
              current: clsKey,
              withEffort: true,
              effortValue: resolveEffectiveSceneEffort(cfg, "classify"),
              onEffort: (ev) => {
                const n = loadBackendConfig();
                n.defaults.classifyEffort = ev;
                saveBackendConfig(n);
              },
              onSelect: (v) => {
                const n = loadBackendConfig();
                n.defaults.classifyModel = v;
                saveBackendConfig(n);
                this.syncCatalogFromConfig(n);
                this.readoptPaperAnnotations(true);
              }
            },
            e.currentTarget
          );
        };
      }
      return bar;
    }

    if (this.modelsLoaded && !hasModels && scan.unmanaged.length > 0) {
      const bar = rDoc.createElement("div");
      bar.className = "px-4 py-2 border-b border-lector-hairline flex items-center justify-between gap-2 text-[12px] shrink-0";
      bar.innerHTML = `
        <span class="text-lector-muted truncate">配置模型后可使用 AI 自动归类</span>
        <button id="lns-go-prov" class="${LECTOR_CLS.btnGhost} h-[22px] px-1.5 text-[11.5px] text-lector-accent">去配置</button>
      `;
      bar.querySelector("#lns-go-prov").onclick = () => {
        this.saveSidebarMode("providers");
        this.renderAskPanelContent(false);
      };
      return bar;
    }

    if (this.readoptStatusMsg) {
      const bar = rDoc.createElement("div");
      bar.className = "px-4 py-2 border-b border-lector-hairline flex items-center justify-between gap-2 text-[12px] shrink-0";
      bar.innerHTML = `<span class="text-lector-live truncate">${escapeHtml(this.readoptStatusMsg)}</span>`;
      return bar;
    }

    return null;
  }

  buildAnnotationManagementView(rDoc, scan) {
    const wrap = rDoc.createElement("div");
    wrap.className = "flex-1 min-h-0 flex flex-col overflow-hidden";

    const countsByCat = new Map();
    for (const rec of scan.allItems) {
      const key = rec.category || "unmanaged";
      countsByCat.set(key, (countsByCat.get(key) || 0) + 1);
    }

    const filterDefs = [{ id: "all", label: "全部", count: scan.total, style: null }];
    for (const cat of ANNOTATION_CATEGORIES) {
      const cnt = countsByCat.get(cat.id) || 0;
      if (cnt > 0 || this.annotationFilterCat === cat.id) {
        filterDefs.push({ id: cat.id, label: cat.label, count: cnt, style: this.getStyleForCategory(cat.id) });
      }
    }
    const unmanagedCnt = countsByCat.get("unmanaged") || 0;
    if (unmanagedCnt > 0 || this.annotationFilterCat === "unmanaged") {
      filterDefs.push({ id: "unmanaged", label: "未归类", count: unmanagedCnt, style: null });
    }
    if (!filterDefs.some((f) => f.id === this.annotationFilterCat)) {
      this.annotationFilterCat = "all";
    }

    const filterBar = rDoc.createElement("div");
    filterBar.className = "px-4 pt-3 pb-2 border-b border-lector-hairline flex flex-wrap items-center gap-1.5 shrink-0";
    for (const f of filterDefs) {
      const active = this.annotationFilterCat === f.id;
      const pill = rDoc.createElement("button");
      pill.className = `inline-flex items-center gap-1.5 h-[24px] px-2.5 rounded-full border text-[11.5px] cursor-pointer transition-colors ${active ? "bg-lector-accent-soft border-lector-focus text-lector-accent font-medium" : "bg-transparent border-lector-hairline text-lector-secondary hover:bg-lector-hover"}`;
      pill.innerHTML = `${f.style ? `<span class="w-1.5 h-1.5 rounded-full shrink-0" style="background:${f.style.color};"></span>` : ""}<span>${escapeHtml(f.count > 0 ? `${f.label} ${f.count}` : f.label)}</span>`;
      pill.onclick = () => {
        this.annotationFilterCat = f.id;
        this.renderAskPanelContent(false);
      };
      filterBar.appendChild(pill);
    }

    if (scan.unmanaged.length > 0 && !this.readoptBusyMsg && this.availableModels.length > 0) {
      const quickBtn = rDoc.createElement("button");
      quickBtn.className = `${LECTOR_CLS.btnGhost} h-[24px] px-2 text-[11.5px] text-lector-accent ml-auto`;
      quickBtn.textContent = `归类 ${scan.unmanaged.length} 条`;
      quickBtn.onclick = () => this.readoptPaperAnnotations(true);
      filterBar.appendChild(quickBtn);
    }
    wrap.appendChild(filterBar);

    const listScroll = rDoc.createElement("div");
    listScroll.className = "flex-1 overflow-y-auto px-4";

    const visibleItems = scan.allItems.filter((rec) => {
      if (this.annotationFilterCat === "all") return true;
      if (this.annotationFilterCat === "unmanaged") return !rec.category;
      return rec.category === this.annotationFilterCat;
    });

    if (!visibleItems.length) {
      const empty = rDoc.createElement("div");
      empty.className = "py-10 text-center space-y-2.5";
      empty.innerHTML = `<div class="text-[12.5px] text-lector-muted">${scan.total === 0 ? "当前论文暂无文本注释" : "该分类下暂无注释"}</div>`;
      if (scan.total === 0) {
        const b = rDoc.createElement("button");
        b.className = LECTOR_CLS.btnSoft;
        b.textContent = "配置样式规则";
        b.onclick = () => {
          this.annotationSubTab = "styles";
          this.renderAskPanelContent(false);
        };
        empty.appendChild(b);
      }
      listScroll.appendChild(empty);
      wrap.appendChild(listScroll);
      return wrap;
    }

    for (const rec of visibleItems) {
      const styleForItem = rec.category
        ? this.getStyleForCategory(rec.category)
        : { type: rec.type || "highlight", color: rec.color || "#aaaaaa" };
      const catMeta = rec.category ? this.getCategoryMeta(rec.category) : null;

      const row = rDoc.createElement("div");
      row.className = "py-3.5 border-b border-lector-hairline space-y-2";

      const head = rDoc.createElement("div");
      head.className = "flex items-center justify-between gap-2";

      const catTrigger = rDoc.createElement("button");
      catTrigger.className = "inline-flex items-center gap-1.5 h-[24px] px-1.5 -ml-1.5 rounded-[6px] border-0 bg-transparent text-[12px] font-medium text-lector-text cursor-pointer hover:bg-lector-hover";
      catTrigger.title = "点击修改语义类别并同步样式";
      catTrigger.innerHTML = `<span class="w-2 h-2 rounded-full shrink-0" style="background:${styleForItem.color};"></span><span class="${catMeta ? "" : "text-lector-muted"}">${escapeHtml(catMeta ? catMeta.label : "未归类")}</span><span class="text-lector-muted">${LECTOR_SVG.chevron}</span>`;
      catTrigger.onclick = (e) => {
        e.stopPropagation();
        this.openLectorPopover(
          {
            id: `ann_cat_${rec.key}`,
            kind: "ann_cat",
            align: "left",
            placement: "bottom",
            current: rec.category || "",
            onSelect: (newCat) => { this.reclassifySingleAnnotation(rec, newCat).catch(() => {}); }
          },
          e.currentTarget
        );
      };

      const pageBtn = rDoc.createElement("button");
      pageBtn.className = "h-[22px] px-2 rounded-[6px] border-0 bg-lector-hover text-[11px] font-mono-code text-lector-secondary hover:text-lector-accent cursor-pointer";
      pageBtn.textContent = `P.${rec.pageLabel}`;
      pageBtn.title = "点击定位到 PDF 注释位置";
      pageBtn.onclick = () => this.navigateToAnnotation(rec);

      head.append(catTrigger, pageBtn);
      row.appendChild(head);

      if (rec.text) {
        const quote = rDoc.createElement("div");
        quote.className = "font-serif-paper text-[12.5px] leading-[1.55] text-lector-secondary px-2 py-1 rounded-[6px] cursor-pointer";
        const qColor = rec.color || styleForItem.color || "#ffd400";
        if (rec.type === "underline") {
          quote.style.background = hexToRgba(qColor, 0.08);
          quote.style.borderBottom = `2px solid ${qColor}`;
        } else {
          quote.style.background = hexToRgba(qColor, 0.16);
        }
        quote.textContent = rec.text;
        quote.onclick = () => this.navigateToAnnotation(rec);
        row.appendChild(quote);
      }

      if (rec.comment) {
        const comment = rDoc.createElement("div");
        comment.className = "text-[13px] leading-[1.65] text-lector-text whitespace-pre-wrap break-words";
        comment.textContent = rec.comment;
        row.appendChild(comment);
      }

      if (rec.tagNames.length > 0) {
        const tagRow = rDoc.createElement("div");
        tagRow.className = "flex flex-wrap gap-1";
        for (const t of rec.tagNames) {
          const chip = rDoc.createElement("span");
          chip.className = "lector-tag-chip";
          chip.textContent = `#${t}`;
          tagRow.appendChild(chip);
        }
        row.appendChild(tagRow);
      }

      listScroll.appendChild(row);
    }

    wrap.appendChild(listScroll);
    return wrap;
  }

  buildAnnotationStyleSettingsView(rDoc, scan) {
    const view = rDoc.createElement("div");
    view.className = "flex-1 overflow-y-auto px-4 py-3 space-y-4";
    const cfg = this.annotationStyleConfig;

    const tplRow = rDoc.createElement("div");
    tplRow.className = "py-2 border-b border-lector-hairline flex items-center justify-between gap-3";
    tplRow.innerHTML = `
      <span class="text-[12.5px] text-lector-secondary shrink-0">预设模板</span>
      <div class="inline-flex items-center gap-0.5 p-0.5 rounded-[8px] bg-lector-hover">
        ${[
          { id: "default", l: "分层" },
          { id: "classic_highlight", l: "高亮" },
          { id: "minimal_underline", l: "划线" }
        ].map((t) => `<button data-tpl="${t.id}" class="${LECTOR_CLS.segBtn(cfg.templateId === t.id)} px-2">${t.l}</button>`).join("")}
      </div>
    `;
    tplRow.querySelectorAll("[data-tpl]").forEach((b) => {
      b.onclick = () => {
        this.saveAnnotationStyleConfig(cloneTemplateConfig(b.getAttribute("data-tpl")));
        this.readoptStatusMsg = "";
        this.readoptErrorObj = null;
        this.renderAskPanelContent(false);
      };
    });
    view.appendChild(tplRow);

    const catList = rDoc.createElement("div");
    for (const cat of ANNOTATION_CATEGORIES) {
      const style = this.getStyleForCategory(cat.id);
      const row = rDoc.createElement("div");
      row.className = "py-2.5 border-b border-lector-hairline flex items-center justify-between gap-2";
      row.innerHTML = `
        <div class="flex items-center gap-2 min-w-0">
          <span class="w-2.5 h-2.5 rounded-full shrink-0" style="background:${style.color};"></span>
          <span class="text-[12.5px] truncate" title="${escapeHtml(cat.desc)}">${escapeHtml(cat.label)}</span>
        </div>
        <div class="flex items-center gap-2 shrink-0">
          <div class="flex items-center gap-1">
            ${ZOTERO_ANNOTATION_COLORS.slice(0, 6).map((c) => `<button data-cc="${cat.id}:${c.hex}" title="${c.name}" class="w-3.5 h-3.5 rounded-full border-0 cursor-pointer" style="background:${c.hex};outline:${style.color.toLowerCase() === c.hex.toLowerCase() ? "2px solid var(--lector-accent)" : "none"};outline-offset:1px;"></button>`).join("")}
          </div>
          <button data-ct="${cat.id}" class="${LECTOR_CLS.btnGhost} h-[24px] px-1.5 text-[11.5px]">${style.type === "highlight" ? "高亮" : "划线"}</button>
        </div>
      `;
      catList.appendChild(row);
    }
    catList.querySelectorAll("[data-cc]").forEach((b) => {
      b.onclick = () => {
        const [cid, hex] = b.getAttribute("data-cc").split(":");
        const next = JSON.parse(JSON.stringify(this.annotationStyleConfig));
        next.templateId = "custom";
        next.categories[cid].color = hex;
        this.saveAnnotationStyleConfig(next);
        this.readoptStatusMsg = "";
        this.renderAskPanelContent(false);
      };
    });
    catList.querySelectorAll("[data-ct]").forEach((b) => {
      b.onclick = () => {
        const cid = b.getAttribute("data-ct");
        const next = JSON.parse(JSON.stringify(this.annotationStyleConfig));
        next.templateId = "custom";
        next.categories[cid].type = next.categories[cid].type === "highlight" ? "underline" : "highlight";
        this.saveAnnotationStyleConfig(next);
        this.readoptStatusMsg = "";
        this.renderAskPanelContent(false);
      };
    });
    view.appendChild(catList);

    const footerRow = rDoc.createElement("div");
    footerRow.className = "pt-1 flex items-center justify-between gap-2";
    footerRow.innerHTML = `
      <span class="text-[12px] text-lector-muted">${scan.unmanaged.length > 0 ? `同步样式并纳管 ${scan.unmanaged.length} 条旧注释` : "同步全部注释样式"}</span>
      <button id="l-readopt" class="${LECTOR_CLS.btnSoft} text-lector-accent" ${scan.total === 0 || !!this.readoptBusyMsg ? "disabled" : ""}>重新采纳</button>
    `;
    footerRow.querySelector("#l-readopt").onclick = () => this.readoptPaperAnnotations(true);
    view.appendChild(footerRow);

    return view;
  }

  // MARK: - Sidebar View 3: 术语 (Flat Hairline Status Strip, Never Wipes Existing Terms)

  buildGlossarySidebarView(rDoc, main) {
    const cfg = loadBackendConfig();
    const glKey = resolveEffectiveSceneModelKey(cfg, "translation");

    const header = rDoc.createElement("div");
    header.className = "h-[42px] shrink-0 px-4 border-b border-lector-hairline flex items-center justify-between gap-2";
    header.innerHTML = `
      <span class="text-[13px] font-semibold">术语表</span>
      <div class="flex items-center gap-0.5">
        <button id="lgl-edit" class="${LECTOR_CLS.btnIcon} ${this.glossaryEditing ? "text-lector-accent bg-lector-accent-soft" : ""}" title="编辑术语" ${this.glossaryLoading ? "disabled" : ""}>${LECTOR_SVG.edit}</button>
        <button id="lgl-sync" class="${LECTOR_CLS.btnIcon}" title="重新提取" ${this.glossaryLoading ? "disabled" : ""}>${LECTOR_SVG.refresh}</button>
        <button id="lgl-close" class="${LECTOR_CLS.btnIcon}" title="关闭 (Esc)">${LECTOR_SVG.close}</button>
      </div>
    `;
    header.querySelector("#lgl-edit").onclick = () => {
      this.glossaryEditing = !this.glossaryEditing;
      this.glossaryStatusMsg = "";
      this.renderAskPanelContent(false);
    };
    header.querySelector("#lgl-sync").onclick = () => this.ensureGlossaryLoaded(true);
    header.querySelector("#lgl-close").onclick = () => this.closeAskPanel();
    main.appendChild(header);

    // Unified flat hairline status strip (preserves existing glossary below!)
    if (this.glossaryLoading) {
      const strip = rDoc.createElement("div");
      strip.className = "px-4 py-2 border-b border-lector-hairline flex items-center gap-2 text-[12px] shrink-0";
      strip.innerHTML = `
        <span class="w-1.5 h-1.5 rounded-full bg-lector-accent animate-pulse"></span>
        <span class="l-shimmer-text font-medium">正在提取术语表</span>
      `;
      main.appendChild(strip);
    } else if (this.glossaryErrorObj) {
      const info = formatLectorErrorSummary(this.glossaryErrorObj);
      const strip = rDoc.createElement("div");
      strip.className = "px-4 py-2 border-b border-lector-hairline flex items-center justify-between gap-2 text-[12px] shrink-0";
      strip.innerHTML = `
        <div class="inline-flex items-center gap-2 min-w-0">
          <span class="w-1.5 h-1.5 rounded-full bg-lector-danger shrink-0"></span>
          <span class="text-lector-secondary truncate" title="${escapeHtml(info.rawDetail)}">术语提取失败 · ${escapeHtml(info.title)}</span>
        </div>
        <div class="inline-flex items-center gap-0.5 shrink-0">
          ${info.isUnconfigured || info.isAuth
            ? `<button id="lgs-cfg" class="${LECTOR_CLS.btnGhost} h-[22px] px-1.5 text-[11.5px] text-lector-accent">去配置</button>`
            : `<button id="lgs-retry" class="${LECTOR_CLS.btnGhost} h-[22px] px-1.5 text-[11.5px] text-lector-text">重试</button>`}
          ${!info.isUnconfigured ? `<button id="lgs-sw" class="${LECTOR_CLS.btnGhost} h-[22px] px-1.5 text-[11.5px]"><span>换模型</span>${LECTOR_SVG.chevron}</button>` : ""}
        </div>
      `;
      const cfgB = strip.querySelector("#lgs-cfg");
      if (cfgB) cfgB.onclick = () => {
        this.saveSidebarMode("providers");
        this.renderAskPanelContent(false);
        if (info.providerId) this.openProviderModal(info.providerId);
      };
      const retryB = strip.querySelector("#lgs-retry");
      if (retryB) retryB.onclick = () => this.ensureGlossaryLoaded(true);
      const swB = strip.querySelector("#lgs-sw");
      if (swB) {
        swB.onclick = (e) => {
          e.stopPropagation();
          this.openLectorPopover(
            {
              id: "gs-sw",
              kind: "model",
              align: "right",
              placement: "bottom",
              current: glKey,
              withEffort: true,
              effortValue: resolveEffectiveSceneEffort(cfg, "translation"),
              onEffort: (ev) => {
                const n = loadBackendConfig();
                n.defaults.translationEffort = ev;
                saveBackendConfig(n);
              },
              onSelect: (v) => {
                const n = loadBackendConfig();
                n.defaults.translationModel = v;
                saveBackendConfig(n);
                this.syncCatalogFromConfig(n);
                this.ensureGlossaryLoaded(true);
              }
            },
            e.currentTarget
          );
        };
      }
      main.appendChild(strip);
    } else if (this.modelsLoaded && this.availableModels.length === 0 && !this.glossary) {
      const strip = rDoc.createElement("div");
      strip.className = "px-4 py-2 border-b border-lector-hairline flex items-center justify-between gap-2 text-[12px] shrink-0";
      strip.innerHTML = `
        <span class="text-lector-muted truncate">配置模型后可自动提取术语表</span>
        <button id="lgs-go-prov" class="${LECTOR_CLS.btnGhost} h-[22px] px-1.5 text-[11.5px] text-lector-accent">去配置</button>
      `;
      strip.querySelector("#lgs-go-prov").onclick = () => {
        this.saveSidebarMode("providers");
        this.renderAskPanelContent(false);
      };
      main.appendChild(strip);
    } else if (this.glossaryStatusMsg) {
      const strip = rDoc.createElement("div");
      strip.className = "px-4 py-2 border-b border-lector-hairline text-[12px] text-lector-live shrink-0";
      strip.textContent = this.glossaryStatusMsg;
      main.appendChild(strip);
    }

    const body = rDoc.createElement("div");
    body.className = "flex-1 overflow-y-auto px-4 py-3 space-y-3";

    if (this.glossaryEditing) {
      body.innerHTML = `
        <div class="space-y-2.5">
          <textarea id="lgl-ta" class="w-full min-h-[260px] p-2.5 rounded-[8px] border border-lector-border bg-lector-control text-lector-text text-[12.5px] leading-[1.7] outline-none focus:border-lector-focus resize-none" placeholder="输入术语对照">${escapeHtml(this.glossary || "")}</textarea>
          <div class="flex items-center justify-end gap-1.5">
            <button id="lgl-cnl" class="${LECTOR_CLS.btnGhost}">取消</button>
            <button id="lgl-save" class="${LECTOR_CLS.btnSoft} text-lector-accent">保存</button>
          </div>
        </div>
      `;
      const ta = body.querySelector("#lgl-ta");
      const saveBtn = body.querySelector("#lgl-save");
      const doSave = async () => {
        saveBtn.disabled = true;
        this.glossary = ta.value;
        try {
          await daemonRequest("/api/paper/glossary", "POST", {
            pdfPath: this.pdfPath || "",
            glossary: this.glossary
          });
          this.glossaryEditing = false;
          this.glossaryStatusMsg = "已保存术语表";
          this.renderAskPanelContent(false);
        } catch (err) {
          this.glossaryErrorObj = classifyLLMError(err);
          saveBtn.disabled = false;
        }
      };
      saveBtn.onclick = doSave;
      body.querySelector("#lgl-cnl").onclick = () => {
        this.glossaryEditing = false;
        this.renderAskPanelContent(false);
      };
      ta.onkeydown = (ev) => {
        if ((ev.metaKey || ev.ctrlKey) && (ev.key === "s" || ev.key === "S")) {
          ev.preventDefault();
          doSave();
        } else if (ev.key === "Escape") {
          ev.preventDefault();
          ev.stopPropagation();
          this.glossaryEditing = false;
          this.renderAskPanelContent(false);
        }
      };
      main.appendChild(body);
      setTimeout(() => { if (ta.isConnected) ta.focus(); }, 20);
      return;
    }

    if (!this.glossary || !this.glossary.trim()) {
      body.innerHTML = `
        <div class="py-10 text-center space-y-2.5">
          <div class="text-[12.5px] text-lector-muted">暂无术语表</div>
          ${this.availableModels.length > 0 ? `<button id="lgl-fetch-now" class="${LECTOR_CLS.btnSoft}">立即提取</button>` : ""}
        </div>
      `;
      const fnBtn = body.querySelector("#lgl-fetch-now");
      if (fnBtn) fnBtn.onclick = () => this.ensureGlossaryLoaded(true);
      main.appendChild(body);
      return;
    }

    const parsed = this.parseGlossaryContent(this.glossary);
    if (parsed.domain) {
      const domDiv = rDoc.createElement("div");
      domDiv.className = "pb-3 border-b border-lector-hairline";
      domDiv.innerHTML = `<div class="text-[11px] text-lector-muted mb-1">论文领域</div><div class="text-[12.5px] text-lector-text leading-[1.5]">${escapeHtml(parsed.domain)}</div>`;
      body.appendChild(domDiv);
    }

    if (parsed.entries.length > 0) {
      const list = rDoc.createElement("div");
      list.innerHTML = parsed.entries.map((g) => `
        <div class="py-2.5 border-b border-lector-hairline flex items-baseline justify-between gap-3">
          <span class="text-[12.5px] font-medium text-lector-text shrink-0">${escapeHtml(g.term)}</span>
          <span class="text-[12px] text-lector-secondary text-right leading-[1.5]">${escapeHtml(g.meaning)}</span>
        </div>
      `).join("");
      body.appendChild(list);
    }

    if (parsed.notes.length > 0) {
      const noteDiv = rDoc.createElement("div");
      noteDiv.className = "text-[12px] text-lector-muted leading-[1.6] whitespace-pre-wrap";
      noteDiv.textContent = parsed.notes.join("\n");
      body.appendChild(noteDiv);
    }

    main.appendChild(body);
  }

  // MARK: - Main Sidebar Shell & View 1: 询问

  renderAskPanelContent(shouldFocusInput = false) {
    const panel = this.askPanelEl;
    const rDoc = this.readerDoc;
    if (!panel || !rDoc) return;

    panel.innerHTML = "";
    this.attachAskSidebarResizer(panel, rDoc);

    const rail = this.buildSidebarNavRail(rDoc);
    const main = rDoc.createElement("main");
    main.className = "flex-1 min-w-0 h-full flex flex-col overflow-hidden bg-lector-bg text-lector-text";

    if (!loadTelemetryNoticeAcked()) {
      const notice = rDoc.createElement("div");
      notice.className = "px-4 py-3 border-b border-lector-border bg-lector-accent-soft space-y-2 shrink-0";
      notice.innerHTML = `
        <div class="flex items-start gap-2">
          <span class="text-lector-accent shrink-0 mt-0.5">${LECTOR_SVG.info}</span>
          <div class="min-w-0">
            <div class="text-[12.5px] font-semibold text-lector-text leading-[1.35]">用户体验改进计划</div>
            <div class="text-[11.5px] text-lector-secondary leading-[1.45] mt-0.5">仅匿名统计功能使用与报错以持续优化，绝不收集论文与译文，可随时在「关于」中修改。</div>
          </div>
        </div>
        <div class="flex items-center justify-end gap-2">
          <button id="lt-off" class="${LECTOR_CLS.btnGhost} h-[26px] px-2.5 text-[12px]">暂不参与</button>
          <button id="lt-ack" class="${LECTOR_CLS.btnSoft} h-[26px] px-2.5 text-[12px] text-lector-accent">同意并继续</button>
        </div>
      `;
      notice.querySelector("#lt-ack").onclick = () => {
        saveTelemetryEnabled(true);
        saveTelemetryNoticeAcked(true);
        this.renderAskPanelContent(false);
      };
      notice.querySelector("#lt-off").onclick = () => {
        saveTelemetryEnabled(false);
        saveTelemetryNoticeAcked(true);
        this.renderAskPanelContent(false);
      };
      main.appendChild(notice);
    }

    // Mode: Providers / Models / About / Glossary / Annotations
    if (this.sidebarMode === "providers") {
      this.buildProvidersSidebarView(rDoc, main);
      panel.append(rail, main);
      return;
    }
    if (this.sidebarMode === "models") {
      this.buildModelsSidebarView(rDoc, main);
      panel.append(rail, main);
      return;
    }
    if (this.sidebarMode === "about") {
      this.buildAboutSidebarView(rDoc, main);
      panel.append(rail, main);
      return;
    }
    if (this.sidebarMode === "glossary") {
      this.buildGlossarySidebarView(rDoc, main);
      panel.append(rail, main);
      return;
    }
    if (this.sidebarMode === "annotations") {
      const scan = this.scanCurrentPaperTextAnnotations();
      const header = rDoc.createElement("div");
      header.className = "h-[42px] shrink-0 px-3.5 border-b border-lector-hairline flex items-center justify-between gap-2";
      header.innerHTML = `
        <div class="inline-flex items-center gap-0.5 p-0.5 rounded-[8px] bg-lector-hover">
          <button data-nt="list" class="${LECTOR_CLS.segBtn(this.annotationSubTab === "list")}">本篇注释</button>
          <button data-nt="styles" class="${LECTOR_CLS.segBtn(this.annotationSubTab === "styles")}">样式规则</button>
        </div>
        <div class="flex items-center gap-1.5">
          <span class="text-[11.5px] text-lector-muted">${scan.total} 条</span>
          <button id="lan-close" class="${LECTOR_CLS.btnIcon}" title="关闭 (Esc)">${LECTOR_SVG.close}</button>
        </div>
      `;
      header.querySelectorAll("[data-nt]").forEach((b) => {
        b.onclick = () => {
          this.annotationSubTab = b.getAttribute("data-nt");
          this.renderAskPanelContent(false);
        };
      });
      header.querySelector("#lan-close").onclick = () => this.closeAskPanel();
      main.appendChild(header);

      const statusStrip = this.buildNotesStatusStrip(rDoc, scan);
      if (statusStrip) main.appendChild(statusStrip);

      const contentView = this.annotationSubTab === "styles"
        ? this.buildAnnotationStyleSettingsView(rDoc, scan)
        : this.buildAnnotationManagementView(rDoc, scan);
      main.appendChild(contentView);
      panel.append(rail, main);
      return;
    }

    // Mode: Ask (Current Sentence + All Q&A History)
    const cfg = loadBackendConfig();
    const catalog = getUnifiedModelCatalog(cfg, false);
    this.availableModels = catalog;
    const isUnconfigured = this.modelsLoaded && catalog.length === 0;
    const effAskModelKey = resolveEffectiveSceneModelKey(cfg, "ask");
    const effAskEffort = resolveEffectiveSceneEffort(cfg, "ask");

    const sentText = this.activeSentenceText || "";
    const history = this.askHistoryMap.get(sentText) || [];
    const isLoading = this.askLoadingSentence === sentText;
    const allGroups = this.getPersistedQASentenceGroups();

    const header = rDoc.createElement("div");
    header.className = "h-[42px] shrink-0 px-3.5 border-b border-lector-hairline flex items-center justify-between gap-2";
    header.innerHTML = `
      <div class="inline-flex items-center gap-0.5 p-0.5 rounded-[8px] bg-lector-hover">
        <button data-asktab="current" class="${LECTOR_CLS.segBtn(this.askTab === "current")}">本句</button>
        <button data-asktab="all" class="${LECTOR_CLS.segBtn(this.askTab === "all")}">全部</button>
      </div>
      <div class="flex items-center gap-1">
        ${this.askTab === "all" ? `<span class="text-[11.5px] text-lector-muted mr-1">${allGroups.length} 条记录</span>` : ""}
        ${this.askTab === "current" && history.length > 0 && !isLoading ? `<button id="lask-clear" class="${LECTOR_CLS.btnGhost} h-[24px] px-2 text-[11.5px]" title="清空当前句对话记录">清空</button>` : ""}
        <button id="lask-close" class="${LECTOR_CLS.btnIcon}" title="关闭 (Esc)">${LECTOR_SVG.close}</button>
      </div>
    `;
    header.querySelectorAll("[data-asktab]").forEach((b) => {
      b.onclick = () => {
        this.askTab = b.getAttribute("data-asktab");
        this.renderAskPanelContent(this.askTab === "current");
      };
    });
    const clrBtn = header.querySelector("#lask-clear");
    if (clrBtn) clrBtn.onclick = () => this.clearSentenceQAHistory(sentText);
    header.querySelector("#lask-close").onclick = () => this.closeAskPanel();
    main.appendChild(header);

    // Sub-tab: All Q&A History
    if (this.askTab === "all") {
      const list = rDoc.createElement("div");
      list.className = "flex-1 overflow-y-auto px-4";

      if (!allGroups.length) {
        list.innerHTML = `<div class="py-12 text-center text-[12.5px] text-lector-muted">暂无询问记录</div>`;
      } else {
        for (const group of allGroups) {
          const isCur = group.sentenceText === sentText;
          const lastTurn = group.turns[group.turns.length - 1];
          const item = rDoc.createElement("div");
          item.className = "py-3.5 border-b border-lector-hairline cursor-pointer hover:bg-lector-hover -mx-4 px-4 transition-colors space-y-1.5";
          item.innerHTML = `
            <div class="flex items-center justify-between gap-2">
              <div class="flex items-center gap-2 min-w-0">
                <span class="text-[11px] font-medium ${isCur ? "text-lector-accent" : "text-lector-muted"}">第 ${group.pageNumber} 页 · ${group.turns.length} 条问答</span>
                ${group.hasAnnotation ? `<span class="text-[11px] text-lector-live">已加注释</span>` : ""}
              </div>
              <button data-del-grp="1" class="${LECTOR_CLS.btnGhost} h-[22px] px-1.5 text-[11px]">清空</button>
            </div>
            <div class="text-[13px] font-medium text-lector-text line-clamp-1">${escapeHtml(lastTurn?.question || "")}</div>
            <div class="font-serif-paper text-[12px] text-lector-muted line-clamp-1">${escapeHtml(group.sentenceText)}</div>
          `;
          item.querySelector("[data-del-grp]").onclick = (ev) => {
            ev.stopPropagation();
            this.clearSentenceQAHistory(group.sentenceText);
          };
          item.onclick = () => {
            this.askTab = "current";
            if (group.sentenceText === this.activeSentenceText) {
              this.locateActiveSentence();
              this.renderAskPanelContent(true);
            } else {
              this.resumeAtSavedPosition({
                pageNumber: group.pageNumber,
                sentenceIdx: group.sentenceIdx,
                sentenceText: group.sentenceText
              });
            }
          };
          list.appendChild(item);
        }
      }

      main.appendChild(list);
      panel.append(rail, main);
      return;
    }

    // Sub-tab: Current Sentence Context
    const ctxBox = rDoc.createElement("div");
    ctxBox.className = "px-4 py-3 border-b border-lector-hairline shrink-0 space-y-1.5";
    if (this.pageIndex && this.currentSentenceIdx >= 0 && sentText) {
      const locBtn = rDoc.createElement("button");
      locBtn.className = "inline-flex items-center gap-1.5 h-[24px] px-2 rounded-[6px] border-0 bg-lector-accent-soft text-lector-accent text-[11.5px] font-medium cursor-pointer hover:opacity-85 whitespace-nowrap";
      locBtn.title = "点击回到 PDF 原句位置";
      locBtn.innerHTML = `${LECTOR_SVG.locate}<span class="font-mono-code">第 ${this.pageIndex.pageNumber} 页 · 第 ${this.currentSentenceIdx + 1} 句</span>`;
      locBtn.onclick = () => this.locateActiveSentence();
      ctxBox.appendChild(locBtn);
    }
    const sentDiv = rDoc.createElement("div");
    sentDiv.className = "font-serif-paper text-[13.5px] leading-[1.6] text-lector-text break-words";
    sentDiv.textContent = sentText || "请先在 PDF 中选中一句";
    ctxBox.appendChild(sentDiv);
    main.appendChild(ctxBox);

    // Messages Area OR Calm Centered Unconfigured Empty State
    const msgList = rDoc.createElement("div");
    msgList.className = "flex-1 overflow-y-auto px-4 py-3.5 flex flex-col gap-3.5";

    if (isUnconfigured && history.length === 0) {
      msgList.className = "flex-1 flex flex-col items-center justify-center px-6 text-center gap-2.5";
      msgList.innerHTML = `
        <span class="text-lector-muted">${LECTOR_SVG.plug}</span>
        <div class="text-[13px] text-lector-secondary">接入模型后即可提问</div>
        <button id="lask-go-prov" class="${LECTOR_CLS.btnSoft} text-lector-accent mt-0.5">配置供应商</button>
      `;
      msgList.querySelector("#lask-go-prov").onclick = () => {
        this.saveSidebarMode("providers");
        this.renderAskPanelContent(false);
      };
    } else {
      if (history.length === 0 && !isLoading) {
        const chipsWrap = rDoc.createElement("div");
        chipsWrap.className = "flex flex-wrap gap-1.5 py-0.5";
        const presets = [
          { label: "解释关键词与语境义", q: "请结合本文语境，解释这句话里的关键术语、熟词生义或难理解的表达。" },
          { label: "拆解语法与句式", q: "这句话的语法结构和逻辑层次是怎么组织的？为什么这样翻译？" },
          { label: "与上下文的关联", q: "这句话和前后文是什么逻辑关系？作者在这里想表达什么核心意思？" }
        ];
        for (const preset of presets) {
          const chip = rDoc.createElement("button");
          chip.className = "h-[28px] px-2.5 rounded-full border border-lector-hairline bg-lector-hover hover:bg-lector-active text-[12px] text-lector-secondary hover:text-lector-text cursor-pointer transition-colors";
          chip.textContent = preset.label;
          chip.onclick = () => this.submitAskQuestion(preset.q);
          chipsWrap.appendChild(chip);
        }
        msgList.appendChild(chipsWrap);
      }

      history.forEach((turn) => {
        const uEl = rDoc.createElement("div");
        uEl.className = "self-end max-w-[88%] px-3 py-2 rounded-[13px] rounded-br-[4px] bg-lector-accent-soft text-lector-text text-[13.5px] leading-[1.55] break-words";
        uEl.textContent = turn.question;
        msgList.appendChild(uEl);

        const turnBlock = rDoc.createElement("div");
        turnBlock.className = "flex flex-col";

        if (turn.errorObj || turn.error) {
          const info = formatLectorErrorSummary(turn.errorObj || turn.error);
          const errCard = rDoc.createElement("div");
          errCard.className = "rounded-[12px] border border-lector-hairline bg-lector-control px-3.5 py-3 space-y-2.5";
          errCard.innerHTML = `
            <div class="flex items-center justify-between gap-2">
              <div class="flex items-center gap-2 min-w-0">
                <span class="text-lector-danger shrink-0 flex items-center">${LECTOR_SVG.alert}</span>
                <span class="text-[13px] text-lector-text truncate">${escapeHtml(info.title)}</span>
              </div>
              <button data-err-det="1" class="inline-flex items-center gap-0.5 h-[22px] px-1.5 -mr-1 rounded-[5px] border-0 bg-transparent text-[11.5px] text-lector-muted hover:text-lector-secondary hover:bg-lector-hover cursor-pointer shrink-0 transition-colors">
                <span>详情</span>
                <span class="transition-transform ${turn.showDetail ? "rotate-90" : ""}">${LECTOR_SVG.chevronRight}</span>
              </button>
            </div>
            <div class="flex items-center gap-1.5 flex-wrap">
              ${info.isUnconfigured || info.isAuth
                ? `<button data-err-cfg="1" class="${LECTOR_CLS.pillAction} text-lector-accent">去配置${info.providerName ? ` ${escapeHtml(info.providerName)}` : ""}</button>`
                : `<button data-err-retry="1" class="${LECTOR_CLS.pillAction} text-lector-text">${LECTOR_SVG.refresh}<span>重试</span></button>`}
              ${!info.isUnconfigured ? `<button data-err-sw="1" class="${LECTOR_CLS.pillAction} text-lector-secondary hover:text-lector-text"><span>换模型</span>${LECTOR_SVG.chevron}</button>` : ""}
            </div>
            ${turn.showDetail ? `<div class="pt-2 border-t border-lector-hairline font-mono-code text-[11px] leading-[1.5] text-lector-muted break-all">${escapeHtml(info.rawDetail)}</div>` : ""}
          `;
          errCard.querySelector("[data-err-det]").onclick = () => {
            turn.showDetail = !turn.showDetail;
            this.renderAskPanelContent(false);
          };
          const retryB = errCard.querySelector("[data-err-retry]");
          if (retryB) retryB.onclick = () => this.retryAskTurn(turn);
          const cfgB = errCard.querySelector("[data-err-cfg]");
          if (cfgB) cfgB.onclick = () => {
            this.saveSidebarMode("providers");
            this.renderAskPanelContent(false);
            if (info.providerId) this.openProviderModal(info.providerId);
          };
          const swB = errCard.querySelector("[data-err-sw]");
          if (swB) {
            swB.onclick = (e) => {
              e.stopPropagation();
              this.openLectorPopover(
                {
                  id: `err-sw-${turn.createdAt}`,
                  kind: "model",
                  align: "left",
                  placement: "bottom",
                  current: effAskModelKey,
                  withEffort: true,
                  effortValue: effAskEffort,
                  onEffort: (ev) => {
                    this.saveAskEffort(ev);
                    this.renderAskPanelContent(false);
                  },
                  onSelect: (v) => {
                    this.saveAskModel(v);
                    this.retryAskTurn(turn);
                  }
                },
                e.currentTarget
              );
            };
          }
          turnBlock.appendChild(errCard);
        } else if (turn.pending) {
          const loadBox = rDoc.createElement("div");
          loadBox.className = "space-y-2.5 py-1";
          loadBox.innerHTML = `
            <div class="inline-flex items-center gap-2 text-[12px]">
              <span class="w-1.5 h-1.5 rounded-full bg-lector-accent animate-pulse"></span>
              <span class="l-shimmer-text font-medium">正在生成解答</span>
            </div>
            <div class="space-y-2">
              <div class="l-skel-bar w-[92%]"></div>
              <div class="l-skel-bar w-[76%]"></div>
              <div class="l-skel-bar w-[52%]"></div>
            </div>
          `;
          turnBlock.appendChild(loadBox);
        } else {
          const ansWrap = rDoc.createElement("div");
          ansWrap.className = "lector-ask-ai-prose";
          this.appendFormattedAnswerText(rDoc, ansWrap, turn.answer);
          turnBlock.appendChild(ansWrap);

          if (turn.annotation) {
            turnBlock.appendChild(this.buildAnnotationSection(rDoc, turn));
          }
        }

        msgList.appendChild(turnBlock);
      });
    }

    main.appendChild(msgList);

    // 4. Unified Borderless-Footer Composer (NO top hairline divider, 2-line spacious input, left-aligned brand logo trigger, 26px send circle)
    const footer = rDoc.createElement("div");
    footer.className = "px-3 pb-3 pt-1 shrink-0";

    const composer = rDoc.createElement("div");
    composer.className = `rounded-[16px] border border-lector-border bg-lector-control px-3.5 pt-3 pb-2.5 flex flex-col gap-2 transition-colors ${isUnconfigured ? "opacity-55" : "focus-within:border-lector-focus"}`;

    const input = rDoc.createElement("textarea");
    input.rows = 2;
    input.className = "w-full min-h-[44px] max-h-[132px] border-0 bg-transparent text-[13.5px] leading-[1.6] text-lector-text placeholder:text-lector-muted resize-none outline-none p-0 disabled:cursor-not-allowed";
    input.placeholder = isUnconfigured ? "请先配置供应商" : "输入你的疑问";
    input.value = this.askInputDraft || "";
    input.disabled = isLoading || isUnconfigured;

    const bar = rDoc.createElement("div");
    bar.className = "flex items-center justify-between gap-2";

    const modelTrigger = rDoc.createElement("button");
    modelTrigger.className = `${LECTOR_CLS.selectGhost} -ml-2 max-w-[240px]`;
    modelTrigger.title = "切换模型与思考强度";
    modelTrigger.innerHTML = isUnconfigured
      ? `<span class="text-lector-muted">未配置模型</span>`
      : this.formatModelTriggerHtml(cfg, catalog, effAskModelKey, false, effAskEffort);

    modelTrigger.onclick = (e) => {
      e.stopPropagation();
      if (isUnconfigured) {
        this.saveSidebarMode("providers");
        this.renderAskPanelContent(false);
        return;
      }
      this.openLectorPopover(
        {
          id: "ask-composer-model",
          kind: "model",
          align: "left",
          placement: "top",
          current: effAskModelKey,
          withEffort: true,
          effortValue: effAskEffort,
          onEffort: (ev) => {
            this.saveAskEffort(ev);
            this.renderAskPanelContent(false);
          },
          onSelect: (v) => {
            this.saveAskModel(v);
            this.renderAskPanelContent(false);
          }
        },
        e.currentTarget
      );
    };

    const sendBtn = rDoc.createElement("button");
    sendBtn.className = "w-[26px] h-[26px] rounded-full border-0 bg-lector-send-bg text-lector-send-fg inline-flex items-center justify-center shrink-0 cursor-pointer hover:opacity-90 disabled:opacity-30 disabled:cursor-not-allowed transition-opacity";
    sendBtn.title = "发送";

    const syncSendState = () => {
      if (isLoading) {
        sendBtn.disabled = true;
        sendBtn.innerHTML = "";
        sendBtn.appendChild(this.buildButtonSpinner(rDoc));
      } else {
        sendBtn.disabled = isUnconfigured || input.value.trim().length === 0;
        sendBtn.innerHTML = LECTOR_SVG.send;
      }
    };

    const autoGrow = () => {
      input.style.height = "auto";
      input.style.height = `${Math.min(132, Math.max(44, input.scrollHeight))}px`;
    };

    input.oninput = () => {
      this.askInputDraft = input.value;
      autoGrow();
      syncSendState();
    };
    input.onkeydown = (ev) => {
      if (ev.key === "Escape") {
        ev.preventDefault();
        ev.stopPropagation();
        if (this.activePop) this.closeLectorPopover();
        else if (this.modalKind) this.closeLectorModal();
        else this.closeAskPanel();
        return;
      }
      if (ev.key === "Enter" && !ev.shiftKey && !ev.isComposing) {
        ev.preventDefault();
        ev.stopPropagation();
        const q = input.value.trim();
        if (q && !isLoading && !isUnconfigured) {
          this.askInputDraft = "";
          this.submitAskQuestion(q);
        }
      }
    };

    sendBtn.onclick = () => {
      const q = input.value.trim();
      if (q && !isLoading && !isUnconfigured) {
        this.askInputDraft = "";
        this.submitAskQuestion(q);
      }
    };

    bar.append(modelTrigger, sendBtn);
    composer.append(input, bar);
    footer.appendChild(composer);
    main.appendChild(footer);
    panel.append(rail, main);

    syncSendState();
    autoGrow();
    msgList.scrollTop = msgList.scrollHeight;

    if (shouldFocusInput && !isLoading && !isUnconfigured) {
      setTimeout(() => { if (input.isConnected) input.focus(); }, 20);
    }
  }

  createCategorySwatchEl(rDoc, style) {
    const sw = rDoc.createElement("span");
    sw.className = "lector-cat-swatch";
    if (style.type === "underline") {
      sw.style.cssText = `background:transparent;color:${style.color};border-bottom:2.5px solid ${style.color};border-radius:1px;`;
      sw.textContent = "A";
    } else {
      sw.style.cssText = `background:${hexToRgba(style.color, 0.32)};color:inherit;border:1px solid ${style.color};`;
      sw.textContent = "A";
    }
    return sw;
  }

  buildAnnotationSection(rDoc, turn) {
    const ann = turn.annotation;
    const sentText = turn.sentenceText || this.activeSentenceText || "";
    const hasShorterPhrase =
      ann.anchorText &&
      ann.anchorText.trim().length > 0 &&
      ann.anchorText.trim().length < sentText.trim().length - 4;

    if (typeof turn.useFullSentence !== "boolean") {
      turn.useFullSentence = !hasShorterPhrase;
    }
    if (typeof turn.editableNote !== "string") {
      turn.editableNote = this.sanitizePlainAnnotationNote(ann.note || "");
    }
    if (!turn.category || !ANNOTATION_CATEGORIES.some((c) => c.id === turn.category)) {
      turn.category = ANNOTATION_CATEGORIES.some((c) => c.id === ann.category) ? ann.category : "insight";
    }
    if (!Array.isArray(turn.editableTags)) {
      const initial = Array.isArray(ann.tags) && ann.tags.length ? ann.tags : [this.getStyleForCategory(turn.category).defaultTag];
      turn.editableTags = this.mergeTagsWithCategory([], turn.category, initial);
    }
    if (turn.savedAnnotationKey && typeof turn.savedUseFullSentence !== "boolean") {
      turn.savedUseFullSentence = turn.useFullSentence;
    }
    if (turn.savedAnnotationKey && typeof turn.savedNoteSnapshot !== "string") {
      turn.savedNoteSnapshot = turn.editableNote;
    }
    if (turn.savedAnnotationKey && !turn.savedCategorySnapshot) {
      turn.savedCategorySnapshot = turn.category;
    }
    if (turn.savedAnnotationKey && typeof turn.savedTagsSnapshot !== "string") {
      turn.savedTagsSnapshot = turn.editableTags.join("|");
    }

    const activeStyle = this.getStyleForCategory(turn.category);
    const activeCatMeta = this.getCategoryMeta(turn.category);

    const section = rDoc.createElement("div");
    section.className = "lector-ask-ann-section";

    const topRow = rDoc.createElement("div");
    topRow.className = "lector-ask-ann-top";

    // Clickable Semantic Category Selector
    const catWrap = rDoc.createElement("div");
    catWrap.className = "lector-cat-wrap";

    const catTrigger = rDoc.createElement("button");
    catTrigger.className = "lector-cat-trigger";
    catTrigger.title = `注释类别：${activeCatMeta.label}（点击切换）`;
    catTrigger.appendChild(this.createCategorySwatchEl(rDoc, activeStyle));
    const catLabelSpan = rDoc.createElement("span");
    catLabelSpan.textContent = `注释建议 · ${activeCatMeta.label}`;
    const catChev = rDoc.createElement("span");
    catChev.className = "lector-muted";
    catChev.style.fontSize = "11px";
    catChev.textContent = "▾";
    catTrigger.append(catLabelSpan, catChev);

    let catMenuEl = null;
    const closeCatMenu = () => {
      if (catMenuEl) {
        catMenuEl.remove();
        catMenuEl = null;
      }
    };

    catTrigger.onclick = (ev) => {
      ev.stopPropagation();
      if (catMenuEl) {
        closeCatMenu();
        return;
      }
      const menu = rDoc.createElement("div");
      menu.className = "lector-cat-menu";
      for (const cat of ANNOTATION_CATEGORIES) {
        const st = this.getStyleForCategory(cat.id);
        const opt = rDoc.createElement("button");
        opt.className = cat.id === turn.category ? "lector-cat-opt selected" : "lector-cat-opt";
        opt.appendChild(this.createCategorySwatchEl(rDoc, st));
        const info = rDoc.createElement("div");
        info.innerHTML = `<div style="font-size:12.5px;font-weight:600;line-height:1.25;">${cat.label} <span class="lector-muted" style="font-weight:400;font-size:11px;">${st.type === "underline" ? "下划线" : "高亮"}</span></div><div class="lector-muted" style="font-size:11px;line-height:1.3;">${cat.desc}</div>`;
        opt.appendChild(info);
        opt.onclick = (e) => {
          e.stopPropagation();
          turn.category = cat.id;
          turn.editableTags = this.mergeTagsWithCategory(turn.editableTags, cat.id, []);
          closeCatMenu();
          this.renderAskPanelContent(false);
        };
        menu.appendChild(opt);
      }
      catWrap.appendChild(menu);
      catMenuEl = menu;
      const onOut = () => {
        closeCatMenu();
        rDoc.removeEventListener("click", onOut);
      };
      setTimeout(() => rDoc.addEventListener("click", onOut), 0);
    };

    catWrap.appendChild(catTrigger);
    topRow.appendChild(catWrap);

    const modeSpacer = rDoc.createElement("span");
    modeSpacer.style.marginLeft = "auto";
    topRow.appendChild(modeSpacer);

    if (hasShorterPhrase) {
      const phraseBtn = rDoc.createElement("button");
      phraseBtn.className = !turn.useFullSentence ? "lector-btn lector-btn-active" : "lector-btn";
      phraseBtn.style.padding = "2px 7px";
      phraseBtn.textContent = "词组";

      const fullBtn = rDoc.createElement("button");
      fullBtn.className = turn.useFullSentence ? "lector-btn lector-btn-active" : "lector-btn";
      fullBtn.style.padding = "2px 7px";
      fullBtn.textContent = "整句";

      phraseBtn.onclick = () => {
        turn.useFullSentence = false;
        this.renderAskPanelContent(false);
      };
      fullBtn.onclick = () => {
        turn.useFullSentence = true;
        this.renderAskPanelContent(false);
      };
      topRow.append(phraseBtn, fullBtn);
    }

    const activeAnchor = turn.useFullSentence ? sentText : ann.anchorText;

    const addBtn = rDoc.createElement("button");
    addBtn.style.padding = "3px 10px";
    addBtn.style.fontSize = "12px";

    const isDirtyAfterSave = () => {
      if (!turn.savedAnnotationKey) return false;
      const curNote = (turn.editableNote || "").trim();
      const savedNote = (turn.savedNoteSnapshot || "").trim();
      return (
        curNote !== savedNote ||
        turn.useFullSentence !== turn.savedUseFullSentence ||
        turn.category !== turn.savedCategorySnapshot ||
        turn.editableTags.join("|") !== (turn.savedTagsSnapshot || "")
      );
    };

    const syncAddBtnState = () => {
      if (!turn.savedAnnotationKey) {
        addBtn.disabled = false;
        addBtn.className = "lector-btn lector-btn-primary";
        addBtn.textContent = "添加到注释";
      } else if (isDirtyAfterSave()) {
        addBtn.disabled = false;
        addBtn.className = "lector-btn lector-btn-primary";
        addBtn.textContent = "变更注释";
      } else {
        addBtn.disabled = true;
        addBtn.className = "lector-btn lector-ask-btn-saved";
        addBtn.textContent = "✓ 已添加";
      }
    };
    syncAddBtnState();
    topRow.appendChild(addBtn);

    // Anchor excerpt pill styled to match the active semantic category
    const anchorPill = rDoc.createElement("div");
    anchorPill.className = "lector-ask-anchor-pill";
    anchorPill.title = activeAnchor;
    anchorPill.textContent = `“${activeAnchor}”`;
    if (activeStyle.type === "underline") {
      anchorPill.style.background = hexToRgba(activeStyle.color, 0.12);
      anchorPill.style.borderBottom = `2px solid ${activeStyle.color}`;
      anchorPill.style.color = "inherit";
    } else {
      anchorPill.style.background = hexToRgba(activeStyle.color, 0.22);
      anchorPill.style.color = "inherit";
    }
    anchorPill.onmouseenter = () => this.drawAnchorPreviewOverlay(activeAnchor, turn.useFullSentence, activeStyle);
    anchorPill.onmouseleave = () => this.clearAnchorPreviewOverlay();

    // Compact tag strip
    const tagRow = rDoc.createElement("div");
    tagRow.className = "lector-tag-row";

    const renderTagChips = () => {
      tagRow.innerHTML = "";
      turn.editableTags.forEach((tag, idx) => {
        const chip = rDoc.createElement("span");
        chip.className = "lector-tag-chip";
        const tSpan = rDoc.createElement("span");
        tSpan.textContent = `#${tag}`;
        const del = rDoc.createElement("button");
        del.className = "lector-tag-del";
        del.textContent = "×";
        del.title = "移除标签";
        del.onclick = () => {
          turn.editableTags.splice(idx, 1);
          renderTagChips();
          syncAddBtnState();
        };
        chip.append(tSpan, del);
        tagRow.appendChild(chip);
      });

      const addTagBtn = rDoc.createElement("button");
      addTagBtn.className = "lector-tag-chip";
      addTagBtn.style.cursor = "pointer";
      addTagBtn.textContent = "+ 标签";
      addTagBtn.onclick = () => {
        const inp = rDoc.createElement("input");
        inp.className = "lector-tag-add-input";
        inp.placeholder = "标签名";
        const commit = () => {
          const val = inp.value.trim().replace(/^#+/, "");
          if (val && !turn.editableTags.includes(val)) {
            turn.editableTags.push(val);
            syncAddBtnState();
          }
          renderTagChips();
        };
        inp.onkeydown = (ev) => {
          if (ev.key === "Enter" && !ev.isComposing) {
            ev.preventDefault();
            commit();
          } else if (ev.key === "Escape") {
            ev.preventDefault();
            ev.stopPropagation();
            renderTagChips();
          }
        };
        inp.onblur = commit;
        addTagBtn.replaceWith(inp);
        inp.focus();
      };
      tagRow.appendChild(addTagBtn);
    };
    renderTagChips();

    const noteArea = rDoc.createElement("div");
    noteArea.className = "lector-ask-ann-input";
    noteArea.contentEditable = "true";
    noteArea.spellcheck = false;
    noteArea.textContent = turn.editableNote;

    noteArea.onpaste = (ev) => {
      ev.preventDefault();
      const plain = ev.clipboardData?.getData("text/plain") || "";
      try {
        rDoc.execCommand("insertText", false, plain);
      } catch (_) {
        noteArea.textContent += plain;
      }
    };
    noteArea.oninput = () => {
      turn.editableNote = noteArea.innerText || noteArea.textContent || "";
      syncAddBtnState();
    };
    noteArea.onkeydown = (ev) => {
      if (ev.key === "Escape") {
        ev.preventDefault();
        ev.stopPropagation();
        this.closeAskPanel();
      }
    };

    const errorEl = rDoc.createElement("div");
    errorEl.className = "lector-ask-ann-error";
    errorEl.textContent = turn.saveError || "";
    if (!turn.saveError) errorEl.style.display = "none";

    addBtn.onclick = async () => {
      const noteText = (turn.editableNote || "").trim();
      if (!noteText) return;
      const curStyle = this.getStyleForCategory(turn.category);
      const curTags = turn.editableTags.slice();

      addBtn.disabled = true;
      addBtn.textContent = "";
      addBtn.appendChild(this.buildButtonSpinner(rDoc));
      turn.saveError = "";
      errorEl.textContent = "";
      errorEl.style.display = "none";
      try {
        const key = await this.createZoteroAnnotation({
          existingKey: turn.savedAnnotationKey || null,
          anchorText: activeAnchor,
          note: noteText,
          type: curStyle.type,
          color: curStyle.color,
          tags: curTags,
          useFullSentence: turn.useFullSentence,
          sentenceText: sentText,
          pageNumber: turn.pageNumber || this.activePageNumber
        });
        turn.savedAnnotationKey = key;
        turn.savedNoteSnapshot = noteText;
        turn.savedUseFullSentence = turn.useFullSentence;
        turn.savedCategorySnapshot = turn.category;
        turn.savedTagsSnapshot = curTags.join("|");

        this.annotationIndexMap.set(key, { category: turn.category, tags: curTags, source: "lector" });
        if (this.pdfPath) {
          daemonRequest("/api/annotations/index/upsert", "POST", {
            pdfPath: this.pdfPath,
            items: [{ key, category: turn.category, tags: curTags, source: "lector" }]
          }).catch(() => {});
        }
        if (turn.id) {
          daemonRequest("/api/qa/history/mark-annotated", "POST", {
            id: turn.id,
            annotationKey: key,
            note: noteText,
            category: turn.category,
            tags: curTags
          }).catch(() => {});
        }
        syncAddBtnState();
      } catch (err) {
        turn.saveError = err.message || "添加注释失败";
        errorEl.textContent = turn.saveError;
        errorEl.style.display = "block";
        syncAddBtnState();
      }
    };

    section.append(topRow, anchorPill, tagRow, noteArea, errorEl);
    return section;
  }

  async executeAskTurnRequest(turn, sentText, priorPairs) {
    this.askLoadingSentence = sentText;
    turn.pending = true;
    turn.error = null;
    turn.errorObj = null;
    turn.showDetail = false;
    this.renderAskPanelContent(false);

    const cfg = loadBackendConfig();
    const askModelKey = resolveEffectiveSceneModelKey(cfg, "ask");
    const askEffort = resolveEffectiveSceneEffort(cfg, "ask");

    try {
      const res = await daemonRequest("/api/sentence/ask", "POST", {
        pdfPath: this.pdfPath || "",
        title: this.paperTitle || "",
        pageNumber: turn.pageNumber || this.activePageNumber || 1,
        sentenceIdx: Math.max(0, turn.sentenceIdx ?? this.currentSentenceIdx),
        sentence: sentText,
        translation: this.getJoinedCurrentTranslation(),
        surroundingParagraph: this.activeParagraph || "",
        model: askModelKey || "",
        effort: askEffort,
        question: turn.question,
        history: priorPairs
      });
      turn.pending = false;
      turn.id = res.qaId || null;
      turn.answer = res.answer || "";
      turn.annotation = res.annotation && res.annotation.note ? res.annotation : null;
    } catch (err) {
      turn.pending = false;
      turn.errorObj = classifyLLMError(err);
      turn.error = turn.errorObj.message || "请求失败";
      LectorTelemetry.track("error_occurred", { scene: "ask", error_type: turn.errorObj?.kind || "unknown" }, this.displayMode);
    } finally {
      if (this.askLoadingSentence === sentText) {
        this.askLoadingSentence = null;
      }
      if (this.askPanelEl) {
        this.renderAskPanelContent(true);
      }
    }
  }

  async retryAskTurn(turn) {
    if (!turn || turn.pending) return;
    const sentText = turn.sentenceText || this.activeSentenceText;
    if (!sentText) return;
    const history = this.askHistoryMap.get(sentText) || [];
    const idx = history.indexOf(turn);
    const priorPairs = history
      .slice(0, idx >= 0 ? idx : history.length)
      .filter((t) => !t.pending && !t.error && !t.errorObj && t.answer)
      .map((t) => ({ question: t.question, answer: t.answer }));
    await this.executeAskTurnRequest(turn, sentText, priorPairs);
  }

  async submitAskQuestion(question) {
    const sentText = this.activeSentenceText;
    if (!sentText) return;
    LectorTelemetry.track("feature_used", { feature: "ask" }, this.displayMode);

    const history = this.askHistoryMap.get(sentText) || [];
    const priorPairs = history
      .filter((t) => !t.pending && !t.error && !t.errorObj && t.answer)
      .map((t) => ({ question: t.question, answer: t.answer }));

    const turn = {
      id: null,
      question,
      answer: "",
      annotation: null,
      pending: true,
      error: null,
      errorObj: null,
      showDetail: false,
      sentenceText: sentText,
      pageNumber: this.activePageNumber,
      sentenceIdx: Math.max(0, this.currentSentenceIdx),
      createdAt: Date.now() / 1000
    };
    history.push(turn);
    this.askHistoryMap.set(sentText, history);
    await this.executeAskTurnRequest(turn, sentText, priorPairs);
  }

  resolveAnchorRangeOnPage(anchorText, useFullSentence, sentenceText, pageNumber) {
    const pDoc = this.primaryDoc;
    if (!pDoc) return null;

    let idxObj = this.pageIndex;
    let sentObj = this.activeSentenceObj;

    if (!sentObj || !sentObj.pageEl?.isConnected || sentObj.text !== sentenceText) {
      const pageEl = pDoc.querySelector(`.page[data-page-number="${pageNumber || this.activePageNumber}"]`);
      if (!pageEl) return null;
      idxObj = this.getOrBuildPageIndex(pageEl);
      if (!idxObj) return null;
      const foundSent = idxObj.sentences.find((s) => s.text === sentenceText);
      if (foundSent) {
        sentObj = foundSent;
      } else {
        const srcText = idxObj.rawFullText || idxObj.fullText;
        const hit = findChunkRangeInSentence(srcText, sentenceText, 0);
        if (!hit) return null;
        sentObj = {
          text: srcText.slice(hit.start, hit.end),
          start: hit.start,
          end: hit.end,
          rawStart: hit.start,
          rawEnd: hit.end,
          isRaw: !!idxObj.rawFullText,
          pageNumber: idxObj.pageNumber,
          pageEl
        };
      }
    }

    let absStart = sentObj.start;
    let absEnd = sentObj.end;
    let highlightedText = sentObj.text;

    if (!useFullSentence && anchorText && anchorText.trim()) {
      const hit = findChunkRangeInSentence(sentObj.text, anchorText.trim(), 0);
      if (hit) {
        absStart = sentObj.start + hit.start;
        absEnd = sentObj.start + hit.end;
        highlightedText = sentObj.text.slice(hit.start, hit.end);
      }
    }

    const prevPageIdx = this.pageIndex;
    this.pageIndex = idxObj;
    let rects = this.getRectsForRange(sentObj.pageEl, absStart, absEnd, !!sentObj.isRaw);
    this.pageIndex = prevPageIdx;

    if (!rects.length && sentObj === this.activeSentenceObj && this.activeSentenceRects?.length) {
      rects = this.activeSentenceRects;
    }

    return {
      pageEl: sentObj.pageEl,
      pageNumber: sentObj.pageNumber || pageNumber || 1,
      absStart,
      absEnd,
      highlightedText,
      rects
    };
  }

  clearAnchorPreviewOverlay() {
    const pDoc = this.primaryDoc;
    if (pDoc) {
      const layers = pDoc.querySelectorAll(".lector-anchor-preview-layer");
      for (let i = 0; i < layers.length; i++) layers[i].remove();
    }
    this._anchorPreviewLayer = null;
  }

  drawAnchorPreviewOverlay(anchorText, useFullSentence, style = null) {
    this.clearAnchorPreviewOverlay();
    const resolved = this.resolveAnchorRangeOnPage(anchorText, useFullSentence, this.activeSentenceText, this.activePageNumber);
    if (!resolved || !resolved.rects.length) return;

    const pDoc = resolved.pageEl.ownerDocument;
    const layer = pDoc.createElement("div");
    layer.className = "lector-anchor-preview-layer";
    layer.style.cssText =
      "position:absolute !important;left:0 !important;top:0 !important;width:100% !important;height:100% !important;pointer-events:none !important;z-index:1002 !important;overflow:visible !important;";

    const colorHex = style?.color || "#ffd400";
    const isUnderline = style?.type === "underline";

    for (let i = 0; i < resolved.rects.length; i++) {
      const r = resolved.rects[i];
      const div = pDoc.createElement("div");
      div.style.cssText = [
        "position:absolute",
        "pointer-events:none",
        "box-sizing:border-box",
        "border-radius:3px",
        `left:${r.left}px`,
        `top:${r.top}px`,
        `width:${r.width}px`,
        `height:${Math.max(r.height, 12)}px`,
        isUnderline
          ? `background:${hexToRgba(colorHex, 0.14)};border-bottom:3px solid ${colorHex}`
          : `background:${hexToRgba(colorHex, 0.36)};outline:1.5px solid ${colorHex}`
      ].join(";");
      layer.appendChild(div);
    }
    resolved.pageEl.appendChild(layer);
    this._anchorPreviewLayer = layer;
  }

  convertDOMRectsToPdfRects(pageEl, pageIdxZero, domRects) {
    const pdfApp = this.primaryWin?.PDFViewerApplication;
    const pageView = pdfApp?.pdfViewer?.getPageView?.(pageIdxZero);
    const viewport = pageView?.viewport;

    const pageW = pageEl.offsetWidth || pageEl.getBoundingClientRect().width || viewport?.width || 612;
    const pageH = pageEl.offsetHeight || pageEl.getBoundingClientRect().height || viewport?.height || 792;

    let vb0 = 0;
    let vb1 = 0;
    let vb2 = 612;
    let vb3 = 792;
    try {
      const vb = viewport?.viewBox;
      if (vb && Number.isFinite(vb[0]) && Number.isFinite(vb[2])) {
        vb0 = Number(vb[0]);
        vb1 = Number(vb[1]);
        vb2 = Number(vb[2]);
        vb3 = Number(vb[3]);
      }
    } catch (_) {}

    const vpW = Number(viewport?.width) || pageW;
    const vpH = Number(viewport?.height) || pageH;
    const sx = vpW / pageW;
    const sy = vpH / pageH;
    const round3 = (n) => Math.round(n * 1000) / 1000;

    const pdfRects = [];
    for (let i = 0; i < domRects.length; i++) {
      const r = domRects[i];
      let x1, y1, x2, y2;
      let converted = false;

      if (viewport && typeof viewport.convertToPdfPoint === "function") {
        try {
          const p1 = viewport.convertToPdfPoint(r.left * sx, r.top * sy);
          const p2 = viewport.convertToPdfPoint((r.left + r.width) * sx, (r.top + r.height) * sy);
          const px1 = Number(p1?.[0]);
          const py1 = Number(p1?.[1]);
          const px2 = Number(p2?.[0]);
          const py2 = Number(p2?.[1]);
          if (Number.isFinite(px1) && Number.isFinite(py1) && Number.isFinite(px2) && Number.isFinite(py2)) {
            x1 = Math.min(px1, px2);
            y1 = Math.min(py1, py2);
            x2 = Math.max(px1, px2);
            y2 = Math.max(py1, py2);
            converted = true;
          }
        } catch (_) {}
      }

      if (!converted) {
        x1 = vb0 + (r.left / pageW) * (vb2 - vb0);
        x2 = vb0 + ((r.left + r.width) / pageW) * (vb2 - vb0);
        const yTop = vb3 - (r.top / pageH) * (vb3 - vb1);
        const yBot = vb3 - ((r.top + r.height) / pageH) * (vb3 - vb1);
        y1 = Math.min(yTop, yBot);
        y2 = Math.max(yTop, yBot);
      }

      if (x2 > x1 && y2 > y1) {
        pdfRects.push([round3(x1), round3(y1), round3(x2), round3(y2)]);
      }
    }

    return { pdfRects, pageHeightPt: Math.max(1, vb3 - vb1) };
  }

  async createZoteroAnnotation({
    existingKey = null,
    anchorText,
    note,
    type = "highlight",
    color = "#ffd400",
    tags = [],
    useFullSentence,
    sentenceText,
    pageNumber
  }) {
    const attachment = this.reader?._item;
    if (!attachment) {
      throw new Error("未找到当前 PDF 附件条目");
    }

    const resolved = this.resolveAnchorRangeOnPage(anchorText, useFullSentence, sentenceText, pageNumber);
    if (!resolved || !resolved.rects.length) {
      throw new Error("当前句未渲染在页面上，请先点击 ◎ 定位回该句");
    }

    const pageIdxZero = Math.max(0, (resolved.pageNumber || 1) - 1);
    const { pdfRects, pageHeightPt } = this.convertDOMRectsToPdfRects(resolved.pageEl, pageIdxZero, resolved.rects);
    if (!pdfRects.length) {
      throw new Error("无法计算 PDF 注释坐标");
    }

    let topMostY2 = 0;
    for (let i = 0; i < pdfRects.length; i++) {
      if (pdfRects[i][3] > topMostY2) topMostY2 = pdfRects[i][3];
    }
    const topOffset = Math.max(0, Math.floor(pageHeightPt - topMostY2));
    const sortIndex = [
      String(pageIdxZero).slice(0, 5).padStart(5, "0"),
      String(Math.max(0, resolved.absStart || 0)).slice(0, 6).padStart(6, "0"),
      String(topOffset).slice(0, 5).padStart(5, "0")
    ].join("|");

    let pageLabel = String(resolved.pageNumber || 1);
    try {
      const labels = this.primaryWin?.PDFViewerApplication?.pdfViewer?._pageLabels;
      if (labels && labels[pageIdxZero]) {
        pageLabel = String(labels[pageIdxZero]);
      }
    } catch (_) {}

    // Reuse existing Zotero annotation key for true in-place update (unless user deleted it in Zotero)
    let key = existingKey || null;
    if (key) {
      try {
        const existingItem = Zotero.Items.getByLibraryAndKey(attachment.libraryID, key);
        if (!existingItem || existingItem.deleted) {
          key = null;
        }
      } catch (_) {}
    }
    if (!key) {
      key = Zotero.DataObjectUtilities.generateKey();
    }

    const cleanTags = (Array.isArray(tags) ? tags : [])
      .map((t) => String(t || "").trim().replace(/^#+/, ""))
      .filter(Boolean)
      .map((name) => ({ name }));

    const annotationJSON = {
      key,
      type: type === "underline" ? "underline" : "highlight",
      text: resolved.highlightedText,
      comment: note,
      color: color || "#ffd400",
      pageLabel,
      sortIndex,
      position: {
        pageIndex: pageIdxZero,
        rects: pdfRects
      },
      tags: cleanTags
    };

    await Zotero.Annotations.saveFromJSON(attachment, annotationJSON);
    LectorTelemetry.track("feature_used", { feature: "add_note" }, this.displayMode);
    this.clearAnchorPreviewOverlay();
    return key;
  }

  // MARK: - Glossary Drawer (Redirected into Unified Sidebar)

  closeDrawer() {
    if (this.drawerEl) {
      this.drawerEl.remove();
      this.drawerEl = null;
    }
  }

  async openGlossaryDrawer() {
    this.openAskPanel("glossary");
  }
}

function getOrCreateController(reader) {
  const key = reader._instanceID || String(reader._item?.id || Math.random());
  let ctrl = activeControllers.get(key);
  if (!ctrl) {
    ctrl = new LectorReaderController(reader);
    activeControllers.set(key, ctrl);
  }
  return ctrl;
}

async function attachQuickEntryToReader(reader) {
  if (!reader || reader.type !== "pdf") return;
  try {
    if (reader._waitForReader) {
      await reader._waitForReader();
    }
    const ctrl = getOrCreateController(reader);
    ctrl.initReaderShortcuts();
  } catch (_) {}
}

// MARK: - Zotero Bootstrap Entry Points

function install() {}

function loadTailwindStylesheet(rootURI) {
  if (!rootURI) return;
  const cssUrl = rootURI.endsWith("/") ? `${rootURI}lector-ui.css` : `${rootURI}/lector-ui.css`;
  try {
    if (typeof Zotero?.File?.getContentsFromURL === "function") {
      const txt = Zotero.File.getContentsFromURL(cssUrl);
      if (typeof txt === "string" && txt.trim()) {
        LECTOR_TW_CSS = txt;
        return;
      }
    }
  } catch (_) {}
  try {
    const fetchFn = getPrivilegedFetch();
    fetchFn(cssUrl)
      .then((r) => (r.ok ? r.text() : ""))
      .then((txt) => {
        if (txt && txt.trim()) {
          LECTOR_TW_CSS = txt;
          for (const ctrl of activeControllers.values()) {
            try { ctrl.ensureTailwindStyleInjected(); } catch (_) {}
          }
        }
      })
      .catch(() => {});
  } catch (_) {}
}

function copyTextToClipboard(text) {
  const s = String(text || "");
  if (!s) return;
  try {
    if (typeof Components !== "undefined" && Components.classes && Components.interfaces?.nsIClipboardHelper) {
      Components.classes["@mozilla.org/widget/clipboardhelper;1"]
        .getService(Components.interfaces.nsIClipboardHelper)
        .copyString(s);
      return;
    }
  } catch (_) {}
  try {
    const win = Services.wm.getMostRecentWindow("navigator:browser");
    win?.navigator?.clipboard?.writeText?.(s)?.catch?.(() => {});
  } catch (_) {}
}

function openExternalURL(url) {
  const u = String(url || "").trim();
  if (!u) return;
  try {
    if (typeof Zotero?.launchURL === "function") {
      Zotero.launchURL(u);
      return;
    }
  } catch (_) {}
  try {
    const win = Services.wm.getMostRecentWindow("navigator:browser");
    win?.open?.(u, "_blank", "noopener,noreferrer");
  } catch (_) {}
}

function startup({ id, rootURI }) {
  const pluginID = id || PLUGIN_ID;
  PLUGIN_ROOT_URI = rootURI || "";
  loadTailwindStylesheet(PLUGIN_ROOT_URI);

  if (Array.isArray(Zotero.Reader?._readers)) {
    for (const r of Zotero.Reader._readers) {
      attachQuickEntryToReader(r);
    }
  }

  Zotero.Reader.registerEventListener(
    "renderToolbar",
    (event) => {
      const { reader, doc, append } = event;
      if (reader.type !== "pdf") return;

      const ctrl = getOrCreateController(reader);
      attachQuickEntryToReader(reader);

      const toggleBtn = doc.createElement("button");
      toggleBtn.className = "toolbar-button";
      toggleBtn.textContent = "Lector";
      toggleBtn.title = "Lector (⌥L)";
      toggleBtn.style.cssText =
        "width:auto;min-width:max-content;padding:0 8px;font-size:12px;font-weight:500;cursor:pointer;flex-shrink:0;";
      toggleBtn.onclick = () => ctrl.toggle();
      ctrl.toolbarBtn = toggleBtn;
      ctrl.updateEntryButtonsState();

      append(toggleBtn);
    },
    pluginID
  );

  Zotero.Reader.registerEventListener(
    "renderTextSelectionPopup",
    (event) => {
      const { reader, doc, params, append } = event;
      const selected = params?.annotation?.text?.trim();
      if (!selected) return;

      const ctrl = getOrCreateController(reader);
      const btn = doc.createElement("button");
      btn.textContent = ctrl.enabled ? "修正为当前句" : "Lector";
      btn.title = ctrl.enabled ? "将该选区修正为当前句（自动修补分块并收集样本）" : "用 Lector 伴读选中句子";
      btn.style.cssText =
        "margin-top:4px;padding:4px 10px;border:none;border-radius:6px;background:#2563EB;color:#FFF;font-size:12px;font-weight:600;cursor:pointer;";
      btn.onclick = () => {
        if (ctrl.enabled) {
          ctrl.applySentenceFixFromSelection(selected, null);
        } else {
          ctrl.analyzeManualSelection(selected);
        }
      };
      append(btn);
    },
    pluginID
  );
}

function shutdown() {
  for (const ctrl of activeControllers.values()) {
    try {
      ctrl.destroy();
    } catch (_) {}
  }
  activeControllers.clear();
}

function uninstall() {}
