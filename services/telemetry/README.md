# Lector Telemetry & Feedback Service

面向 Lector 插件的零第三方依赖轻量后端（Node.js 22 原生 `node:sqlite`），单文件数据库、开源可审计，支持 **5 分钟无感迁移服务器**。

## 隐私与安全边界

- `/v1/events` 只接受白名单内的 6 种匿名事件与有限数字/枚举元数据，**服务端强制剥离任何非白名单字段**，绝不存储论文标题、原文、译文或 API Key。
- `/v1/feedback` 仅在用户主动勾选「附带当前句原文与译文」时保存该单句上下文，供开发者排查问题。
- 飞书卡片中的审批链接使用 `HMAC-SHA256` 签名保护，且审批操作走 `POST` 表单提交，避免链接预抓取误触发。

## 首次部署（以 `lector-api.dikkoo.top` 为例）

1. 在服务器上拉取代码并配置环境变量：

```bash
cd /opt/lector/services/telemetry
cp .env.example .env
# 编辑 .env 填入 ADMIN_TOKEN、REVIEW_SECRET、FEISHU_WEBHOOK_URL、GITHUB_TOKEN
```

2. 启动服务（Docker Compose 或直接用 Node 22）：

```bash
# 方式 A：Docker Compose（推荐）
docker compose up -d --build

# 方式 B：直接运行 Node 22（零依赖）
set -a && source .env && set +a
node --no-warnings=ExperimentalWarning src/index.mjs
```

3. 反向代理（OpenResty / Nginx 示例）：

```nginx
server {
    listen 443 ssl http2;
    server_name lector-api.dikkoo.top;
    # ssl_certificate / ssl_certificate_key 按现有证书配置

    location / {
        proxy_pass http://127.0.0.1:8788;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

4. 验证健康检查：`curl https://lector-api.dikkoo.top/healthz` 返回 `{"ok":true,"service":"lector-telemetry"}`。

## 5 分钟无感迁移到新服务器

由于插件端只绑定子域名 `https://lector-api.dikkoo.top` 且全部状态在单个 SQLite 文件内：

1. 在旧机停止服务并打包拷贝 `services/telemetry` 目录（关键是 `.env` 与 `data/lector.db`）：
   ```bash
   docker compose down
   scp -r /opt/lector/services/telemetry root@<新服务器IP>:/opt/lector-telemetry
   ```
2. 在新机启动并配好 HTTPS 反代：
   ```bash
   cd /opt/lector-telemetry && docker compose up -d --build
   ```
3. 将域名 `lector-api.dikkoo.top` 的 DNS A 记录指向新服务器 IP。
4. 全部已安装插件的同学 **零感知、无需升级插件**，历史数据与审批记录完整保留。

## 本地运行测试

```bash
node --no-warnings=ExperimentalWarning --test services/telemetry/test/server.test.mjs
```
