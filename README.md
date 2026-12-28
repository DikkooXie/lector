# Lector — Zotero 沉浸式论文伴读插件

Lector 是一款面向英文学术论文精读的 Zotero 7–10 原生插件。它完整保留 Zotero 原生 PDF 排版、字号、加粗与公式，在原文中直接进行 **6 色中英意群语序对照**，并内置原生风格右侧分屏工作台，整合 **句级问答、5 类语义注释管理与样式模板、论文术语表**，助你流畅读懂长难句而不被打断心流。

支持两种运行方式，**默认自动切换**：
- **单插件直连 API 模式（推荐大多数用户，macOS / Windows / Linux 全平台通吃）**：只需安装一个 `lector-zotero.xpi` 文件，在侧边栏「设置」填入 DeepSeek / OpenAI / OpenRouter / 硅基流动或任意 OpenAI 兼容 API Key 即可开箱使用，数据自动缓存至本地 Zotero 数据目录。
- **macOS 本地伴随服务模式（可选，`Lector.app`）**：适合希望在 macOS 上通过本机 `agy` CLI（Antigravity / Google One 额度）或本地 SQLite 增强运行的进阶用户。

---

## 核心功能

### 1. 原文内 6 色中英意群语序对照
- 直接在 Zotero PDF 文本层叠加 6 色下划线与底纹，紧邻原文（**句旁模式**）或页面底部（**字幕模式**）以 100% 自然中文语序展示同色片段，悬停任一中文片段即可反向高亮对应英文意群。
- 自动过滤页眉页脚、图表文字与独立公式块，行内数学变量自动以论文数学衬线字体渲染。
- 支持点击任意句子切换、键盘步进与上次阅读进度自动续读；若偶遇 PDF 分块异常，可在译文框悬浮工具栏点击「修句」拖选即时修补。

### 2. 右侧真分屏伴读工作台（左侧竖向导航）
采用不遮挡 PDF 正文的原生风格右侧分屏设计（支持拖拽调宽），左侧竖向导航一键切换四大视图：
- **询问**：围绕当前句与上下文精准答疑（支持随时切换模型、保存全文历史记录），同时自动提炼面向日后回看的精简「注释建议」，可编辑内容与标签，一键写入或原地变更 Zotero 原生注释。
- **注释**：建立 **5 类固定语义模型**（`词义表达`、`句式逻辑`、`核心方法`、`关键要点`、`局限疑点`），内置 3 套视觉模板（`默认分层`、`经典全高亮`、`静谧全下划线`）与 Zotero 官方 8 色自定义。支持在「本篇注释」按类别筛选、点击直达 PDF 原文、就地改类，以及通过「重新采纳」一键用 AI 识别并纳管你之前手动添加的旧注释。
- **术语**：自动根据论文标题与开头提炼研究领域与专有术语对照表，翻译与问答全程自动遵循术语表，支持随时编辑保存与重新提取。
- **设置**：支持在 `自动 / 直连 API / 本地服务` 间切换，内置 DeepSeek、OpenAI、OpenRouter、硅基流动等常用接口一键预设与连通性测试。

---

## 快速上手（30 秒安装，全平台通用）

> 适用于 **Zotero 7 / 8 / 9 / 10**（macOS、Windows、Linux 均可，**无需安装 `Lector.app`**）。

1. 前往 [Releases](https://github.com/DikkooXie/lector/releases/latest) 下载 **`lector-zotero.xpi`**。
2. 打开 Zotero → 顶部菜单 **工具 → 插件（Tools → Plugins）** → 点击右上角齿轮图标 → **Install Add-on From File…** → 选择刚下载的 `lector-zotero.xpi`。
3. 在 Zotero 中打开任意英文论文 PDF，点击阅读器右上角的 **`Lector`** 按钮（或按快捷键 `⌥L` / `Alt+L`）开启伴读。
4. 点击底部控制条的 **`侧边栏`** → 点击侧边栏左下角的 **`设置`** → 选择服务商预设（例如 **DeepSeek**），粘贴你的 API Key，点击 **「保存配置」** 即可开始阅读。

---

## 常用快捷键

| 操作 | 快捷键 |
| --- | --- |
| 开启 / 关闭 Lector 伴读 | `⌥L`（macOS） / `Alt+L`（Windows/Linux） |
| 上一句 / 下一句 | `←` / `→`、`K` / `J`、`[` / `]` |
| 回到当前正在读的句子 | `G` |
| 关闭当前浮层 / 侧边栏 / 退出伴读 | `Esc` |

---

## 可选：macOS 本地服务模式（`Lector.app`）

如果你在 macOS 上使用本机 `agy` CLI 额度（或偏好使用本地 SQLite 存储），可额外下载 Releases 中的 `Lector-macOS-arm64.zip`：

1. 解压后将 `Lector.app` 拖入 `/Applications`。
2. 因应用采用开源自签名（未购买 Apple 开发者证书），首次启动前在终端执行一次解除隔离属性：
   ```bash
   xattr -dr com.apple.quarantine /Applications/Lector.app
   ```
3. 启动 `Lector.app`（常驻顶部菜单栏，本地监听 `127.0.0.1:18765`），在菜单栏「打开设置…」配置 `agy CLI` 或 API。
4. Zotero 插件在默认的「自动」模式下会自动检测到 `Lector.app` 并无缝接管，无需额外配置。

---

## 从源码构建（开发者）

```bash
# 仅打包跨平台 Zotero 插件 -> dist/lector-zotero.xpi
./scripts/build_zotero_xpi.sh no-install

# 打包并自动覆盖安装到本机 Zotero（macOS）
./scripts/build_zotero_xpi.sh

# 编译 macOS 本地伴随服务（需 macOS 14+ 与 Command Line Tools）
./scripts/build_app.sh release

# 一键打包完整 Release 产物（.xpi + macOS .zip + update.json + checksums.txt）
./scripts/build_release.sh
```

## 目录结构

```text
lector/
├── zotero-plugin/          # Zotero 7–10 跨平台插件源码（含直连 API 引擎与分屏工作台）
│   ├── manifest.json
│   └── bootstrap.js
├── Sources/Lector/         # 可选 macOS 纯原生 Swift 本地伴随服务（agy CLI / PDFKit / SQLite）
├── scripts/
│   ├── build_zotero_xpi.sh # 插件打包与本机自动覆盖重载脚本
│   ├── build_app.sh        # Swift 原生应用编译脚本
│   ├── build_release.sh    # 一键发布打包脚本
│   └── eval_segmentation.mjs # 分块诊断样本离线回归评测脚本
├── UI-GUIDELINES.md        # 界面精简设计规范
├── update.json             # Zotero 插件自动更新清单
└── LICENSE                 # MIT License
```

## License

[MIT](./LICENSE)
