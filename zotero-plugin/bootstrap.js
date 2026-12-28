/* global Zotero, Services, Components */

const PLUGIN_ID = "lector@dikkoo.local";
const PLUGIN_VERSION = "0.4.0";
const UPDATE_MANIFEST_URL = "https://raw.githubusercontent.com/DikkooXie/lector/main/update.json";
const RELEASES_PAGE_URL = "https://github.com/DikkooXie/lector/releases/latest";
const DISPLAY_MODE_PREF_KEY = "extensions.lector.displayMode";
const ASK_WIDTH_PREF_KEY = "extensions.lector.askSidebarWidth";
const ASK_MODEL_PREF_KEY = "extensions.lector.askModel";
const ASK_EFFORT_PREF_KEY = "extensions.lector.askEffort";
const SIDEBAR_MODE_PREF_KEY = "extensions.lector.sidebarMode";
const ANNOTATION_STYLE_PREF_KEY = "extensions.lector.annotationStyleConfig";
const BACKEND_CONFIG_PREF_KEY = "extensions.lector.backendConfig";
const LAST_UPDATE_CHECK_PREF_KEY = "extensions.lector.lastUpdateCheckAt";

const THINKING_EFFORT_META = {
  off: { id: "off", label: "关闭", desc: "直接作答，不额外思考", level: 0 },
  low: { id: "low", label: "低", desc: "响应最快", level: 1 },
  medium: { id: "medium", label: "中", desc: "速度与深度均衡", level: 2 },
  high: { id: "high", label: "高", desc: "深度推理分析", level: 3 },
  xhigh: { id: "xhigh", label: "极高", desc: "旗舰级深度思考", level: 4 }
};

const TRANSLATION_STRATEGIES = [
  { id: "auto", label: "自动", desc: "本机 CLI 默认整页多量少次，官方 API 默认提前 3 句预加载" },
  { id: "page_batch", label: "整页批量", desc: "1 次请求批量翻译至多 12 句（多量少次，请求次数最少，推荐 CLI 套餐）" },
  { id: "prefetch", label: "轻量预加载", desc: "立即翻译当前句，后台预加载后续 3 句（首句响应最快，适合 API）" },
  { id: "single", label: "按需单句", desc: "零后台请求，点哪句翻哪句（最省额度）" }
];

const AGY_MODEL_FAMILIES = [
  { id: "gemini-4-hydrogen", name: "Gemini Hydrogen", tag: "快速", efforts: ["low", "medium", "high", "xhigh"], defaultEffort: "low" },
  { id: "gemini-4-carbon", name: "Gemini Carbon", tag: "均衡", efforts: ["low", "medium", "high"], defaultEffort: "low" },
  { id: "gemini-4-neon", name: "Gemini Neon", tag: "旗舰", efforts: ["low", "medium", "high", "xhigh"], defaultEffort: "medium" },
  { id: "gemini-helium", name: "Gemini Helium", tag: "轻量", efforts: ["low", "medium", "high", "xhigh"], defaultEffort: "low" },
  { id: "claude-sonnet-5-5", name: "Claude Sonnet 5.5", tag: "细腻", efforts: ["low", "medium", "high"], defaultEffort: "low" },
  { id: "claude-opus-5-5", name: "Claude Opus 5.5", tag: "深度", efforts: ["low", "medium", "high"], defaultEffort: "low" }
];

const CODEX_DEFAULT_MODELS = [
  { id: "gpt-5.4", name: "GPT-5.4", tag: "旗舰", efforts: ["low", "medium", "high", "xhigh"], defaultEffort: "medium" },
  { id: "gpt-5.3-codex", name: "GPT-5.3 Codex", tag: "均衡", efforts: ["low", "medium", "high", "xhigh"], defaultEffort: "medium" },
  { id: "gpt-5.2-codex", name: "GPT-5.2 Codex", tag: "稳定", efforts: ["low", "medium", "high"], defaultEffort: "medium" },
  { id: "o4-mini", name: "o4-mini", tag: "快速", efforts: ["low", "medium", "high"], defaultEffort: "low" }
];

const BUILTIN_CLI_SOURCES = {
  agy: {
    id: "agy",
    name: "Antigravity CLI",
    shortName: "Antigravity",
    binaryName: "agy",
    defaultEnabled: true,
    defaultModels: AGY_MODEL_FAMILIES.map((m) => m.id),
    policyNotice: "调用本机未修改官方 agy -p（不提取 Token）。Google 官方条款允许无头 CLI 搭配第三方界面，建议高频翻译使用「整页批量」或「按需单句」策略。"
  },
  codex: {
    id: "codex",
    name: "Codex CLI",
    shortName: "Codex",
    binaryName: "codex",
    defaultEnabled: false,
    defaultModels: CODEX_DEFAULT_MODELS.map((m) => m.id),
    policyNotice: "调用本机未修改官方 codex exec（只读沙盒、不提取 Token）。仅限个人已登录账号低频自用，高频翻译建议使用「整页批量」或官方 API。"
  }
};

const BUILTIN_DIRECT_PROVIDERS = [
  {
    id: "deepseek",
    name: "DeepSeek",
    baseUrl: "https://api.deepseek.com/v1",
    defaultModels: ["deepseek-chat", "deepseek-reasoner"]
  },
  {
    id: "openai",
    name: "OpenAI",
    baseUrl: "https://api.openai.com/v1",
    defaultModels: ["gpt-4.1-mini", "gpt-4.1", "o4-mini"]
  },
  {
    id: "openrouter",
    name: "OpenRouter",
    baseUrl: "https://openrouter.ai/api/v1",
    defaultModels: ["google/gemini-2.5-flash", "anthropic/claude-sonnet-4", "deepseek/deepseek-chat-v3-0324"]
  },
  {
    id: "siliconflow",
    name: "硅基流动",
    baseUrl: "https://api.siliconflow.cn/v1",
    defaultModels: ["deepseek-ai/DeepSeek-V3", "deepseek-ai/DeepSeek-R1", "Qwen/Qwen2.5-72B-Instruct"]
  }
];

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
    enabledModels: def.defaultModels.slice()
  };
}

function normalizeCLISource(raw, cliId) {
  const def = getDefaultCLISource(cliId);
  if (!raw || typeof raw !== "object") return def;
  const seen = new Set();
  const models = [];
  const srcList = Array.isArray(raw.enabledModels) ? raw.enabledModels : def.enabledModels;
  for (const m of srcList) {
    const c = String(m || "").trim();
    if (c && !seen.has(c)) {
      seen.add(c);
      models.push(c);
    }
  }
  return {
    id: cliId,
    enabled: typeof raw.enabled === "boolean" ? raw.enabled : def.enabled,
    binaryPath: typeof raw.binaryPath === "string" ? raw.binaryPath.trim() : "",
    enabledModels: models
  };
}

function getDefaultBackendConfig() {
  return {
    version: 3,
    activeSourceId: "agy",
    scenes: {
      translation: "", // empty = auto-pick first ready source model
      classify: "follow_translation"
    },
    translationStrategy: "auto", // "auto" | "page_batch" | "prefetch" | "single"
    cliSources: {
      agy: getDefaultCLISource("agy"),
      codex: getDefaultCLISource("codex")
    },
    providers: BUILTIN_DIRECT_PROVIDERS.map((p) => ({
      id: p.id,
      name: p.name,
      baseUrl: p.baseUrl,
      apiKey: "",
      enabledModels: p.defaultModels.slice(),
      fetchedModels: [],
      isBuiltin: true
    }))
  };
}

function normalizeProviderEntry(raw, fallback = null) {
  const id = String(raw?.id || fallback?.id || `custom_${Date.now()}`).trim();
  const name = String(raw?.name || fallback?.name || id).trim();
  const baseUrl = String(raw?.baseUrl ?? fallback?.baseUrl ?? "").trim();
  const apiKey = String(raw?.apiKey || "").trim();
  const enabledSet = new Set();
  const enabledModels = [];
  for (const m of Array.isArray(raw?.enabledModels) ? raw.enabledModels : (fallback?.defaultModels || [])) {
    const clean = String(m || "").trim();
    if (clean && !enabledSet.has(clean)) {
      enabledSet.add(clean);
      enabledModels.push(clean);
    }
  }
  const fetchedSet = new Set();
  const fetchedModels = [];
  for (const m of Array.isArray(raw?.fetchedModels) ? raw.fetchedModels : []) {
    const clean = String(m || "").trim();
    if (clean && !fetchedSet.has(clean)) {
      fetchedSet.add(clean);
      fetchedModels.push(clean);
    }
  }
  return {
    id,
    name,
    baseUrl,
    apiKey,
    enabledModels,
    fetchedModels,
    isBuiltin: !!(raw?.isBuiltin || fallback)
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
        if (!Array.isArray(parsed.providers) && parsed.version !== 3) {
          const migrated = getDefaultBackendConfig();
          const legacyModels = [];
          const seen = new Set();
          const addM = (s) => {
            const c = String(s || "").trim();
            if (c && !seen.has(c)) { seen.add(c); legacyModels.push(c); }
          };
          addM(parsed.translationModel);
          for (const part of String(parsed.askModels || "").split(/[,，\n]/)) addM(part);
          let targetId = parsed.preset && migrated.providers.some((p) => p.id === parsed.preset) ? parsed.preset : "deepseek";
          if (parsed.preset === "custom" && (parsed.baseUrl || parsed.apiKey)) {
            targetId = "custom_migrated";
            migrated.providers.push({
              id: targetId,
              name: "自定义接口",
              baseUrl: String(parsed.baseUrl || "").trim(),
              apiKey: String(parsed.apiKey || "").trim(),
              enabledModels: legacyModels.length ? legacyModels : ["gpt-4.1-mini"],
              fetchedModels: [],
              isBuiltin: false
            });
          } else {
            const p = migrated.providers.find((x) => x.id === targetId);
            if (p) {
              if (parsed.baseUrl) p.baseUrl = String(parsed.baseUrl).trim();
              if (parsed.apiKey) p.apiKey = String(parsed.apiKey).trim();
              if (legacyModels.length) p.enabledModels = legacyModels;
            }
          }
          if (parsed.apiKey) {
            migrated.activeSourceId = targetId;
            migrated.scenes.translation = `api::${targetId}::${String(parsed.translationModel || legacyModels[0] || "deepseek-chat").trim()}`;
          }
          return migrated;
        }

        // Normalize v2 or v3 providers list
        const byId = new Map();
        for (const p of Array.isArray(parsed.providers) ? parsed.providers : []) {
          if (p && p.id) byId.set(String(p.id), p);
        }
        const providers = [];
        for (const b of BUILTIN_DIRECT_PROVIDERS) {
          providers.push(normalizeProviderEntry(byId.get(b.id), b));
          byId.delete(b.id);
        }
        for (const extra of byId.values()) {
          providers.push(normalizeProviderEntry(extra, null));
        }

        const cliSources = {
          agy: normalizeCLISource(parsed.cliSources?.agy, "agy"),
          codex: normalizeCLISource(parsed.cliSources?.codex, "codex")
        };

        let scenes = {
          translation: typeof parsed.scenes?.translation === "string" ? parsed.scenes.translation.trim() : "",
          classify: typeof parsed.scenes?.classify === "string" ? parsed.scenes.classify.trim() : "follow_translation"
        };
        // Migrate v2 translationTarget
        if (!scenes.translation && parsed.translationTarget?.providerId && parsed.translationTarget?.modelId) {
          const p = providers.find((x) => x.id === parsed.translationTarget.providerId);
          if (p && p.apiKey) {
            scenes.translation = `api::${p.id}::${parsed.translationTarget.modelId}`;
          }
        }
        if (!scenes.classify) scenes.classify = "follow_translation";

        const allValidSourceIds = new Set(["agy", "codex", ...providers.map((p) => p.id)]);
        const rawActive = parsed.activeSourceId || parsed.activeProviderId || "agy";
        const activeSourceId = allValidSourceIds.has(rawActive) ? rawActive : "agy";
        const validStrat = new Set(["auto", "page_batch", "prefetch", "single"]);
        const translationStrategy = validStrat.has(parsed.translationStrategy) ? parsed.translationStrategy : "auto";

        return {
          version: 3,
          activeSourceId,
          scenes,
          translationStrategy,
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
  const allValidSourceIds = new Set(["agy", "codex", ...providers.map((p) => p.id)]);
  const activeSourceId = allValidSourceIds.has(cfg?.activeSourceId) ? cfg.activeSourceId : "agy";
  const validStrat = new Set(["auto", "page_batch", "prefetch", "single"]);
  const normalized = {
    version: 3,
    activeSourceId,
    scenes: {
      translation: String(cfg?.scenes?.translation || "").trim(),
      classify: String(cfg?.scenes?.classify || "follow_translation").trim() || "follow_translation"
    },
    translationStrategy: validStrat.has(cfg?.translationStrategy) ? cfg.translationStrategy : "auto",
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

function getConfiguredDirectProviders(cfg) {
  return (cfg?.providers || []).filter((p) => p.apiKey && p.apiKey.trim().length > 0);
}

function parseUnifiedModelKey(key) {
  const s = String(key || "").trim();
  if (!s) return null;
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
  // Legacy bare agy model IDs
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
  const lower = String(modelId || "").toLowerCase();
  if (/(?:deepseek-reasoner|deepseek-r1|\/r1(?:-|$))/.test(lower)) {
    return { tag: "推理", efforts: [], defaultEffort: "off", effortMode: "none" };
  }
  if (/(?:^o1\b|^o3\b|^o4\b|\/o1\b|\/o3\b|\/o4\b|gpt-5|gemini-2\.5|gemini-3|claude-3\.7|claude-sonnet-4|claude-opus-4|claude-4|claude-5|qwen3|qwq|thinking)/.test(lower)) {
    return { tag: "可调思考", efforts: ["off", "low", "medium", "high"], defaultEffort: "medium", effortMode: "api_param" };
  }
  if (/(?:mini|flash|haiku|lite|fast)/.test(lower)) {
    return { tag: "快速", efforts: [], defaultEffort: "off", effortMode: "none" };
  }
  return { tag: "", efforts: [], defaultEffort: "off", effortMode: "none" };
}

function buildDirectModelsEndpoint(baseUrl) {
  const clean = String(baseUrl || "").trim().replace(/\/+$/, "");
  if (!clean) throw new Error("请先填写 API Base URL");
  const stripped = clean.replace(/\/chat\/completions$/i, "");
  if (/\/models$/i.test(stripped)) return stripped;
  return `${stripped}/models`;
}

async function fetchProviderModelsFromAPI(provider) {
  if (!provider?.baseUrl || !provider.baseUrl.trim()) {
    throw new Error("请先填写 Base URL");
  }
  const endpoint = buildDirectModelsEndpoint(provider.baseUrl);
  const headers = { "Accept": "application/json" };
  if (provider.apiKey && provider.apiKey.trim()) {
    headers["Authorization"] = `Bearer ${provider.apiKey.trim()}`;
  }
  const fetchFn = getPrivilegedFetch();
  const resp = await fetchFn(endpoint, { method: "GET", headers });
  const data = await resp.json().catch(() => ({}));
  if (!resp.ok) {
    const msg = data?.error?.message || data?.message || `HTTP ${resp.status}`;
    throw new Error(`拉取模型失败：${msg}`);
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
    throw new Error("未检测到本机 agy CLI，请在「设置 → 模型来源」核对路径或改用 API 服务商");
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
    throw new Error(`Antigravity CLI 调用失败：${failureMsg}`);
  }
  if (!finalText) {
    const errDetail = stderrRaw.trim().slice(0, 260) || `退出码 ${waitRes?.exitCode ?? "?"}`;
    throw new Error(`Antigravity CLI 返回为空：${errDetail}`);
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
    throw new Error("未检测到本机 codex CLI，请在「设置 → 模型来源」核对路径或改用 API 服务商");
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
  throw new Error(`Codex CLI 调用失败：${detail}`);
}

// Unified model catalog across ALL ready sources (equalized CLI + API)
function getUnifiedModelCatalog(cfg, includeUncheckedCLI = false) {
  const list = [];

  // 1. CLI sources (Antigravity CLI, Codex CLI)
  for (const cliId of ["agy", "codex"]) {
    const cliSrc = cfg.cliSources?.[cliId];
    const def = BUILTIN_CLI_SOURCES[cliId];
    const snap = getCLIDetectSnapshot(cliId);
    if (!cliSrc?.enabled) continue;
    if (!includeUncheckedCLI && snap.checked && !snap.found) continue;
    for (const modelId of cliSrc.enabledModels || []) {
      if (cliId === "agy") {
        const meta = AGY_MODEL_FAMILIES.find((m) => m.id === modelId);
        list.push({
          id: `cli::agy::${modelId}`,
          rawModelId: modelId,
          name: meta ? meta.name : modelId,
          fullName: modelId,
          tag: meta ? meta.tag : "CLI",
          sourceKind: "cli",
          sourceId: "agy",
          providerName: def.name,
          efforts: meta ? meta.efforts.slice() : ["low", "medium", "high"],
          defaultEffort: meta ? meta.defaultEffort : "low",
          effortMode: "agy_suffix"
        });
      } else {
        const meta = CODEX_DEFAULT_MODELS.find((m) => m.id === modelId);
        list.push({
          id: `cli::codex::${modelId}`,
          rawModelId: modelId,
          name: meta ? meta.name : modelId,
          fullName: modelId,
          tag: meta ? meta.tag : "CLI",
          sourceKind: "cli",
          sourceId: "codex",
          providerName: def.name,
          efforts: meta ? meta.efforts.slice() : ["low", "medium", "high"],
          defaultEffort: meta ? meta.defaultEffort : "medium",
          effortMode: "codex_flag"
        });
      }
    }
  }

  // 2. OpenAI-compatible API providers with API Key configured
  for (const p of getConfiguredDirectProviders(cfg)) {
    const models = p.enabledModels.length ? p.enabledModels : p.fetchedModels.slice(0, 3);
    for (const modelId of models) {
      const cap = inferDirectModelCapability(modelId);
      const shortDisplay = modelId.includes("/") ? modelId.split("/").slice(1).join("/") : modelId;
      list.push({
        id: `api::${p.id}::${modelId}`,
        rawModelId: modelId,
        name: shortDisplay,
        fullName: modelId,
        tag: cap.tag,
        sourceKind: "api",
        sourceId: p.id,
        providerName: p.name,
        efforts: cap.efforts,
        defaultEffort: cap.defaultEffort,
        effortMode: cap.effortMode
      });
    }
  }

  return list;
}

async function resolveSceneModelTarget(cfg, sceneName = "translation", explicitKey = "") {
  // Ensure enabled CLI binaries have been probed at least once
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
    // Allow direct execution if API key or CLI is ready even if model wasn't in enabled list
    if (parsed.kind === "api") {
      const p = getProviderById(cfg, parsed.sourceId);
      if (p && p.apiKey) {
        return {
          id: exactId,
          rawModelId: parsed.modelId,
          name: parsed.modelId,
          sourceKind: "api",
          sourceId: p.id,
          providerName: p.name,
          efforts: inferDirectModelCapability(parsed.modelId).efforts,
          defaultEffort: inferDirectModelCapability(parsed.modelId).defaultEffort,
          effortMode: inferDirectModelCapability(parsed.modelId).effortMode
        };
      }
    } else if (parsed.kind === "cli") {
      const snap = getCLIDetectSnapshot(parsed.sourceId);
      if (cfg.cliSources?.[parsed.sourceId]?.enabled && snap.found) {
        return {
          id: exactId,
          rawModelId: parsed.modelId,
          name: parsed.modelId,
          sourceKind: "cli",
          sourceId: parsed.sourceId,
          providerName: BUILTIN_CLI_SOURCES[parsed.sourceId]?.name || parsed.sourceId,
          efforts: ["low", "medium", "high"],
          defaultEffort: "low",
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

  let sceneKey = cfg.scenes?.[sceneName] || "";
  if (sceneName === "classify" && (!sceneKey || sceneKey === "follow_translation")) {
    sceneKey = cfg.scenes?.translation || "";
  }
  const sceneHit = tryResolveKey(sceneKey);
  if (sceneHit) return sceneHit;

  if (catalog.length > 0) return catalog[0];
  throw new Error("尚未配置可用模型，请打开侧边栏「设置」填入 API Key 或启用本机 CLI");
}

function getEffectiveTranslationStrategy(cfg) {
  const pref = cfg?.translationStrategy || "auto";
  if (pref === "page_batch" || pref === "prefetch" || pref === "single") return pref;
  const tKey = cfg?.scenes?.translation || "";
  const parsed = parseUnifiedModelKey(tKey);
  if (parsed) {
    return parsed.kind === "cli" ? "page_batch" : "prefetch";
  }
  // Auto-fallback: if any API key is configured and agy isn't ready, use prefetch; if CLI is ready, use page_batch
  if (cfg?.cliSources?.agy?.enabled && getCLIDetectSnapshot("agy").found) return "page_batch";
  if (cfg?.cliSources?.codex?.enabled && getCLIDetectSnapshot("codex").found) return "page_batch";
  return "prefetch";
}

async function callUnifiedLLM(cfg, sceneName, systemPrompt, userPrompt, explicitModelKey = "", effort = "") {
  const target = await resolveSceneModelTarget(cfg, sceneName, explicitModelKey);
  if (target.sourceKind === "cli") {
    const cliSrc = cfg.cliSources?.[target.sourceId];
    const eff = effort || target.defaultEffort || "low";
    if (target.sourceId === "agy") {
      return await callAntigravityCLI(cliSrc, systemPrompt, userPrompt, target.rawModelId, eff);
    }
    if (target.sourceId === "codex") {
      return await callCodexCLI(cliSrc, systemPrompt, userPrompt, target.rawModelId, eff);
    }
    throw new Error(`不支持的 CLI 来源：${target.sourceId}`);
  }

  const provider = getProviderById(cfg, target.sourceId);
  return await callDirectChatCompletion(provider, systemPrompt, userPrompt, target.rawModelId, effort);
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

function compareSemver(a, b) {
  const pa = String(a || "0").replace(/^v/i, "").split(".").map((n) => parseInt(n, 10) || 0);
  const pb = String(b || "0").replace(/^v/i, "").split(".").map((n) => parseInt(n, 10) || 0);
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i++) {
    const va = pa[i] || 0;
    const vb = pb[i] || 0;
    if (va > vb) return 1;
    if (va < vb) return -1;
  }
  return 0;
}

async function fetchLatestUpdateInfo() {
  const fetchFn = getPrivilegedFetch();
  const url = `${UPDATE_MANIFEST_URL}?t=${Date.now()}`;
  const resp = await fetchFn(url, { method: "GET", cache: "no-store" });
  if (!resp.ok) {
    throw new Error(`检查更新失败 (HTTP ${resp.status})`);
  }
  const data = await resp.json();
  const updates = data?.addons?.[PLUGIN_ID]?.updates;
  if (!Array.isArray(updates) || !updates.length) {
    return { hasUpdate: false, latestVersion: PLUGIN_VERSION, updateLink: "", updateHash: "" };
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
    updateHash: String(latest?.update_hash || "")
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

async function callDirectChatCompletion(provider, systemPrompt, userPrompt, modelId = "", effort = "") {
  if (!provider || !provider.apiKey || !provider.apiKey.trim()) {
    throw new Error("未配置模型 API Key，请打开侧边栏「设置」填入或启用本机 CLI");
  }
  const endpoint = buildDirectChatEndpoint(provider.baseUrl);
  const model = String(modelId || provider.enabledModels?.[0] || "").trim();
  if (!model) {
    throw new Error(`请先为 ${provider.name} 启用至少一个模型`);
  }
  const isFixedReasoning = /(?:reasoner|^o1\b|^o3\b|^o4\b|r1\b)/i.test(model);
  const cap = inferDirectModelCapability(model);

  const reqBody = {
    model,
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt }
    ]
  };
  if (!isFixedReasoning) {
    reqBody.temperature = 0.2;
  }
  const cleanEffort = String(effort || "").trim().toLowerCase();
  if (cap.effortMode === "api_param" && ["low", "medium", "high"].includes(cleanEffort)) {
    reqBody.reasoning_effort = cleanEffort;
  }

  const fetchFn = getPrivilegedFetch();
  const resp = await fetchFn(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${provider.apiKey.trim()}`
    },
    body: JSON.stringify(reqBody)
  });

  const data = await resp.json().catch(() => ({}));
  if (!resp.ok) {
    const msg = data?.error?.message || data?.message || `HTTP ${resp.status}`;
    throw new Error(`API 请求失败：${msg}`);
  }
  const content = data?.choices?.[0]?.message?.content;
  if (typeof content !== "string" || !content.trim()) {
    throw new Error("模型返回为空");
  }
  return content.trim();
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
      if (body.refreshGlossary) throw err;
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
    this.chunkOverlayMap = new Map();
    this.activeGutterEl = null;

    // Hover preview & zoom redraw watchers
    this.hoveredPageEl = null;
    this.hoveredSentenceIdx = -1;
    this._hoverRafPending = false;
    this._pointerDownPos = null;
    this._zoomObserver = null;
    this._zoomRedrawTimer = null;
    this._boundResize = null;
    this._lastPageDims = "";
    this._scrollAnimRaf = null;

    // In-memory cache backed by persistent SQLite cache on LectorDaemon
    this.chunkCache = new Map();
    this.inflightPrefetch = new Set();

    this.cardEl = null;
    this.inlineBubbleEl = null;
    this.drawerEl = null;
    this.jumpMenuEl = null;
    this.askPanelEl = null;
    this.toolbarBtn = null;

    // Per-sentence Q&A history (backed by SQLite) & unified sidebar state
    this.askHistoryMap = new Map();
    this.sidebarMode = this.loadSidebarMode(); // "ask" | "annotations" | "glossary"
    this.askTab = "current"; // "current" | "all"
    this.annotationSubTab = "list"; // "list" | "styles"
    this.annotationFilterCat = "all"; // "all" | categoryId | "unmanaged"
    this.glossaryEditing = false;
    this.glossaryLoading = false;
    this.glossaryStatusMsg = "";
    this.updateInfo = null; // { hasUpdate, latestVersion, updateLink, updateHash }
    this.updateChecking = false;
    this.updateInstalling = false;
    this.updateStatusMsg = "";
    this.qaLoadedForPath = null;
    this.askLoadingSentence = null;
    this.askInputDraft = "";
    this.availableModels = DEFAULT_ASK_MODELS.slice();
    this.selectedAskModel = this.loadAskModel();
    this.selectedAskEffort = this.loadAskEffort();
    this.modelsLoaded = false;
    this.settingsModelSearch = "";
    this.settingsAddingProvider = false;
    this.settingsKeyVisible = false;
    this.settingsProviderStatus = "";
    this.settingsFetchingModels = false;
    this.settingsTestingProvider = false;
    this.annotationStyleConfig = this.loadAnnotationStyleConfig();
    this.annotationIndexMap = new Map(); // annotationKey -> { category, tags, source }
    this.annotationIndexLoadedForPath = null;
    this.readoptBusyMsg = "";
    this.readoptStatusMsg = "";
    this._anchorPreviewLayer = null;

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
      if (saved === "ask" || saved === "annotations" || saved === "glossary" || saved === "settings") return saved;
    } catch (_) {}
    return "ask";
  }

  saveSidebarMode(mode) {
    if (mode !== "ask" && mode !== "annotations" && mode !== "glossary" && mode !== "settings") return;
    this.sidebarMode = mode;
    try {
      Zotero.Prefs.set(SIDEBAR_MODE_PREF_KEY, mode, true);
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

  saveAskModel(modelId) {
    if (!modelId) return;
    this.selectedAskModel = modelId;
    try {
      Zotero.Prefs.set(ASK_MODEL_PREF_KEY, modelId, true);
    } catch (_) {}
    const meta = this.getSelectedAskModelMeta();
    if (meta && Array.isArray(meta.efforts) && meta.efforts.length > 0) {
      if (!meta.efforts.includes(this.selectedAskEffort)) {
        this.saveAskEffort(meta.defaultEffort || meta.efforts[0]);
      }
    }
  }

  loadAskEffort() {
    try {
      const saved = Zotero.Prefs.get(ASK_EFFORT_PREF_KEY, true);
      if (saved && THINKING_EFFORT_META[saved]) return saved;
      const legacy = Zotero.Prefs.get(ASK_MODEL_PREF_KEY, true);
      if (legacy && typeof legacy === "string") {
        for (const suf of ["xhigh", "high", "medium", "low"]) {
          if (legacy.endsWith(`-${suf}`)) return suf;
        }
      }
    } catch (_) {}
    return "low";
  }

  saveAskEffort(effort) {
    if (!effort || !THINKING_EFFORT_META[effort]) return;
    this.selectedAskEffort = effort;
    try {
      Zotero.Prefs.set(ASK_EFFORT_PREF_KEY, effort, true);
    } catch (_) {}
  }

  getSelectedAskModelMeta() {
    return this.availableModels.find((m) => m.id === this.selectedAskModel) || this.availableModels[0] || DEFAULT_ASK_MODELS[0];
  }

  getEffectiveAskEffort() {
    const meta = this.getSelectedAskModelMeta();
    const efforts = Array.isArray(meta?.efforts) ? meta.efforts : [];
    if (!efforts.length) return "off";
    if (efforts.includes(this.selectedAskEffort)) return this.selectedAskEffort;
    return meta.defaultEffort && efforts.includes(meta.defaultEffort) ? meta.defaultEffort : efforts[0];
  }

  async loadAvailableModels(forceCLIProbe = false) {
    if (this.modelsLoaded && !forceCLIProbe) return;
    try {
      const cfg = loadBackendConfig();
      await Promise.all([
        detectCLIBinary("agy", cfg.cliSources?.agy?.binaryPath || "", forceCLIProbe),
        detectCLIBinary("codex", cfg.cliSources?.codex?.binaryPath || "", forceCLIProbe)
      ]);
      const catalog = getUnifiedModelCatalog(cfg, false);
      this.availableModels = catalog;

      if (catalog.length > 0) {
        if (!catalog.some((m) => m.id === this.selectedAskModel)) {
          this.selectedAskModel = catalog[0].id;
        }
        const activeMeta = this.getSelectedAskModelMeta();
        if (activeMeta?.efforts?.length && !activeMeta.efforts.includes(this.selectedAskEffort)) {
          this.selectedAskEffort = activeMeta.defaultEffort || activeMeta.efforts[0];
        }
      }

      this.modelsLoaded = true;
      if (this.askPanelEl && (this.sidebarMode === "ask" || this.sidebarMode === "settings")) {
        this.renderAskPanelContent(false);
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

  async extractOpeningPdfExcerpt() {
    try {
      const pdfDoc = this.primaryWin?.PDFViewerApplication?.pdfDocument;
      if (pdfDoc && typeof pdfDoc.getPage === "function") {
        const pageCount = Number(pdfDoc.numPages) || 0;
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
        const pages = pDoc.querySelectorAll(".page .textLayer");
        const chunks = [];
        for (let i = 0; i < Math.min(2, pages.length); i++) {
          const t = (pages[i].textContent || "").trim();
          if (t) chunks.push(t);
        }
        return { excerpt: chunks.join("\n\n").slice(0, 3500), pageCount: pages.length };
      }
    } catch (_) {}
    return { excerpt: "", pageCount: 0 };
  }

  async ensureGlossaryLoaded(forceRefresh = false) {
    if (this.glossaryLoading) return;
    if (!forceRefresh && this.glossary && this.glossary.trim()) return;
    await this.ensurePaperInfo();
    if (!this.pdfPath) return;

    this.glossaryLoading = true;
    this.glossaryStatusMsg = "";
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
        refreshGlossary: !!forceRefresh
      });
      this.glossary = res.glossary || "";
      if (res.pageCount) this.totalPages = res.pageCount;
      if (forceRefresh) {
        this.glossaryStatusMsg = "已重新提取术语表";
      }
    } catch (err) {
      this.glossaryStatusMsg = `提取失败：${err.message || "未知错误"}`;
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
    await this.loadPaperAnnotationIndex(true);
    const scan = this.scanCurrentPaperTextAnnotations();
    if (scan.total === 0) {
      this.readoptStatusMsg = "当前论文暂无可更新的文本注释";
      if (this.askPanelEl) this.renderAskPanelContent(false);
      return;
    }

    const targets = [];
    const newIndexRecords = [];

    for (const entry of scan.indexed) {
      const mergedTags = this.mergeTagsWithCategory(entry.tagNames, entry.category, []);
      targets.push({ item: entry.item, key: entry.key, category: entry.category, tags: mergedTags });
      if (!entry.fromIndex) {
        newIndexRecords.push({ key: entry.key, category: entry.category, tags: mergedTags, source: "tag_inferred" });
      }
    }

    let newlyIndexedCount = 0;
    try {
      if (includeUnmanaged && scan.unmanaged.length > 0) {
        this.readoptBusyMsg = `正在识别 ${scan.unmanaged.length} 条手动注释`;
        if (this.askPanelEl) this.renderAskPanelContent(false);

        const res = await daemonRequest("/api/annotations/classify", "POST", {
          pdfPath: this.pdfPath || "",
          title: this.paperTitle || "",
          items: scan.unmanaged.map((u) => ({ key: u.key, text: u.text, comment: u.comment }))
        });
        const byKey = new Map();
        for (const r of res?.results || []) {
          if (r.key && r.category) byKey.set(r.key, r);
        }

        for (const u of scan.unmanaged) {
          const hit = byKey.get(u.key);
          const cat = hit?.category || "insight";
          const extra = Array.isArray(hit?.tags) ? hit.tags : [];
          const mergedTags = this.mergeTagsWithCategory(u.tagNames, cat, extra);
          targets.push({ item: u.item, key: u.key, category: cat, tags: mergedTags });
          this.annotationIndexMap.set(u.key, { category: cat, tags: mergedTags, source: "manual_indexed" });
          newlyIndexedCount++;
        }
      }

      if (newIndexRecords.length > 0 && this.pdfPath) {
        for (const r of newIndexRecords) {
          this.annotationIndexMap.set(r.key, { category: r.category, tags: r.tags, source: r.source });
        }
        await daemonRequest("/api/annotations/index/upsert", "POST", {
          pdfPath: this.pdfPath,
          items: newIndexRecords
        }).catch(() => {});
      }

      this.readoptBusyMsg = `正在同步 ${targets.length} 条注释样式`;
      if (this.askPanelEl) this.renderAskPanelContent(false);

      let updatedCount = 0;
      for (const t of targets) {
        const style = this.getStyleForCategory(t.category);
        const json = Zotero.Annotations.toJSONSync(t.item);
        json.type = style.type;
        json.color = style.color;
        json.tags = t.tags.map((name) => ({ name }));
        await Zotero.Annotations.saveFromJSON(attachment, json);
        updatedCount++;
      }

      this.readoptStatusMsg =
        newlyIndexedCount > 0
          ? `已更新 ${updatedCount} 条注释，其中新纳管 ${newlyIndexedCount} 条手动注释`
          : `已按当前样式更新 ${updatedCount} 条注释`;
    } catch (err) {
      this.readoptStatusMsg = `采纳失败：${err.message || "未知错误"}`;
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
    const tag = (ev.target?.tagName || "").toUpperCase();
    if (tag === "INPUT" || tag === "TEXTAREA" || ev.target?.isContentEditable) return;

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
      if (this.fixSelectionMode) {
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
    this.updateEntryButtonsState();
    await this.ensurePaperInfo();
    this.injectUIStyles();
    this.mountFloatingCard();
    this.attachPDFInteractions();
    this.attachZoomWatcher();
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
          this.totalPages = res.pageCount || this.totalPages || 0;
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
    this.enabled = false;
    this.exitFixSelectionMode();
    this.detachZoomWatcher();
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

    const scheduleRedraw = () => {
      if (!this.enabled || !this.activeSentenceText) return;
      if (this._zoomRedrawTimer) pWin.clearTimeout(this._zoomRedrawTimer);
      this._zoomRedrawTimer = pWin.setTimeout(() => {
        this._zoomRedrawTimer = null;
        this.restoreOverlaysAfterZoomOrRender();
      }, 130);
    };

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
          if (m.type === "attributes" && target?.classList?.contains?.("page")) {
            scheduleRedraw();
            return;
          }
          if (m.type === "childList") {
            for (let j = 0; j < m.addedNodes.length; j++) {
              const n = m.addedNodes[j];
              if (n?.classList?.contains?.("textLayer") || n?.classList?.contains?.("canvasWrapper")) {
                scheduleRedraw();
                return;
              }
            }
            for (let j = 0; j < m.removedNodes.length; j++) {
              const n = m.removedNodes[j];
              if (n?.classList?.contains?.("lector-overlay-layer") || n?.classList?.contains?.("lector-inline-bubble")) {
                scheduleRedraw();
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

    this._boundResize = () => scheduleRedraw();
    pWin.addEventListener("resize", this._boundResize);
  }

  detachZoomWatcher() {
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
    if (this._boundResize && this.primaryWin) {
      this.primaryWin.removeEventListener("resize", this._boundResize);
      this._boundResize = null;
    }
  }

  restoreOverlaysAfterZoomOrRender() {
    if (!this.enabled || !this.activeSentenceText) return;
    const pDoc = this.primaryDoc;
    if (!pDoc) return;

    const targetPageNum = this.activePageNumber || this.pageIndex?.pageNumber || 1;
    const pageEl = pDoc.querySelector(`.page[data-page-number="${targetPageNum}"]`);
    if (!pageEl) return;

    const textLayer = pageEl.querySelector(".textLayer");
    if (!textLayer || !textLayer.childNodes.length) return;

    const dims = `${pageEl.offsetWidth}x${pageEl.offsetHeight}`;
    const overlayMissing = !pageEl.querySelector(".lector-overlay-layer");
    const bubbleMissing = this.displayMode === "inline" && !pageEl.querySelector(".lector-inline-bubble");

    if (!overlayMissing && !bubbleMissing && dims === this._lastPageDims) {
      return;
    }
    this._lastPageDims = dims;

    // Force-rebuild index against the newly zoomed/rendered textLayer spans and redraw 0ms from cached chunks!
    const idxObj = this.getOrBuildPageIndex(pageEl, true);
    if (!idxObj || !idxObj.sentences.length) return;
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
    if (!sentObj) return;

    if (matchIdx >= 0) this.currentSentenceIdx = matchIdx;
    this.activeSentenceObj = sentObj;

    if (this.activeEnChunks.length > 0) {
      this.drawColoredChunkOverlays(sentObj, this.activeEnChunks);
    } else {
      this.drawNeutralSentenceHighlight(sentObj, false);
    }
    this.renderTranslationOutput();
  }

  // MARK: - Minimalist Styles

  injectUIStyles() {
    const rDoc = this.readerDoc;
    if (!rDoc || rDoc.getElementById("lector-ui-styles")) return;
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
      .lector-dots-row {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        height: 14px;
      }
      .lector-dot {
        width: 5px;
        height: 5px;
        border-radius: 50%;
        background: #2563EB;
        animation: lector-dot-pulse 1.2s ease-in-out infinite;
      }
      .lector-dot:nth-child(2) { animation-delay: 0.18s; }
      .lector-dot:nth-child(3) { animation-delay: 0.36s; }
      .lector-spinner {
        display: inline-block;
        width: 12px;
        height: 12px;
        border: 1.8px solid rgba(255, 255, 255, 0.32);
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
        bottom: 14px;
        left: 50%;
        transform: translateX(-50%);
        width: min(760px, calc(100vw - 44px));
        background: rgba(255, 255, 255, 0.96);
        color: #111827;
        border: 1px solid rgba(17, 24, 39, 0.13);
        border-radius: 14px;
        box-shadow: 0 12px 34px rgba(0, 0, 0, 0.16);
        backdrop-filter: blur(14px);
        z-index: 99999;
        font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "PingFang SC", sans-serif;
        font-size: 13.5px;
        line-height: 1.65;
        overflow: hidden;
        transition: width 0.16s ease, left 0.14s ease;
      }
      #lector-floating-card.lector-compact-bar {
        width: max-content;
        max-width: calc(100vw - 44px);
        border-radius: 12px;
      }
      @media (prefers-color-scheme: dark) {
        #lector-floating-card, #lector-drawer, #lector-jump-menu {
          background: rgba(28, 30, 36, 0.97) !important;
          color: #F3F4F6 !important;
          border-color: rgba(255, 255, 255, 0.16) !important;
        }
        #lector-ask-panel {
          background-color: var(--material-sidepane, #1E2026) !important;
          color: var(--fill-primary, #F3F4F6) !important;
          border-left: var(--material-panedivider, 1px solid rgba(255, 255, 255, 0.14)) !important;
        }
        .lector-nav-rail {
          background: rgba(255, 255, 255, 0.028) !important;
          border-right-color: rgba(255, 255, 255, 0.10) !important;
        }
        .lector-nav-btn { color: #9CA3AF !important; }
        .lector-nav-btn:hover { background: rgba(255, 255, 255, 0.07) !important; color: #F3F4F6 !important; }
        .lector-nav-btn.active { background: rgba(59, 130, 246, 0.22) !important; color: #93C5FD !important; }
        .lector-ann-filter-pill { background: rgba(255, 255, 255, 0.06) !important; border-color: rgba(255, 255, 255, 0.11) !important; color: #D1D5DB !important; }
        .lector-ann-filter-pill.active { background: rgba(59, 130, 246, 0.22) !important; border-color: rgba(96, 165, 250, 0.50) !important; color: #93C5FD !important; }
        .lector-ann-banner { background: rgba(59, 130, 246, 0.12) !important; border-color: rgba(96, 165, 250, 0.24) !important; }
        .lector-ann-list-item { border-bottom-color: rgba(255, 255, 255, 0.09) !important; }
        .lector-ann-page-btn { background: rgba(255, 255, 255, 0.08) !important; color: #D1D5DB !important; }
        .lector-ann-page-btn:hover { background: rgba(59, 130, 246, 0.22) !important; color: #93C5FD !important; }
        .lector-ann-comment { color: #E5E7EB !important; }
        .lector-glossary-domain { background: rgba(255, 255, 255, 0.04) !important; border-color: rgba(255, 255, 255, 0.10) !important; }
        .lector-glossary-row { border-bottom-color: rgba(255, 255, 255, 0.08) !important; }
        .lector-glossary-term { color: #F9FAFB !important; }
        .lector-glossary-meaning { color: #D1D5DB !important; }
        .lector-glossary-editor { background: #16181E !important; color: #F9FAFB !important; border-color: rgba(255, 255, 255, 0.15) !important; }
        .lector-field-input { background: #16181E !important; color: #F9FAFB !important; border-color: rgba(255, 255, 255, 0.16) !important; }
        .lector-field-input:focus { border-color: rgba(96, 165, 250, 0.6) !important; }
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
        .lector-dot, .lector-loading-dot { background: #60A5FA !important; }
        .lector-ask-tabs { background: rgba(255, 255, 255, 0.07) !important; }
        .lector-ask-tab.active { background: rgba(59, 130, 246, 0.24) !important; color: #93C5FD !important; }
        .lector-qa-group-card { background: rgba(255, 255, 255, 0.04) !important; border-color: rgba(255, 255, 255, 0.10) !important; }
        .lector-qa-group-card:hover { border-color: rgba(96, 165, 250, 0.45) !important; background: rgba(59, 130, 246, 0.09) !important; }
        .lector-qa-group-card.current { border-color: rgba(96, 165, 250, 0.55) !important; }
        .lector-muted { color: #9CA3AF !important; }
        .lector-input { background: rgba(255,255,255,0.08) !important; color: #F9FAFB !important; border-color: rgba(255,255,255,0.18) !important; }
        .lector-btn { background: rgba(255,255,255,0.09) !important; color: #F3F4F6 !important; }
        .lector-pos-pill { background: rgba(255,255,255,0.07) !important; color: #F3F4F6 !important; }
        .lector-jump-item:hover { background: rgba(255,255,255,0.08) !important; }
        .lector-sub-toolbar-inner {
          background: rgba(34, 37, 45, 0.96) !important;
          border-color: rgba(255, 255, 255, 0.16) !important;
          box-shadow: 0 4px 14px rgba(0, 0, 0, 0.45) !important;
        }
        .lector-ask-context { background: rgba(255,255,255,0.035) !important; border-color: rgba(255,255,255,0.10) !important; }
        .lector-ask-loc-tag { background: rgba(59, 130, 246, 0.20) !important; color: #93C5FD !important; }
        .lector-ask-sentence { color: #F3F4F6 !important; }
        .lector-ask-user-msg { background: rgba(59, 130, 246, 0.22) !important; color: #E0F2FE !important; }
        .lector-ask-ai-prose { color: #F3F4F6 !important; }
        .lector-ask-ann-section { border-top-color: rgba(255, 255, 255, 0.13) !important; }
        .lector-ask-ann-title { color: #FDE68A !important; }
        .lector-cat-trigger:hover { background: rgba(255, 255, 255, 0.08) !important; }
        .lector-cat-menu { background: #232630 !important; border-color: rgba(255, 255, 255, 0.16) !important; box-shadow: 0 12px 32px rgba(0, 0, 0, 0.48) !important; }
        .lector-cat-opt:hover { background: rgba(255, 255, 255, 0.08) !important; }
        .lector-cat-opt.selected { background: rgba(59, 130, 246, 0.22) !important; }
        .lector-tag-chip { background: rgba(255, 255, 255, 0.08) !important; color: #D1D5DB !important; border-color: rgba(255, 255, 255, 0.12) !important; }
        .lector-style-block { background: rgba(255, 255, 255, 0.04) !important; border-color: rgba(255, 255, 255, 0.10) !important; }
        .lector-tpl-btn { background: rgba(255, 255, 255, 0.06) !important; border-color: rgba(255, 255, 255, 0.12) !important; color: #E5E7EB !important; }
        .lector-tpl-btn.active { background: rgba(59, 130, 246, 0.22) !important; border-color: rgba(96, 165, 250, 0.55) !important; color: #93C5FD !important; }
        .lector-ask-anchor-pill { background: rgba(250, 204, 21, 0.16) !important; color: #FDE68A !important; }
        .lector-ask-ann-input:hover { background: rgba(255, 255, 255, 0.05) !important; }
        .lector-ask-ann-input:focus { background: rgba(255, 255, 255, 0.07) !important; border-color: rgba(96, 165, 250, 0.55) !important; }
        .lector-ask-composer { background: #16181E !important; border-color: rgba(255, 255, 255, 0.16) !important; }
        .lector-ask-composer:focus-within { border-color: rgba(96, 165, 250, 0.58) !important; box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.16) !important; }
        .lector-ask-textarea { color: #F9FAFB !important; }
        .lector-model-btn { color: #D1D5DB !important; }
        .lector-model-btn:hover { background: rgba(255, 255, 255, 0.08) !important; color: #F9FAFB !important; }
        .lector-picker-pill { background: rgba(255, 255, 255, 0.07) !important; border-color: rgba(255, 255, 255, 0.11) !important; color: #E5E7EB !important; }
        .lector-picker-pill:hover { background: rgba(255, 255, 255, 0.12) !important; border-color: rgba(255, 255, 255, 0.20) !important; color: #FFFFFF !important; }
        .lector-picker-pill.open { background: rgba(59, 130, 246, 0.18) !important; border-color: rgba(96, 165, 250, 0.45) !important; color: #93C5FD !important; }
        .lector-picker-pill.effort-strong { background: rgba(59, 130, 246, 0.15) !important; border-color: rgba(96, 165, 250, 0.34) !important; color: #93C5FD !important; }
        .lector-popover-menu { background: rgba(31, 34, 43, 0.98) !important; border-color: rgba(255, 255, 255, 0.15) !important; box-shadow: 0 14px 36px rgba(0, 0, 0, 0.56), 0 2px 8px rgba(0, 0, 0, 0.32) !important; }
        .lector-popover-group-title { color: #9CA3AF !important; }
        .lector-popover-opt { color: #E5E7EB !important; }
        .lector-popover-opt:hover { background: rgba(255, 255, 255, 0.08) !important; }
        .lector-popover-opt.selected { background: rgba(59, 130, 246, 0.16) !important; color: #FFFFFF !important; }
        .lector-popover-tag { background: rgba(255, 255, 255, 0.08) !important; color: #9CA3AF !important; }
        .lector-popover-divider { background: rgba(255, 255, 255, 0.10) !important; }
        .lector-popover-footer-btn { color: #9CA3AF !important; }
        .lector-popover-footer-btn:hover { background: rgba(255, 255, 255, 0.07) !important; color: #F3F4F6 !important; }
        .lector-model-catalog-list { background: rgba(0, 0, 0, 0.22) !important; border-color: rgba(255, 255, 255, 0.11) !important; }
        .lector-model-catalog-row:hover { background: rgba(255, 255, 255, 0.07) !important; }
        .lector-model-catalog-row.checked { background: rgba(59, 130, 246, 0.14) !important; }
        .lector-select-input { background: #16181E !important; color: #F9FAFB !important; border-color: rgba(255, 255, 255, 0.16) !important; }
        .lector-policy-note { background: rgba(255, 255, 255, 0.045) !important; border-color: rgba(255, 255, 255, 0.10) !important; color: #9CA3AF !important; }
        .lector-send-circle { background: #F9FAFB !important; color: #111827 !important; }
        .lector-send-circle:disabled { background: rgba(255, 255, 255, 0.14) !important; color: rgba(255, 255, 255, 0.35) !important; }
        .lector-ask-chip { background: rgba(255,255,255,0.07) !important; color: #D1D5DB !important; border-color: rgba(255,255,255,0.12) !important; }
        .lector-ask-chip:hover { background: rgba(59, 130, 246, 0.2) !important; color: #93C5FD !important; }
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
      #lector-floating-card.lector-compact-bar .lector-topbar {
        border-bottom: none;
      }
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
      .lector-body { position: relative; padding: 11px 14px 13px; max-height: 30vh; overflow-y: auto; }
      .lector-sub-toolbar {
        position: absolute;
        right: 10px;
        bottom: 8px;
        opacity: 0;
        pointer-events: none;
        transform: translateY(2px);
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
        gap: 3px;
        padding: 3px 5px;
        border-radius: 8px;
        background: rgba(255, 255, 255, 0.96);
        border: 1px solid rgba(17, 24, 39, 0.13);
        box-shadow: 0 4px 12px rgba(15, 23, 42, 0.14);
        backdrop-filter: blur(10px);
      }
      #lector-ask-panel {
        position: fixed;
        top: 41px;
        right: 0;
        bottom: 0;
        width: var(--lector-ask-width, 420px);
        display: flex;
        flex-direction: row;
        background-color: var(--material-sidepane, #F6F7F9);
        color: var(--fill-primary, #111827);
        border-left: var(--material-panedivider, 1px solid rgba(17, 24, 39, 0.14));
        z-index: 25;
        font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "PingFang SC", sans-serif;
        font-size: 13px;
        line-height: 1.6;
        box-sizing: border-box;
      }
      .lector-nav-rail {
        width: 52px;
        flex-shrink: 0;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 6px;
        padding: 10px 5px;
        box-sizing: border-box;
        background: rgba(15, 23, 42, 0.032);
        border-right: 1px solid rgba(128, 128, 128, 0.14);
        user-select: none;
      }
      .lector-nav-btn {
        position: relative;
        width: 42px;
        min-height: 44px;
        padding: 6px 2px 5px;
        border: none;
        border-radius: 9px;
        background: transparent;
        color: #6B7280;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 3px;
        cursor: pointer;
        transition: background 0.14s ease, color 0.14s ease;
      }
      .lector-nav-dot {
        position: absolute;
        top: 6px;
        right: 7px;
        width: 6px;
        height: 6px;
        border-radius: 999px;
        background: #2563EB;
      }
      .lector-nav-btn:hover {
        background: rgba(15, 23, 42, 0.06);
        color: #111827;
      }
      .lector-nav-btn.active {
        background: rgba(37, 99, 235, 0.12);
        color: #2563EB;
      }
      .lector-nav-label {
        font-size: 10.5px;
        font-weight: 500;
        line-height: 1.15;
        letter-spacing: 0.01em;
      }
      .lector-nav-btn.active .lector-nav-label {
        font-weight: 600;
      }
      .lector-sidebar-main {
        flex: 1;
        min-width: 0;
        display: flex;
        flex-direction: column;
        overflow: hidden;
      }
      .lector-header-title {
        font-size: 13px;
        font-weight: 600;
        padding-left: 2px;
      }
      .lector-ann-list-wrap {
        flex: 1;
        overflow-y: auto;
        padding: 12px 15px 16px;
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      .lector-ann-filters {
        display: flex;
        flex-wrap: wrap;
        gap: 5px;
      }
      .lector-ann-filter-pill {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        border: 1px solid rgba(15, 23, 42, 0.11);
        background: rgba(15, 23, 42, 0.035);
        color: #374151;
        padding: 3px 9px;
        border-radius: 999px;
        font-size: 11.5px;
        font-variant-numeric: tabular-nums;
        cursor: pointer;
        transition: background 0.12s ease, border-color 0.12s ease, color 0.12s ease;
      }
      .lector-ann-filter-pill.active {
        background: rgba(37, 99, 235, 0.11);
        border-color: rgba(37, 99, 235, 0.42);
        color: #2563EB;
        font-weight: 600;
      }
      .lector-ann-banner {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 8px 10px;
        border-radius: 9px;
        background: rgba(37, 99, 235, 0.07);
        border: 1px solid rgba(37, 99, 235, 0.18);
        font-size: 12px;
      }
      .lector-ann-list {
        display: flex;
        flex-direction: column;
      }
      .lector-ann-list-item {
        padding: 11px 0;
        border-bottom: 1px solid rgba(128, 128, 128, 0.14);
        display: flex;
        flex-direction: column;
        gap: 7px;
      }
      .lector-ann-list-item:first-child { padding-top: 4px; }
      .lector-ann-list-item:last-child { border-bottom: none; }
      .lector-ann-item-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
      }
      .lector-ann-page-btn {
        border: none;
        background: rgba(15, 23, 42, 0.06);
        color: #4B5563;
        padding: 2px 7px;
        border-radius: 6px;
        font-size: 11px;
        font-variant-numeric: tabular-nums;
        cursor: pointer;
        flex-shrink: 0;
        transition: background 0.12s ease, color 0.12s ease;
      }
      .lector-ann-page-btn:hover {
        background: rgba(37, 99, 235, 0.12);
        color: #2563EB;
      }
      .lector-ann-quote {
        font-family: Georgia, "Times New Roman", "SF Pro Text", serif;
        font-size: 13px;
        line-height: 1.56;
        padding: 3px 7px;
        border-radius: 6px;
        cursor: pointer;
        word-break: break-word;
        display: -webkit-box;
        -webkit-line-clamp: 3;
        -webkit-box-orient: vertical;
        overflow: hidden;
      }
      .lector-ann-comment {
        font-size: 13.5px;
        line-height: 1.62;
        color: #1F2937;
        word-break: break-word;
        white-space: pre-wrap;
      }
      .lector-glossary-view {
        flex: 1;
        overflow-y: auto;
        padding: 14px 15px 18px;
        display: flex;
        flex-direction: column;
        gap: 12px;
      }
      .lector-glossary-domain {
        padding: 9px 11px;
        border-radius: 9px;
        background: rgba(15, 23, 42, 0.035);
        border: 1px solid rgba(15, 23, 42, 0.09);
        font-size: 12.5px;
        line-height: 1.55;
      }
      .lector-glossary-list {
        display: flex;
        flex-direction: column;
      }
      .lector-glossary-row {
        display: flex;
        align-items: baseline;
        justify-content: space-between;
        gap: 12px;
        padding: 9px 2px;
        border-bottom: 1px solid rgba(128, 128, 128, 0.13);
      }
      .lector-glossary-row:last-child { border-bottom: none; }
      .lector-glossary-term {
        font-size: 13px;
        font-weight: 600;
        color: #111827;
        word-break: break-word;
      }
      .lector-glossary-meaning {
        font-size: 13px;
        color: #4B5563;
        text-align: right;
        word-break: break-word;
      }
      .lector-glossary-editor {
        flex: 1;
        min-height: 280px;
        width: 100%;
        box-sizing: border-box;
        padding: 11px 12px;
        border-radius: 10px;
        border: 1px solid rgba(15, 23, 42, 0.15);
        background: #FFFFFF;
        color: #111827;
        font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "PingFang SC", sans-serif;
        font-size: 13.5px;
        line-height: 1.7;
        resize: none;
        outline: none;
      }
      .lector-glossary-editor:focus {
        border-color: rgba(37, 99, 235, 0.5);
      }
      .lector-nav-spacer {
        margin-top: auto;
      }
      .lector-field-group {
        display: flex;
        flex-direction: column;
        gap: 4px;
      }
      .lector-field-label {
        font-size: 11.5px;
        font-weight: 500;
        opacity: 0.78;
      }
      .lector-field-input {
        width: 100%;
        box-sizing: border-box;
        padding: 6px 9px;
        border-radius: 7px;
        border: 1px solid rgba(15, 23, 42, 0.16);
        background: #FFFFFF;
        color: #111827;
        font-family: inherit;
        font-size: 12.5px;
        line-height: 1.4;
        outline: none;
      }
      .lector-field-input:focus {
        border-color: rgba(37, 99, 235, 0.55);
      }
      .lector-preset-row {
        display: flex;
        flex-wrap: wrap;
        gap: 5px;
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
      .lector-ask-header {
        display: flex;
        align-items: center;
        gap: 6px;
        height: 40px;
        padding: 0 10px;
        box-sizing: border-box;
        border-bottom: 1px solid rgba(128, 128, 128, 0.14);
        user-select: none;
        flex-shrink: 0;
      }
      .lector-ask-tabs {
        display: inline-flex;
        align-items: center;
        gap: 2px;
        padding: 2px;
        border-radius: 7px;
        background: rgba(17, 24, 39, 0.06);
      }
      .lector-ask-tab {
        border: none;
        background: transparent;
        color: inherit;
        padding: 3px 9px;
        border-radius: 5px;
        font-size: 12px;
        font-weight: 500;
        cursor: pointer;
        line-height: 1.3;
        opacity: 0.72;
        transition: background 0.12s ease, opacity 0.12s ease, color 0.12s ease;
      }
      .lector-ask-tab:hover { opacity: 1; }
      .lector-ask-tab.active {
        opacity: 1;
        background: rgba(255, 255, 255, 0.92);
        color: #2563EB;
        font-weight: 600;
        box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08);
      }
      .lector-qa-group-card {
        padding: 9px 11px;
        border-radius: 9px;
        background: rgba(255, 255, 255, 0.72);
        border: 1px solid rgba(17, 24, 39, 0.10);
        cursor: pointer;
        transition: border-color 0.12s ease, background 0.12s ease;
      }
      .lector-qa-group-card:hover {
        border-color: rgba(37, 99, 235, 0.42);
        background: rgba(37, 99, 235, 0.04);
      }
      .lector-qa-group-card.current {
        border-color: rgba(37, 99, 235, 0.55);
      }
      .lector-qa-group-meta {
        display: flex;
        align-items: center;
        gap: 6px;
        margin-bottom: 5px;
        font-size: 11px;
      }
      .lector-qa-badge {
        padding: 1px 6px;
        border-radius: 999px;
        background: rgba(5, 150, 105, 0.14);
        color: #059669;
        font-size: 10.5px;
        font-weight: 500;
      }
      .lector-qa-group-sent {
        font-size: 13px;
        line-height: 1.5;
        display: -webkit-box;
        -webkit-line-clamp: 2;
        -webkit-box-orient: vertical;
        overflow: hidden;
        margin-bottom: 5px;
      }
      .lector-qa-group-q {
        font-size: 12px;
        color: #6B7280;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .lector-ask-context {
        padding: 11px 15px 12px;
        background: rgba(15, 23, 42, 0.03);
        border-bottom: 1px solid rgba(128, 128, 128, 0.14);
        flex-shrink: 0;
      }
      .lector-ask-loc-row {
        display: flex;
        align-items: center;
        margin-bottom: 7px;
      }
      .lector-ask-loc-tag {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        border: none;
        padding: 2.5px 9px;
        border-radius: 6px;
        background: rgba(37, 99, 235, 0.10);
        color: #1D4ED8;
        font-size: 12px;
        font-weight: 600;
        font-variant-numeric: tabular-nums;
        cursor: pointer;
        transition: opacity 0.12s ease;
      }
      .lector-ask-loc-tag:hover { opacity: 0.82; }
      .lector-ask-sentence {
        font-family: Georgia, "Times New Roman", "SF Pro Text", serif;
        font-size: 14px;
        line-height: 1.62;
        color: #111827;
        word-break: break-word;
      }
      .lector-ask-messages {
        flex: 1;
        overflow-y: auto;
        padding: 14px 15px;
        display: flex;
        flex-direction: column;
        gap: 16px;
      }
      .lector-ask-chips {
        display: flex;
        flex-wrap: wrap;
        gap: 7px;
        padding: 2px 0;
      }
      .lector-ask-chip {
        border: 1px solid rgba(17, 24, 39, 0.12);
        background: rgba(17, 24, 39, 0.04);
        color: #374151;
        padding: 5px 11px;
        border-radius: 999px;
        font-size: 12.5px;
        cursor: pointer;
        transition: background 0.12s ease, color 0.12s ease, border-color 0.12s ease;
      }
      .lector-ask-chip:hover {
        background: rgba(37, 99, 235, 0.10);
        color: #2563EB;
        border-color: rgba(37, 99, 235, 0.28);
      }
      .lector-ask-user-msg {
        align-self: flex-end;
        max-width: 88%;
        padding: 8px 12px;
        border-radius: 14px 14px 4px 14px;
        background: rgba(37, 99, 235, 0.11);
        color: #1E3A8A;
        font-size: 14px;
        line-height: 1.55;
        word-break: break-word;
      }
      .lector-ask-turn-block {
        display: flex;
        flex-direction: column;
        gap: 0;
      }
      .lector-ask-ai-prose {
        font-size: 14.5px;
        line-height: 1.76;
        line-break: strict;
        word-break: break-word;
        color: #111827;
      }
      .lector-ask-ai-prose p { margin: 0 0 10px 0; }
      .lector-ask-ai-prose p:last-child { margin-bottom: 0; }
      .lector-ask-ann-section {
        margin-top: 14px;
        padding-top: 12px;
        border-top: 1px dashed rgba(128, 128, 128, 0.28);
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      .lector-ask-ann-top {
        display: flex;
        align-items: center;
        gap: 6px;
        margin: 0;
      }
      .lector-ask-ann-dot {
        width: 7px;
        height: 7px;
        border-radius: 50%;
        background: #D97706;
        flex-shrink: 0;
      }
      .lector-cat-wrap {
        position: relative;
      }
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
        font-size: 13px;
        font-weight: 600;
        cursor: pointer;
        transition: background 0.12s ease;
      }
      .lector-cat-trigger:hover { background: rgba(15, 23, 42, 0.06); }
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
        width: 248px;
        background: #FFFFFF;
        border: 1px solid rgba(15, 23, 42, 0.15);
        border-radius: 11px;
        padding: 5px;
        box-shadow: 0 12px 28px rgba(15, 23, 42, 0.18);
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
      .lector-cat-opt:hover { background: rgba(15, 23, 42, 0.06); }
      .lector-cat-opt.selected { background: rgba(37, 99, 235, 0.10); }
      .lector-tag-row {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 5px;
        margin: 0;
      }
      .lector-tag-chip {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        padding: 2px 7px;
        border-radius: 999px;
        background: rgba(15, 23, 42, 0.055);
        border: 1px solid rgba(15, 23, 42, 0.09);
        color: #4B5563;
        font-size: 11.5px;
        line-height: 1.4;
      }
      .lector-tag-del {
        border: none;
        background: transparent;
        color: inherit;
        opacity: 0.55;
        cursor: pointer;
        padding: 0;
        font-size: 11px;
        line-height: 1;
      }
      .lector-tag-del:hover { opacity: 1; }
      .lector-tag-add-input {
        width: 82px;
        padding: 1.5px 6px;
        border-radius: 999px;
        border: 1px solid rgba(37, 99, 235, 0.45);
        background: transparent;
        color: inherit;
        font-size: 11.5px;
        outline: none;
      }
      .lector-style-view {
        flex: 1;
        overflow-y: auto;
        padding: 14px 15px;
        display: flex;
        flex-direction: column;
        gap: 14px;
      }
      .lector-style-block {
        padding: 12px;
        border-radius: 11px;
        background: rgba(255, 255, 255, 0.72);
        border: 1px solid rgba(15, 23, 42, 0.09);
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      .lector-style-heading {
        font-size: 12.5px;
        font-weight: 600;
        display: flex;
        align-items: center;
        justify-content: space-between;
      }
      .lector-tpl-grid {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 6px;
      }
      .lector-tpl-btn {
        border: 1px solid rgba(15, 23, 42, 0.12);
        background: rgba(15, 23, 42, 0.03);
        color: #111827;
        padding: 7px 6px;
        border-radius: 8px;
        font-size: 12px;
        font-weight: 500;
        cursor: pointer;
        text-align: center;
        transition: all 0.12s ease;
      }
      .lector-tpl-btn.active {
        background: rgba(37, 99, 235, 0.11);
        border-color: rgba(37, 99, 235, 0.45);
        color: #2563EB;
        font-weight: 600;
      }
      .lector-cat-row {
        display: flex;
        flex-direction: column;
        gap: 6px;
        padding: 8px 0;
        border-top: 1px solid rgba(128, 128, 128, 0.12);
      }
      .lector-cat-row:first-of-type { border-top: none; padding-top: 0; }
      .lector-cat-row-top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
      }
      .lector-color-dots {
        display: flex;
        align-items: center;
        gap: 6px;
      }
      .lector-color-dot {
        width: 17px;
        height: 17px;
        border-radius: 999px;
        border: 2px solid transparent;
        cursor: pointer;
        padding: 0;
        transition: transform 0.12s ease;
      }
      .lector-color-dot:hover { transform: scale(1.12); }
      .lector-color-dot.active {
        box-shadow: 0 0 0 2px #2563EB;
        border-color: #FFFFFF;
      }
      .lector-ask-ann-title {
        font-size: 13px;
        font-weight: 600;
        color: #92400E;
      }
      .lector-ask-anchor-pill {
        align-self: flex-start;
        max-width: 100%;
        padding: 3px 9px;
        margin: 0;
        border-radius: 6px;
        background: rgba(250, 204, 21, 0.22);
        color: #78350F;
        font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "PingFang SC", sans-serif;
        font-size: 13.5px;
        font-style: normal;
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
        font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "PingFang SC", sans-serif;
        font-size: 14px;
        font-weight: 400;
        line-height: 1.68;
        white-space: pre-wrap;
        word-break: break-word;
        outline: none;
        transition: background 0.12s ease, border-color 0.12s ease;
      }
      .lector-ask-ann-input:hover {
        background: rgba(15, 23, 42, 0.04);
      }
      .lector-ask-ann-input:focus {
        background: rgba(255, 255, 255, 0.72);
        border-color: rgba(37, 99, 235, 0.45);
      }
      .lector-ask-ann-error {
        font-size: 11.5px;
        color: #DC2626;
        margin: 0;
      }
      .lector-ask-btn-saved {
        background: rgba(5, 150, 105, 0.16) !important;
        color: #059669 !important;
        font-weight: 600;
        cursor: default !important;
      }
      .lector-ask-footer {
        padding: 10px 12px 12px;
        border-top: 1px solid rgba(128, 128, 128, 0.14);
        flex-shrink: 0;
      }
      .lector-ask-composer {
        display: flex;
        flex-direction: column;
        background: #FFFFFF;
        border: 1px solid rgba(15, 23, 42, 0.16);
        border-radius: 20px;
        padding: 11px 13px 9px;
        transition: border-color 0.15s ease, box-shadow 0.15s ease;
      }
      .lector-ask-composer:focus-within {
        border-color: rgba(37, 99, 235, 0.48);
        box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.10);
      }
      .lector-ask-textarea {
        width: 100%;
        border: none !important;
        background: transparent !important;
        resize: none;
        min-height: 24px;
        max-height: 140px;
        padding: 0;
        font-family: inherit;
        font-size: 14px;
        line-height: 1.55;
        color: #111827;
        outline: none;
        box-sizing: border-box;
        overflow-y: auto;
      }
      .lector-ask-composer-bar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-top: 8px;
        gap: 6px;
      }
      .lector-composer-controls {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        min-width: 0;
        flex: 1;
      }
      .lector-picker-wrap {
        position: relative;
        min-width: 0;
      }
      .lector-picker-pill {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        height: 27px;
        max-width: 190px;
        padding: 0 8px;
        border-radius: 9px;
        border: 1px solid rgba(15, 23, 42, 0.10);
        background: rgba(15, 23, 42, 0.04);
        color: #374151;
        font-family: inherit;
        font-size: 12px;
        font-weight: 500;
        cursor: pointer;
        white-space: nowrap;
        transition: background 0.14s ease, border-color 0.14s ease, color 0.14s ease;
      }
      .lector-picker-pill:hover {
        background: rgba(15, 23, 42, 0.075);
        border-color: rgba(15, 23, 42, 0.18);
        color: #111827;
      }
      .lector-picker-pill.open {
        background: rgba(37, 99, 235, 0.09);
        border-color: rgba(37, 99, 235, 0.36);
        color: #1D4ED8;
      }
      .lector-picker-pill.effort-strong {
        background: rgba(37, 99, 235, 0.08);
        border-color: rgba(37, 99, 235, 0.28);
        color: #1D4ED8;
      }
      .lector-picker-text {
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        min-width: 0;
      }
      .lector-popover-menu {
        position: absolute;
        bottom: calc(100% + 8px);
        left: 0;
        min-width: 248px;
        max-width: 300px;
        max-height: 310px;
        overflow-y: auto;
        background: rgba(255, 255, 255, 0.98);
        backdrop-filter: blur(16px);
        border: 1px solid rgba(15, 23, 42, 0.12);
        border-radius: 13px;
        padding: 6px;
        box-shadow: 0 14px 36px rgba(15, 23, 42, 0.16), 0 2px 6px rgba(15, 23, 42, 0.06);
        z-index: 80;
        box-sizing: border-box;
      }
      .lector-popover-menu.effort-menu {
        min-width: 196px;
        max-width: 220px;
      }
      .lector-popover-group-title {
        font-size: 10.5px;
        font-weight: 600;
        letter-spacing: 0.02em;
        color: #6B7280;
        padding: 6px 8px 3px;
        user-select: none;
      }
      .lector-popover-group-title:first-child {
        padding-top: 3px;
      }
      .lector-popover-opt {
        width: 100%;
        border: none;
        background: transparent;
        color: #1F2937;
        padding: 7px 8px;
        border-radius: 8px;
        font-family: inherit;
        font-size: 12.5px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        cursor: pointer;
        text-align: left;
        transition: background 0.1s ease;
      }
      .lector-popover-opt:hover {
        background: rgba(15, 23, 42, 0.055);
      }
      .lector-popover-opt.selected {
        background: rgba(37, 99, 235, 0.09);
        color: #111827;
        font-weight: 600;
      }
      .lector-popover-opt-main {
        display: flex;
        align-items: center;
        gap: 6px;
        min-width: 0;
        flex: 1;
      }
      .lector-popover-opt-name {
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .lector-popover-tag {
        flex-shrink: 0;
        padding: 1px 5px;
        border-radius: 5px;
        background: rgba(15, 23, 42, 0.06);
        color: #6B7280;
        font-size: 10.5px;
        font-weight: 500;
      }
      .lector-popover-check {
        color: #2563EB;
        flex-shrink: 0;
        display: inline-flex;
        align-items: center;
      }
      .lector-popover-divider {
        height: 1px;
        margin: 5px 4px;
        background: rgba(15, 23, 42, 0.09);
      }
      .lector-popover-footer-btn {
        width: 100%;
        border: none;
        background: transparent;
        color: #4B5563;
        padding: 6px 8px;
        border-radius: 8px;
        font-family: inherit;
        font-size: 12px;
        display: flex;
        align-items: center;
        gap: 6px;
        cursor: pointer;
        text-align: left;
      }
      .lector-popover-footer-btn:hover {
        background: rgba(15, 23, 42, 0.055);
        color: #111827;
      }
      .lector-provider-dot {
        width: 6px;
        height: 6px;
        border-radius: 999px;
        background: #10B981;
        flex-shrink: 0;
      }
      .lector-input-with-btn {
        display: flex;
        align-items: center;
        gap: 5px;
      }
      .lector-model-catalog-list {
        max-height: 184px;
        overflow-y: auto;
        border-radius: 9px;
        border: 1px solid rgba(15, 23, 42, 0.11);
        background: rgba(15, 23, 42, 0.025);
        padding: 4px;
        display: flex;
        flex-direction: column;
        gap: 2px;
      }
      .lector-model-catalog-row {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 5px 7px;
        border-radius: 6px;
        border: none;
        background: transparent;
        color: inherit;
        font-family: inherit;
        font-size: 12px;
        cursor: pointer;
        text-align: left;
        width: 100%;
      }
      .lector-model-catalog-row:hover {
        background: rgba(15, 23, 42, 0.055);
      }
      .lector-model-catalog-row.checked {
        background: rgba(37, 99, 235, 0.09);
      }
      .lector-check-box {
        width: 14px;
        height: 14px;
        border-radius: 4px;
        border: 1.5px solid rgba(128, 128, 128, 0.45);
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        color: #FFFFFF;
      }
      .lector-check-box.checked {
        background: #2563EB;
        border-color: #2563EB;
      }
      .lector-select-input {
        width: 100%;
        box-sizing: border-box;
        padding: 6px 9px;
        border-radius: 7px;
        border: 1px solid rgba(15, 23, 42, 0.16);
        background: #FFFFFF;
        color: #111827;
        font-family: inherit;
        font-size: 12.5px;
        outline: none;
      }
      .lector-select-input:focus {
        border-color: rgba(37, 99, 235, 0.55);
      }
      .lector-strat-grid {
        display: grid;
        grid-template-columns: repeat(4, 1fr);
        gap: 5px;
      }
      .lector-policy-note {
        padding: 8px 10px;
        border-radius: 8px;
        background: rgba(15, 23, 42, 0.035);
        border: 1px solid rgba(15, 23, 42, 0.09);
        font-size: 11.5px;
        line-height: 1.5;
        color: #4B5563;
      }
      .lector-toggle-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        font-size: 12.5px;
      }
      .lector-send-circle {
        width: 30px;
        height: 30px;
        border-radius: 999px;
        border: none;
        background: #111827;
        color: #FFFFFF;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        flex-shrink: 0;
        transition: opacity 0.12s ease, transform 0.12s ease, background 0.12s ease;
      }
      .lector-send-circle:hover:not(:disabled) {
        opacity: 0.88;
        transform: translateY(-0.5px);
      }
      .lector-send-circle:disabled {
        background: rgba(15, 23, 42, 0.12);
        color: rgba(15, 23, 42, 0.35);
        cursor: default;
      }
      .lector-row { display: flex; align-items: center; gap: 6px; margin-top: 8px; }
      .lector-input {
        flex: 1;
        padding: 6px 10px;
        border-radius: 8px;
        border: 1px solid rgba(128, 128, 128, 0.25);
        font-size: 12.5px;
        outline: none;
        background: #FFFFFF;
        color: #111827;
      }
      .lector-muted { color: #6B7280; font-size: 11.5px; }
      #lector-jump-menu {
        position: fixed;
        bottom: 66px;
        left: 50%;
        transform: translateX(-50%);
        width: min(560px, calc(100vw - 60px));
        max-height: 44vh;
        background: rgba(255, 255, 255, 0.98);
        color: #111827;
        border: 1px solid rgba(17, 24, 39, 0.14);
        border-radius: 12px;
        box-shadow: 0 14px 36px rgba(0, 0, 0, 0.2);
        z-index: 100001;
        padding: 10px;
        overflow-y: auto;
        font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "PingFang SC", sans-serif;
        font-size: 12px;
      }
      .lector-jump-item {
        display: flex;
        gap: 8px;
        align-items: baseline;
        padding: 6px 8px;
        border-radius: 7px;
        cursor: pointer;
        line-height: 1.45;
      }
      .lector-jump-item:hover { background: rgba(37, 99, 235, 0.08); }
      .lector-jump-item.active { background: rgba(37, 99, 235, 0.15); font-weight: 600; }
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
      #lector-drawer {
        position: fixed;
        top: 86px;
        right: 16px;
        width: 360px;
        max-height: calc(100vh - 140px);
        background: rgba(255, 255, 255, 0.98);
        color: #111827;
        border: 1px solid rgba(17, 24, 39, 0.14);
        border-radius: 12px;
        box-shadow: 0 14px 34px rgba(0,0,0,0.18);
        z-index: 100000;
        padding: 12px;
        overflow-y: auto;
        font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "PingFang SC", sans-serif;
        font-size: 12.5px;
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
    this.persistCurrentProgress();
    this.drawNeutralSentenceHighlight(sent, true, forceScrollToCenter);
    if (this.askPanelEl && this.sidebarMode === "ask") this.renderAskPanelContent();

    const cfg = loadBackendConfig();
    const strategy = getEffectiveTranslationStrategy(cfg);

    const cached = this.chunkCache.get(sent.text);
    if (cached) {
      this.applyChunkResult(cached, sent);
      if (strategy === "prefetch") {
        this.triggerBatchPrefetch(sentenceIdx + 1);
      }
      return;
    }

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
        this.currentErrorMsg = err.message;
        this.renderTranslationOutput();
      }
    } finally {
      for (const s of batchSentences) this.inflightPrefetch.delete(s);
    }
  }

  async retranslateCurrent() {
    if (!this.activeSentenceText) return;
    this.chunkCache.delete(this.activeSentenceText);
    await this.fetchSingleAndRender(this.activeSentenceText, this.activeParagraph, this.activeSentenceObj, true);
  }

  // MARK: - Quick Sentence Fix (Missed Sentence / Over-Selection) + Silent Diagnostic Feedback

  enterFixSelectionMode() {
    if (!this.enabled) return;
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
        this.currentErrorMsg = err.message;
        this.renderTranslationOutput();
      }
    }
  }

  applyChunkResult(result, sentenceObj) {
    this.isLoadingCurrent = false;
    this.currentErrorMsg = null;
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

    if (this.currentErrorMsg) {
      const wrap = doc.createElement("div");
      wrap.style.cssText = "display:flex;align-items:center;gap:8px;flex-wrap:wrap;color:#DC2626;font-size:12px;";
      const msg = doc.createElement("span");
      msg.textContent = this.currentErrorMsg;
      wrap.appendChild(msg);
      if (this.currentErrorMsg.includes("设置") || this.currentErrorMsg.includes("API Key")) {
        const cfgBtn = doc.createElement("button");
        cfgBtn.className = "lector-btn lector-btn-primary";
        cfgBtn.style.cssText = "padding:2px 8px;font-size:11.5px;pointer-events:auto;";
        cfgBtn.textContent = "打开设置";
        cfgBtn.onclick = (ev) => {
          ev.stopPropagation();
          this.openAskPanel("settings");
        };
        wrap.appendChild(cfgBtn);
      }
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

    const askBtn = doc.createElement("button");
    askBtn.className = isSubtitle ? "lector-btn lector-btn-active" : "lector-ht-btn lector-ht-btn-primary";
    askBtn.textContent = "询问";
    askBtn.title = "针对这句话提问，并可一键生成精简 Zotero 注释";
    askBtn.onclick = (ev) => {
      ev.stopPropagation();
      this.openAskPanel();
    };

    const fixBtn = doc.createElement("button");
    fixBtn.className = isSubtitle ? "lector-btn" : "lector-ht-btn";
    fixBtn.textContent = "修句";
    fixBtn.title = "在 PDF 上拖选正确句子范围（自动修补分块并收集样本）";
    fixBtn.onclick = (ev) => {
      ev.stopPropagation();
      this.enterFixSelectionMode();
    };

    const copyBtn = doc.createElement("button");
    copyBtn.className = isSubtitle ? "lector-btn" : "lector-ht-btn";
    copyBtn.textContent = "复制";
    copyBtn.title = "复制译文";
    copyBtn.onclick = (ev) => {
      ev.stopPropagation();
      this.copyCurrentTranslation(copyBtn);
    };

    inner.append(askBtn, fixBtn, copyBtn);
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

    const header = rDoc.createElement("div");
    header.style.cssText = "display:flex;align-items:center;gap:6px;margin-bottom:8px;";

    const prevPageBtn = rDoc.createElement("button");
    prevPageBtn.className = "lector-btn";
    prevPageBtn.textContent = "◀ 上一页";
    prevPageBtn.onclick = () => this.jumpMenuSwitchPage(idxObj.pageNumber - 1);

    const title = rDoc.createElement("strong");
    title.style.fontSize = "12px";
    title.textContent = `第 ${idxObj.pageNumber} 页（${idxObj.sentences.length} 句）`;

    const nextPageBtn = rDoc.createElement("button");
    nextPageBtn.className = "lector-btn";
    nextPageBtn.textContent = "下一页 ▶";
    nextPageBtn.onclick = () => this.jumpMenuSwitchPage(idxObj.pageNumber + 1);

    const spacer = rDoc.createElement("span");
    spacer.style.marginLeft = "auto";

    const closeBtn = rDoc.createElement("button");
    closeBtn.className = "lector-btn";
    closeBtn.textContent = "✕";
    closeBtn.onclick = () => this.closeJumpMenu();

    header.append(prevPageBtn, title, nextPageBtn, spacer, closeBtn);
    menu.appendChild(header);

    idxObj.sentences.forEach((sent, sIdx) => {
      const row = rDoc.createElement("div");
      const isCurrent = this.pageIndex && this.pageIndex.pageNumber === idxObj.pageNumber && this.currentSentenceIdx === sIdx;
      row.className = isCurrent ? "lector-jump-item active" : "lector-jump-item";

      const num = rDoc.createElement("span");
      num.className = "lector-muted";
      num.style.minWidth = "20px";
      num.textContent = `${sIdx + 1}.`;

      const preview = rDoc.createElement("span");
      preview.textContent = sent.text.length > 105 ? sent.text.slice(0, 105) + "…" : sent.text;

      row.append(num, preview);
      row.onclick = () => {
        this.closeJumpMenu();
        this.pageIndex = idxObj;
        this.activateSentence(sIdx);
      };
      menu.appendChild(row);
    });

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

  // MARK: - Floating Control Bar & Dual Display Mode

  mountFloatingCard() {
    const rDoc = this.readerDoc;
    if (!rDoc) return;
    if (this.cardEl) this.cardEl.remove();

    const card = rDoc.createElement("div");
    card.id = "lector-floating-card";
    rDoc.body.appendChild(card);
    this.cardEl = card;
    this.renderCardShell();
  }

  toggleDisplayMode() {
    const nextMode = this.displayMode === "subtitle" ? "inline" : "subtitle";
    this.saveDisplayMode(nextMode);
    this.renderCardShell();
    this.renderTranslationOutput();
  }

  updatePositionDisplay() {
    const posBtn = this.cardEl?.querySelector("#lector-step-counter");
    const progressFill = this.cardEl?.querySelector("#lector-progress-fill");
    if (!posBtn) return;

    if (this.pageIndex && this.currentSentenceIdx >= 0) {
      const pageTotal = this.totalPages ? ` / ${this.totalPages}` : "";
      const sentTotal = this.pageIndex.sentences.length;
      const sentNum = this.currentSentenceIdx + 1;

      posBtn.innerHTML =
        `<span>第 ${this.pageIndex.pageNumber}<span class="lector-muted">${pageTotal}</span> 页</span>` +
        `<span class="lector-pos-sep">·</span>` +
        `<span>第 <span class="lector-pos-strong">${sentNum}</span><span class="lector-muted"> / ${sentTotal}</span> 句 ▾</span>`;

      if (progressFill && sentTotal > 0) {
        progressFill.style.width = `${Math.round((sentNum / sentTotal) * 100)}%`;
      }
    } else {
      posBtn.textContent = "选句 ▾";
      if (progressFill) progressFill.style.width = "0%";
    }
  }

  renderCardShell() {
    if (!this.cardEl) return;
    const rDoc = this.readerDoc;
    const isInline = this.displayMode === "inline";
    this.cardEl.className = isInline ? "lector-compact-bar" : "";
    this.cardEl.innerHTML = "";

    const track = rDoc.createElement("div");
    track.className = "lector-progress-track";
    const fill = rDoc.createElement("div");
    fill.className = "lector-progress-fill";
    fill.id = "lector-progress-fill";
    track.appendChild(fill);

    const top = rDoc.createElement("div");
    top.className = "lector-topbar";

    const prevBtn = rDoc.createElement("button");
    prevBtn.className = "lector-btn";
    prevBtn.textContent = "◀";
    prevBtn.title = "上一句 (← / K)";
    prevBtn.onclick = () => this.stepSentence(-1);

    const posBtn = rDoc.createElement("button");
    posBtn.className = "lector-pos-pill";
    posBtn.id = "lector-step-counter";
    posBtn.title = "点击展开本页句子目录";
    posBtn.onclick = () => this.toggleJumpMenu();

    const nextBtn = rDoc.createElement("button");
    nextBtn.className = "lector-btn";
    nextBtn.textContent = "▶";
    nextBtn.title = "下一句 (→ / J)";
    nextBtn.onclick = () => this.stepSentence(1);

    const locateBtn = rDoc.createElement("button");
    locateBtn.className = "lector-btn";
    locateBtn.textContent = "◎";
    locateBtn.title = "回到当前句 (G)";
    locateBtn.onclick = () => this.locateActiveSentence();

    const refreshBtn = rDoc.createElement("button");
    refreshBtn.className = "lector-btn";
    refreshBtn.textContent = "↻";
    refreshBtn.title = "重新翻译当前句";
    refreshBtn.onclick = () => this.retranslateCurrent();

    const modeBtn = rDoc.createElement("button");
    modeBtn.className = isInline ? "lector-btn lector-btn-active" : "lector-btn";
    modeBtn.textContent = isInline ? "句旁" : "字幕";
    modeBtn.title = isInline ? "当前：句旁跟随（点击切换底部字幕）" : "当前：底部字幕（点击切换句旁跟随）";
    modeBtn.onclick = () => this.toggleDisplayMode();

    const spacer = rDoc.createElement("span");
    spacer.style.marginLeft = "auto";

    const askToggleBtn = rDoc.createElement("button");
    askToggleBtn.id = "lector-ask-toggle-btn";
    askToggleBtn.className = this.askPanelEl ? "lector-btn lector-btn-active" : "lector-btn";
    askToggleBtn.style.cssText = "display:inline-flex;align-items:center;gap:4px;";
    askToggleBtn.innerHTML = `<svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="1.75" y="2.25" width="12.5" height="11.5" rx="2"/><path d="M10.25 2.5v11"/></svg><span>侧边栏</span>`;
    askToggleBtn.title = "打开/关闭 Lector 侧边栏（询问 · 注释 · 术语）";
    askToggleBtn.onclick = () => {
      if (this.askPanelEl) {
        this.closeAskPanel();
      } else {
        this.openAskPanel("last");
      }
    };

    const closeBtn = rDoc.createElement("button");
    closeBtn.className = "lector-btn";
    closeBtn.textContent = "✕";
    closeBtn.title = "关闭 (Esc)";
    closeBtn.onclick = () => this.disable();

    top.append(prevBtn, posBtn, nextBtn, locateBtn, refreshBtn, modeBtn, spacer, askToggleBtn, closeBtn);

    const body = rDoc.createElement("div");
    body.className = "lector-body";
    body.id = "lector-card-body";
    if (isInline) {
      body.style.display = "none";
    }

    this.cardEl.append(track, top, body);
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
    const rDoc = this.readerDoc;
    const wasOpen = !!this.askPanelEl;
    if (this.askPanelEl) {
      this.askPanelEl.remove();
      this.askPanelEl = null;
    }
    if (rDoc?.body) {
      rDoc.body.classList.remove("lector-ask-sidebar-open");
    }
    this.updateAskToggleButtonState();
    if (wasOpen && this.enabled) {
      setTimeout(() => this.restoreOverlaysAfterZoomOrRender(), 180);
    }
  }

  openAskPanel(target = "current") {
    if (target === "last") {
      // Preserve last active sidebarMode
      if (this.sidebarMode === "ask" && this.askTab === "current" && !this.activeSentenceText) {
        this.askTab = "all";
      }
    } else if (target === "annotations" || target === "styles") {
      this.saveSidebarMode("annotations");
      if (target === "styles") this.annotationSubTab = "styles";
    } else if (target === "glossary") {
      this.saveSidebarMode("glossary");
    } else if (target === "settings") {
      this.saveSidebarMode("settings");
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
      rDoc.body.appendChild(panel);
      this.askPanelEl = panel;
    }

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
    // Convert any accidental $...$ LaTeX into clean plain text / Unicode for Zotero's plain-text comment field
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

  buildSidebarNavRail(rDoc) {
    const rail = rDoc.createElement("div");
    rail.className = "lector-nav-rail";

    const items = [
      {
        id: "ask",
        label: "询问",
        title: "针对论文句子提问与历史记录",
        svg: `<svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4.2 5.2A2.2 2.2 0 0 1 6.4 3h7.2a2.2 2.2 0 0 1 2.2 2.2v6.6a2.2 2.2 0 0 1-2.2 2.2H9.2l-3.4 2.7a.5.5 0 0 1-.8-.4V14H6.4a2.2 2.2 0 0 1-2.2-2.2V5.2z"/><path d="M7.5 7.5h5M7.5 10.3h3.2"/></svg>`
      },
      {
        id: "annotations",
        label: "注释",
        title: "本篇高亮与注释管理、样式模板",
        svg: `<svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12.6 3.6l3.8 3.8-7.4 7.4-4.2.9.9-4.2 6.9-7.9z"/><path d="M4 17h12"/></svg>`
      },
      {
        id: "glossary",
        label: "术语",
        title: "论文领域与术语表",
        svg: `<svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 4.2A1.7 1.7 0 0 1 6.2 2.5h9.3v14.8H6.2a1.7 1.7 0 0 0-1.7 1.7V4.2z"/><path d="M4.5 15.8a1.7 1.7 0 0 1 1.7-1.7h9.3"/><path d="M8 6.5h4.5M8 9.5h3.5"/></svg>`
      }
    ];

    for (const item of items) {
      const btn = rDoc.createElement("button");
      btn.className = this.sidebarMode === item.id ? "lector-nav-btn active" : "lector-nav-btn";
      btn.title = item.title;
      btn.innerHTML = `${item.svg}<span class="lector-nav-label">${item.label}</span>`;
      btn.onclick = () => {
        if (this.sidebarMode === item.id) return;
        this.saveSidebarMode(item.id);
        this.glossaryEditing = false;
        if (item.id === "annotations") {
          this.loadPaperAnnotationIndex(true);
        } else if (item.id === "glossary") {
          this.ensureGlossaryLoaded(false);
        }
        this.renderAskPanelContent(item.id === "ask" && this.askTab === "current");
      };
      rail.appendChild(btn);
    }

    const railSpacer = rDoc.createElement("div");
    railSpacer.className = "lector-nav-spacer";
    rail.appendChild(railSpacer);

    const settingsBtn = rDoc.createElement("button");
    settingsBtn.className = this.sidebarMode === "settings" ? "lector-nav-btn active" : "lector-nav-btn";
    settingsBtn.title = this.updateInfo?.hasUpdate
      ? `设置（发现新版本 v${this.updateInfo.latestVersion}）`
      : "模型、连接与更新设置";
    settingsBtn.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg><span class="lector-nav-label">设置</span>`;
    if (this.updateInfo?.hasUpdate) {
      const dot = rDoc.createElement("span");
      dot.className = "lector-nav-dot";
      settingsBtn.appendChild(dot);
    }
    settingsBtn.onclick = () => {
      if (this.sidebarMode === "settings") return;
      this.saveSidebarMode("settings");
      this.glossaryEditing = false;
      this.renderAskPanelContent(false);
    };
    rail.appendChild(settingsBtn);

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
    if (this.askPanelEl && this.sidebarMode === "settings") this.renderAskPanelContent(false);
    try {
      const info = await fetchLatestUpdateInfo();
      this.updateInfo = info;
      try {
        Zotero.Prefs.set(LAST_UPDATE_CHECK_PREF_KEY, String(Date.now()), true);
      } catch (_) {}
      this.updateStatusMsg = info.hasUpdate
        ? `发现新版本 v${info.latestVersion}`
        : `当前 v${PLUGIN_VERSION} 已是最新版本`;
    } catch (err) {
      this.updateStatusMsg = err.message || "检查更新失败，请检查网络";
    } finally {
      this.updateChecking = false;
      if (this.askPanelEl && this.sidebarMode === "settings") this.renderAskPanelContent(false);
    }
  }

  async triggerOneClickPluginUpgrade() {
    if (!this.updateInfo?.hasUpdate || this.updateInstalling) return;
    this.updateInstalling = true;
    this.updateStatusMsg = `正在下载并安装 v${this.updateInfo.latestVersion}`;
    if (this.askPanelEl && this.sidebarMode === "settings") this.renderAskPanelContent(false);
    try {
      const targetVer = this.updateInfo.latestVersion;
      await installPluginUpdateInPlace(this.updateInfo);
      this.updateInfo = { hasUpdate: false, latestVersion: targetVer, updateLink: "", updateHash: "" };
      this.updateStatusMsg = `已更新至 v${targetVer}，重新开启伴读即生效`;
    } catch (err) {
      this.updateStatusMsg = `更新失败：${err.message || "未知错误"}`;
    } finally {
      this.updateInstalling = false;
      if (this.askPanelEl && this.sidebarMode === "settings") this.renderAskPanelContent(false);
    }
  }

  buildSettingsSidebarView(rDoc, header) {
    const titleEl = rDoc.createElement("span");
    titleEl.className = "lector-header-title";
    titleEl.textContent = "模型与场景";
    const spacer = rDoc.createElement("span");
    spacer.style.marginLeft = "auto";
    header.append(titleEl, spacer);

    const view = rDoc.createElement("div");
    view.className = "lector-style-view";

    const cfg = loadBackendConfig();
    let draft = JSON.parse(JSON.stringify(cfg));

    // Trigger background CLI probe once if not checked yet so status dots stay accurate
    if (!_cliDetectCache.agy.checked || !_cliDetectCache.codex.checked) {
      this.loadAvailableModels(false);
    }

    const makeField = (labelText, controlEl) => {
      const g = rDoc.createElement("div");
      g.className = "lector-field-group";
      const l = rDoc.createElement("label");
      l.className = "lector-field-label";
      l.textContent = labelText;
      g.append(l, controlEl);
      return g;
    };

    const buildGroupedModelSelect = (catalog, selectedVal, includeFollowOption = false) => {
      const sel = rDoc.createElement("select");
      sel.className = "lector-select-input";

      if (includeFollowOption) {
        const fOpt = rDoc.createElement("option");
        fOpt.value = "follow_translation";
        fOpt.textContent = "跟随翻译模型";
        if (!selectedVal || selectedVal === "follow_translation") fOpt.selected = true;
        sel.appendChild(fOpt);
      }

      if (!catalog.length) {
        const emptyOpt = rDoc.createElement("option");
        emptyOpt.value = "";
        emptyOpt.textContent = "请先在下方启用任一模型来源";
        sel.appendChild(emptyOpt);
        return sel;
      }

      const byGroup = new Map();
      for (const item of catalog) {
        const gName = item.providerName || "其他";
        if (!byGroup.has(gName)) byGroup.set(gName, []);
        byGroup.get(gName).push(item);
      }
      for (const [gName, items] of byGroup.entries()) {
        const grp = rDoc.createElement("optgroup");
        grp.label = gName;
        for (const it of items) {
          const opt = rDoc.createElement("option");
          opt.value = it.id;
          opt.textContent = it.name;
          if (it.id === selectedVal) opt.selected = true;
          grp.appendChild(opt);
        }
        sel.appendChild(grp);
      }
      return sel;
    };

    const readyCatalog = getUnifiedModelCatalog(draft, false);

    // 1. Scene Assignment & Request Strategy Block
    const sceneBlock = rDoc.createElement("div");
    sceneBlock.className = "lector-style-block";

    const sceneHead = rDoc.createElement("div");
    sceneHead.className = "lector-style-heading";
    const sTitle = rDoc.createElement("span");
    sTitle.textContent = "场景模型与请求策略";
    const sCount = rDoc.createElement("span");
    sCount.className = "lector-muted";
    sCount.style.cssText = "font-weight:400;font-size:11px;";
    sCount.textContent = readyCatalog.length > 0 ? `${readyCatalog.length} 个模型就绪` : "待配置来源";
    sceneHead.append(sTitle, sCount);
    sceneBlock.appendChild(sceneHead);

    const effectiveTransKey =
      draft.scenes.translation && readyCatalog.some((m) => m.id === draft.scenes.translation)
        ? draft.scenes.translation
        : (readyCatalog[0]?.id || "");
    const transSelect = buildGroupedModelSelect(readyCatalog, effectiveTransKey, false);
    transSelect.onchange = () => {
      draft.scenes.translation = transSelect.value;
      saveBackendConfig(draft);
      this.renderAskPanelContent(false);
    };

    const classifySelect = buildGroupedModelSelect(readyCatalog, draft.scenes.classify || "follow_translation", true);
    classifySelect.onchange = () => {
      draft.scenes.classify = classifySelect.value || "follow_translation";
      saveBackendConfig(draft);
    };

    sceneBlock.append(
      makeField("逐句翻译与术语", transSelect),
      makeField("注释归类", classifySelect)
    );

    // Tunable translation request strategy
    const stratGroup = rDoc.createElement("div");
    stratGroup.className = "lector-field-group";
    const stratHead = rDoc.createElement("div");
    stratHead.style.cssText = "display:flex;align-items:center;justify-content:space-between;";
    const stratLbl = rDoc.createElement("span");
    stratLbl.className = "lector-field-label";
    stratLbl.textContent = "翻译请求策略";
    const effectiveStrat = getEffectiveTranslationStrategy(draft);
    const stratBadge = rDoc.createElement("span");
    stratBadge.className = "lector-muted";
    stratBadge.style.fontSize = "11px";
    const effStratObj = TRANSLATION_STRATEGIES.find((x) => x.id === effectiveStrat);
    stratBadge.textContent = draft.translationStrategy === "auto" ? `当前：${effStratObj?.label || ""}` : "";
    stratHead.append(stratLbl, stratBadge);

    const stratGrid = rDoc.createElement("div");
    stratGrid.className = "lector-strat-grid";
    for (const st of TRANSLATION_STRATEGIES) {
      const sb = rDoc.createElement("button");
      sb.className = draft.translationStrategy === st.id ? "lector-tpl-btn active" : "lector-tpl-btn";
      sb.style.cssText = "padding:6px 3px;font-size:11.5px;";
      sb.textContent = st.label;
      sb.title = st.desc;
      sb.onclick = () => {
        draft.translationStrategy = st.id;
        saveBackendConfig(draft);
        this.renderAskPanelContent(false);
      };
      stratGrid.appendChild(sb);
    }

    const activeStratObj = TRANSLATION_STRATEGIES.find((x) => x.id === draft.translationStrategy) || TRANSLATION_STRATEGIES[0];
    const stratHint = rDoc.createElement("div");
    stratHint.className = "lector-muted";
    stratHint.style.cssText = "font-size:11px;line-height:1.45;";
    stratHint.textContent = activeStratObj.desc;

    stratGroup.append(stratHead, stratGrid, stratHint);
    sceneBlock.appendChild(stratGroup);
    view.appendChild(sceneBlock);

    // 2. Equalized Model Sources Block (CLI Sources + API Providers on equal footing)
    const srcBlock = rDoc.createElement("div");
    srcBlock.className = "lector-style-block";

    const srcHead = rDoc.createElement("div");
    srcHead.className = "lector-style-heading";
    srcHead.innerHTML = `<span>模型来源</span><span class="lector-muted" style="font-weight:400;font-size:11px;">本机 CLI 与 API 平权导入</span>`;
    srcBlock.appendChild(srcHead);

    const sourceRow = rDoc.createElement("div");
    sourceRow.className = "lector-preset-row";

    // CLI source pills (Antigravity CLI, Codex CLI)
    for (const cliId of ["agy", "codex"]) {
      const def = BUILTIN_CLI_SOURCES[cliId];
      const cliSrc = draft.cliSources[cliId];
      const snap = getCLIDetectSnapshot(cliId);
      const isReady = !!(cliSrc.enabled && snap.found);

      const pb = rDoc.createElement("button");
      pb.className = draft.activeSourceId === cliId && !this.settingsAddingProvider
        ? "lector-ann-filter-pill active"
        : "lector-ann-filter-pill";
      if (isReady) {
        const dot = rDoc.createElement("span");
        dot.className = "lector-provider-dot";
        pb.appendChild(dot);
      }
      const lbl = rDoc.createElement("span");
      lbl.textContent = def.shortName;
      pb.appendChild(lbl);
      pb.onclick = () => {
        draft.activeSourceId = cliId;
        this.settingsAddingProvider = false;
        this.settingsProviderStatus = "";
        saveBackendConfig(draft);
        this.renderAskPanelContent(false);
      };
      sourceRow.appendChild(pb);
    }

    // API provider pills
    for (const p of draft.providers) {
      const pb = rDoc.createElement("button");
      pb.className = draft.activeSourceId === p.id && !this.settingsAddingProvider
        ? "lector-ann-filter-pill active"
        : "lector-ann-filter-pill";
      if (p.apiKey && p.apiKey.trim()) {
        const dot = rDoc.createElement("span");
        dot.className = "lector-provider-dot";
        pb.appendChild(dot);
      }
      const lbl = rDoc.createElement("span");
      lbl.textContent = p.name;
      pb.appendChild(lbl);
      pb.onclick = () => {
        draft.activeSourceId = p.id;
        this.settingsAddingProvider = false;
        this.settingsKeyVisible = false;
        this.settingsModelSearch = "";
        this.settingsProviderStatus = "";
        saveBackendConfig(draft);
        this.renderAskPanelContent(false);
      };
      sourceRow.appendChild(pb);
    }

    const addProvBtn = rDoc.createElement("button");
    addProvBtn.className = this.settingsAddingProvider ? "lector-ann-filter-pill active" : "lector-ann-filter-pill";
    addProvBtn.textContent = "+ 添加";
    addProvBtn.onclick = () => {
      this.settingsAddingProvider = !this.settingsAddingProvider;
      this.settingsProviderStatus = "";
      this.renderAskPanelContent(false);
    };
    sourceRow.appendChild(addProvBtn);
    srcBlock.appendChild(sourceRow);

    if (this.settingsAddingProvider) {
      const nameInput = rDoc.createElement("input");
      nameInput.className = "lector-field-input";
      nameInput.placeholder = "服务商名称";

      const urlInput = rDoc.createElement("input");
      urlInput.className = "lector-field-input";
      urlInput.placeholder = "接口地址";

      const createRow = rDoc.createElement("div");
      createRow.style.cssText = "display:flex;gap:8px;align-items:center;";

      const confirmAdd = rDoc.createElement("button");
      confirmAdd.className = "lector-btn lector-btn-primary";
      confirmAdd.style.cssText = "padding:5px 12px;font-size:12px;";
      confirmAdd.textContent = "创建";
      confirmAdd.onclick = () => {
        const n = nameInput.value.trim();
        const u = urlInput.value.trim();
        if (!n) return;
        const newId = `custom_${Date.now()}`;
        draft.providers.push({
          id: newId,
          name: n,
          baseUrl: u,
          apiKey: "",
          enabledModels: [],
          fetchedModels: [],
          isBuiltin: false
        });
        draft.activeSourceId = newId;
        this.settingsAddingProvider = false;
        this.settingsProviderStatus = "";
        saveBackendConfig(draft);
        this.renderAskPanelContent(false);
      };

      const cancelAdd = rDoc.createElement("button");
      cancelAdd.className = "lector-btn";
      cancelAdd.style.cssText = "padding:5px 10px;font-size:12px;";
      cancelAdd.textContent = "取消";
      cancelAdd.onclick = () => {
        this.settingsAddingProvider = false;
        this.renderAskPanelContent(false);
      };

      createRow.append(confirmAdd, cancelAdd);
      srcBlock.append(makeField("名称", nameInput), makeField("Base URL", urlInput), createRow);
    } else if (draft.activeSourceId === "agy" || draft.activeSourceId === "codex") {
      // CLI Source Detail Card
      const cliId = draft.activeSourceId;
      const def = BUILTIN_CLI_SOURCES[cliId];
      const cliSrc = draft.cliSources[cliId];
      const snap = getCLIDetectSnapshot(cliId);

      // Policy & Scope Notice
      const notice = rDoc.createElement("div");
      notice.className = "lector-policy-note";
      notice.textContent = def.policyNotice;
      srcBlock.appendChild(notice);

      // Enable toggle + detected status
      const toggleRow = rDoc.createElement("div");
      toggleRow.className = "lector-toggle-row";
      const leftToggle = rDoc.createElement("label");
      leftToggle.style.cssText = "display:inline-flex;align-items:center;gap:7px;cursor:pointer;font-weight:500;";
      const chk = rDoc.createElement("input");
      chk.type = "checkbox";
      chk.checked = !!cliSrc.enabled;
      chk.onchange = () => {
        cliSrc.enabled = chk.checked;
        saveBackendConfig(draft);
        this.modelsLoaded = false;
        this.loadAvailableModels(true);
      };
      const chkTxt = rDoc.createElement("span");
      chkTxt.textContent = `启用 ${def.name}`;
      leftToggle.append(chk, chkTxt);

      const stateTag = rDoc.createElement("span");
      stateTag.style.cssText = `font-size:11.5px;color:${snap.found ? "#059669" : "#9CA3AF"};`;
      stateTag.textContent = snap.found ? "已检测到本机命令" : (snap.checked ? "未检测到命令" : "检测中");
      toggleRow.append(leftToggle, stateTag);
      srcBlock.appendChild(toggleRow);

      // Executable path
      const pathInput = rDoc.createElement("input");
      pathInput.className = "lector-field-input";
      pathInput.placeholder = "留空自动检测";
      pathInput.value = cliSrc.binaryPath || "";
      pathInput.onchange = () => {
        cliSrc.binaryPath = pathInput.value.trim();
        saveBackendConfig(draft);
        this.modelsLoaded = false;
        this.loadAvailableModels(true);
      };
      srcBlock.appendChild(makeField(snap.path ? `命令路径（当前：${snap.path}）` : "命令路径", pathInput));

      // Action buttons: 检测环境 / 测试连接 / 刷新模型 (for agy)
      const actRow = rDoc.createElement("div");
      actRow.style.cssText = "display:flex;flex-wrap:wrap;gap:6px;align-items:center;";

      const detectBtn = rDoc.createElement("button");
      detectBtn.className = "lector-btn";
      detectBtn.style.cssText = "padding:5px 10px;font-size:12px;";
      detectBtn.textContent = "检测环境";
      detectBtn.onclick = async () => {
        cliSrc.binaryPath = pathInput.value.trim();
        saveBackendConfig(draft);
        const res = await detectCLIBinary(cliId, cliSrc.binaryPath, true);
        this.settingsProviderStatus = res.found
          ? `检测到可执行文件：${res.path}`
          : `未找到 ${def.binaryName}，请确认已安装或手动填入路径`;
        this.modelsLoaded = false;
        await this.loadAvailableModels(false);
        this.renderAskPanelContent(false);
      };
      actRow.appendChild(detectBtn);

      if (cliId === "agy") {
        const refreshModelsBtn = rDoc.createElement("button");
        refreshModelsBtn.className = "lector-btn";
        refreshModelsBtn.style.cssText = "padding:5px 10px;font-size:12px;";
        refreshModelsBtn.disabled = this.settingsFetchingModels;
        if (this.settingsFetchingModels) {
          refreshModelsBtn.appendChild(this.buildButtonSpinner(rDoc));
        } else {
          refreshModelsBtn.textContent = "拉取模型";
        }
        refreshModelsBtn.onclick = async () => {
          cliSrc.binaryPath = pathInput.value.trim();
          saveBackendConfig(draft);
          this.settingsFetchingModels = true;
          this.settingsProviderStatus = "正在执行 agy models";
          this.renderAskPanelContent(false);
          try {
            const fams = await fetchAgyModelsFromCLI(cliSrc);
            if (fams.length) {
              cliSrc.enabledModels = fams;
              saveBackendConfig(draft);
              this.modelsLoaded = false;
              await this.loadAvailableModels(false);
              this.settingsProviderStatus = `已同步 ${fams.length} 个模型族`;
            } else {
              this.settingsProviderStatus = "未解析到可用模型";
            }
          } catch (err) {
            this.settingsProviderStatus = `拉取失败：${err.message || "未知错误"}`;
          } finally {
            this.settingsFetchingModels = false;
            this.renderAskPanelContent(false);
          }
        };
        actRow.appendChild(refreshModelsBtn);
      }

      const testCliBtn = rDoc.createElement("button");
      testCliBtn.className = "lector-btn lector-btn-primary";
      testCliBtn.style.cssText = "padding:5px 10px;font-size:12px;";
      testCliBtn.disabled = this.settingsTestingProvider;
      if (this.settingsTestingProvider) {
        testCliBtn.appendChild(this.buildButtonSpinner(rDoc));
      } else {
        testCliBtn.textContent = "测试调用";
      }
      testCliBtn.onclick = async () => {
        cliSrc.binaryPath = pathInput.value.trim();
        saveBackendConfig(draft);
        this.settingsTestingProvider = true;
        this.settingsProviderStatus = `正在测试 ${def.name}`;
        this.renderAskPanelContent(false);
        try {
          const testModel = cliSrc.enabledModels[0] || def.defaultModels[0];
          const reply = cliId === "agy"
            ? await callAntigravityCLI(cliSrc, "Reply with OK only.", "Ping", testModel, "low")
            : await callCodexCLI(cliSrc, "Reply with OK only.", "Ping", testModel, "low");
          this.settingsProviderStatus = `调用成功：${reply.slice(0, 28)}`;
        } catch (err) {
          this.settingsProviderStatus = err.message || "调用失败";
        } finally {
          this.settingsTestingProvider = false;
          this.renderAskPanelContent(false);
        }
      };
      actRow.appendChild(testCliBtn);
      srcBlock.appendChild(actRow);

      if (this.settingsProviderStatus) {
        const sLine = rDoc.createElement("div");
        const isErr = /失败|未找到|未检测到|未解析/.test(this.settingsProviderStatus);
        const isOk = /成功|检测到|已同步/.test(this.settingsProviderStatus);
        sLine.style.cssText = `font-size:11.5px;line-height:1.45;color:${isErr ? "#DC2626" : isOk ? "#059669" : "inherit"};`;
        sLine.textContent = this.settingsProviderStatus;
        srcBlock.appendChild(sLine);
      }

      // Enabled CLI models chips + manual add
      const enabledGroup = rDoc.createElement("div");
      enabledGroup.className = "lector-field-group";
      const enabledLabel = rDoc.createElement("span");
      enabledLabel.className = "lector-field-label";
      enabledLabel.textContent = `已启用模型 (${cliSrc.enabledModels.length})`;
      enabledGroup.appendChild(enabledLabel);

      const chipRow = rDoc.createElement("div");
      chipRow.className = "lector-tag-row";
      for (const mId of cliSrc.enabledModels) {
        const chip = rDoc.createElement("span");
        chip.className = "lector-tag-chip";
        const meta = cliId === "agy"
          ? AGY_MODEL_FAMILIES.find((x) => x.id === mId)
          : CODEX_DEFAULT_MODELS.find((x) => x.id === mId);
        const t = rDoc.createElement("span");
        t.textContent = meta ? meta.name : mId;
        const del = rDoc.createElement("button");
        del.className = "lector-tag-del";
        del.textContent = "×";
        del.onclick = () => {
          cliSrc.enabledModels = cliSrc.enabledModels.filter((x) => x !== mId);
          saveBackendConfig(draft);
          this.modelsLoaded = false;
          this.loadAvailableModels(false);
          this.renderAskPanelContent(false);
        };
        chip.append(t, del);
        chipRow.appendChild(chip);
      }
      enabledGroup.appendChild(chipRow);

      const manualWrap = rDoc.createElement("div");
      manualWrap.className = "lector-input-with-btn";
      manualWrap.style.marginTop = "4px";
      const manualInput = rDoc.createElement("input");
      manualInput.className = "lector-field-input";
      manualInput.placeholder = "手动添加模型";
      const manualBtn = rDoc.createElement("button");
      manualBtn.className = "lector-btn";
      manualBtn.style.cssText = "padding:5px 9px;flex-shrink:0;";
      manualBtn.textContent = "添加";
      const doManualAdd = () => {
        const val = manualInput.value.trim();
        if (!val) return;
        if (!cliSrc.enabledModels.includes(val)) {
          cliSrc.enabledModels.push(val);
          saveBackendConfig(draft);
          this.modelsLoaded = false;
          this.loadAvailableModels(false);
          this.renderAskPanelContent(false);
        }
      };
      manualBtn.onclick = doManualAdd;
      manualInput.onkeydown = (ev) => {
        if (ev.key === "Enter") { ev.preventDefault(); doManualAdd(); }
      };
      manualWrap.append(manualInput, manualBtn);
      enabledGroup.appendChild(manualWrap);
      srcBlock.appendChild(enabledGroup);
    } else {
      // API Provider Detail Card
      const curProvider = getProviderById(draft, draft.activeSourceId) || draft.providers[0];

      if (!curProvider.isBuiltin) {
        const customHead = rDoc.createElement("div");
        customHead.style.cssText = "display:flex;align-items:center;justify-content:space-between;";
        const cn = rDoc.createElement("span");
        cn.style.cssText = "font-size:12px;font-weight:600;";
        cn.textContent = curProvider.name;
        const delProvBtn = rDoc.createElement("button");
        delProvBtn.className = "lector-btn";
        delProvBtn.style.cssText = "padding:2px 7px;font-size:11px;color:#DC2626;";
        delProvBtn.textContent = "删除";
        delProvBtn.onclick = () => {
          draft.providers = draft.providers.filter((x) => x.id !== curProvider.id);
          draft.activeSourceId = "agy";
          saveBackendConfig(draft);
          this.modelsLoaded = false;
          this.loadAvailableModels(false);
          this.renderAskPanelContent(false);
        };
        customHead.append(cn, delProvBtn);
        srcBlock.appendChild(customHead);
      }

      const keyWrap = rDoc.createElement("div");
      keyWrap.className = "lector-input-with-btn";
      const apiKeyInput = rDoc.createElement("input");
      apiKeyInput.className = "lector-field-input";
      apiKeyInput.type = this.settingsKeyVisible ? "text" : "password";
      apiKeyInput.placeholder = "粘贴 API Key";
      apiKeyInput.value = curProvider.apiKey || "";

      const eyeBtn = rDoc.createElement("button");
      eyeBtn.className = "lector-btn";
      eyeBtn.style.cssText = "padding:5px 7px;flex-shrink:0;";
      eyeBtn.title = this.settingsKeyVisible ? "隐藏" : "显示";
      eyeBtn.innerHTML = this.settingsKeyVisible
        ? `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>`
        : `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>`;
      eyeBtn.onclick = () => {
        curProvider.apiKey = apiKeyInput.value.trim();
        saveBackendConfig(draft);
        this.settingsKeyVisible = !this.settingsKeyVisible;
        this.renderAskPanelContent(false);
      };
      keyWrap.append(apiKeyInput, eyeBtn);

      const baseUrlInput = rDoc.createElement("input");
      baseUrlInput.className = "lector-field-input";
      baseUrlInput.placeholder = "接口地址";
      baseUrlInput.value = curProvider.baseUrl || "";

      const commitProviderInputs = () => {
        curProvider.apiKey = apiKeyInput.value.trim();
        curProvider.baseUrl = baseUrlInput.value.trim();
        saveBackendConfig(draft);
        this.modelsLoaded = false;
        this.loadAvailableModels(false);
      };
      apiKeyInput.onchange = () => commitProviderInputs();
      baseUrlInput.onchange = () => commitProviderInputs();

      const actRow = rDoc.createElement("div");
      actRow.style.cssText = "display:flex;flex-wrap:wrap;gap:6px;align-items:center;";

      const fetchModelsBtn = rDoc.createElement("button");
      fetchModelsBtn.className = "lector-btn lector-btn-primary";
      fetchModelsBtn.style.cssText = "padding:5px 10px;font-size:12px;";
      fetchModelsBtn.disabled = this.settingsFetchingModels;
      if (this.settingsFetchingModels) {
        fetchModelsBtn.appendChild(this.buildButtonSpinner(rDoc));
      } else {
        fetchModelsBtn.textContent = "获取模型";
      }
      fetchModelsBtn.onclick = async () => {
        commitProviderInputs();
        this.settingsFetchingModels = true;
        this.settingsProviderStatus = "正在从接口拉取模型列表";
        this.renderAskPanelContent(false);
        try {
          const ids = await fetchProviderModelsFromAPI(curProvider);
          curProvider.fetchedModels = ids;
          saveBackendConfig(draft);
          this.settingsProviderStatus = ids.length
            ? `已获取 ${ids.length} 个模型，可在下方勾选启用`
            : "接口返回为空，可手动添加模型名";
        } catch (err) {
          this.settingsProviderStatus = err.message || "获取模型失败";
        } finally {
          this.settingsFetchingModels = false;
          this.renderAskPanelContent(false);
        }
      };

      const testBtn = rDoc.createElement("button");
      testBtn.className = "lector-btn";
      testBtn.style.cssText = "padding:5px 10px;font-size:12px;";
      testBtn.disabled = this.settingsTestingProvider;
      if (this.settingsTestingProvider) {
        testBtn.appendChild(this.buildButtonSpinner(rDoc));
      } else {
        testBtn.textContent = "测试连接";
      }
      testBtn.onclick = async () => {
        commitProviderInputs();
        this.settingsTestingProvider = true;
        this.settingsProviderStatus = "正在测试连接";
        this.renderAskPanelContent(false);
        try {
          const testModel = curProvider.enabledModels[0] || curProvider.fetchedModels[0] || "";
          const reply = await callDirectChatCompletion(curProvider, "Reply with OK only.", "Ping", testModel);
          this.settingsProviderStatus = `连接成功：${reply.slice(0, 28)}`;
        } catch (err) {
          this.settingsProviderStatus = err.message || "连接失败";
        } finally {
          this.settingsTestingProvider = false;
          this.renderAskPanelContent(false);
        }
      };

      const saveBtn = rDoc.createElement("button");
      saveBtn.className = "lector-btn";
      saveBtn.style.cssText = "padding:5px 10px;font-size:12px;";
      saveBtn.textContent = "保存";
      saveBtn.onclick = () => {
        commitProviderInputs();
        this.settingsProviderStatus = `已保存 ${curProvider.name} 配置`;
        if (this.currentErrorMsg) {
          this.currentErrorMsg = null;
          this.retranslateCurrent();
        }
        this.renderAskPanelContent(false);
      };

      actRow.append(fetchModelsBtn, testBtn, saveBtn);
      srcBlock.append(makeField("API Key", keyWrap), makeField("Base URL", baseUrlInput), actRow);

      if (this.settingsProviderStatus) {
        const sLine = rDoc.createElement("div");
        const isErr = /失败|未配置|请先/.test(this.settingsProviderStatus);
        const isOk = /成功|已获取|已保存/.test(this.settingsProviderStatus);
        sLine.style.cssText = `font-size:11.5px;line-height:1.45;color:${isErr ? "#DC2626" : isOk ? "#059669" : "inherit"};`;
        sLine.textContent = this.settingsProviderStatus;
        srcBlock.appendChild(sLine);
      }

      const enabledGroup = rDoc.createElement("div");
      enabledGroup.className = "lector-field-group";
      const enabledLabel = rDoc.createElement("span");
      enabledLabel.className = "lector-field-label";
      enabledLabel.textContent = `已启用模型 (${curProvider.enabledModels.length})`;
      enabledGroup.appendChild(enabledLabel);

      const chipRow = rDoc.createElement("div");
      chipRow.className = "lector-tag-row";
      if (!curProvider.enabledModels.length) {
        const noneTxt = rDoc.createElement("span");
        noneTxt.className = "lector-muted";
        noneTxt.style.fontSize = "11.5px";
        noneTxt.textContent = "暂未启用模型，点击「获取模型」或手动添加";
        chipRow.appendChild(noneTxt);
      } else {
        for (const mId of curProvider.enabledModels) {
          const chip = rDoc.createElement("span");
          chip.className = "lector-tag-chip";
          const t = rDoc.createElement("span");
          t.textContent = mId;
          const del = rDoc.createElement("button");
          del.className = "lector-tag-del";
          del.textContent = "×";
          del.onclick = () => {
            curProvider.enabledModels = curProvider.enabledModels.filter((x) => x !== mId);
            saveBackendConfig(draft);
            this.modelsLoaded = false;
            this.loadAvailableModels(false);
            this.renderAskPanelContent(false);
          };
          chip.append(t, del);
          chipRow.appendChild(chip);
        }
      }
      enabledGroup.appendChild(chipRow);

      const manualWrap = rDoc.createElement("div");
      manualWrap.className = "lector-input-with-btn";
      manualWrap.style.marginTop = "4px";
      const manualInput = rDoc.createElement("input");
      manualInput.className = "lector-field-input";
      manualInput.placeholder = "手动添加模型";
      const manualBtn = rDoc.createElement("button");
      manualBtn.className = "lector-btn";
      manualBtn.style.cssText = "padding:5px 9px;flex-shrink:0;";
      manualBtn.textContent = "添加";
      const doManualAdd = () => {
        const val = manualInput.value.trim();
        if (!val) return;
        if (!curProvider.enabledModels.includes(val)) {
          curProvider.enabledModels.push(val);
          saveBackendConfig(draft);
          this.modelsLoaded = false;
          this.loadAvailableModels(false);
          this.renderAskPanelContent(false);
        }
      };
      manualBtn.onclick = doManualAdd;
      manualInput.onkeydown = (ev) => {
        if (ev.key === "Enter") { ev.preventDefault(); doManualAdd(); }
      };
      manualWrap.append(manualInput, manualBtn);
      enabledGroup.appendChild(manualWrap);
      srcBlock.appendChild(enabledGroup);

      if (curProvider.fetchedModels.length > 0) {
        const catGroup = rDoc.createElement("div");
        catGroup.className = "lector-field-group";
        const catLabel = rDoc.createElement("span");
        catLabel.className = "lector-field-label";
        catLabel.textContent = `接口可用模型 (${curProvider.fetchedModels.length})`;
        catGroup.appendChild(catLabel);

        const searchInput = rDoc.createElement("input");
        searchInput.className = "lector-field-input";
        searchInput.placeholder = "搜索模型";
        searchInput.value = this.settingsModelSearch || "";

        const listBox = rDoc.createElement("div");
        listBox.className = "lector-model-catalog-list";

        const renderCatalogRows = () => {
          listBox.innerHTML = "";
          const kw = (this.settingsModelSearch || "").trim().toLowerCase();
          const filtered = kw
            ? curProvider.fetchedModels.filter((m) => m.toLowerCase().includes(kw))
            : curProvider.fetchedModels;

          if (!filtered.length) {
            const empty = rDoc.createElement("div");
            empty.className = "lector-muted";
            empty.style.cssText = "padding:10px;text-align:center;font-size:11.5px;";
            empty.textContent = "无匹配模型";
            listBox.appendChild(empty);
            return;
          }

          const maxRender = Math.min(filtered.length, 120);
          for (let i = 0; i < maxRender; i++) {
            const mId = filtered[i];
            const isChecked = curProvider.enabledModels.includes(mId);
            const row = rDoc.createElement("button");
            row.className = isChecked ? "lector-model-catalog-row checked" : "lector-model-catalog-row";

            const box = rDoc.createElement("span");
            box.className = isChecked ? "lector-check-box checked" : "lector-check-box";
            if (isChecked) {
              box.innerHTML = `<svg width="10" height="10" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 8.5L6.5 11.5L12.5 4.5"/></svg>`;
            }

            const nameEl = rDoc.createElement("span");
            nameEl.style.cssText = "flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;";
            nameEl.title = mId;
            nameEl.textContent = mId;

            row.append(box, nameEl);
            row.onclick = () => {
              if (curProvider.enabledModels.includes(mId)) {
                curProvider.enabledModels = curProvider.enabledModels.filter((x) => x !== mId);
              } else {
                curProvider.enabledModels.push(mId);
              }
              saveBackendConfig(draft);
              this.modelsLoaded = false;
              this.loadAvailableModels(false);
              this.renderAskPanelContent(false);
            };
            listBox.appendChild(row);
          }

          if (filtered.length > maxRender) {
            const more = rDoc.createElement("div");
            more.className = "lector-muted";
            more.style.cssText = "padding:6px;text-align:center;font-size:11px;";
            more.textContent = `仅展示前 ${maxRender} 项，请用关键词筛选`;
            listBox.appendChild(more);
          }
        };

        searchInput.oninput = () => {
          this.settingsModelSearch = searchInput.value;
          renderCatalogRows();
        };

        renderCatalogRows();
        catGroup.append(searchInput, listBox);
        srcBlock.appendChild(catGroup);
      }
    }

    view.appendChild(srcBlock);

    // 3. Version & Active Update Block
    const updateBlock = rDoc.createElement("div");
    updateBlock.className = "lector-style-block";

    const uHead = rDoc.createElement("div");
    uHead.className = "lector-style-heading";
    uHead.innerHTML = `<span>版本与更新</span><span class="lector-muted" style="font-weight:400;font-size:11.5px;">v${PLUGIN_VERSION}</span>`;
    updateBlock.appendChild(uHead);

    if (this.updateChecking || this.updateInstalling) {
      const busyRow = rDoc.createElement("div");
      busyRow.className = "lector-loading-row";
      const d = rDoc.createElement("span");
      d.className = "lector-loading-dot";
      const txt = rDoc.createElement("span");
      txt.className = "lector-shimmer-text";
      txt.textContent = this.updateInstalling
        ? `正在升级至 v${this.updateInfo?.latestVersion || ""}`
        : "正在检查更新";
      busyRow.append(d, txt);
      updateBlock.appendChild(busyRow);
    } else {
      const uActions = rDoc.createElement("div");
      uActions.style.cssText = "display:flex;flex-wrap:wrap;gap:8px;align-items:center;";

      if (this.updateInfo?.hasUpdate) {
        const upgradeBtn = rDoc.createElement("button");
        upgradeBtn.className = "lector-btn lector-btn-primary";
        upgradeBtn.style.cssText = "padding:5px 12px;font-size:12px;";
        upgradeBtn.textContent = `一键更新至 v${this.updateInfo.latestVersion}`;
        upgradeBtn.onclick = () => this.triggerOneClickPluginUpgrade();
        uActions.appendChild(upgradeBtn);
      }

      const checkBtn = rDoc.createElement("button");
      checkBtn.className = "lector-btn";
      checkBtn.style.cssText = "padding:5px 10px;font-size:12px;";
      checkBtn.textContent = "检查更新";
      checkBtn.onclick = () => this.checkPluginUpdatesManually();
      uActions.appendChild(checkBtn);

      const relBtn = rDoc.createElement("button");
      relBtn.className = "lector-btn";
      relBtn.style.cssText = "padding:5px 10px;font-size:12px;";
      relBtn.textContent = "发布页";
      relBtn.onclick = () => {
        try { Zotero.launchURL(RELEASES_PAGE_URL); } catch (_) {}
      };
      uActions.appendChild(relBtn);

      updateBlock.appendChild(uActions);
    }

    if (this.updateStatusMsg && !this.updateChecking && !this.updateInstalling) {
      const uStatus = rDoc.createElement("div");
      const isErr = this.updateStatusMsg.includes("失败");
      const isGood = this.updateStatusMsg.includes("发现") || this.updateStatusMsg.includes("已更新") || this.updateStatusMsg.includes("最新");
      uStatus.style.cssText = `font-size:12px;line-height:1.45;color:${isErr ? "#DC2626" : isGood ? "#059669" : "inherit"};`;
      uStatus.textContent = this.updateStatusMsg;
      updateBlock.appendChild(uStatus);
    }

    view.appendChild(updateBlock);

    return view;
  }

  buildAnnotationManagementView(rDoc, scan) {
    const wrap = rDoc.createElement("div");
    wrap.className = "lector-ann-list-wrap";

    // Category filter pills
    const filterBar = rDoc.createElement("div");
    filterBar.className = "lector-ann-filters";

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

    for (const f of filterDefs) {
      const pill = rDoc.createElement("button");
      pill.className = this.annotationFilterCat === f.id ? "lector-ann-filter-pill active" : "lector-ann-filter-pill";
      if (f.style) {
        const dot = rDoc.createElement("span");
        dot.style.cssText = `width:7px;height:7px;border-radius:999px;background:${f.style.color};flex-shrink:0;`;
        pill.appendChild(dot);
      }
      const txt = rDoc.createElement("span");
      txt.textContent = f.count > 0 ? `${f.label} ${f.count}` : f.label;
      pill.appendChild(txt);
      pill.onclick = () => {
        this.annotationFilterCat = f.id;
        this.renderAskPanelContent(false);
      };
      filterBar.appendChild(pill);
    }
    wrap.appendChild(filterBar);

    // Unmanaged manual annotations quick backfill banner
    if (this.readoptBusyMsg) {
      const busyRow = rDoc.createElement("div");
      busyRow.className = "lector-loading-row";
      const d = rDoc.createElement("span");
      d.className = "lector-loading-dot";
      const txt = rDoc.createElement("span");
      txt.className = "lector-shimmer-text";
      txt.textContent = this.readoptBusyMsg;
      busyRow.append(d, txt);
      wrap.appendChild(busyRow);
    } else if (scan.unmanaged.length > 0) {
      const banner = rDoc.createElement("div");
      banner.className = "lector-ann-banner";
      const msg = rDoc.createElement("span");
      msg.textContent = `${scan.unmanaged.length} 条手动注释未归类`;
      const actionBtn = rDoc.createElement("button");
      actionBtn.className = "lector-btn lector-btn-primary";
      actionBtn.style.cssText = "padding:3px 9px;font-size:11.5px;flex-shrink:0;";
      actionBtn.textContent = "一键纳管";
      actionBtn.onclick = () => this.readoptPaperAnnotations(true);
      banner.append(msg, actionBtn);
      wrap.appendChild(banner);
    }

    if (this.readoptStatusMsg) {
      const status = rDoc.createElement("div");
      status.style.cssText = `font-size:12px;line-height:1.45;color:${this.readoptStatusMsg.startsWith("采纳失败") ? "#DC2626" : "#059669"};`;
      status.textContent = this.readoptStatusMsg;
      wrap.appendChild(status);
    }

    const visibleItems = scan.allItems.filter((rec) => {
      if (this.annotationFilterCat === "all") return true;
      if (this.annotationFilterCat === "unmanaged") return !rec.category;
      return rec.category === this.annotationFilterCat;
    });

    if (!visibleItems.length) {
      const empty = rDoc.createElement("div");
      empty.style.cssText = "padding:32px 12px;text-align:center;display:flex;flex-direction:column;align-items:center;gap:10px;";
      const emptyText = rDoc.createElement("div");
      emptyText.className = "lector-muted";
      emptyText.textContent = scan.total === 0 ? "当前论文暂无文本注释" : "该分类下暂无注释";
      empty.appendChild(emptyText);
      if (scan.total === 0) {
        const goStyleBtn = rDoc.createElement("button");
        goStyleBtn.className = "lector-btn";
        goStyleBtn.textContent = "配置样式规则";
        goStyleBtn.onclick = () => {
          this.annotationSubTab = "styles";
          this.renderAskPanelContent(false);
        };
        empty.appendChild(goStyleBtn);
      }
      wrap.appendChild(empty);
      return wrap;
    }

    const list = rDoc.createElement("div");
    list.className = "lector-ann-list";

    for (const rec of visibleItems) {
      const row = rDoc.createElement("div");
      row.className = "lector-ann-list-item";

      const head = rDoc.createElement("div");
      head.className = "lector-ann-item-head";

      // Clickable category selector to reclassify in place
      const catWrap = rDoc.createElement("div");
      catWrap.className = "lector-cat-wrap";

      const styleForItem = rec.category
        ? this.getStyleForCategory(rec.category)
        : { type: rec.type || "highlight", color: rec.color || "#aaaaaa" };
      const catMeta = rec.category ? this.getCategoryMeta(rec.category) : null;

      const catTrigger = rDoc.createElement("button");
      catTrigger.className = "lector-cat-trigger";
      catTrigger.title = "点击修改语义类别并即时同步样式";
      catTrigger.appendChild(this.createCategorySwatchEl(rDoc, styleForItem));
      const catLabelSpan = rDoc.createElement("span");
      catLabelSpan.style.fontSize = "12.5px";
      catLabelSpan.textContent = catMeta ? catMeta.label : "未归类";
      if (!catMeta) catLabelSpan.className = "lector-muted";
      const caret = rDoc.createElement("span");
      caret.innerHTML = `<svg width="10" height="10" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4.5 6.5L8 10l3.5-3.5"/></svg>`;
      catTrigger.append(catLabelSpan, caret);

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
        const triggerRect = catTrigger.getBoundingClientRect();
        const wrapRect = wrap.getBoundingClientRect();
        if (wrapRect.bottom - triggerRect.bottom < 220) {
          menu.style.top = "auto";
          menu.style.bottom = "calc(100% + 4px)";
        }

        for (const c of ANNOTATION_CATEGORIES) {
          const st = this.getStyleForCategory(c.id);
          const opt = rDoc.createElement("button");
          opt.className = rec.category === c.id ? "lector-cat-opt selected" : "lector-cat-opt";
          opt.appendChild(this.createCategorySwatchEl(rDoc, st));
          const info = rDoc.createElement("div");
          info.innerHTML = `<div style="font-size:12.5px;font-weight:600;line-height:1.25;">${c.label}</div><div class="lector-muted" style="font-size:11px;line-height:1.3;">${c.desc}</div>`;
          opt.appendChild(info);
          opt.onclick = (e) => {
            e.stopPropagation();
            closeCatMenu();
            this.reclassifySingleAnnotation(rec, c.id).catch(() => {});
          };
          menu.appendChild(opt);
        }

        catWrap.appendChild(menu);
        catMenuEl = menu;
        const onOutside = () => {
          closeCatMenu();
          rDoc.removeEventListener("click", onOutside);
        };
        setTimeout(() => rDoc.addEventListener("click", onOutside), 0);
      };

      catWrap.appendChild(catTrigger);

      const pageBtn = rDoc.createElement("button");
      pageBtn.className = "lector-ann-page-btn";
      pageBtn.textContent = `第 ${rec.pageLabel} 页`;
      pageBtn.title = "点击定位到 PDF 注释位置";
      pageBtn.onclick = () => this.navigateToAnnotation(rec);

      head.append(catWrap, pageBtn);
      row.appendChild(head);

      if (rec.text) {
        const quote = rDoc.createElement("div");
        quote.className = "lector-ann-quote";
        quote.title = "点击定位到原文";
        const qColor = rec.color || styleForItem.color || "#ffd400";
        if (rec.type === "underline") {
          quote.style.background = hexToRgba(qColor, 0.08);
          quote.style.textDecoration = `underline`;
          quote.style.textDecorationColor = qColor;
          quote.style.textUnderlineOffset = "3px";
          quote.style.textDecorationThickness = "2px";
        } else {
          quote.style.background = hexToRgba(qColor, 0.18);
        }
        quote.textContent = rec.text;
        quote.onclick = () => this.navigateToAnnotation(rec);
        row.appendChild(quote);
      }

      if (rec.comment) {
        const comment = rDoc.createElement("div");
        comment.className = "lector-ann-comment";
        comment.textContent = rec.comment;
        row.appendChild(comment);
      }

      if (rec.tagNames.length > 0) {
        const tagRow = rDoc.createElement("div");
        tagRow.className = "lector-tag-row";
        for (const t of rec.tagNames) {
          const chip = rDoc.createElement("span");
          chip.className = "lector-tag-chip";
          chip.textContent = `#${t}`;
          tagRow.appendChild(chip);
        }
        row.appendChild(tagRow);
      }

      list.appendChild(row);
    }

    wrap.appendChild(list);
    return wrap;
  }

  buildGlossarySidebarView(rDoc, header) {
    const view = rDoc.createElement("div");
    view.className = "lector-glossary-view";

    const titleEl = rDoc.createElement("span");
    titleEl.className = "lector-header-title";
    titleEl.textContent = "论文术语表";

    const spacer = rDoc.createElement("span");
    spacer.style.marginLeft = "auto";
    header.append(titleEl, spacer);

    if (this.glossaryEditing) {
      const editor = rDoc.createElement("textarea");
      editor.className = "lector-glossary-editor";
      editor.placeholder = "输入术语对照";
      editor.value = this.glossary || "";

      const doSave = async () => {
        saveBtn.disabled = true;
        this.glossary = editor.value;
        try {
          await daemonRequest("/api/paper/glossary", "POST", {
            pdfPath: this.pdfPath || "",
            glossary: this.glossary
          });
          this.glossaryEditing = false;
          this.glossaryStatusMsg = "已保存术语表";
          this.renderAskPanelContent(false);
        } catch (err) {
          this.glossaryStatusMsg = `保存失败：${err.message || "未知错误"}`;
          saveBtn.disabled = false;
        }
      };

      editor.onkeydown = (ev) => {
        if ((ev.metaKey || ev.ctrlKey) && (ev.key === "s" || ev.key === "S")) {
          ev.preventDefault();
          ev.stopPropagation();
          doSave();
        } else if (ev.key === "Escape") {
          ev.preventDefault();
          ev.stopPropagation();
          this.glossaryEditing = false;
          this.renderAskPanelContent(false);
        }
      };

      const cancelBtn = rDoc.createElement("button");
      cancelBtn.className = "lector-btn";
      cancelBtn.textContent = "取消";
      cancelBtn.onclick = () => {
        this.glossaryEditing = false;
        this.renderAskPanelContent(false);
      };

      const saveBtn = rDoc.createElement("button");
      saveBtn.className = "lector-btn lector-btn-primary";
      saveBtn.textContent = "保存";
      saveBtn.onclick = () => doSave();

      header.append(cancelBtn, saveBtn);
      view.appendChild(editor);
      setTimeout(() => {
        if (editor.isConnected) editor.focus();
      }, 20);
      return view;
    }

    const editBtn = rDoc.createElement("button");
    editBtn.className = "lector-btn";
    editBtn.textContent = "编辑";
    editBtn.disabled = this.glossaryLoading;
    editBtn.onclick = () => {
      this.glossaryEditing = true;
      this.glossaryStatusMsg = "";
      this.renderAskPanelContent(false);
    };

    const regenBtn = rDoc.createElement("button");
    regenBtn.className = "lector-btn";
    regenBtn.disabled = this.glossaryLoading;
    if (this.glossaryLoading) {
      regenBtn.appendChild(this.buildButtonSpinner(rDoc));
    } else {
      regenBtn.textContent = "重新提取";
    }
    regenBtn.onclick = () => this.ensureGlossaryLoaded(true);

    header.append(editBtn, regenBtn);

    if (this.glossaryLoading) {
      view.appendChild(this.buildLoadingIndicator(rDoc, "glossary"));
      return view;
    }

    if (this.glossaryStatusMsg) {
      const status = rDoc.createElement("div");
      status.style.cssText = `font-size:12px;color:${this.glossaryStatusMsg.includes("失败") ? "#DC2626" : "#059669"};`;
      status.textContent = this.glossaryStatusMsg;
      view.appendChild(status);
    }

    if (!this.glossary || !this.glossary.trim()) {
      const empty = rDoc.createElement("div");
      empty.style.cssText = "padding:32px 12px;text-align:center;display:flex;flex-direction:column;align-items:center;gap:10px;";
      const emptyTxt = rDoc.createElement("div");
      emptyTxt.className = "lector-muted";
      emptyTxt.textContent = "暂无术语表";
      const fetchBtn = rDoc.createElement("button");
      fetchBtn.className = "lector-btn lector-btn-primary";
      fetchBtn.textContent = "立即提取";
      fetchBtn.onclick = () => this.ensureGlossaryLoaded(true);
      empty.append(emptyTxt, fetchBtn);
      view.appendChild(empty);
      return view;
    }

    const parsed = this.parseGlossaryContent(this.glossary);
    if (parsed.domain) {
      const domainBox = rDoc.createElement("div");
      domainBox.className = "lector-glossary-domain";
      domainBox.innerHTML = `<div class="lector-muted" style="font-size:11px;margin-bottom:2px;">研究领域</div><div></div>`;
      domainBox.children[1].textContent = parsed.domain;
      view.appendChild(domainBox);
    }

    if (parsed.entries.length > 0) {
      const list = rDoc.createElement("div");
      list.className = "lector-glossary-list";
      for (const entry of parsed.entries) {
        const row = rDoc.createElement("div");
        row.className = "lector-glossary-row";
        const t = rDoc.createElement("span");
        t.className = "lector-glossary-term";
        t.textContent = entry.term;
        const m = rDoc.createElement("span");
        m.className = "lector-glossary-meaning";
        m.textContent = entry.meaning;
        row.append(t, m);
        list.appendChild(row);
      }
      view.appendChild(list);
    }

    if (parsed.notes.length > 0) {
      const noteDiv = rDoc.createElement("div");
      noteDiv.className = "lector-muted";
      noteDiv.style.cssText = "font-size:12.5px;line-height:1.65;white-space:pre-wrap;";
      noteDiv.textContent = parsed.notes.join("\n");
      view.appendChild(noteDiv);
    }

    return view;
  }

  renderAskPanelContent(shouldFocusInput = false) {
    const panel = this.askPanelEl;
    const rDoc = this.readerDoc;
    if (!panel || !rDoc) return;

    panel.innerHTML = "";
    this.attachAskSidebarResizer(panel, rDoc);

    const rail = this.buildSidebarNavRail(rDoc);
    const main = rDoc.createElement("div");
    main.className = "lector-sidebar-main";

    const header = rDoc.createElement("div");
    header.className = "lector-ask-header";

    const closeBtn = rDoc.createElement("button");
    closeBtn.className = "lector-btn";
    closeBtn.textContent = "✕";
    closeBtn.title = "关闭 (Esc)";
    closeBtn.onclick = () => this.closeAskPanel();

    // Mode: Settings
    if (this.sidebarMode === "settings") {
      const settingsView = this.buildSettingsSidebarView(rDoc, header);
      header.appendChild(closeBtn);
      main.append(header, settingsView);
      panel.append(rail, main);
      return;
    }

    // Mode: Glossary
    if (this.sidebarMode === "glossary") {
      const glossView = this.buildGlossarySidebarView(rDoc, header);
      header.appendChild(closeBtn);
      main.append(header, glossView);
      panel.append(rail, main);
      return;
    }

    // Mode: Annotations (Highlights + Style Templates)
    if (this.sidebarMode === "annotations") {
      const scan = this.scanCurrentPaperTextAnnotations();
      const tabs = rDoc.createElement("div");
      tabs.className = "lector-ask-tabs";

      const listTabBtn = rDoc.createElement("button");
      listTabBtn.className = this.annotationSubTab === "list" ? "lector-ask-tab active" : "lector-ask-tab";
      listTabBtn.textContent = scan.total > 0 ? `本篇注释 ${scan.total}` : "本篇注释";
      listTabBtn.onclick = () => {
        this.annotationSubTab = "list";
        this.renderAskPanelContent(false);
      };

      const stylesTabBtn = rDoc.createElement("button");
      stylesTabBtn.className = this.annotationSubTab === "styles" ? "lector-ask-tab active" : "lector-ask-tab";
      stylesTabBtn.textContent = "样式规则";
      stylesTabBtn.onclick = () => {
        this.annotationSubTab = "styles";
        this.renderAskPanelContent(false);
      };

      tabs.append(listTabBtn, stylesTabBtn);
      const spacer = rDoc.createElement("span");
      spacer.style.marginLeft = "auto";
      header.append(tabs, spacer, closeBtn);

      const contentView =
        this.annotationSubTab === "styles"
          ? this.buildAnnotationStyleSettingsView(rDoc)
          : this.buildAnnotationManagementView(rDoc, scan);
      main.append(header, contentView);
      panel.append(rail, main);
      return;
    }

    // Mode: Ask (Current Sentence + All Q&A History)
    const sentText = this.activeSentenceText || "";
    const history = this.askHistoryMap.get(sentText) || [];
    const isLoading = this.askLoadingSentence === sentText;
    const allGroups = this.getPersistedQASentenceGroups();

    const tabs = rDoc.createElement("div");
    tabs.className = "lector-ask-tabs";

    const curTabBtn = rDoc.createElement("button");
    curTabBtn.className = this.askTab === "current" ? "lector-ask-tab active" : "lector-ask-tab";
    curTabBtn.textContent = "本句";
    curTabBtn.onclick = () => {
      this.askTab = "current";
      this.renderAskPanelContent(true);
    };

    const allTabBtn = rDoc.createElement("button");
    allTabBtn.className = this.askTab === "all" ? "lector-ask-tab active" : "lector-ask-tab";
    allTabBtn.textContent = allGroups.length > 0 ? `全部记录 ${allGroups.length}` : "全部记录";
    allTabBtn.onclick = () => {
      this.askTab = "all";
      this.renderAskPanelContent(false);
    };

    tabs.append(curTabBtn, allTabBtn);

    const spacer = rDoc.createElement("span");
    spacer.style.marginLeft = "auto";

    header.append(tabs, spacer);

    if (this.askTab === "current" && history.length > 0 && !isLoading) {
      const clearBtn = rDoc.createElement("button");
      clearBtn.className = "lector-btn";
      clearBtn.textContent = "清空";
      clearBtn.title = "清空当前句的对话记录";
      clearBtn.onclick = () => this.clearSentenceQAHistory(sentText);
      header.appendChild(clearBtn);
    }

    header.appendChild(closeBtn);

    // All-History Tab View
    if (this.askTab === "all") {
      const list = rDoc.createElement("div");
      list.className = "lector-ask-messages";

      if (!allGroups.length) {
        const empty = rDoc.createElement("div");
        empty.className = "lector-muted";
        empty.style.cssText = "padding:24px 8px;text-align:center;";
        empty.textContent = "暂无询问记录";
        list.appendChild(empty);
      } else {
        for (const group of allGroups) {
          const card = rDoc.createElement("div");
          const isCur = group.sentenceText === sentText;
          card.className = isCur ? "lector-qa-group-card current" : "lector-qa-group-card";

          const meta = rDoc.createElement("div");
          meta.className = "lector-qa-group-meta";

          const pageTag = rDoc.createElement("span");
          pageTag.className = "lector-muted";
          pageTag.style.fontWeight = "600";
          pageTag.textContent = `第 ${group.pageNumber} 页 · ${group.turns.length} 条问答`;
          meta.appendChild(pageTag);

          if (group.hasAnnotation) {
            const badge = rDoc.createElement("span");
            badge.className = "lector-qa-badge";
            badge.textContent = "已加注释";
            meta.appendChild(badge);
          }

          const mSpacer = rDoc.createElement("span");
          mSpacer.style.marginLeft = "auto";
          meta.appendChild(mSpacer);

          const delBtn = rDoc.createElement("button");
          delBtn.className = "lector-btn";
          delBtn.style.padding = "1px 6px";
          delBtn.textContent = "清空";
          delBtn.onclick = (ev) => {
            ev.stopPropagation();
            this.clearSentenceQAHistory(group.sentenceText);
          };
          meta.appendChild(delBtn);

          const sentDiv = rDoc.createElement("div");
          sentDiv.className = "lector-qa-group-sent";
          sentDiv.title = group.sentenceText;
          sentDiv.textContent = group.sentenceText;

          const lastTurn = group.turns[group.turns.length - 1];
          const qPreview = rDoc.createElement("div");
          qPreview.className = "lector-qa-group-q";
          qPreview.textContent = `问：${lastTurn.question}`;

          card.append(meta, sentDiv, qPreview);
          card.onclick = () => {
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
          list.appendChild(card);
        }
      }

      main.append(header, list);
      panel.append(rail, main);
      return;
    }

    // 2. Redesigned Sentence Context: Detached Clickable Location Tag + High-Contrast Serif Sentence
    const ctxBox = rDoc.createElement("div");
    ctxBox.className = "lector-ask-context";

    if (this.pageIndex && this.currentSentenceIdx >= 0 && sentText) {
      const locRow = rDoc.createElement("div");
      locRow.className = "lector-ask-loc-row";

      const locTag = rDoc.createElement("button");
      locTag.className = "lector-ask-loc-tag";
      locTag.title = "点击定位回原句";
      locTag.innerHTML = `<svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="8" cy="8" r="5.5"/><circle cx="8" cy="8" r="1.8" fill="currentColor" stroke="none"/></svg><span>第 ${this.pageIndex.pageNumber} 页 · 第 ${this.currentSentenceIdx + 1} 句</span>`;
      locTag.onclick = () => this.locateActiveSentence();

      locRow.appendChild(locTag);
      ctxBox.appendChild(locRow);
    }

    const sentEl = rDoc.createElement("div");
    sentEl.className = "lector-ask-sentence";
    sentEl.textContent = sentText || "请先在 PDF 中选中一句";
    ctxBox.appendChild(sentEl);

    // 3. Messages area (Unboxed AI Prose + Unboxed Editorial 注释建议)
    const msgList = rDoc.createElement("div");
    msgList.className = "lector-ask-messages";

    if (history.length === 0 && !isLoading) {
      const chipsWrap = rDoc.createElement("div");
      chipsWrap.className = "lector-ask-chips";
      const presets = [
        { label: "解释关键词与语境义", q: "请结合本文语境，解释这句话里的关键术语、熟词生义或难理解的表达。" },
        { label: "拆解语法与句式", q: "这句话的语法结构和逻辑层次是怎么组织的？为什么这样翻译？" },
        { label: "与上下文的关联", q: "这句话和前后文是什么逻辑关系？作者在这里想表达什么核心意思？" }
      ];
      for (const preset of presets) {
        const chip = rDoc.createElement("button");
        chip.className = "lector-ask-chip";
        chip.textContent = preset.label;
        chip.onclick = () => this.submitAskQuestion(preset.q);
        chipsWrap.appendChild(chip);
      }
      msgList.appendChild(chipsWrap);
    }

    history.forEach((turn) => {
      const uEl = rDoc.createElement("div");
      uEl.className = "lector-ask-user-msg";
      uEl.textContent = turn.question;
      msgList.appendChild(uEl);

      const turnBlock = rDoc.createElement("div");
      turnBlock.className = "lector-ask-turn-block";

      if (turn.error) {
        const errDiv = rDoc.createElement("div");
        errDiv.style.cssText = "color:#DC2626;font-size:13.5px;";
        errDiv.textContent = turn.error;
        turnBlock.appendChild(errDiv);
      } else if (turn.pending) {
        turnBlock.appendChild(this.buildLoadingIndicator(rDoc, "ask"));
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

    // 4. Modern Rounded Composer (Upward Auto-Grow + Embedded Model Selector & Circular Send Button)
    const footer = rDoc.createElement("div");
    footer.className = "lector-ask-footer";

    const composer = rDoc.createElement("div");
    composer.className = "lector-ask-composer";

    const input = rDoc.createElement("textarea");
    input.className = "lector-ask-textarea";
    input.rows = 1;
    input.placeholder = "输入你的疑问";
    input.value = this.askInputDraft || "";
    input.disabled = isLoading;

    const sendBtn = rDoc.createElement("button");
    sendBtn.className = "lector-send-circle";
    sendBtn.title = "发送";

    const syncSendState = () => {
      if (isLoading) {
        sendBtn.disabled = true;
        sendBtn.innerHTML = "";
        sendBtn.appendChild(this.buildButtonSpinner(rDoc));
      } else {
        const hasText = input.value.trim().length > 0;
        sendBtn.disabled = !hasText;
        sendBtn.innerHTML = `<svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 13V3"/><path d="M3.5 7.5L8 3l4.5 4.5"/></svg>`;
      }
    };

    const autoGrow = () => {
      input.style.height = "auto";
      input.style.height = `${Math.min(140, Math.max(24, input.scrollHeight))}px`;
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
        this.closeAskPanel();
        return;
      }
      if (ev.key === "Enter" && !ev.shiftKey && !ev.isComposing) {
        ev.preventDefault();
        ev.stopPropagation();
        const q = input.value.trim();
        if (q && !isLoading) {
          this.askInputDraft = "";
          this.submitAskQuestion(q);
        }
      }
    };

    sendBtn.onclick = () => {
      const q = input.value.trim();
      if (q && !isLoading) {
        this.askInputDraft = "";
        this.submitAskQuestion(q);
      }
    };

    // Bottom bar inside composer: decoupled Model Picker + Thinking Effort Picker on left, Send button on right
    const composerBar = rDoc.createElement("div");
    composerBar.className = "lector-ask-composer-bar";

    const controlsWrap = rDoc.createElement("div");
    controlsWrap.className = "lector-composer-controls";

    const activeModelMeta = this.getSelectedAskModelMeta();
    const supportedEfforts = Array.isArray(activeModelMeta?.efforts) ? activeModelMeta.efforts : [];
    const activeEffort = this.getEffectiveAskEffort();

    const makeIntensityBarsSvg = (level) => {
      const a1 = level >= 1 ? "1" : "0.24";
      const a2 = level >= 2 ? "1" : "0.24";
      const a3 = level >= 3 ? "1" : "0.24";
      const a4 = level >= 4 ? "1" : "0.24";
      return `<svg width="13" height="13" viewBox="0 0 16 16" fill="currentColor"><rect x="2" y="10" width="2.2" height="4" rx="1" opacity="${a1}"/><rect x="5.6" y="7.5" width="2.2" height="6.5" rx="1" opacity="${a2}"/><rect x="9.2" y="5" width="2.2" height="9" rx="1" opacity="${a3}"/><rect x="12.8" y="2.5" width="2.2" height="11.5" rx="1" opacity="${a4}"/></svg>`;
    };

    const checkSvg = `<svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 8.5L6.5 11.5L12.5 4.5"/></svg>`;
    const chevronSvg = `<svg width="10" height="10" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4.5 6.5L8 10l3.5-3.5"/></svg>`;

    let activePopover = null;
    let activeTriggerBtn = null;
    const closeAllPopovers = () => {
      if (activePopover) {
        activePopover.remove();
        activePopover = null;
      }
      if (activeTriggerBtn) {
        activeTriggerBtn.classList.remove("open");
        activeTriggerBtn = null;
      }
    };

    // 1. Model Picker Pill
    const modelWrap = rDoc.createElement("div");
    modelWrap.className = "lector-picker-wrap";

    const modelBtn = rDoc.createElement("button");
    modelBtn.className = "lector-picker-pill";
    modelBtn.title = activeModelMeta ? `${activeModelMeta.providerName || ""} · ${activeModelMeta.name}` : "选择问答模型";
    modelBtn.innerHTML = `<svg width="12" height="12" viewBox="0 0 16 16" fill="none" style="flex-shrink:0;"><path d="M8 1.5l1.55 4.35L14 7.5l-4.45 1.65L8 13.5l-1.55-4.35L2 7.5l4.45-1.65L8 1.5z" fill="#3B82F6"/></svg><span class="lector-picker-text"></span>${chevronSvg}`;
    modelBtn.querySelector(".lector-picker-text").textContent = this.getSelectedAskModelLabel();

    modelBtn.onclick = (ev) => {
      ev.stopPropagation();
      const wasSame = activeTriggerBtn === modelBtn;
      closeAllPopovers();
      if (wasSame) return;

      const menu = rDoc.createElement("div");
      menu.className = "lector-popover-menu";

      if (!this.availableModels.length) {
        const empty = rDoc.createElement("div");
        empty.className = "lector-muted";
        empty.style.cssText = "padding:10px 8px;font-size:12px;text-align:center;";
        empty.textContent = "尚未启用任何模型";
        menu.appendChild(empty);
      } else {
        const groups = [];
        const groupMap = new Map();
        for (const m of this.availableModels) {
          const gName = m.providerName || "可用模型";
          if (!groupMap.has(gName)) {
            const arr = [];
            groupMap.set(gName, arr);
            groups.push({ name: gName, items: arr });
          }
          groupMap.get(gName).push(m);
        }

        for (const g of groups) {
          const gTitle = rDoc.createElement("div");
          gTitle.className = "lector-popover-group-title";
          gTitle.textContent = g.name;
          menu.appendChild(gTitle);

          for (const m of g.items) {
            const isSel = m.id === this.selectedAskModel;
            const opt = rDoc.createElement("button");
            opt.className = isSel ? "lector-popover-opt selected" : "lector-popover-opt";
            opt.title = m.fullName || m.name;

            const mainPart = rDoc.createElement("span");
            mainPart.className = "lector-popover-opt-main";
            const nameSpan = rDoc.createElement("span");
            nameSpan.className = "lector-popover-opt-name";
            nameSpan.textContent = m.name;
            mainPart.appendChild(nameSpan);

            if (m.tag) {
              const tagSpan = rDoc.createElement("span");
              tagSpan.className = "lector-popover-tag";
              tagSpan.textContent = m.tag;
              mainPart.appendChild(tagSpan);
            }

            opt.appendChild(mainPart);
            if (isSel) {
              const chk = rDoc.createElement("span");
              chk.className = "lector-popover-check";
              chk.innerHTML = checkSvg;
              opt.appendChild(chk);
            }

            opt.onclick = (e) => {
              e.stopPropagation();
              this.saveAskModel(m.id);
              closeAllPopovers();
              this.renderAskPanelContent(false);
            };
            menu.appendChild(opt);
          }
        }
      }

      const divLine = rDoc.createElement("div");
      divLine.className = "lector-popover-divider";
      const manageBtn = rDoc.createElement("button");
      manageBtn.className = "lector-popover-footer-btn";
      manageBtn.innerHTML = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg><span>管理服务商与模型</span>`;
      manageBtn.onclick = (e) => {
        e.stopPropagation();
        closeAllPopovers();
        this.saveSidebarMode("settings");
        this.renderAskPanelContent(false);
      };
      menu.append(divLine, manageBtn);

      modelWrap.appendChild(menu);
      modelBtn.classList.add("open");
      activePopover = menu;
      activeTriggerBtn = modelBtn;

      const onOutside = () => {
        closeAllPopovers();
        rDoc.removeEventListener("click", onOutside);
      };
      setTimeout(() => rDoc.addEventListener("click", onOutside), 0);
    };

    modelWrap.appendChild(modelBtn);
    controlsWrap.appendChild(modelWrap);

    // 2. Independent Thinking Effort Pill (only for models that support configurable effort)
    if (supportedEfforts.length > 0) {
      const effortWrap = rDoc.createElement("div");
      effortWrap.className = "lector-picker-wrap";

      const curMeta = THINKING_EFFORT_META[activeEffort] || THINKING_EFFORT_META.low;
      const isStrong = activeEffort === "high" || activeEffort === "xhigh";

      const effortBtn = rDoc.createElement("button");
      effortBtn.className = isStrong ? "lector-picker-pill effort-strong" : "lector-picker-pill";
      effortBtn.title = `思考强度：${curMeta.label}（${curMeta.desc}）`;
      effortBtn.innerHTML = `${makeIntensityBarsSvg(curMeta.level)}<span>${curMeta.label}</span>${chevronSvg}`;

      effortBtn.onclick = (ev) => {
        ev.stopPropagation();
        const wasSame = activeTriggerBtn === effortBtn;
        closeAllPopovers();
        if (wasSame) return;

        const menu = rDoc.createElement("div");
        menu.className = "lector-popover-menu effort-menu";

        const eHead = rDoc.createElement("div");
        eHead.className = "lector-popover-group-title";
        eHead.textContent = "思考强度";
        menu.appendChild(eHead);

        for (const eid of supportedEfforts) {
          const meta = THINKING_EFFORT_META[eid];
          if (!meta) continue;
          const isSel = eid === activeEffort;
          const opt = rDoc.createElement("button");
          opt.className = isSel ? "lector-popover-opt selected" : "lector-popover-opt";

          const left = rDoc.createElement("span");
          left.className = "lector-popover-opt-main";
          left.innerHTML = `<span style="display:inline-flex;color:${isSel ? "#2563EB" : "inherit"};opacity:${isSel ? "1" : "0.7"};">${makeIntensityBarsSvg(meta.level)}</span><div><div style="font-size:12.5px;line-height:1.25;">${meta.label}</div><div class="lector-muted" style="font-size:10.5px;font-weight:400;line-height:1.3;">${meta.desc}</div></div>`;
          opt.appendChild(left);

          if (isSel) {
            const chk = rDoc.createElement("span");
            chk.className = "lector-popover-check";
            chk.innerHTML = checkSvg;
            opt.appendChild(chk);
          }

          opt.onclick = (e) => {
            e.stopPropagation();
            this.saveAskEffort(eid);
            closeAllPopovers();
            this.renderAskPanelContent(false);
          };
          menu.appendChild(opt);
        }

        effortWrap.appendChild(menu);
        try {
          const btnRect = effortBtn.getBoundingClientRect();
          const compRect = composer.getBoundingClientRect();
          if (btnRect.left + 212 > compRect.right) {
            menu.style.left = "auto";
            menu.style.right = "0px";
          }
        } catch (_) {}
        effortBtn.classList.add("open");
        activePopover = menu;
        activeTriggerBtn = effortBtn;

        const onOutside = () => {
          closeAllPopovers();
          rDoc.removeEventListener("click", onOutside);
        };
        setTimeout(() => rDoc.addEventListener("click", onOutside), 0);
      };

      effortWrap.appendChild(effortBtn);
      controlsWrap.appendChild(effortWrap);
    }

    composerBar.append(controlsWrap, sendBtn);
    composer.append(input, composerBar);
    footer.appendChild(composer);
    main.append(header, ctxBox, msgList, footer);
    panel.append(rail, main);

    syncSendState();
    autoGrow();
    msgList.scrollTop = msgList.scrollHeight;

    if (shouldFocusInput && !isLoading) {
      setTimeout(() => {
        if (input.isConnected) input.focus();
      }, 20);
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

  buildAnnotationStyleSettingsView(rDoc) {
    const view = rDoc.createElement("div");
    view.className = "lector-style-view";

    const cfg = this.annotationStyleConfig;

    // 1. Template Picker Block
    const tplBlock = rDoc.createElement("div");
    tplBlock.className = "lector-style-block";

    const tplHead = rDoc.createElement("div");
    tplHead.className = "lector-style-heading";
    tplHead.innerHTML = `<span>注释样式模板</span><span class="lector-muted" style="font-weight:400;font-size:11.5px;">${cfg.templateId === "custom" ? "自定义" : (ANNOTATION_STYLE_TEMPLATES[cfg.templateId]?.name || "默认分层")}</span>`;

    const tplGrid = rDoc.createElement("div");
    tplGrid.className = "lector-tpl-grid";

    for (const key of ["default", "classic_highlight", "minimal_underline"]) {
      const tpl = ANNOTATION_STYLE_TEMPLATES[key];
      const btn = rDoc.createElement("button");
      btn.className = cfg.templateId === key ? "lector-tpl-btn active" : "lector-tpl-btn";
      btn.textContent = tpl.name;
      btn.title = tpl.desc;
      btn.onclick = () => {
        this.saveAnnotationStyleConfig(cloneTemplateConfig(key));
        this.readoptStatusMsg = "";
        this.renderAskPanelContent(false);
      };
      tplGrid.appendChild(btn);
    }

    tplBlock.append(tplHead, tplGrid);

    // 2. Per-Category Customizer Block
    const catBlock = rDoc.createElement("div");
    catBlock.className = "lector-style-block";

    const catHead = rDoc.createElement("div");
    catHead.className = "lector-style-heading";
    catHead.innerHTML = `<span>语义类别映射</span><span class="lector-muted" style="font-weight:400;font-size:11.5px;">5 类</span>`;
    catBlock.appendChild(catHead);

    for (const cat of ANNOTATION_CATEGORIES) {
      const style = this.getStyleForCategory(cat.id);
      const row = rDoc.createElement("div");
      row.className = "lector-cat-row";

      const top = rDoc.createElement("div");
      top.className = "lector-cat-row-top";

      const left = rDoc.createElement("div");
      left.style.cssText = "display:flex;align-items:center;gap:7px;";
      left.appendChild(this.createCategorySwatchEl(rDoc, style));

      const nameWrap = rDoc.createElement("div");
      nameWrap.innerHTML = `<div style="font-size:13px;font-weight:600;line-height:1.25;">${cat.label}</div><div class="lector-muted" style="font-size:11px;line-height:1.3;">${cat.desc}</div>`;
      left.appendChild(nameWrap);

      const typeWrap = rDoc.createElement("div");
      typeWrap.style.cssText = "display:inline-flex;gap:3px;flex-shrink:0;";

      const hlBtn = rDoc.createElement("button");
      hlBtn.className = style.type === "highlight" ? "lector-btn lector-btn-active" : "lector-btn";
      hlBtn.style.padding = "2px 7px";
      hlBtn.textContent = "高亮";
      hlBtn.onclick = () => {
        const next = JSON.parse(JSON.stringify(this.annotationStyleConfig));
        next.templateId = "custom";
        next.categories[cat.id].type = "highlight";
        this.saveAnnotationStyleConfig(next);
        this.readoptStatusMsg = "";
        this.renderAskPanelContent(false);
      };

      const ulBtn = rDoc.createElement("button");
      ulBtn.className = style.type === "underline" ? "lector-btn lector-btn-active" : "lector-btn";
      ulBtn.style.padding = "2px 7px";
      ulBtn.textContent = "下划线";
      ulBtn.onclick = () => {
        const next = JSON.parse(JSON.stringify(this.annotationStyleConfig));
        next.templateId = "custom";
        next.categories[cat.id].type = "underline";
        this.saveAnnotationStyleConfig(next);
        this.readoptStatusMsg = "";
        this.renderAskPanelContent(false);
      };

      typeWrap.append(hlBtn, ulBtn);
      top.append(left, typeWrap);

      const dots = rDoc.createElement("div");
      dots.className = "lector-color-dots";
      for (const col of ZOTERO_ANNOTATION_COLORS) {
        const dot = rDoc.createElement("button");
        dot.className = style.color.toLowerCase() === col.hex.toLowerCase() ? "lector-color-dot active" : "lector-color-dot";
        dot.style.background = col.hex;
        dot.title = col.name;
        dot.onclick = () => {
          const next = JSON.parse(JSON.stringify(this.annotationStyleConfig));
          next.templateId = "custom";
          next.categories[cat.id].color = col.hex;
          this.saveAnnotationStyleConfig(next);
          this.readoptStatusMsg = "";
          this.renderAskPanelContent(false);
        };
        dots.appendChild(dot);
      }

      row.append(top, dots);
      catBlock.appendChild(row);
    }

    // 3. Re-adopt & Backfill Manual Annotations Block
    const readoptBlock = rDoc.createElement("div");
    readoptBlock.className = "lector-style-block";

    const scan = this.scanCurrentPaperTextAnnotations();

    const rHead = rDoc.createElement("div");
    rHead.className = "lector-style-heading";
    rHead.innerHTML = `<span>重新采纳与旧注释纳管</span>`;

    const summary = rDoc.createElement("div");
    summary.className = "lector-muted";
    summary.style.cssText = "font-size:12px;line-height:1.55;";
    summary.textContent = `当前论文共 ${scan.total} 条文本注释：${scan.indexed.length} 条已建档，${scan.unmanaged.length} 条手动未纳管。`;

    readoptBlock.append(rHead, summary);

    if (this.readoptBusyMsg) {
      const busyRow = rDoc.createElement("div");
      busyRow.className = "lector-loading-row";
      const d = rDoc.createElement("span");
      d.className = "lector-loading-dot";
      const txt = rDoc.createElement("span");
      txt.className = "lector-shimmer-text";
      txt.textContent = this.readoptBusyMsg;
      busyRow.append(d, txt);
      readoptBlock.appendChild(busyRow);
    } else {
      const actions = rDoc.createElement("div");
      actions.style.cssText = "display:flex;flex-wrap:wrap;gap:8px;";

      const allBtn = rDoc.createElement("button");
      allBtn.className = "lector-btn lector-btn-primary";
      allBtn.style.cssText = "padding:6px 12px;font-size:12.5px;";
      allBtn.disabled = scan.total === 0;
      allBtn.textContent = scan.unmanaged.length > 0 ? "重新采纳并纳管旧注释" : "重新采纳全部注释";
      allBtn.onclick = () => this.readoptPaperAnnotations(true);
      actions.appendChild(allBtn);

      if (scan.indexed.length > 0 && scan.unmanaged.length > 0) {
        const indexedOnlyBtn = rDoc.createElement("button");
        indexedOnlyBtn.className = "lector-btn";
        indexedOnlyBtn.style.cssText = "padding:6px 10px;font-size:12px;";
        indexedOnlyBtn.textContent = "仅刷新已建档";
        indexedOnlyBtn.onclick = () => this.readoptPaperAnnotations(false);
        actions.appendChild(indexedOnlyBtn);
      }

      readoptBlock.appendChild(actions);
    }

    if (this.readoptStatusMsg) {
      const status = rDoc.createElement("div");
      status.style.cssText = `font-size:12px;line-height:1.5;color:${this.readoptStatusMsg.startsWith("采纳失败") ? "#DC2626" : "#059669"};`;
      status.textContent = this.readoptStatusMsg;
      readoptBlock.appendChild(status);
    }

    view.append(tplBlock, catBlock, readoptBlock);
    return view;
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

  async submitAskQuestion(question) {
    const sentText = this.activeSentenceText;
    if (!sentText) return;

    const history = this.askHistoryMap.get(sentText) || [];
    const priorPairs = history
      .filter((t) => !t.pending && !t.error && t.answer)
      .map((t) => ({ question: t.question, answer: t.answer }));

    const turn = {
      id: null,
      question,
      answer: "",
      annotation: null,
      pending: true,
      error: null,
      sentenceText: sentText,
      pageNumber: this.activePageNumber,
      sentenceIdx: Math.max(0, this.currentSentenceIdx),
      createdAt: Date.now() / 1000
    };
    history.push(turn);
    this.askHistoryMap.set(sentText, history);
    this.askLoadingSentence = sentText;
    this.renderAskPanelContent(false);

    try {
      const res = await daemonRequest("/api/sentence/ask", "POST", {
        pdfPath: this.pdfPath || "",
        title: this.paperTitle || "",
        pageNumber: this.activePageNumber || 1,
        sentenceIdx: Math.max(0, this.currentSentenceIdx),
        sentence: sentText,
        translation: this.getJoinedCurrentTranslation(),
        surroundingParagraph: this.activeParagraph || "",
        model: this.selectedAskModel || "",
        effort: this.getEffectiveAskEffort(),
        question,
        history: priorPairs
      });
      turn.pending = false;
      turn.id = res.qaId || null;
      turn.answer = res.answer || "";
      turn.annotation = res.annotation && res.annotation.note ? res.annotation : null;
    } catch (err) {
      turn.pending = false;
      turn.error = err.message || "请求失败";
    } finally {
      if (this.askLoadingSentence === sentText) {
        this.askLoadingSentence = null;
      }
      if (this.askPanelEl) {
        this.renderAskPanelContent(true);
      }
    }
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

function startup({ id }) {
  const pluginID = id || PLUGIN_ID;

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
