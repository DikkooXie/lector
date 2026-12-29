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
| [#3](https://github.com/DikkooXie/lector/issues/3)–[#6](https://github.com/DikkooXie/lector/issues/6) | `feat/fix` · 体验与通道 | 三层发布通道、顶栏直开侧栏、底栏导航重构与缩放修复 | `DONE` | PR [#7](https://github.com/DikkooXie/lector/pull/7) |
| [#8](https://github.com/DikkooXie/lector/issues/8) | `enhancement` · 遥测与反馈 | 轻量化匿名埋点、插件内快捷反馈与飞书审批建 Issue 闭环 | `IN_REVIEW` | `feat/telemetry-and-feedback` |

---

## 最近一次交接备注
- 已完成 Issue [#8](https://github.com/DikkooXie/lector/issues/8)：落地零依赖单文件 SQLite 服务端 `services/telemetry/`（适配 `lector-api.dikkoo.top`、支持 5 分钟无感迁移、飞书交互卡片审批一键创建 GitHub Issue 与 `/admin` 看板），并在插件侧接入首启隐私提示、「关于」页开关与两处零门槛快捷反馈弹窗。
- 待 PR 合入并在 `lector-api.dikkoo.top` 配置 `.env` 启动服务后，可按确认一并发布 `v0.5.2`。
