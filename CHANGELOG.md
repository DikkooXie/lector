# Lector 更新日志（CHANGELOG）

> 记录已合入 `main` 或对外发布的核心功能演进、缺陷修复与工程治理变更。每一项变更的背景、讨论取舍与代码提交完整沉淀在对应 GitHub Issue / PR 时间线中。

---

## [Unreleased]

- （暂无）

---

## v0.5.3（2026-12-29）

- **修复 Zotero 跨沙盒请求异常与上报延迟**（[#14](https://github.com/DikkooXie/lector/issues/14) · PR [#15](https://github.com/DikkooXie/lector/pull/15)）：移除插件向主窗口 `fetch` 传入沙盒 `AbortSignal` 引发的 Gecko 跨 compartment 报错，彻底修复匿名埋点与快捷反馈上报失败问题；新增 4 秒防抖自动聚合上报与 CI 防复发护栏。
- **数据看板 v2 升级**（[#12](https://github.com/DikkooXie/lector/issues/12) · PR [#13](https://github.com/DikkooXie/lector/pull/13)）：`/admin` 重构为 `总览 / 用户反馈 / 埋点字典与实时流` 三标签布局，新增 `24小时 / 7天 / 30天` 切换、原生 SVG 趋势图、全中文化维度映射与实时事件流；限定 Tailwind v4 仅扫描插件源码，避免后端模板污染插件 CSS。

---

## v0.5.2（2026-12-29）

- **用户体验改进计划与快捷反馈闭环**（[#8](https://github.com/DikkooXie/lector/issues/8) · PR [#9](https://github.com/DikkooXie/lector/pull/9)）：新增零依赖可无感迁移的 `services/telemetry/` 服务端（`https://lector-api.dikkoo.top`、单文件 SQLite、`/admin` 看板、飞书交互卡片审批一键创建 GitHub Issue）；插件侧新增显眼的首次启用「用户体验改进计划」告知条、「关于」页开关、6 项匿名聚合埋点，以及译文悬浮工具栏/关于页两处免登录快捷反馈弹窗。
- **发布与更新通道隔离**（[#3](https://github.com/DikkooXie/lector/issues/3) · PR [#7](https://github.com/DikkooXie/lector/pull/7)）：建立 `Dev / Beta / Stable` 三层发布隔离（`RELEASE.md`、`npm run dev:install` / `build:beta` / `build:release` 与 `update-beta.json`），插件「关于」页新增「稳定版 / 尝鲜版」通道切换并支持预发布版本号比较。
- **顶栏直开侧边栏**（[#4](https://github.com/DikkooXie/lector/issues/4) · PR [#7](https://github.com/DikkooXie/lector/pull/7)）：点击 Zotero 顶部 `Lector` 按钮自动展开右侧分屏侧边栏并恢复上次视图，移除底栏重复开关。
- **底部导航重构与总页数修复**（[#5](https://github.com/DikkooXie/lector/issues/5) · PR [#7](https://github.com/DikkooXie/lector/pull/7)）：修复 PDF.js 虚拟化导致的总页数固定显示异常（`第 14/4 页`）；落地极简居中底部导航胶囊（顶部 2px 全文进度线 + 离开当前句时上方独立「回到当前句」胶囊）；译文悬浮工具栏升级为清晰中文标签「询问 · 重译 · 重选范围 · 复制 · 反馈」，并将「译文显示位置」移至侧边栏 `模型 → 按场景微调`。
- **缩放稳定性修复**（[#6](https://github.com/DikkooXie/lector/issues/6) · PR [#7](https://github.com/DikkooXie/lector/pull/7)）：订阅 PDF.js `eventBus` 重绘事件并增加异步文本层重试机制，修复 Zotero 缩放 PDF 后句旁悬浮译文消失的问题。
- **工程治理**（[#1](https://github.com/DikkooXie/lector/issues/1) · PR [#2](https://github.com/DikkooXie/lector/pull/2)）：建立 GitHub Issue 先行溯源体系、`AGENTS.md` 协作宪章、Issue / PR 模板与 GitHub Actions 自动 CI 门禁。

---

## v0.5.1（2026-12-29）

- **样式构建修复**：升级 `scripts/build_css.mjs`，构建时自动剥离 Tailwind v4 `@layer` 包装并为全部工具类注入 `.lector-scope` 前缀、固定 `--spacing: 4px` 及 Gecko 115+ `--tw-*` 默认变量，彻底解决 Zotero 内置 `reader.css` 非分层重置导致的侧边栏样式崩坏（[Release v0.5.1](https://github.com/DikkooXie/lector/releases/tag/v0.5.1)）。

---

## v0.5.0（2026-12-29）

- **统一设计语言与 3+3 侧边栏重构**：落地 [DESIGN.md](./DESIGN.md) 与 Tailwind v4 静态构建管线；右侧分屏升级为 `询问 / 注释 / 术语` + `供应商 / 模型 / 关于` 同级导轨。
- **供应商与模型管理升级**：Magpie 风格多 Key 拖拽排序、401/402/403/429 自动故障转移与 90s 冷却、并发多 Key 连通性测试、Pill-Tag 模型云可达性探测，以及带品牌 SVG Logo 与重名消歧的统一「模型 + 思考强度」选择器。
- **零配置默认路由与克制异常恢复**：`模型` 页收拢为「默认模型 + 可折叠按场景微调」；询问、译文卡、注释批量归类与术语表统一为克制行内错误恢复态。

---

## v0.4.0（2026-12-28）

- **纯单文件 Zotero 插件架构收拢**：移除伴随守护进程依赖，插件内直接调度本机 `agy` / `codex` CLI 与直连 API，新增按场景路由与可调批量预翻译策略。

---

## v0.3.1 – v0.3.2（2026-12-27）

- 新增插件内主动检查更新与一键升级（含 `sha256` 校验）、多供应商 `/models` 自动拉取，以及解耦的模型与思考强度选择器。

---

## v0.3.0（2026-12-27）

- 首次以独立跨平台 Zotero 7–10 插件形态开源发布，支持原文彩色逐句对照、句旁/字幕双模式、持久化缓存、侧边栏上下文提问与语义化注释模板。
