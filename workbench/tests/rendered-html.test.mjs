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
  assert.match(html, /从证据到条件纪要/);
  assert.match(html, /没有证据的共识/);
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
  const scoringLab = await readFile(
    new URL("../app/ForecastScoringLab.tsx", import.meta.url),
    "utf8",
  );
  assert.match(workbench, /onSubmit=\{startDebate\}/);
  assert.match(workbench, /selectPanel\(nextTopic\)/);
  assert.match(workbench, /buildTurns\(topic, roles, panel\.profile\)/);
  assert.match(workbench, /fetch\("\/api\/debate"/);
  assert.match(workbench, /<CouncilDiagnostics/);
  assert.match(workbench, /<ForecastScoringLab/);
  assert.match(scoringLab, /先冻结概率，再登记结果/);
  assert.match(workbench, /向下一轮注入一个变量/);
  assert.match(workbench, /反事实变量：/);
  assert.match(layout, /Debate & Forecast Workbench/);
  assert.doesNotMatch(packageJson, /react-loading-skeleton/);
  await assert.rejects(access(new URL("../app/_sites-preview", templateRoot)));
});

test("keeps the FOMC market snapshot timestamped, sourced, and outside scenario logic", async () => {
  const [workbench, snapshotUi, snapshotContract, collector, route, engine] =
    await Promise.all([
      readFile(new URL("../app/DebateWorkbench.tsx", import.meta.url), "utf8"),
      readFile(new URL("../app/MarketSnapshot.tsx", import.meta.url), "utf8"),
      readFile(
        new URL("../lib/market-snapshot-contract.ts", import.meta.url),
        "utf8",
      ),
      readFile(new URL("../lib/market-snapshot.ts", import.meta.url), "utf8"),
      readFile(
        new URL("../app/api/market-snapshot/route.ts", import.meta.url),
        "utf8",
      ),
      readFile(new URL("../lib/debate-engine.ts", import.meta.url), "utf8"),
    ]);

  assert.match(snapshotContract, /沃什\|warsh\|fomc/i);
  assert.match(snapshotContract, /仅作为同时点风险偏好代理/);
  assert.match(snapshotContract, /不得用于推断 FOMC/);
  assert.match(collector, /include_24hr_change=true/);
  assert.match(collector, /include_24hr_vol=true/);
  assert.match(collector, /include_last_updated_at=true/);
  assert.match(collector, /CoinGecko Simple Price/);
  assert.match(collector, /Binance Spot 24hr Ticker/);
  assert.match(collector, /status: "degraded"/);
  assert.match(collector, /status: "unavailable"/);
  assert.match(collector, /quoteCurrency: "USDT"/);
  assert.match(route, /"Cache-Control": "no-store"/);

  assert.match(snapshotUi, /采集时间/);
  assert.match(snapshotUi, /源更新时间/);
  assert.match(snapshotUi, /不以估算值替代/);
  assert.match(workbench, /## 市场定价快照（仅作风险偏好代理）/);
  assert.match(workbench, /数据来源与降级记录/);
  assert.equal((workbench.match(/<ScenarioMarketSnapshot/g) ?? []).length, 3);
  assert.match(workbench, /未参与本情景的概率、触发器或失效条件计算/);

  assert.doesNotMatch(engine, /marketSnapshot|MarketSnapshot/);
  assert.doesNotMatch(workbench, /setBaseWeight\([^\n]*marketSnapshot/);
  assert.doesNotMatch(workbench, /setUpsideWeight\([^\n]*marketSnapshot/);
});

test("market snapshot route prefers CoinGecko and fails closed through Binance fallback", async () => {
  const previousFetch = globalThis.fetch;
  try {
    globalThis.fetch = async (input) => {
      assert.match(String(input), /api\.coingecko\.com/);
      return Response.json({
        bitcoin: {
          usd_24h_change: 1.25,
          usd_24h_vol: 12_300_000_000,
          last_updated_at: 1_786_320_000,
        },
        ethereum: {
          usd_24h_change: -0.75,
          usd_24h_vol: 4_500_000_000,
          last_updated_at: 1_786_320_000,
        },
      });
    };
    const primaryResponse = await workerFetch("/api/market-snapshot");
    const primary = await primaryResponse.json();
    assert.equal(primaryResponse.status, 200);
    assert.equal(primaryResponse.headers.get("cache-control"), "no-store");
    assert.equal(primary.status, "ok");
    assert.deepEqual(
      primary.assets.map((asset) => asset.symbol),
      ["BTC", "ETH"],
    );
    assert.equal(primary.assets[0].quoteCurrency, "USD");
    assert.equal(primary.assets[0].sourceName, "CoinGecko Simple Price");
    assert.equal(primary.failures.length, 0);

    globalThis.fetch = async (input) => {
      if (String(input).includes("api.coingecko.com")) {
        return new Response("rate limited", { status: 429 });
      }
      assert.match(String(input), /api\.binance\.com/);
      return Response.json([
        {
          symbol: "BTCUSDT",
          priceChangePercent: "0.50",
          quoteVolume: "500000000",
          closeTime: 1_786_320_000_000,
        },
        {
          symbol: "ETHUSDT",
          priceChangePercent: "-0.25",
          quoteVolume: "200000000",
          closeTime: 1_786_320_000_000,
        },
      ]);
    };
    const fallbackResponse = await workerFetch("/api/market-snapshot");
    const fallback = await fallbackResponse.json();
    assert.equal(fallback.status, "degraded");
    assert.equal(fallback.assets[0].quoteCurrency, "USDT");
    assert.equal(fallback.assets[0].sourceName, "Binance Spot 24hr Ticker");
    assert.deepEqual(fallback.failures, [
      { sourceName: "CoinGecko Simple Price", message: "HTTP 429" },
    ]);

    globalThis.fetch = async () => new Response("unavailable", { status: 503 });
    const failedResponse = await workerFetch("/api/market-snapshot");
    const failed = await failedResponse.json();
    assert.equal(failed.status, "unavailable");
    assert.equal(failed.failures.length, 2);
    assert.ok(failed.assets.every((asset) => asset.change24hPct === null));
    assert.ok(failed.assets.every((asset) => asset.volume24h === null));
  } finally {
    globalThis.fetch = previousFetch;
  }
});
