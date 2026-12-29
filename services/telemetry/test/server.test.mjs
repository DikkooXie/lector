import test from "node:test";
import assert from "node:assert/strict";
import { createTelemetryApp } from "../src/server.mjs";
import { signReviewToken } from "../src/integrations.mjs";

async function startTestServer(overrides = {}) {
  const fetchCalls = [];
  const fakeFetch = async (url, opts) => {
    fetchCalls.push({ url, opts, body: opts?.body ? JSON.parse(opts.body) : null });
    if (String(url).includes("open.feishu.cn")) {
      return new Response(JSON.stringify({ code: 0, msg: "ok" }), { status: 200 });
    }
    if (String(url).includes("api.github.com/repos/")) {
      return new Response(
        JSON.stringify({ number: 42, html_url: "https://github.com/DikkooXie/lector/issues/42" }),
        { status: 201 }
      );
    }
    return new Response("not found", { status: 404 });
  };

  const app = createTelemetryApp({
    dbPath: ":memory:",
    publicBaseUrl: "https://lector-api.dikkoo.top",
    adminToken: "super-secret-admin",
    reviewSecret: "super-secret-review",
    feishuWebhookUrl: "https://open.feishu.cn/open-apis/bot/v2/hook/test-hook",
    feishuWebhookSecret: "feishu-sec",
    githubToken: "ghp_test_token",
    githubRepo: "DikkooXie/lector",
    fetchImpl: fakeFetch,
    ...overrides,
  });

  await new Promise((resolve) => app.server.listen(0, "127.0.0.1", resolve));
  const { port } = app.server.address();
  const baseUrl = `http://127.0.0.1:${port}`;
  return { app, baseUrl, fetchCalls };
}

test("GET /healthz returns ok", async () => {
  const { app, baseUrl } = await startTestServer();
  try {
    const res = await fetch(`${baseUrl}/healthz`);
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.ok, true);
  } finally {
    await app.close();
  }
});

test("POST /v1/events enforces strict privacy whitelist and aggregates stats", async () => {
  const { app, baseUrl } = await startTestServer();
  try {
    const res = await fetch(`${baseUrl}/v1/events`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        client_id: "client-aaa",
        plugin_version: "0.5.2",
        zotero_version: "7.0.11",
        os_platform: "macos",
        display_mode: "inline",
        provider_type: "deepseek",
        events: [
          {
            event_name: "session_start",
            props: { original_text: "SECRET PAPER SENTENCE", api_key: "sk-123456" },
          },
          {
            event_name: "feature_used",
            props: { feature: "ask", sentence: "MUST BE STRIPPED" },
          },
          {
            event_name: "error_occurred",
            props: { scene: "translate", error_type: "rate_limit" },
          },
          {
            event_name: "session_end",
            props: { duration_sec: 180, sentences_read: 25, cache_hits: 10, cache_misses: 15 },
          },
          {
            event_name: "unknown_evil_event",
            props: { feature: "evil" },
          },
        ],
      }),
    });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.accepted, 4);

    // Ensure zero forbidden fields leaked into SQLite
    const rows = app.store.db.prepare("SELECT props_json FROM events").all();
    for (const r of rows) {
      assert.ok(!r.props_json.includes("SECRET PAPER"));
      assert.ok(!r.props_json.includes("sk-123456"));
      assert.ok(!r.props_json.includes("MUST BE STRIPPED"));
    }

    // Admin stats require auth
    const unauth = await fetch(`${baseUrl}/api/admin/stats`);
    assert.equal(unauth.status, 401);

    const authRes = await fetch(`${baseUrl}/api/admin/stats?days=7`, {
      headers: { Authorization: "Bearer super-secret-admin" },
    });
    assert.equal(authRes.status, 200);
    const { stats } = await authRes.json();
    assert.equal(stats.dau, 1);
    assert.equal(stats.total_sentences_read, 25);
    assert.equal(stats.cache_hit_rate, 40);
    assert.equal(stats.features[0].key, "ask");
    assert.equal(stats.features[0].label, "侧栏问答");
    assert.equal(stats.features.length, 6);
    assert.equal(stats.errors[0].label, "逐句翻译 · 触发限流");
    assert.equal(stats.trend.length, 7);

    // Recent events JSON endpoint + all 3 admin HTML tabs render cleanly
    const evRes = await fetch(`${baseUrl}/api/admin/events`, {
      headers: { Authorization: "Bearer super-secret-admin" },
    });
    assert.equal(evRes.status, 200);
    const evData = await evRes.json();
    assert.equal(evData.items.length, 4);

    for (const q of ["tab=overview&days=7", "tab=feedback&status=all", "tab=events&days=1"]) {
      const htmlRes = await fetch(`${baseUrl}/admin?${q}`, {
        headers: { Cookie: "lector_admin=super-secret-admin" },
      });
      assert.equal(htmlRes.status, 200);
      const html = await htmlRes.text();
      assert.ok(html.includes("Lector 数据看板"));
      if (q.includes("tab=events")) {
        assert.ok(html.includes("全部 6 项埋点清单"));
        assert.ok(html.includes("session_start"));
      }
    }
  } finally {
    await app.close();
  }
});

test("POST /v1/feedback pushes Feishu card and supports signed review -> GitHub Issue approval without duplicates", async () => {
  const { app, baseUrl, fetchCalls } = await startTestServer();
  try {
    const fbRes = await fetch(`${baseUrl}/v1/feedback`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        client_id: "client-bbb",
        category: "formula",
        source: "sentence_toolbar",
        note: "行内公式渲染多出一个反斜杠",
        include_context: true,
        original_text: "Let $x \\in \\mathbb{R}^d$ denote the input.",
        translation_text: "令 x ∈ \\mathbb{R}^d 表示输入。",
        plugin_version: "0.5.2",
        zotero_version: "7.0.11",
        os_platform: "macos",
        model_id: "deepseek-chat",
        provider_type: "deepseek",
        display_mode: "inline",
      }),
    });
    assert.equal(fbRes.status, 200);
    const fbData = await fbRes.json();
    assert.equal(fbData.ok, true);
    assert.equal(fbData.feishu_notified, true);
    assert.equal(fetchCalls.length, 1);
    assert.ok(fetchCalls[0].url.includes("open.feishu.cn"));
    assert.ok(fetchCalls[0].body.sign, "Feishu signature should be attached when secret is set");

    const id = fbData.id;
    const validSig = signReviewToken(id, "super-secret-review");

    // Tampered signature must be rejected
    const badRes = await fetch(`${baseUrl}/review/${id}?sig=deadbeef`);
    assert.equal(badRes.status, 403);

    // Valid signature loads review page
    const viewRes = await fetch(`${baseUrl}/review/${id}?sig=${validSig}`);
    assert.equal(viewRes.status, 200);
    const html = await viewRes.text();
    assert.ok(html.includes("公式排版"));
    assert.ok(html.includes("批准并创建 GitHub Issue"));

    // Approve creates GitHub Issue once
    const form = new URLSearchParams();
    form.set("title", "fix(reader): 修复行内公式多出反斜杠");
    form.append("labels", "user-feedback");
    form.append("labels", "bug");
    form.append("labels", "area: reader");
    form.set("reviewer_note", "高优修复");

    const approveRes = await fetch(`${baseUrl}/review/${id}/approve?sig=${validSig}`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: form.toString(),
    });
    assert.equal(approveRes.status, 200);
    const approveHtml = await approveRes.text();
    assert.ok(approveHtml.includes("#42"));

    const ghCalls = fetchCalls.filter((c) => c.url.includes("api.github.com"));
    assert.equal(ghCalls.length, 1);
    assert.deepEqual(ghCalls[0].body.labels, ["user-feedback", "bug", "area: reader"]);
    assert.ok(ghCalls[0].body.body.includes("Let $x \\in \\mathbb{R}^d$"));

    // Second approve click must NOT create a duplicate GitHub Issue
    const dupRes = await fetch(`${baseUrl}/review/${id}/approve?sig=${validSig}`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: form.toString(),
    });
    assert.equal(dupRes.status, 200);
    assert.equal(fetchCalls.filter((c) => c.url.includes("api.github.com")).length, 1);
  } finally {
    await app.close();
  }
});

test("Feedback with include_context=false never stores original or translated text", async () => {
  const { app, baseUrl } = await startTestServer({ feishuWebhookUrl: "" });
  try {
    const res = await fetch(`${baseUrl}/v1/feedback`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        client_id: "client-ccc",
        category: "translation",
        source: "sentence_toolbar",
        note: "语序有点生硬",
        include_context: false,
        original_text: "SHOULD NOT BE SAVED",
        translation_text: "不应该被保存",
      }),
    });
    const { id } = await res.json();
    const row = app.store.getFeedbackById(id);
    assert.equal(row.original_text, null);
    assert.equal(row.translation_text, null);

    // Ignore flow works cleanly
    const sig = signReviewToken(id, "super-secret-review");
    const ignRes = await fetch(`${baseUrl}/review/${id}/ignore?sig=${sig}`, { method: "POST" });
    assert.equal(ignRes.status, 200);
    assert.equal(app.store.getFeedbackById(id).status, "ignored");
  } finally {
    await app.close();
  }
});
