# Lector 实时项目状态白板（PROJECT_STATE）

> **维护规则**：由 Agent 在关键里程碑或 PR 合入前后刷新，始终保持精简（≤ 60 行），与 GitHub Issues / PR 双向追溯。

- **线上正式版（Stable）**：`v0.5.2`（[Release](https://github.com/DikkooXie/lector/releases/tag/v0.5.2)）
- **尝鲜通道（Beta）**：已就绪（见 [RELEASE.md](./RELEASE.md) 与 `update-beta.json`）
- **线上遥测与反馈服务**：`https://lector-api.dikkoo.top`（单文件 SQLite + 飞书卡片审批建 Issue）
- **协作与设计基准**：[AGENTS.md](./AGENTS.md) · [DESIGN.md](./DESIGN.md) · [UI-GUIDELINES.md](./UI-GUIDELINES.md) · [RELEASE.md](./RELEASE.md)

---

## 最近完成队列（同步自 GitHub Issues）

| Issue | 类型 / 模块 | 任务摘要 | 状态 | 分支 / PR |
| :---: | :--- | :--- | :---: | :--- |
| [#1](https://github.com/DikkooXie/lector/issues/1) | `chore` · 工程治理 | 建立 GitHub Issue 溯源、PR 审阅与 Agent 协作规范 | `DONE` | PR [#2](https://github.com/DikkooXie/lector/pull/2) |
| [#3](https://github.com/DikkooXie/lector/issues/3)–[#6](https://github.com/DikkooXie/lector/issues/6) | `feat/fix` · 体验与通道 | 三层发布通道、顶栏直开侧栏、底栏导航重构与缩放修复 | `DONE` | PR [#7](https://github.com/DikkooXie/lector/pull/7) |
| [#8](https://github.com/DikkooXie/lector/issues/8) | `enhancement` · 遥测与反馈 | 轻量化匿名埋点、插件内快捷反馈与飞书审批建 Issue 闭环 | `DONE` | PR [#9](https://github.com/DikkooXie/lector/pull/9) |

---

## 最近一次交接备注
- `v0.5.2` 已正式发布并更新稳定版源 `update.json`，同时 `https://lector-api.dikkoo.top` 已上线运行并跑通飞书卡片推送。
- 下一大版本规划方向见姊妹会话：`v0.6.0`（目的导向导读 + 原文锚点直达精读 + 盲读瞄一眼语感模式），启动前按 `AGENTS.md` 先建 Issue 与 `feat/` 分支开发。
