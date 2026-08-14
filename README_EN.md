<div align="center">

<img src="./skill/assets/readme-banner.svg" alt="Debate and Forecast Suite" width="100%">

# Debate & Forecast Suite

**Adaptive multi-role debate, forecast auditing, and falsifiable scenario analysis—from an Agent Skill to an interactive workbench and a public ChatGPT-compatible MCP service.**

[中文](./README.md) · [Live workbench](https://debate-forecast-workbench.meishanlu33.chatgpt.site) · [Public MCP](https://debate-council-mcp.meishanlu33.chatgpt.site) · [Standalone skill](https://github.com/niguangerlai/debate-and-forecast)

![Skill](https://img.shields.io/badge/Agent-Skill-0f766e)
![Workbench](https://img.shields.io/badge/Web-Workbench-b7791f)
![MCP](https://img.shields.io/badge/MCP-Read--only-2563eb)
![Language](https://img.shields.io/badge/Language-中文%20%7C%20English-7c3aed)

</div>

## What this is

This suite replaces shallow “several experts take turns speaking” role-play with an auditable workflow:

1. Freeze the question, as-of time, and any previous forecast.
2. Select roles dynamically from distinct information, incentives, and falsification methods.
3. Build a shared evidence ledger.
4. Require cross-examination, rebuttal, and explicit concessions.
5. Audit old forecasts claim by claim.
6. Produce base, upside, and downside scenarios with triggers, invalidations, and the next validation event.

## Live endpoints

| Surface | URL | Purpose | Access |
|---|---|---|---|
| Web workbench | [debate-forecast-workbench.meishanlu33.chatgpt.site](https://debate-forecast-workbench.meishanlu33.chatgpt.site) | Rules mode, AI deep mode, animated roundtable, reports | Private, sign-in required |
| ChatGPT guide | [workbench /chatgpt](https://debate-forecast-workbench.meishanlu33.chatgpt.site/chatgpt) | Copy the MCP endpoint | Private |
| Public MCP page | [debate-council-mcp.meishanlu33.chatgpt.site](https://debate-council-mcp.meishanlu33.chatgpt.site) | Protocol and trust-boundary overview | Public |
| Streamable HTTP MCP | `https://debate-council-mcp.meishanlu33.chatgpt.site/api/mcp` | Connect ChatGPT or another MCP client | Public, stateless, read-only |

## Architecture

```mermaid
flowchart LR
    U["User question"] --> S["Agent Skill<br/>Workflow and audit discipline"]
    U --> W["Standalone workbench"]
    U --> C["ChatGPT / MCP client"]

    W --> R["Rules engine<br/>No model cost"]
    W --> A["AI deep mode<br/>OpenAI Platform API"]

    C --> M["Public read-only MCP"]
    M --> P["prepare_debate<br/>Casting and evidence contract"]
    M --> V["render_debate_report<br/>Secretary UI"]

    P --> E["Calling Agent performs<br/>research, debate, and audit"]
    E --> V
```

### Agent Skill

`skill/` contains the reusable workflow, role-selection rules, forecast-audit contract, Agent metadata, and `audit_forecasts.py`.

For skill-only installation, use the smaller [standalone skill repository](https://github.com/niguangerlai/debate-and-forecast).

### Interactive workbench

`workbench/` provides:

- a real topic input and start action;
- topic-dependent participant selection;
- character portraits and visible speaking turns;
- cross-examination and concessions;
- secretary synthesis;
- prior-forecast review;
- three conditional scenarios;
- a visible five-stage protocol from evidence intake to conditional minutes;
- frozen scenario probabilities with post-outcome Brier and RPS scoring;
- one-variable counterfactual injection that starts a new topic-analysis and casting pass;
- timestamped market snapshots for Warsh/FOMC topics, isolated as risk-sentiment context rather than scenario inputs;
- rules and AI deep modes;
- a ChatGPT/Plus connection guide.

See [`workbench/docs/github-landscape.md`](./workbench/docs/github-landscape.md) for the comparison with TradingAgents, MiroFish, OpenMAIC, agentic-forecasting, and related projects, including license boundaries and adoption decisions. AGPL projects were studied for product ideas only; no code or artwork was copied.

<table>
  <tr>
    <td align="center"><img src="./workbench/public/agents/macro.jpg" width="180" alt="Macroeconomist"><br><b>Macroeconomist</b></td>
    <td align="center"><img src="./workbench/public/agents/rates-trader.jpg" width="180" alt="Cross-asset trader"><br><b>Cross-asset trader</b></td>
    <td align="center"><img src="./workbench/public/agents/farmer.jpg" width="180" alt="Farm operator"><br><b>Farm operator</b></td>
    <td align="center"><img src="./workbench/public/agents/skeptic.jpg" width="180" alt="Adversarial reviewer"><br><b>Adversarial reviewer</b></td>
  </tr>
</table>

### Public read-only MCP

`mcp-server/` exposes only:

- `prepare_debate`: freezes the topic, selects the panel, and returns the evidence and debate contract;
- `render_debate_report`: renders the researched positions, scenarios, audit results, and sources as a secretary report.

The MCP service does not call a model, browse the web, store topics, hold API keys, trade, or mutate external systems.

## Why can rules-mode output be less detailed than a full Agent debate?

These are different capability layers:

| Mode | Who reasons and researches | Depth | Cost |
|---|---|---|---|
| Workbench rules mode | Local rules and mechanism templates | Fast structure and challenge skeleton; not live research | No model cost |
| Workbench AI deep mode | Server-side OpenAI Responses API | Grounded research, citations, and full role debate | Separate OpenAI Platform API billing |
| ChatGPT / Plus + MCP | The active ChatGPT conversation | Uses the conversation's available model and search; MCP enforces the workflow and renders the report | Uses ChatGPT account capabilities |

Rules mode therefore fails closed instead of pretending to be current research.

## Quick start

### Install the skill

Codex:

```bash
git clone https://github.com/niguangerlai/debate-and-forecast.git \
  ~/.codex/skills/debate-and-forecast
```

ZCode or agents using `~/.agents/skills`:

```bash
git clone https://github.com/niguangerlai/debate-and-forecast.git \
  ~/.agents/skills/debate-and-forecast
```

Do not let an installer silently delete an existing skill directory.

### Run the workbench

Node.js `>=22.13.0` is required.

```bash
cd workbench
npm install
npm run dev
```

Rules mode requires no key. For AI deep mode, set server-only values in `workbench/.env.local`:

```text
OPENAI_API_KEY=your_server_side_key
OPENAI_MODEL=gpt-5.6-sol
```

Never commit `.env.local`, and never expose the key through a `NEXT_PUBLIC_*` variable.

### Run the MCP service

```bash
cd mcp-server
npm install
npm run dev
```

The local endpoint is normally:

```text
http://localhost:3000/api/mcp
```

Remote clients require a stable public HTTPS origin.

## Connect ChatGPT / Plus

1. Enable **Developer mode** under **Settings → Security and login**.
2. Open [ChatGPT Plugins](https://chatgpt.com/plugins).
3. Select the plus button and create an MCP connection.
4. Use `Debate Council` as the name.
5. Enter:

```text
https://debate-council-mcp.meishanlu33.chatgpt.site/api/mcp
```

6. Confirm that discovery returns only `prepare_debate` and `render_debate_report`.
7. Enable the connection from the tools menu in a new conversation.

Example prompt:

```text
Use Debate Council.
Audit our previous AI-infrastructure outlook and select a new panel from the current topic.
Require cross-examination and concessions, then provide three scenarios,
their triggers, invalidations, and the next validation event.
```

ChatGPT Plus and OpenAI Platform API billing are separate. Plus is not transferable API credit for the standalone site; with MCP, reasoning stays inside the ChatGPT conversation.

## Forecast audit

Each prior claim keeps its original wording, horizon, conditions, and confidence:

| Status | Meaning |
|---|---|
| `confirmed` | Direction, horizon, conditions, and material magnitude matched |
| `partially_confirmed` | Direction or mechanism matched, but timing, magnitude, or breadth missed |
| `contradicted` | A materially opposite outcome occurred inside the original window |
| `not_yet_verifiable` | The horizon is still open, evidence is missing, or the branch never triggered |
| `not_falsifiable` | The claim lacked a time window, observable outcome, or failure condition |
| `premise_changed` | An external change invalidated the setup before fair evaluation |

```bash
python3 skill/scripts/audit_forecasts.py forecast-ledger.json --strict
```

## Validation

```bash
cd workbench
npm run lint
npm test

cd ../mcp-server
npm run lint
npm test
```

Tests cover server rendering, fail-closed AI configuration, MCP initialization, CORS, tool discovery, read-only annotations, topic-dependent casting, market-snapshot source/fallback/timestamp behavior, isolation of market context from scenario logic, and the secretary-report MCP App resource.

## Trust boundaries

- API keys belong only in server-side environment variables.
- The public MCP is stateless, read-only, and has no external write capability.
- The protocol does not fabricate current evidence.
- Time-sensitive questions require current primary-source research by the calling Agent.
- Scenario probabilities are conditional judgments, not investment promises.
- Market, policy, and company claims must keep their as-of time and falsification conditions.
- No tool trades, changes accounts, or sends external content on a user's behalf.

## Repository layout

```text
debate-and-forecast-suite/
├── README.md
├── README_EN.md
├── skill/          # Agent Skill, references, and audit script
├── workbench/      # Private interactive web workbench
└── mcp-server/     # Public read-only Streamable HTTP MCP
```

## Related releases

- Standalone skill: <https://github.com/niguangerlai/debate-and-forecast>
- Full suite: <https://github.com/niguangerlai/debate-and-forecast-suite>
- Live workbench: <https://debate-forecast-workbench.meishanlu33.chatgpt.site>
- Public MCP: <https://debate-council-mcp.meishanlu33.chatgpt.site>

The three source trees in this repository were exported from known, deployed commits. Uncommitted experiments in the original working directories were deliberately excluded.
