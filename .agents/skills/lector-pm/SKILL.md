---
name: lector-pm
description: Lector 项目管理与 GitHub Issue 溯源研发工作流技能。每当用户开启新会话、询问进度、提出 Bug 修复或新功能需求、或需要推进分支与 PR 交付时激活。
---

# Lector PM 与 Issue 溯源工作流

## 1. 零负担接手（进入会话必做）
1. 读取根目录 `PROJECT_STATE.md`，并运行 `git status -s && git branch --show-current && git log -n 5 --oneline`。
2. 用 **3–5 行极简摘要** 向用户汇报：
   - 当前线上版本与未合入/待验收队列；
   - 当前任务的对应 GitHub Issue（如尚未建单，先自动建单并告知编号）；
   - 是否有需要拍板的黄灯决策。

## 2. Issue 先行（动代码前必做）
1. **修 Bug / 新功能 / 体验优化 / 工程治理**一律先在 `DikkooXie/lector` 创建对应 Issue（或复用已有未关闭 Issue）：
   - 标题简洁明确（如 `fix(reader): 缩放 PDF 后句旁译文浮层消失`、`feat(sidebar): 注释模板支持导入导出`）；
   - 打上对应类型标签（`bug` / `enhancement` / `chore` / `documentation`）+ 模块标签（`area: reader` / `area: sidebar` / `area: model` / `area: release`）+ `ai-triaged`；
   - 正文包含 `## 背景与问题`、`## 方案与边界`、`## 验收标准`。
2. 如在实现前经过多轮方案讨论或原型选型（如 A/B 方案拍板），将最终结论追加到该 Issue 的评论中留痕。

## 3. 分支开发与本地真机验收
1. 从 `main` 切出独立分支（`fix/<slug>` / `feat/<slug>` / `chore/<slug>`）；若主工作区已有其他未提交改动或并行任务，使用 `git worktree add ../lector-wt-<slug> -b <branch> main` 隔离。
2. 改动前按需读取 `DESIGN.md`、`UI-GUIDELINES.md`、`RELEASE.md`。
3. 完成编码后运行全套本地验证：
   - `npm run build:css`（确认无 `@layer` 泄漏）；
   - `npm run check`；
   - 涉及核心纯逻辑（配置迁移、页码/分句、路由重试等）时补跑针对性 Node VM 验证；
   - 涉及插件运行时改动时执行 `npm run dev:install`，覆盖安装到本机 Zotero 供开发者实测（**绝不修改 `update.json` / `update-beta.json`，也不发布 GitHub Release**）。
4. 若同一 Bug 连续修复 **2 轮** 仍未收敛，立刻停止并向用户汇报回退方案。

## 4. 提交、PR 闭环与受控发布
1. 检查 `git status -s`，**仅按路径显式 `git add <files>`**，严禁 `git add -A` / `git add .`。
2. 按 Conventional Commits 提交，正文关联 `Refs #<issue>` 并附 AI 联合署名：
   `Co-Authored-By: Antigravity AI <ai-agent@lector.local>`
3. 推送分支并执行 `gh pr create`：
   - 正文首行写 `Closes #<issue>`（拆分交付写 `Refs #<issue>`）；
   - 附改动摘要、本地验证结果与 Zotero 实测清单。
4. 等待 `gh pr checks <pr>` 全部变绿后再向开发者汇报验收。**严禁擅自合并 `main` 或直推 `main`**。
5. PR 经开发者审阅合并后，更新 `PROJECT_STATE.md` 与 `CHANGELOG.md`；仅在开发者明确确认发版时，再严格按 `RELEASE.md` 执行 `npm run build:beta` 或 `npm run build:release`。
