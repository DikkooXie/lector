# Lector 开发与发布通道规范

为避免未验证的改动直接推送给全部用户，Lector 将**本地开发**、**尝鲜灰度（Beta）**与**正式分发（Stable）**严格解耦为三层。

## 1. 本地开发直装（日常默认）

- 激进或较大功能在 `dev` 或 `feat/*` 分支开发，`main` 保持随时可发布状态。
- 每次修改完成后，只运行本地构建并覆盖安装到本机 Zotero 验收：

```bash
npm run dev:install
```

- 该命令仅编译 CSS、打包 `dist/lector-zotero.xpi` 并带 `-purgecaches` 重载本机 Zotero，**绝不修改 `update.json` / `update-beta.json`，也不发布 GitHub Release**。

## 2. 尝鲜版通道（Beta · 可选灰度）

- 当新功能在开发者本机验证通过，但希望先给少数愿意试新的用户灰度时使用。
- 版本号采用 Gecko/Semver 预发布格式，例如 `0.6.0-beta.1`。
- 运行：

```bash
npm run build:beta
```

- 仅更新 `update-beta.json`（完全不碰 `update.json`），随后使用 `gh release create ... --prerelease` 发布预发行版。
- 只有在插件「关于 → 更新通道」中手动切到**尝鲜版**的用户才会收到推送；默认用户与 Zotero 后台自动更新零影响。

## 3. 稳定版通道（Stable · 面向全部用户）

- 仅在开发者本机（或 Beta 灰度）实测无问题并明确确认发版后执行：

```bash
npm run build:release
```

- 合并至 `main`，更新 `update.json`（含 `sha256` 校验），发布正式 GitHub Release。
- 所有同学默认处于稳定版通道，可在 Zotero 内安全收到一键升级提示。
