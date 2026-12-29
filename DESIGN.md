# Lector Design System (`DESIGN.md`)

Lector 是面向 Zotero 7–10 的学术论文沉浸伴读插件。本文件是 Lector 唯一的视觉与组件规范基准（Single Source of Truth），通过 **Tailwind CSS v4 构建期静态编译（`@theme` 语义 Token）+ 代码级唯一组件工厂** 双重保证全插件视觉一致，零运行时依赖、全离线打包进 `.xpi`。

---

## 1. 信息架构：单侧栏平级导航（无弹窗、无双层侧栏）

Lector 所有核心功能与设置均在 Zotero 原生右侧分屏（`#lector-ask-panel`，默认宽 `420px`，支持拖拽调宽）内完成，由左侧 `52px` 竖向导航栏统一承载，**禁止再弹出独立设置大窗口或套第二层侧边栏**：

- **顶部 3 项（阅读工具）**：`询问` / `注释` / `术语`
- **底部 3 项（同级配置，沉底排列）**：`供应商` / `模型` / `关于`（含版本信息、内联新版本提示与一键升级）

---

## 2. 设计原则（Operate / Read Mode）

1. **安静退居幕后**：主战场永远是 Zotero PDF 论文正文，侧边栏保持原生 macOS / Zotero 的克制、平实与低噪感。
2. **扁平无嵌套卡片**：禁止卡片套卡片、禁止为分组堆砌边框。层级仅通过**表面微差、留白、唯一 1px 细分割线**表达。
3. **代码层唯一组件原语**：全插件只能有一套下拉选择框、一套输入框、一套分段切换、一套开关、一套按钮与一套 `1.6px` 线性 SVG 图标。**严禁混用浏览器原生 `<select>` 与自定义弹出菜单**。
4. **零废话文案**：不写解释性副标题、不写底层邀功文案、输入框占位不超过 8 字且不带括号。

---

## 3. Tailwind v4 `@theme inline` 语义 Token（暗 / 浅双主题）

所有颜色与线条必须通过 **`@theme inline`** 注册为 `lector-*` 语义 Token（`bg-lector-bg`、`bg-lector-rail`、`border-lector-hairline`、`text-lector-muted` 等；禁止使用 `l-*` 前缀以免与 Tailwind 原生 `border-l-*` 冲突，禁止省略 `inline` 导致主题变量在 `:root` 求值失效）。

| Token | CSS 变量 | Zotero Dark（默认） | Zotero Light | 用途 |
|---|---|---|---|---|
| `lector-bg` | `--lector-bg` | `#1E2026` | `#F6F7F9` | 主内容画布（对齐 Zotero `--material-sidepane`） |
| `lector-rail` | `--lector-bg-rail` | `#191B20` | `#EEF0F4` | 左侧 `52px` 导航栏底色 |
| `lector-control` | `--lector-bg-control` | `#15171C` | `#FFFFFF` | 输入框、选择框触发器等下沉控件底色 |
| `lector-popover` | `--lector-bg-popover` | `#242730` | `#FFFFFF` | 下拉菜单浮层底色 |
| `lector-hover` | `--lector-bg-hover` | `rgba(255, 255, 255, 0.055)` | `rgba(15, 23, 42, 0.045)` | 悬浮态 |
| `lector-active` | `--lector-bg-active` | `rgba(255, 255, 255, 0.095)` | `rgba(15, 23, 42, 0.08)` | 激活/选中底色 |
| `lector-hairline` | `--lector-hairline` | `rgba(255, 255, 255, 0.08)` | `rgba(15, 23, 42, 0.08)` | **全插件唯一分割线色**（顶栏底线、行分割线、导航竖线） |
| `lector-border` | `--lector-border` | `rgba(255, 255, 255, 0.12)` | `rgba(15, 23, 42, 0.13)` | **全插件唯一控件/浮层边框色** |
| `lector-focus` | `--lector-border-focus` | `rgba(96, 165, 250, 0.55)` | `rgba(37, 99, 235, 0.48)` | 聚焦边框 |
| `lector-text` | `--lector-text` | `#ECEEF2` | `#111827` | 主文字 |
| `lector-secondary` | `--lector-text-secondary` | `#9CA3AF` | `#4B5563` | 次级文字、导航未选中态 |
| `lector-muted` | `--lector-text-muted` | `#6E7584` | `#6B7280` | 分组弱说明、占位符 |
| `lector-accent` | `--lector-accent` | `#60A5FA` | `#2563EB` | 强调色（开关开启、选中勾、当前导航） |
| `lector-accent-soft` | `--lector-accent-soft` | `rgba(59, 130, 246, 0.16)` | `rgba(37, 99, 235, 0.10)` | 柔和强调底色 |
| `lector-live` | `--lector-live` | `#22C55E` | `#10B981` | 供应商已就绪绿点、已保存态 |
| `lector-warn` | `--lector-warn` | `#F59E0B` | `#D97706` | 部分密钥异常、待检测提示 |
| `lector-danger` | `--lector-danger` | `#F87171` | `#DC2626` | 删除/错误红点与异常标识 |

---

## 4. 排版、圆角与统一组件工厂

- **固定字号**：`10.5px`（左侧导航标签）、`11.5px`（分组标题/微标）、`12px`（控件/模型 ID）、`13px`（列表与表单行）、`14px`（AI 解答正文与论文引文）。
- **固定三档圆角**：`6px`（按钮、菜单项、分段内块）、`8px`（输入框、选择框、分段外槽、供应商项）、`12px`（浮层菜单）；询问输入框 `16px`；开关与状态点 `999px`。
- **代码层唯一组件工厂（强制复用）**：
  - `createLectorSelect` / `createLectorModelPicker` / `createLectorEffortPicker`：覆盖 `模型` 默认配置、`询问` 底部胶囊、`注释` 分类选择，全部共用同一套触发器与 Portal 浮层菜单。
  - `createLectorModal`：覆盖供应商详情配置（Pro CLI 精简状态 + 可折叠高级路径；API 多密钥列表管理）与自定义 API 创建表单；统一 `180–200ms cubic-bezier(0.22, 1, 0.36, 1)` 淡入微缩放过渡动效。
  - `createLectorInput`：覆盖 API Key、Base URL、CLI 路径、独占一行的搜索筛选。
  - `createLectorSegmented`：覆盖 `思考强度`、`本句 / 全部`、`本篇注释 / 样式规则`。
  - `createLectorSwitch`：覆盖供应商总开关、多密钥启用开关与模型启用开关。
  - `createLectorButton`：仅 `ghost` / `soft` / 单图标 `icon`（`26×26px`）三档；工具栏操作（刷新模型、添加、编辑、显示/隐藏密钥）统一使用单图标按钮。
  - 统一 `1.6px` 线性 SVG 图标集，禁止混用 Unicode 符号。
