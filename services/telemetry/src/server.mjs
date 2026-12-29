import http from "node:http";
import crypto from "node:crypto";
import { openTelemetryDb } from "./db.mjs";
import {
  signReviewToken,
  verifyReviewToken,
  sendFeishuFeedbackCard,
  sendFeishuApprovedReceipt,
  createGitHubIssueFromFeedback,
} from "./integrations.mjs";
import {
  renderReviewPage,
  renderAdminLoginPage,
  renderAdminDashboard,
} from "./views.mjs";

const MAX_BODY_BYTES = 32 * 1024;

function readRawBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(Object.assign(new Error("Payload too large"), { statusCode: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

function parseCookies(req) {
  const out = {};
  const header = req.headers.cookie || "";
  for (const part of header.split(";")) {
    const idx = part.indexOf("=");
    if (idx > 0) {
      out[part.slice(0, idx).trim()] = decodeURIComponent(part.slice(idx + 1).trim());
    }
  }
  return out;
}

function safeEqual(a, b) {
  const ba = Buffer.from(String(a || ""));
  const bb = Buffer.from(String(b || ""));
  if (ba.length === 0 || ba.length !== bb.length) return false;
  return crypto.timingSafeEqual(ba, bb);
}

function sendJson(res, status, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Cache-Control": "no-store",
  });
  res.end(body);
}

function sendHtml(res, status, html, extraHeaders = {}) {
  res.writeHead(status, {
    "Content-Type": "text/html; charset=utf-8",
    "Cache-Control": "no-store",
    ...extraHeaders,
  });
  res.end(html);
}

function createRateLimiter() {
  const buckets = new Map();
  return function allow(key, maxPerMin) {
    const now = Date.now();
    const winStart = now - 60_000;
    const list = (buckets.get(key) || []).filter((t) => t > winStart);
    if (list.length >= maxPerMin) {
      buckets.set(key, list);
      return false;
    }
    list.push(now);
    buckets.set(key, list);
    if (buckets.size > 5000) {
      for (const [k, v] of buckets.entries()) {
        if (v.length === 0 || v[v.length - 1] < winStart) buckets.delete(k);
      }
    }
    return true;
  };
}

export function createTelemetryApp(userConfig = {}) {
  const config = {
    dbPath: userConfig.dbPath || process.env.DB_PATH || "./data/lector.db",
    publicBaseUrl: userConfig.publicBaseUrl || process.env.PUBLIC_BASE_URL || "https://lector-api.dikkoo.top",
    adminToken: userConfig.adminToken ?? process.env.ADMIN_TOKEN ?? "",
    reviewSecret:
      userConfig.reviewSecret ||
      process.env.REVIEW_SECRET ||
      process.env.ADMIN_TOKEN ||
      "lector-dev-review-secret",
    feishuWebhookUrl: userConfig.feishuWebhookUrl ?? process.env.FEISHU_WEBHOOK_URL ?? "",
    feishuWebhookSecret: userConfig.feishuWebhookSecret ?? process.env.FEISHU_WEBHOOK_SECRET ?? "",
    githubToken: userConfig.githubToken ?? process.env.GITHUB_TOKEN ?? "",
    githubRepo: userConfig.githubRepo || process.env.GITHUB_REPO || "DikkooXie/lector",
    fetchImpl: userConfig.fetchImpl || globalThis.fetch,
  };

  const store = openTelemetryDb(config.dbPath);
  const allowRate = createRateLimiter();

  function isAdminAuthorized(req) {
    if (!config.adminToken) return false;
    const auth = req.headers.authorization || "";
    if (auth.startsWith("Bearer ") && safeEqual(auth.slice(7).trim(), config.adminToken)) {
      return true;
    }
    const cookies = parseCookies(req);
    return safeEqual(cookies.lector_admin || "", config.adminToken);
  }

  function clientIp(req) {
    const fwd = req.headers["x-forwarded-for"];
    if (typeof fwd === "string" && fwd.trim()) return fwd.split(",")[0].trim();
    return req.socket?.remoteAddress || "unknown";
  }

  const server = http.createServer(async (req, res) => {
    try {
      if (req.method === "OPTIONS") {
        res.writeHead(204, {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type, Authorization",
        });
        res.end();
        return;
      }

      const url = new URL(req.url || "/", "http://localhost");
      const pathname = url.pathname;

      if (req.method === "GET" && pathname === "/healthz") {
        sendJson(res, 200, { ok: true, service: "lector-telemetry" });
        return;
      }

      // 1. Telemetry ingestion (single or batch)
      if (req.method === "POST" && pathname === "/v1/events") {
        if (!allowRate(`ev:${clientIp(req)}`, 90)) {
          sendJson(res, 429, { ok: false, error: "rate_limited" });
          return;
        }
        const raw = await readRawBody(req);
        let parsed;
        try {
          parsed = JSON.parse(raw || "{}");
        } catch {
          sendJson(res, 400, { ok: false, error: "invalid_json" });
          return;
        }
        const base = {
          client_id: parsed.client_id,
          plugin_version: parsed.plugin_version,
          zotero_version: parsed.zotero_version,
          os_platform: parsed.os_platform,
          display_mode: parsed.display_mode,
          provider_type: parsed.provider_type,
        };
        const list = Array.isArray(parsed.events)
          ? parsed.events.slice(0, 50).map((e) => ({ ...base, ...e }))
          : [parsed];
        const accepted = store.insertEvents(list);
        sendJson(res, 200, { ok: true, accepted });
        return;
      }

      // 2. User quick feedback submission
      if (req.method === "POST" && pathname === "/v1/feedback") {
        if (!allowRate(`fb:${clientIp(req)}`, 15)) {
          sendJson(res, 429, { ok: false, error: "rate_limited" });
          return;
        }
        const raw = await readRawBody(req);
        let parsed;
        try {
          parsed = JSON.parse(raw || "{}");
        } catch {
          sendJson(res, 400, { ok: false, error: "invalid_json" });
          return;
        }
        const fb = store.createFeedback(parsed);
        let feishuNotified = false;
        try {
          const r = await sendFeishuFeedbackCard({
            feedback: fb,
            config,
            fetchImpl: config.fetchImpl,
          });
          feishuNotified = Boolean(r?.ok);
        } catch (err) {
          console.error("[lector-telemetry] Feishu push failed:", err?.message || err);
        }
        sendJson(res, 200, { ok: true, id: fb.id, feishu_notified: feishuNotified });
        return;
      }

      // 3. In-Feishu signed quick review & approve routes
      const reviewMatch = pathname.match(/^\/review\/([a-f0-9]+)(?:\/(approve|ignore))?$/i);
      if (reviewMatch) {
        const [, feedbackId, action] = reviewMatch;
        const sig = url.searchParams.get("sig") || "";
        if (!verifyReviewToken(feedbackId, sig, config.reviewSecret)) {
          sendHtml(res, 403, "<h3>无效或已过期的审批签名链接</h3>");
          return;
        }
        const fb = store.getFeedbackById(feedbackId);
        if (!fb) {
          sendHtml(res, 404, "<h3>未找到对应的反馈记录</h3>");
          return;
        }

        if (req.method === "GET" && !action) {
          sendHtml(res, 200, renderReviewPage({ feedback: fb, sig }));
          return;
        }

        if (req.method === "POST" && action === "approve") {
          if (fb.status === "approved" && fb.github_issue_url) {
            sendHtml(
              res,
              200,
              renderReviewPage({
                feedback: fb,
                sig,
                flash: { type: "ok", message: `该反馈已创建过 GitHub Issue #${fb.github_issue_number}，无需重复创建。` },
              })
            );
            return;
          }
          const raw = await readRawBody(req);
          const form = new URLSearchParams(raw);
          const title = form.get("title") || "";
          const labels = form.getAll("labels");
          const reviewerNote = form.get("reviewer_note") || "";
          try {
            const created = await createGitHubIssueFromFeedback({
              feedback: fb,
              title,
              labels,
              reviewerNote,
              config,
              fetchImpl: config.fetchImpl,
            });
            const updated = store.markFeedbackApproved(fb.id, {
              issueNumber: created.issueNumber,
              issueUrl: created.issueUrl,
              reviewerNote,
            });
            sendFeishuApprovedReceipt({
              feedback: updated,
              issueNumber: created.issueNumber,
              issueUrl: created.issueUrl,
              issueTitle: created.issueTitle,
              config,
              fetchImpl: config.fetchImpl,
            }).catch((e) => console.error("[lector-telemetry] receipt failed:", e?.message || e));

            sendHtml(
              res,
              200,
              renderReviewPage({
                feedback: updated,
                sig,
                flash: { type: "ok", message: `已创建 GitHub Issue #${created.issueNumber}` },
              })
            );
          } catch (err) {
            sendHtml(
              res,
              500,
              renderReviewPage({
                feedback: fb,
                sig,
                flash: { type: "error", message: `创建 GitHub Issue 失败：${err.message}` },
              })
            );
          }
          return;
        }

        if (req.method === "POST" && action === "ignore") {
          const updated = store.markFeedbackIgnored(fb.id);
          sendHtml(
            res,
            200,
            renderReviewPage({
              feedback: updated,
              sig,
              flash: { type: "ok", message: "已归档忽略此条反馈" },
            })
          );
          return;
        }
      }

      // 4. Admin login / logout / dashboard / JSON APIs
      if (req.method === "POST" && pathname === "/admin/login") {
        const raw = await readRawBody(req);
        const form = new URLSearchParams(raw);
        const token = form.get("token") || "";
        if (!config.adminToken || !safeEqual(token, config.adminToken)) {
          sendHtml(res, 401, renderAdminLoginPage("管理口令不正确或服务端未配置 ADMIN_TOKEN"));
          return;
        }
        res.writeHead(302, {
          Location: "/admin",
          "Set-Cookie": `lector_admin=${encodeURIComponent(token)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=2592000`,
        });
        res.end();
        return;
      }

      if (req.method === "POST" && pathname === "/admin/logout") {
        res.writeHead(302, {
          Location: "/admin",
          "Set-Cookie": "lector_admin=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0",
        });
        res.end();
        return;
      }

      if (req.method === "GET" && pathname === "/admin") {
        if (!isAdminAuthorized(req)) {
          sendHtml(res, 200, renderAdminLoginPage());
          return;
        }
        const rawTab = url.searchParams.get("tab") || "overview";
        const tab = ["overview", "feedback", "events"].includes(rawTab) ? rawTab : "overview";
        const daysParam = Number(url.searchParams.get("days")) || 7;
        const windowDays = [1, 7, 30].includes(daysParam) ? daysParam : 7;
        const statusFilter = url.searchParams.get("status") || "pending";
        const eventFilter = url.searchParams.get("event") || "all";

        const stats = store.getDashboardStats(windowDays);
        const feedbacks = tab === "feedback" ? store.listFeedback({ status: statusFilter, limit: 100 }) : [];
        const recentEvents = tab === "events" ? store.listRecentEvents({ eventName: eventFilter, limit: 50 }) : [];
        sendHtml(
          res,
          200,
          renderAdminDashboard({
            tab,
            windowDays,
            stats,
            feedbacks,
            recentEvents,
            statusFilter,
            eventFilter,
            signFn: (id) => signReviewToken(id, config.reviewSecret),
          })
        );
        return;
      }

      if (req.method === "GET" && pathname === "/api/admin/stats") {
        if (!isAdminAuthorized(req)) {
          sendJson(res, 401, { ok: false, error: "unauthorized" });
          return;
        }
        const days = Number(url.searchParams.get("days")) || 7;
        sendJson(res, 200, { ok: true, stats: store.getDashboardStats(days) });
        return;
      }

      if (req.method === "GET" && pathname === "/api/admin/events") {
        if (!isAdminAuthorized(req)) {
          sendJson(res, 401, { ok: false, error: "unauthorized" });
          return;
        }
        const eventName = url.searchParams.get("event") || "all";
        const limit = Number(url.searchParams.get("limit")) || 50;
        sendJson(res, 200, { ok: true, items: store.listRecentEvents({ eventName, limit }) });
        return;
      }

      if (req.method === "GET" && pathname === "/api/admin/feedback") {
        if (!isAdminAuthorized(req)) {
          sendJson(res, 401, { ok: false, error: "unauthorized" });
          return;
        }
        const status = url.searchParams.get("status") || "all";
        sendJson(res, 200, { ok: true, items: store.listFeedback({ status, limit: 100 }) });
        return;
      }

      sendJson(res, 404, { ok: false, error: "not_found" });
    } catch (err) {
      const code = err?.statusCode || 500;
      sendJson(res, code, { ok: false, error: err?.message || "internal_error" });
    }
  });

  return {
    server,
    store,
    config,
    close() {
      return new Promise((resolve) => {
        server.close(() => {
          store.close();
          resolve();
        });
      });
    },
  };
}
