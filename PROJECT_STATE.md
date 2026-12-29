# Lector 实时项目状态白板（PROJECT_STATE）

> **维护规则**：由 Agent 在关键里程碑或 PR 合入前后刷新，始终保持精简（≤ 60 行），与 GitHub Issues / PR 双向追溯。

- **线上正式版（Stable）**：`v0.5.1`（`main` @ `b96e35d` · [Release](https://github.com/DikkooXie/lector/releases/tag/v0.5.1)）
- **尝鲜通道（Beta）**：待首次启用（见 [RELEASE.md](./RELEASE.md)）
- **协作与设计基准**：[AGENTS.md](./AGENTS.md) · [DESIGN.md](./DESIGN.md) · [UI-GUIDELINES.md](./UI-GUIDELINES.md) · [RELEASE.md](./RELEASE.md)

---

## 进行中与待追踪队列（同步自 GitHub Issues）

| Issue | 类型 / 模块 | 任务摘要 | 状态 | 分支 / PR |
| :---: | :--- | :--- | :---: | :--- |
| [#1](https://github.com/DikkooXie/lector/issues/1) | `chore` · 工程治理 | 建立 GitHub Issue 溯源、PR 审阅与 Agent 协作规范 | `IN_REVIEW` | `chore/github-issue-workflow` |

---

## 最近一次交接备注
- `v0.5.1` 已正式发布，永久修复 Zotero `reader.css` 非分层重置导致的 Tailwind 样式失效问题（通过 `scripts/build_css.mjs` 去 `@layer` 并加 `.lector-scope` 前缀）。
- 正在通过 Issue [#1](https://github.com/DikkooXie/lector/issues/1) 建立「先建 Issue → 独立分支开发 → 本地 `dev:install` 验收 → PR 审阅合入 → 受控三通道发布」全链路溯源规范。
- 本机主工作区存在待补单归档的 `v0.5.2` 候选本地改动（三通道发布脚本、顶栏直开侧边栏、底栏导航重构与总页数修复、缩放浮层恢复），待确认后按新规范拆建 Issue 与 PR。
