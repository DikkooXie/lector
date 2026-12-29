import crypto from "node:crypto";
import { CATEGORY_META } from "./db.mjs";

export function signReviewToken(feedbackId, secret) {
  return crypto
    .createHmac("sha256", String(secret || "lector-dev-secret"))
    .update(`review:${feedbackId}`)
    .digest("hex")
    .slice(0, 32);
}

export function verifyReviewToken(feedbackId, token, secret) {
  if (!feedbackId || !token) return false;
  const expected = signReviewToken(feedbackId, secret);
  const a = Buffer.from(String(token));
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function buildDefaultIssueTitle(feedback) {
  const meta = CATEGORY_META[feedback.category] || CATEGORY_META.other;
  const prefix = feedback.category === "suggestion" ? "feat" : "fix";
  const scope =
    feedback.category === "translation" ||
    feedback.category === "formula" ||
    feedback.category === "segmentation"
      ? "reader"
      : "feedback";
  const snippet = (feedback.note || "").replace(/\s+/g, " ").trim().slice(0, 42);
  if (snippet) {
    return `${prefix}(${scope}): [${meta.label}] ${snippet}`;
  }
  return `${prefix}(${scope}): 用户反馈「${meta.label}」（#${feedback.id.slice(0, 6)}）`;
}

export function buildIssueBody(feedback, reviewerNote = "") {
  const meta = CATEGORY_META[feedback.category] || CATEGORY_META.other;
  const lines = [
    `> 来源：Lector 插件用户快捷反馈（ID: \`${feedback.id}\`）`,
    "",
    "## 背景与用户反馈",
    "",
    `- **反馈类别**：${meta.label}`,
    `- **提交入口**：${feedback.source === "sentence_toolbar" ? "译文悬浮工具栏" : "侧边栏「关于 → 问题与建议」"}`,
    `- **补充说明**：${feedback.note ? feedback.note : "（用户未填写额外文字）"}`,
  ];

  if (reviewerNote && reviewerNote.trim()) {
    lines.push("", `- **审批备注**：${reviewerNote.trim()}`);
  }

  if (feedback.include_context && (feedback.original_text || feedback.translation_text)) {
    lines.push("", "## 附带句段上下文（用户主动勾选附带）");
    if (feedback.original_text) {
      lines.push("", "**原文**：", "", `> ${feedback.original_text.replace(/\n/g, "\n> ")}`);
    }
    if (feedback.translation_text) {
      lines.push("", "**译文**：", "", `> ${feedback.translation_text.replace(/\n/g, "\n> ")}`);
    }
  }

  lines.push(
    "",
    "## 环境元数据",
    "",
    `- Lector 版本：\`${feedback.plugin_version || "unknown"}\``,
    `- Zotero 版本：\`${feedback.zotero_version || "unknown"}\``,
    `- 操作系统：\`${feedback.os_platform || "unknown"}\``,
    `- 展示模式：\`${feedback.display_mode || "unknown"}\``,
    `- 模型 / 供应商：\`${feedback.model_id || "unknown"}\`（\`${feedback.provider_type || "unknown"}\`）`,
    "",
    "## 验收标准",
    "",
    "- [ ] 定位问题根因并完成修复或改进",
    "- [ ] `npm run check` 与本机 Zotero 实测通过"
  );

  return lines.join("\n");
}

function buildFeishuSignature(timestampSec, secret) {
  const stringToSign = `${timestampSec}\n${secret}`;
  return crypto.createHmac("sha256", stringToSign).update("").digest("base64");
}

export async function sendFeishuFeedbackCard({
  feedback,
  config,
  fetchImpl = globalThis.fetch,
}) {
  if (!config.feishuWebhookUrl) {
    return { skipped: true, reason: "FEISHU_WEBHOOK_URL not configured" };
  }

  const meta = CATEGORY_META[feedback.category] || CATEGORY_META.other;
  const sig = signReviewToken(feedback.id, config.reviewSecret);
  const baseUrl = String(config.publicBaseUrl || "").replace(/\/+$/, "");
  const reviewUrl = `${baseUrl}/review/${encodeURIComponent(feedback.id)}?sig=${encodeURIComponent(sig)}`;
  const adminUrl = `${baseUrl}/admin`;

  const elements = [
    {
      tag: "markdown",
      content: [
        `**反馈类型**：${meta.label}（${feedback.source === "sentence_toolbar" ? "句级工具栏" : "关于页"}）`,
        `**用户说明**：${feedback.note || "（未填文字说明）"}`,
        `**环境信息**：Lector \`${feedback.plugin_version || "-"}\` · Zotero \`${feedback.zotero_version || "-"}\` · \`${feedback.os_platform || "-"}\``,
        `**模型 / 模式**：\`${feedback.model_id || "-"}\`（${feedback.provider_type || "-"}） · \`${feedback.display_mode || "-"}\``,
      ].join("\n"),
    },
  ];

  if (feedback.include_context && (feedback.original_text || feedback.translation_text)) {
    const snippetParts = [];
    if (feedback.original_text) {
      snippetParts.push(`**原文**：${feedback.original_text.slice(0, 260)}${feedback.original_text.length > 260 ? "…" : ""}`);
    }
    if (feedback.translation_text) {
      snippetParts.push(`**译文**：${feedback.translation_text.slice(0, 260)}${feedback.translation_text.length > 260 ? "…" : ""}`);
    }
    elements.push({ tag: "hr" });
    elements.push({ tag: "markdown", content: snippetParts.join("\n") });
  }

  elements.push({ tag: "hr" });
  elements.push({
    tag: "action",
    actions: [
      {
        tag: "button",
        text: { tag: "plain_text", content: "查看并审批 / 建 Issue" },
        type: "primary",
        url: reviewUrl,
      },
      {
        tag: "button",
        text: { tag: "plain_text", content: "打开后台看板" },
        type: "default",
        url: adminUrl,
      },
    ],
  });

  const body = {
    msg_type: "interactive",
    card: {
      config: { wide_screen_mode: true },
      header: {
        template: meta.color === "grey" ? "wathet" : meta.color,
        title: {
          tag: "plain_text",
          content: `Lector 新反馈 · ${meta.label}`,
        },
      },
      elements,
    },
  };

  if (config.feishuWebhookSecret) {
    const ts = String(Math.floor(Date.now() / 1000));
    body.timestamp = ts;
    body.sign = buildFeishuSignature(ts, config.feishuWebhookSecret);
  }

  const res = await fetchImpl(config.feishuWebhookUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const text = await res.text();
  if (!res.ok) {
    throw new Error(`Feishu webhook HTTP ${res.status}: ${text.slice(0, 200)}`);
  }
  return { ok: true, response: text };
}

export async function sendFeishuApprovedReceipt({
  feedback,
  issueNumber,
  issueUrl,
  issueTitle,
  config,
  fetchImpl = globalThis.fetch,
}) {
  if (!config.feishuWebhookUrl) return { skipped: true };
  const body = {
    msg_type: "interactive",
    card: {
      config: { wide_screen_mode: true },
      header: {
        template: "green",
        title: { tag: "plain_text", content: `已审批建单 · GitHub Issue #${issueNumber}` },
      },
      elements: [
        {
          tag: "markdown",
          content: `反馈 \`${feedback.id.slice(0, 8)}\` 已批准并创建工单：**${issueTitle}**`,
        },
        {
          tag: "action",
          actions: [
            {
              tag: "button",
              text: { tag: "plain_text", content: `打开 Issue #${issueNumber}` },
              type: "primary",
              url: issueUrl,
            },
          ],
        },
      ],
    },
  };
  if (config.feishuWebhookSecret) {
    const ts = String(Math.floor(Date.now() / 1000));
    body.timestamp = ts;
    body.sign = buildFeishuSignature(ts, config.feishuWebhookSecret);
  }
  await fetchImpl(config.feishuWebhookUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return { ok: true };
}

export async function createGitHubIssueFromFeedback({
  feedback,
  title,
  labels,
  reviewerNote = "",
  config,
  fetchImpl = globalThis.fetch,
}) {
  if (!config.githubToken || !config.githubRepo) {
    throw new Error("GITHUB_TOKEN 或 GITHUB_REPO 未配置，无法自动创建 GitHub Issue");
  }
  const meta = CATEGORY_META[feedback.category] || CATEGORY_META.other;
  const finalTitle = String(title || "").trim() || buildDefaultIssueTitle(feedback);
  const finalLabels =
    Array.isArray(labels) && labels.length > 0
      ? Array.from(new Set(labels.map((s) => String(s).trim()).filter(Boolean)))
      : meta.defaultLabels;
  const bodyText = buildIssueBody(feedback, reviewerNote);

  const res = await fetchImpl(`https://api.github.com/repos/${config.githubRepo}/issues`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.githubToken}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "Content-Type": "application/json",
      "User-Agent": "lector-telemetry-server",
    },
    body: JSON.stringify({
      title: finalTitle,
      body: bodyText,
      labels: finalLabels,
    }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(`GitHub API HTTP ${res.status}: ${data.message || "unknown error"}`);
  }

  return {
    issueNumber: data.number,
    issueUrl: data.html_url,
    issueTitle: finalTitle,
  };
}
