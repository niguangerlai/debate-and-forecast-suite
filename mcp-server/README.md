# Debate Council Public MCP

公开、无状态、只读的多角色辩论与预测复盘协议服务。它让 ChatGPT 或其他 MCP 客户端复用同一套“动态选角 → 证据门槛 → 交叉质询 → 旧预测审计 → 三情景 → 秘书处报告”工作流。

## 公开端点

```text
https://debate-council-mcp.meishanlu33.chatgpt.site/api/mcp
```

端点使用 Streamable HTTP，公开两项工具：

- `prepare_debate`：根据议题动态选择角色，返回证据与辩论契约。
- `render_debate_report`：把 Agent 完成的研究、辩论、复盘和情景渲染成 MCP App 报告。

两项工具均声明为只读、非破坏、无开放世界访问。服务本身不调用模型、不执行网页检索、不保存用户数据、不持有 API 密钥，也不能执行交易或修改外部账户。

## 为什么独立部署

主工作台保持私有，而 ChatGPT 的远程 MCP 连接需要能匿名访问的稳定 HTTPS 端点。因此协议服务单独公开，且只暴露无写入能力的编排和渲染工具。

## 本地验证

需要 Node.js `>=22.13.0`。

```bash
npm install
npm run lint
npm test
```

`npm test` 会构建 Worker，并验证首页、CORS、MCP 初始化、工具发现、动态选角、报告资源和工具注解。

## English

A public, stateless, read-only MCP service for adaptive multi-role debates and forecast audits. It exposes two tools:

- `prepare_debate` selects topic-specific roles and returns the evidence and debate contract.
- `render_debate_report` renders the researched debate, scenario set, forecast audit, and sources as an MCP App.

The service does not call a model, browse the web, store user data, hold API keys, trade, or mutate external systems. It is deployed separately so the main workbench can remain private while ChatGPT can reach a stable public Streamable HTTP endpoint.

Production endpoint: `https://debate-council-mcp.meishanlu33.chatgpt.site/api/mcp`

## Security boundary

- Read-only and non-destructive tool annotations
- No authentication data or persistent storage
- No model or search credentials
- Bounded schemas for topic and report payloads
- CORS and `Cache-Control: no-store` on MCP responses
