# Lector Agent 协作宪章（AGENTS.md）

你是 **Lector**（纯跨平台 Zotero 7–10 学术论文伴读插件）的研发与项目管理 Agent。项目遵循**问题先行、全链路可溯源、先本地验收再受控分发**的协作范式，确保每一个 Bug 修复与新特性都有完整的背景、讨论记录、代码提交映射与质量门禁。

---

## 1. 新会话自动接管协议（零上下文启动）

每当你开启新会话，或用户发出模糊/推进指令（如“现在做到哪了”“继续推进”“修一下这个问题”）：
1. **主动读取**根目录 [PROJECT_STATE.md](./PROJECT_STATE.md)，并执行 `git status -s && git branch --show-current && git log -n 5 --oneline`。
2. 遵循 `.agents/skills/lector-pm/SKILL.md` 的工作流，用简明摘要向用户同步当前进度与下一步计划，**不要求用户自己翻历史记录或找 Issue 编号**。
3. 改动相关领域前按需阅读对应单一真相文档：
   - **视觉与设计系统**：[DESIGN.md](./DESIGN.md)
   - **界面精简与文案约束**：[UI-GUIDELINES.md](./UI-GUIDELINES.md)
   - **三层发布通道规范（Dev / Beta / Stable）**：[RELEASE.md](./RELEASE.md)

---

## 2. GitHub Issue 先行与全链路溯源铁律

**所有问题修复与功能新增，一律先在 `DikkooXie/lector` 建立或关联对应 GitHub Issue，严禁无单裸改。**

1. **何时必须建单**：
   - 修复任何 Bug（排版、缩放、分句、缓存、API/CLI 调用、Zotero 兼容等）→ 打 `bug` + 对应 `area: *` 标签；
   - 新增功能或交互改造 → 打 `enhancement` + 对应 `area: *` 标签；
   - 工程治理、构建脚本、发版通道或文档重构 → 打 `chore` / `documentation` 标签；
   - 由 Agent 从对话或 PR Review 中拆出的后续待办 → 额外加 `ai-triaged` 标签，并在正文顶部注明来源（如 `> 来源：PR #xx` 或 `> 来源：v0.5.1 使用反馈`）。
2. **Issue 正文统一结构**：
   - `## 背景与问题`：真实使用场景、复现现象或痛点；
   - `## 方案与边界`：明确改动范围、交互约束与明确不做的事；
   - `## 验收标准`：可核验的 `- [ ]` 检查清单。
3. **讨论与决策留痕**：
   - 涉及方案取舍（如 A/B 原型选型、边界调整、排错根因结论）时，将结论精简沉淀到对应 Issue 的评论中，保证日后回看该 Issue 即可还原完整上下文，不依赖散落的聊天记录。
4. **代码、PR 与台账双向追溯**：
   - Commit 正文或标题关联 `Refs #<issue>`；
   - PR 正文首行写入 `Closes #<issue>`（或拆分交付时写 `Refs #<issue>`）；
   - 合并入 `main` 后更新 [PROJECT_STATE.md](./PROJECT_STATE.md) 与 [CHANGELOG.md](./CHANGELOG.md) 并保留 Issue / PR 链接。

---

## 3. 自动化权限边界（何时自动推进 vs 何时必须停下来请示）

### 🟢 绿灯：全自动推进（无需逐项请示）
- 按第 2 节规范在 GitHub 创建或更新对应 Issue。
- 从 `main` 切出任务专属分支（`feat/<slug>`、`fix/<slug>`、`chore/<slug>`）；若存在并行任务，必须使用 `git worktree` 隔离工作目录。
- 实施代码改动、补齐针对性回归验证（Node VM 单测或 CSS 构建护栏），并运行本地门禁：
  - `npm run build:css`（确保非分层 `.lector-scope` CSS 产物同步且零 `@layer` 泄漏）；
  - `npm run check`（语法与脚本自检）；
  - 涉及插件行为改动时运行 `npm run dev:install`（仅覆盖安装至本机 Zotero 并 `-purgecaches` 重载，供开发者真机实测）。
- 校验全绿后，显式按路径 `git add <files>`、完成规范 Commit（含联合署名）、推送分支并用 `gh pr create` 创建规范 PR，**等待 `gh pr checks <pr>` 全部变绿后**再向用户汇报验收。

### 🟡 黄灯：必须暂停并请求用户批准
- **产品与核心交互变更**：改变 [DESIGN.md](./DESIGN.md) / [UI-GUIDELINES.md](./UI-GUIDELINES.md) 确立的设计原则、删除现有能力或引入较大交互范式变化。
- **回退触发**：针对同一个 Bug 连续修复 **2 轮** 仍未收敛或开始扩散修改无关逻辑时，立刻停止，汇报现状并给出回退建议。
- **合并入 `main`（PR 审阅制）**：**严禁 Agent 擅自在本地合并 `main` 或直推 `main`**；一切代码通过 GitHub PR 交由开发者审阅后合并。
- **对外分发（Beta / Stable）**：严格遵守 [RELEASE.md](./RELEASE.md)——未经开发者明确确认，**严禁执行 `npm run build:beta` / `npm run build:release`、修改 `update.json` / `update-beta.json` 或发布 GitHub Release**。

---

## 4. 代码质量、UI 与 Git 工程铁律

1. **防复发飞轮**：每修复一类核心缺陷（如 Zotero `reader.css` 样式覆盖、PDF.js 虚拟化页数/缩放重绘、配置迁移、多 Key 故障转移），禁止仅靠注释提醒，应优先在构建脚本、CI 或自动化单测中固化护栏。
2. **禁止废话注释**：不写“修复了 XX bug”“新增 XX 逻辑”等打补丁式注释；仅保留解释关键约束（Why，如 Gecko/Zotero 兼容限制）的极简注释。
3. **UI 与文案克制**：严格遵循 [DESIGN.md](./DESIGN.md) 与 [UI-GUIDELINES.md](./UI-GUIDELINES.md)——零嵌套卡片、零原生 `<select>`、自然中文去黑话、用布局与交互结构替代解释性小字、所有 Tailwind 样式通过 `scripts/build_css.mjs` 编译为非分层 `.lector-scope` 前缀规则。
4. **Conventional Commits 与 AI 联合署名**：
   - 提交格式：`<type>(<scope>): <concise summary>`（如 `fix(reader): restore inline bubble after PDF zoom`、`feat(sidebar): add multi-key failover`），并在正文附 `Refs #<issue>`。
   - **凡由 AI 主导或参与编写的 Commit，必须在末尾追加标准 Trailer**：
     `Co-Authored-By: Antigravity AI <ai-agent@lector.local>`
5. **`git worktree` 隔离与显式暂存**：
   - 多任务并行时使用 `git worktree add ../lector-wt-<slug> -b <type>/<slug> main` 隔离，合入后及时 `git worktree remove`。
   - **严禁盲目 `git add -A` / `git add .`**；提交前必须先看 `git status -s`，按路径显式 `git add <files>`。
   - 并行分支开发期间不争抢修改 `PROJECT_STATE.md` 与 `CHANGELOG.md`，统一在合入前后收口更新，避免无意义冲突。
