# Lector 实时项目状态白板（PROJECT_STATE）

> **维护规则**：由 Agent 在关键里程碑或 PR 合入前后刷新，始终保持精简（≤ 60 行），与 GitHub Issues / PR 双向追溯。

- **线上正式版（Stable）**：`v0.5.1`（`main` @ `b96e35d` · [Release](https://github.com/DikkooXie/lector/releases/tag/v0.5.1)）
- **尝鲜通道（Beta）**：已就绪（见 [RELEASE.md](./RELEASE.md) 与 `update-beta.json`）
- **协作与设计基准**：[AGENTS.md](./AGENTS.md) · [DESIGN.md](./DESIGN.md) · [UI-GUIDELINES.md](./UI-GUIDELINES.md) · [RELEASE.md](./RELEASE.md)

---

## 进行中与待追踪队列（同步自 GitHub Issues）

| Issue | 类型 / 模块 | 任务摘要 | 状态 | 分支 / PR |
| :---: | :--- | :--- | :---: | :--- |
| [#1](https://github.com/DikkooXie/lector/issues/1) | `chore` · 工程治理 | 建立 GitHub Issue 溯源、PR 审阅与 Agent 协作规范 | `DONE` | PR [#2](https://github.com/DikkooXie/lector/pull/2) |
| [#3](https://github.com/DikkooXie/lector/issues/3) | `chore` · `area: release` | 本地直装 / Beta 尝鲜 / Stable 正式三层发布与更新通道 | `IN_REVIEW` | `feat/v0.5.2-reader-nav-and-channels` |
| [#4](https://github.com/DikkooXie/lector/issues/4) | `enhancement` · `area: sidebar` | 点击顶部 Lector 按钮自动展开右侧边栏 | `IN_REVIEW` | `feat/v0.5.2-reader-nav-and-channels` |
| [#5](https://github.com/DikkooXie/lector/issues/5) | `enhancement` · `area: reader` | 重构底部阅读导航胶囊（方案 B）、修复总页数偏差与悬浮工具栏 | `IN_REVIEW` | `feat/v0.5.2-reader-nav-and-channels` |
| [#6](https://github.com/DikkooXie/lector/issues/6) | `bug` · `area: reader` | 修复 Zotero 缩放 PDF 后句旁悬浮译文消失的问题 | `IN_REVIEW` | `feat/v0.5.2-reader-nav-and-channels` |

---

## 最近一次交接备注
- 已完成 Issue [#1](https://github.com/DikkooXie/lector/issues/1)（PR [#2](https://github.com/DikkooXie/lector/pull/2) 合并），Lector 全面切换至「先建 Issue → 分支开发 → 本地 `dev:install` 实测 → PR 审阅合入 → 受控发版」工作流。
- `feat/v0.5.2-reader-nav-and-channels` 已完成 Issues `#3`–`#6` 全部实现并本地安装至 Zotero；待 PR 审阅合入后，按开发者确认决定是否发布 `v0.5.2`（Stable）。
