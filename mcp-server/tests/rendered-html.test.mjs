import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import test from "node:test";

const templateRoot = new URL("../", import.meta.url);

async function workerFetch(path = "/", init = {}) {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}-${Math.random()}`);
  const { default: worker } = await import(workerUrl.href);
  return worker.fetch(
    new Request(`http://localhost${path}`, init),
    { ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) } },
    { waitUntil() {}, passThroughOnException() {} },
  );
}

function rpc(method, params, id = 1) {
  return workerFetch("/api/mcp", {
    method: "POST",
    headers: {
      accept: "application/json, text/event-stream",
      "content-type": "application/json",
    },
    body: JSON.stringify({ jsonrpc: "2.0", id, method, params }),
  });
}

test("server-renders the public read-only service boundary", async () => {
  const response = await workerFetch("/", { headers: { accept: "text/html" } });
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);
  const html = await response.text();
  assert.match(html, /<title>Debate Council MCP/);
  assert.match(html, /让分歧成为/);
  assert.match(html, /debate-council-mcp\.meishanlu33\.chatgpt\.site\/api\/mcp/);
  assert.match(html, /prepare_debate/);
  assert.match(html, /render_debate_report/);
  assert.match(html, /不保存议题/);
  assert.match(html, /不持有 OpenAI API 密钥/);
  assert.doesNotMatch(html, /codex-preview|react-loading-skeleton/i);
});

test("initializes a stateless Streamable HTTP MCP server with CORS", async () => {
  const response = await rpc("initialize", {
    protocolVersion: "2025-06-18",
    capabilities: {},
    clientInfo: { name: "public-mcp-test", version: "1.0.0" },
  });
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("access-control-allow-origin"), "*");
  assert.equal(response.headers.get("cache-control"), "no-store");
  const payload = await response.json();
  assert.equal(payload.result.serverInfo.name, "debate-and-forecast");
  assert.equal(payload.result.serverInfo.version, "1.0.0");
  const preflight = await workerFetch("/api/mcp", { method: "OPTIONS" });
  assert.equal(preflight.status, 204);
  assert.equal(preflight.headers.get("access-control-allow-origin"), "*");
});

test("exposes exactly two read-only, non-destructive tools", async () => {
  const response = await rpc("tools/list", {}, 2);
  assert.equal(response.status, 200);
  const payload = await response.json();
  assert.deepEqual(payload.result.tools.map((tool) => tool.name), [
    "prepare_debate",
    "render_debate_report",
  ]);
  for (const tool of payload.result.tools) {
    assert.equal(tool.annotations.readOnlyHint, true);
    assert.equal(tool.annotations.destructiveHint, false);
    assert.equal(tool.annotations.openWorldHint, false);
  }
});

test("dynamically selects cross-stakeholder roles for the actual topic", async () => {
  const response = await rpc("tools/call", {
    name: "prepare_debate",
    arguments: {
      topic: "沃什任命后 FOMC 决议如何影响美股、美债、CTA 与农场经营贷？",
      previousForecasts: [
        { id: "p1", claim: "短端利率先动", window: "下一次会议前" },
      ],
    },
  }, 3);
  assert.equal(response.status, 200);
  const payload = await response.json();
  const roles = payload.result.structuredContent.roles.map((role) => role.id);
  assert.ok(roles.includes("macro"));
  assert.ok(roles.includes("rates_trader"));
  assert.ok(roles.includes("political"));
  assert.ok(roles.includes("quant"));
  assert.ok(roles.includes("farmer"));
  assert.ok(roles.includes("skeptic"));
  assert.ok(roles.includes("integrator"));
  assert.equal(payload.result.structuredContent.previousForecasts.length, 1);
  assert.ok(payload.result.structuredContent.debateSkeleton.length >= roles.length + 7);
});

test("publishes the report template and binds it to the render tool", async () => {
  const resources = await rpc("resources/list", {}, 4);
  const resourcesPayload = await resources.json();
  assert.equal(resourcesPayload.result.resources[0].uri, "ui://debate-council/report-v1.html");
  const read = await rpc("resources/read", { uri: "ui://debate-council/report-v1.html" }, 5);
  const readPayload = await read.json();
  assert.match(readPayload.result.contents[0].mimeType, /text\/html;profile=mcp-app/);
  assert.match(readPayload.result.contents[0].text, /Secretary Record/);
  assert.match(readPayload.result.contents[0].text, /ui\/notifications\/tool-result/);
  const tools = await rpc("tools/list", {}, 6);
  const toolsPayload = await tools.json();
  const render = toolsPayload.result.tools.find((tool) => tool.name === "render_debate_report");
  assert.equal(render._meta["openai/outputTemplate"], "ui://debate-council/report-v1.html");
});

test("removes the disposable starter preview", async () => {
  const packageJson = await readFile(new URL("../package.json", import.meta.url), "utf8");
  assert.doesNotMatch(packageJson, /react-loading-skeleton|drizzle-orm|drizzle-kit/);
  await assert.rejects(access(new URL("../app/_sites-preview/SkeletonPreview.tsx", templateRoot)));
});
