# Lector — Zotero 沉浸式论文伴读插件

Lector 是一款**纯单文件、全平台通用**的 Zotero 7–10 论文精读插件（macOS / Windows / Linux 只需安装一个 `lector-zotero.xpi`，无需任何伴随客户端或后台服务）。

它完整保留 Zotero 原生 PDF 排版、字号、加粗与数学公式，在原文中直接进行 **6 色中英意群语序对照**，并内置原生风格右侧分屏工作台，整合 **句级问答、5 类语义注释管理与模板、论文术语表、平权模型来源与场景调度**。

---

## 核心功能

### 1. 原文内 6 色中英意群语序对照
- 在 Zotero PDF 文本层直接叠加 6 色下划线与底纹，紧邻原文（**句旁模式**）或页面底部（**字幕模式**）以自然中文语序展示同色片段，悬停任一中文片段即反向高亮对应英文意群。
- 自动过滤页眉页脚、图表文字与独立公式块，行内数学变量自动以论文数学衬线字体渲染；支持点击选句、键盘步进、进度自动续读与「修句」即时修补。

### 2. 右侧真分屏伴读工作台
采用不遮挡 PDF 正文的原生风格右侧分屏（支持拖拽调宽），左侧竖向导航整合四大视图：
- **询问**：围绕当前句与上下文精准答疑（底部「模型」与「思考强度」独立双选择器，支持随时切换不同来源的模型），自动提炼精简「注释建议」并支持一键写入或原地变更 Zotero 原生注释。
- **注释**：建立 **5 类固定语义模型**（`词义表达`、`句式逻辑`、`核心方法`、`关键要点`、`局限疑点`），内置 3 套视觉模板（`默认分层`、`经典全高亮`、`静谧全下划线`）与 Zotero 官方 8 色自定义；支持按类别筛选、点击直达原文、就地改类，以及通过「重新采纳」自动识别纳管你之前手动添加的旧注释。
- **术语**：自动根据论文标题与开头提炼研究领域与专有术语表，翻译与问答全程遵循，支持随时编辑保存与重新提取。
- **设置**：
  - **场景模型与请求策略**：按「逐句翻译与术语」「注释归类」自由指定模型，并可按需切换翻译请求策略——**整页批量（多量少次，1 次翻至多 12 句，推荐本机 CLI 套餐）**、**轻量预加载（提前 3 句，适合 API）** 或 **按需单句（零后台请求）**。
  - **平权模型来源**：所有可用资源平等导入，无主次绑定：
    - **OpenAI 兼容 API（推荐大多数用户，零条款风险）**：内置 DeepSeek、OpenAI、OpenRouter、硅基流动，支持自定义添加任意兼容服务商，并支持一键 `GET /models` 拉取模型列表与关键词搜索勾选。
    - **本机官方 CLI（进阶可选）**：通过 Zotero 原生 `Subprocess` 直接调用本机未修改的 **Antigravity CLI（`agy`）** 或 **Codex CLI（`codex`）**（不提取 OAuth Token、不做通用代理转发）。
  - **版本与更新**：内置每 6 小时静默版本检测与一键原地热升级（带 `sha256` 校验）。

---

## 快速上手（30 秒安装，全平台通用）

> 适用于 **Zotero 7 / 8 / 9 / 10**（macOS / Windows / Linux 全平台通吃）。

1. 前往 [Releases](https://github.com/DikkooXie/lector/releases/latest) 下载 **`lector-zotero.xpi`**。
2. 打开 Zotero → 顶部菜单 **工具 → 插件（Tools → Plugins）** → 点击右上角齿轮 → **Install Add-on From File…** → 选择 `lector-zotero.xpi`。
3. 打开任意英文论文 PDF，点击阅读器右上角的 **`Lector`** 按钮（或按 `⌥L` / `Alt+L`）开启伴读。
4. 点击底栏 **`侧边栏`** → 左下角齿轮 **`设置`**：
   - **使用 API（推荐）**：在「模型来源」中选择 DeepSeek / OpenAI / OpenRouter / 硅基流动（或 `+ 添加`），粘贴 API Key，点 **「获取模型」** 勾选需要的模型即可；
   - **使用本机 CLI**：若本机已安装并登录 `agy` 或 `codex`，在「模型来源」中勾选启用并点击 **「检测环境 / 测试调用」** 即可（翻译场景默认自动采用「整页批量」多量少次策略）。

> 所有翻译缓存、阅读进度、术语表、问答历史与注释索引均自动保存在你的本地 Zotero 数据目录（`lector-data/`）中，重装插件或重启 Zotero 不会丢失。

---

## 常用快捷键

| 操作 | 快捷键 |
| --- | --- |
| 开启 / 关闭 Lector 伴读 | `⌥L`（macOS） / `Alt+L`（Windows/Linux） |
| 上一句 / 下一句 | `←` / `→`、`K` / `J`、`[` / `]` |
| 回到当前正在读的句子 | `G` |
| 关闭当前浮层 / 侧边栏 / 退出伴读 | `Esc` |

---

## 从源码构建（开发者）

```bash
# 仅打包跨平台 Zotero 插件 -> dist/lector-zotero.xpi
./scripts/build_zotero_xpi.sh no-install

# 打包并自动覆盖安装到本机 Zotero（macOS）
./scripts/build_zotero_xpi.sh

# 一键打包发布产物（.xpi + 带 sha256 的 update.json + checksums.txt）
./scripts/build_release.sh
```

## 目录结构

```text
lector/
├── zotero-plugin/            # Zotero 7–10 纯跨平台插件源码
│   ├── manifest.json
│   └── bootstrap.js
├── scripts/
│   ├── build_zotero_xpi.sh   # 插件打包与本机自动覆盖重载脚本
│   ├── build_release.sh      # 一键发布打包脚本
│   └── eval_segmentation.mjs # 分块诊断样本离线回归评测脚本
├── UI-GUIDELINES.md          # 界面精简设计规范
├── update.json               # Zotero 插件自动更新清单
└── LICENSE                   # MIT License
```

## License

[MIT](./LICENSE)
