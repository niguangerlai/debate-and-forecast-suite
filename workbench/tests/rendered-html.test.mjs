import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import test from "node:test";

const templateRoot = new URL("../", import.meta.url);

async function workerFetch(path = "/", init = {}) {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);

  return worker.fetch(
    new Request(`http://localhost${path}`, init),
    {
      ASSETS: {
        fetch: async () => new Response("Not found", { status: 404 }),
      },
    },
    {
      waitUntil() {},
      passThroughOnException() {},
    },
  );
}

test("server-renders the debate workbench", async () => {
  const response = await workerFetch("/", {
    headers: { accept: "text/html" },
  });
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);

  const html = await response.text();
  assert.match(html, /<title>Debate &amp; Forecast Workbench<\/title>/i);
  assert.match(html, /让分歧留下证据/);
  assert.match(html, /动态选角/);
  assert.match(html, /开始规则推演/);
  assert.match(html, /AI 深度推演/);
  assert.match(html, /ChatGPT Plus 入口/);
  assert.match(html, /议会圆桌/);
  assert.match(html, /第 (?:<!-- -->)?1(?:<!-- -->)? 席发言/);
  assert.match(html, /观察镜头/);
  assert.match(html, /验证信号/);
  assert.match(html, /个人偏好只有在通胀/);
  assert.match(html, /农场经营者/);
  assert.match(html, /美债与跨资产交易员/);
  assert.match(html, /16 个候选角色/);
  assert.match(html, /farmer\.jpg/);
  assert.match(html, /入席原因/);
  assert.match(html, /会议秘书长/);
  assert.match(html, /下一位发言/);
  assert.match(html, /预测复盘/);
  assert.match(html, /条件推演/);
  assert.match(html, /规则推演 · 非实时/);
  assert.doesNotMatch(html, /codex-preview|react-loading-skeleton/i);
});

test("AI mode fails closed when no server API key is configured", async () => {
  const previousKey = process.env.OPENAI_API_KEY;
  delete process.env.OPENAI_API_KEY;
  try {
    const response = await workerFetch("/api/debate", {
      method: "POST",
      headers: {
        accept: "application/json",
        "content-type": "application/json",
      },
      body: JSON.stringify({ topic: "测试 AI 基建行情位置" }),
    });
    assert.equal(response.status, 503);
    const body = await response.json();
    assert.equal(body.code, "AI_NOT_CONFIGURED");
    assert.match(body.message, /ChatGPT Plus 入口/);
  } finally {
    if (previousKey === undefined) delete process.env.OPENAI_API_KEY;
    else process.env.OPENAI_API_KEY = previousKey;
  }
});

test("exposes a stateless Streamable HTTP MCP server", async () => {
  const response = await workerFetch("/api/mcp", {
    method: "POST",
    headers: {
      accept: "application/json, text/event-stream",
      "content-type": "application/json",
    },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "initialize",
      params: {
        protocolVersion: "2025-06-18",
        capabilities: {},
        clientInfo: { name: "workbench-test", version: "1.0.0" },
      },
    }),
  });

  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /application\/json/);
  const payload = await response.json();
  assert.equal(payload.result.serverInfo.name, "debate-and-forecast");
  assert.equal(payload.result.serverInfo.version, "1.0.0");

  const toolsResponse = await workerFetch("/api/mcp", {
    method: "POST",
    headers: {
      accept: "application/json, text/event-stream",
      "content-type": "application/json",
    },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 2,
      method: "tools/list",
      params: {},
    }),
  });
  assert.equal(toolsResponse.status, 200);
  const toolsPayload = await toolsResponse.json();
  assert.deepEqual(
    toolsPayload.result.tools.map((tool) => tool.name),
    ["prepare_debate", "render_debate_report"],
  );

  const callResponse = await workerFetch("/api/mcp", {
    method: "POST",
    headers: {
      accept: "application/json, text/event-stream",
      "content-type": "application/json",
    },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 3,
      method: "tools/call",
      params: {
        name: "prepare_debate",
        arguments: { topic: "沃什任命如何影响 FOMC 与农场融资？" },
      },
    }),
  });
  assert.equal(callResponse.status, 200);
  const callPayload = await callResponse.json();
  assert.equal(callPayload.result.isError, undefined);
  assert.match(callPayload.result.content[0].text, /选择/);
  assert.ok(
    callPayload.result.structuredContent.roles.some(
      (role) => role.id === "farmer",
    ),
  );
});

test("server-renders ChatGPT connection instructions", async () => {
  const response = await workerFetch("/chatgpt", {
    headers: { accept: "text/html" },
  });
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /把同一张圆桌，召集进 ChatGPT/);
  assert.match(html, /prepare_debate/);
  assert.match(html, /render_debate_report/);
  assert.match(
    html,
    /debate-council-mcp\.meishanlu33\.chatgpt\.site\/api\/mcp/,
  );
});

test("removes the disposable starter preview", async () => {
  const [page, layout, packageJson] = await Promise.all([
    readFile(new URL("../app/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/layout.tsx", import.meta.url), "utf8"),
    readFile(new URL("../package.json", import.meta.url), "utf8"),
  ]);

  assert.match(page, /<DebateWorkbench \/>/);
  const workbench = await readFile(
    new URL("../app/DebateWorkbench.tsx", import.meta.url),
    "utf8",
  );
  assert.match(workbench, /onSubmit=\{startDebate\}/);
  assert.match(workbench, /selectPanel\(nextTopic\)/);
  assert.match(workbench, /buildTurns\(topic, roles, panel\.profile\)/);
  assert.match(workbench, /fetch\("\/api\/debate"/);
  assert.match(layout, /Debate & Forecast Workbench/);
  assert.doesNotMatch(packageJson, /react-loading-skeleton/);
  await assert.rejects(access(new URL("../app/_sites-preview", templateRoot)));
});
