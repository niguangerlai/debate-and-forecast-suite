# Debate & Forecast Workbench

一个可操作的多角色辩论、预测审计与条件推演工作台。它不是把同一个观点换成几个专家头衔，而是根据议题动态选择具有不同信息、激励、约束和证伪方式的角色，让他们公开质询、让步并由会议秘书长形成可复核纪要。

> English version: [English](#english)

## 双入口

### 入口一：独立网页

- **规则推演**：本地规则引擎完成议题识别、动态选角、交叉质询骨架、预测复盘和三情景；不调用模型，没有 API 成本。
- **AI 深度推演**：服务端调用 OpenAI Responses API，使用网页检索和结构化输出，生成更完整的角色发言、证据引用、旧预测审计与情景路径。
- **市场定价快照**：沃什/FOMC 类议题会单独采集 BTC、ETH 的 24 小时涨跌与成交额，保留采集时间、源更新时间和实际来源；它只作为风险偏好代理。
- API 密钥只在服务端读取，不会进入浏览器、下载报告或 Git 仓库。
- ChatGPT Plus 与 OpenAI Platform API 是不同产品；网页深度模式使用 API 单独计费。

### 入口二：ChatGPT / Plus

ChatGPT 入口使用一个与私有工作台分离的公开、只读、无密钥 Streamable HTTP MCP 端点：

```text
https://debate-council-mcp.meishanlu33.chatgpt.site/api/mcp
```

把它连接到 ChatGPT 后：

1. ChatGPT 调用 `prepare_debate` 冻结议题、动态选角、证据门槛和质询纪律。
2. ChatGPT 使用当前会话可用的模型与检索能力完成研究、辩论和复盘。
3. ChatGPT 调用 `render_debate_report` 渲染秘书处纪要组件。

这个入口不把 Plus 额度“转给网页”，而是让推理发生在 ChatGPT 对话里；MCP 服务器只提供共用的辩论协议和可视化。

## 核心工作流

```mermaid
flowchart LR
  Q[冻结议题] --> C[动态选角]
  C --> E[建立证据账本]
  E --> D[开场与交叉质询]
  D --> A[审计旧预测]
  A --> S[三情景与证伪条件]
  S --> R[秘书处完整报告]
```

工作台还提供三项可审计能力：五阶段议会协议显示本轮推进位置；情景概率可以先冻结、事后登记结果并计算 Brier/RPS；反事实变量只写入下一轮议题，不会悄悄改写当前纪要。

## GitHub 项目对标

本项目比较了 TradingAgents、MiroFish、OpenMAIC、agentic-forecasting、AgentVerse 等开源方案，并把其中适合本工作台的思想落成了过程可视化、预测评分和反事实注入。完整能力矩阵、许可证边界和未采纳事项见 [docs/github-landscape.md](docs/github-landscape.md)。其中 MiroFish 使用 AGPL-3.0，本项目只借鉴公开的产品思想，没有复制其代码或素材。

## 本地运行

需要 Node.js `>=22.13.0`。

```bash
npm install
cp .env.example .env.local
npm run dev
```

规则模式不需要填写密钥。若要启用网页 AI 深度模式，在 `.env.local` 中配置服务端变量：

```text
OPENAI_API_KEY=your_server_side_key
OPENAI_MODEL=gpt-5.6-sol
```

不要把 `.env.local` 提交到 Git，也不要使用 `NEXT_PUBLIC_OPENAI_API_KEY`。

## 连接 ChatGPT

1. 部署到稳定的 HTTPS 域名。
2. 在 ChatGPT 的 **Settings → Security and login** 开启 Developer mode。
3. 进入 ChatGPT Plugins，新增 MCP 连接，地址填 `https://debate-council-mcp.meishanlu33.chatgpt.site/api/mcp`。
4. 在新的 Work 对话中启用该连接并提问。

Developer mode 是否可见取决于账号和工作区策略。公开进入插件目录还需要通过 ChatGPT 的扫描、审核和提交流程。

## 验证

```bash
npm run lint
npm test
```

`npm test` 会验证页面服务端渲染、无密钥时 AI 模式明确失败而不伪造结果，以及 MCP 初始化、工具发现和工具调用。

市场快照默认使用 CoinGecko Simple Price；若主源失败，降级到 Binance Spot 24hr Ticker，并把成交额口径明确标为单一交易所 USDT 现货。两者都失败时只显示“不可用”，不会用缓存、估算值或模型生成值补齐。静态测试同时锁定：快照出现在生成报告和三张情景卡中，但不会进入情景概率、触发器或失效条件的计算链。

## 重要边界

- 规则引擎是结构化思考工具，不使用实时数据生成或修改情景逻辑；沃什/FOMC 类议题旁挂的市场快照是独立的同时点观察。
- AI 模式只把实际检索引用显示为可点击来源；没有引用时会明确降级。
- BTC、ETH 的涨跌和成交额仅是风险偏好代理，不能解释为 FOMC 结论、委员会票型或政策路径。
- 情景概率是条件性判断，不是投资承诺。
- 工具不会执行交易、修改外部账户或写入第三方系统。
- 市场、政策和公司结论具有时效性，必须保留分析时点与证伪条件。

---

## English

An interactive workbench for adaptive multi-role debate, forecast auditing, and falsifiable scenario analysis. It selects roles by topic, forces them to challenge each other, records concessions, and produces a secretary-style decision report.

## Two entrances

### 1. Standalone website

- **Rules mode** runs locally with no model or API cost.
- **AI deep mode** calls the OpenAI Responses API server-side, with web search and Structured Outputs.
- The API key stays on the server and is never exposed to the browser or repository.
- ChatGPT Plus and OpenAI Platform API billing are separate; standalone AI mode uses API billing.

### 2. ChatGPT / Plus

The ChatGPT entrance uses a separate public, read-only Streamable HTTP MCP endpoint while the main workbench stays private:

```text
https://debate-council-mcp.meishanlu33.chatgpt.site/api/mcp
```

Inside ChatGPT, `prepare_debate` supplies the adaptive cast and debate contract. ChatGPT performs the research and reasoning with the capabilities available in that conversation, then `render_debate_report` displays the final council record. This does not transfer Plus credits to the standalone website.

## Local development

Requires Node.js `>=22.13.0`.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Rules mode works without a key. To enable standalone AI deep mode, set the server-only values in `.env.local`:

```text
OPENAI_API_KEY=your_server_side_key
OPENAI_MODEL=gpt-5.6-sol
```

Never commit `.env.local`, and never expose the key through a `NEXT_PUBLIC_*` variable.

## Connect to ChatGPT

1. Deploy the project to a stable HTTPS origin.
2. Enable Developer mode in **Settings → Security and login**.
3. Add `https://debate-council-mcp.meishanlu33.chatgpt.site/api/mcp` as an MCP connection in ChatGPT Plugins.
4. Enable the connection in a new Work conversation and ask for a debate.

Developer mode availability can depend on account and workspace policy. Public directory distribution still requires ChatGPT scanning, review, and submission.

## Validation

```bash
npm run lint
npm test
```

The product deliberately fails closed: if API configuration or grounded citations are missing, it says so instead of presenting rules-only output as live AI research.

## GitHub landscape

The workbench was compared with TradingAgents, MiroFish, OpenMAIC, agentic-forecasting, AgentVerse, and related projects. The implemented takeaways are a visible five-stage council protocol, locked forecast probabilities with post-outcome Brier/RPS scoring, and counterfactual injection that creates a new debate without rewriting the current record. See [docs/github-landscape.md](docs/github-landscape.md) for the full comparison and license boundaries. No AGPL implementation or artwork was copied from MiroFish.
