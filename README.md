<div align="center">

<img src="./skill/assets/readme-banner.svg" alt="Debate and Forecast Suite" width="100%">

# Debate & Forecast Suite

**自适应多角色辩论、预测复盘与条件推演：从 Agent Skill，到可操作网页，再到 ChatGPT/Plus 可连接的公开 MCP。**

[English](./README_EN.md) · [在线工作台](https://debate-forecast-workbench.meishanlu33.chatgpt.site) · [公开 MCP](https://debate-council-mcp.meishanlu33.chatgpt.site) · [独立技能仓库](https://github.com/niguangerlai/debate-and-forecast)

![Skill](https://img.shields.io/badge/Agent-Skill-0f766e)
![Workbench](https://img.shields.io/badge/Web-Workbench-b7791f)
![MCP](https://img.shields.io/badge/MCP-Read--only-2563eb)
![Language](https://img.shields.io/badge/Language-中文%20%7C%20English-7c3aed)

</div>

## 一句话说明

这不是把同一个观点换成几个专家头衔，而是一套可复用的推演协议：

1. 先冻结议题、分析时点和上一轮预测；
2. 根据议题动态选择信息、利益和证伪方式不同的角色；
3. 建立共享证据账本；
4. 强制角色交叉质询、回应和让步；
5. 逐条复盘旧预测；
6. 输出带触发条件、失效条件和下一验证事件的三情景报告。

## 在线入口

| 入口 | 地址 | 用途 | 访问边界 |
|---|---|---|---|
| 网页工作台 | [debate-forecast-workbench.meishanlu33.chatgpt.site](https://debate-forecast-workbench.meishanlu33.chatgpt.site) | 规则推演、AI 深度推演、圆桌动画和报告 | 私有，需要登录 |
| ChatGPT 接入说明 | [工作台 /chatgpt](https://debate-forecast-workbench.meishanlu33.chatgpt.site/chatgpt) | 一键复制 MCP 地址 | 私有，需要登录 |
| 公开 MCP 说明页 | [debate-council-mcp.meishanlu33.chatgpt.site](https://debate-council-mcp.meishanlu33.chatgpt.site) | 查看公开协议与安全边界 | 公开 |
| Streamable HTTP MCP | `https://debate-council-mcp.meishanlu33.chatgpt.site/api/mcp` | 供 ChatGPT 与其他 MCP 客户端连接 | 公开、无状态、只读 |

## 三层架构

```mermaid
flowchart LR
    U["用户议题"] --> S["Agent Skill<br/>工作流与审计纪律"]
    U --> W["独立网页工作台"]
    U --> C["ChatGPT / MCP 客户端"]

    W --> R["规则引擎<br/>无模型成本"]
    W --> A["AI 深度模式<br/>OpenAI Platform API"]

    C --> M["公开只读 MCP"]
    M --> P["prepare_debate<br/>动态选角与证据契约"]
    M --> V["render_debate_report<br/>秘书处可视化"]

    P --> E["由调用 Agent 完成<br/>检索、辩论与复盘"]
    E --> V
```

### 1. Agent Skill

`skill/` 是可被 Codex、ZCode 和其他兼容 Agent 读取的工作流定义，包含：

- 动态选角与删减规则；
- 预测审计状态与 JSON 账本契约；
- 开场、质询、反驳、让步和综合流程；
- `audit_forecasts.py` 审计汇总脚本。

只想安装技能时，推荐使用体积更小的[独立技能仓库](https://github.com/niguangerlai/debate-and-forecast)。

### 2. 网页工作台

`workbench/` 是可实际操作的圆桌推演网页，提供：

- 议题输入与“开始推演”；
- 根据议题重新选择参会角色；
- 角色立绘、圆桌轮换和逐条可见发言；
- 会议秘书长总结；
- 上一轮预测复盘；
- 基准、上行、下行三情景；
- 可见的“证据入口 → 动态选角 → 交叉质询 → 风险审计 → 条件纪要”五阶段协议；
- 冻结情景概率、登记实际结果并计算 Brier / RPS；
- 把单一反事实变量写入下一轮议题，重新识别议题并选择参会角色；
- 沃什/FOMC 类议题的带时间戳市场快照；快照仅作风险偏好代理，不参与情景概率计算；
- 规则模式与 AI 深度模式双入口；
- ChatGPT/Plus 连接引导。

与 TradingAgents、MiroFish、OpenMAIC、agentic-forecasting 等项目的能力比较、许可证边界及采纳决定，见 [`workbench/docs/github-landscape.md`](./workbench/docs/github-landscape.md)。其中 AGPL 项目只用于产品思路研究，没有复制代码或素材。

<table>
  <tr>
    <td align="center"><img src="./workbench/public/agents/macro.jpg" width="180" alt="宏观经济学家"><br><b>宏观经济学家</b></td>
    <td align="center"><img src="./workbench/public/agents/rates-trader.jpg" width="180" alt="跨资产交易员"><br><b>跨资产交易员</b></td>
    <td align="center"><img src="./workbench/public/agents/farmer.jpg" width="180" alt="农场经营者"><br><b>农场经营者</b></td>
    <td align="center"><img src="./workbench/public/agents/skeptic.jpg" width="180" alt="反方研究员"><br><b>反方研究员</b></td>
  </tr>
</table>

### 3. 公开只读 MCP

`mcp-server/` 是为 ChatGPT 和其他 Agent 单独部署的 Streamable HTTP 服务，只公开两项工具：

- `prepare_debate`：冻结议题、动态选角，返回证据门槛、辩论骨架和完成契约；
- `render_debate_report`：把完成研究后的角色立场、情景、预测审计和来源渲染成秘书处报告。

MCP 服务本身不调用模型、不进行网页检索、不保存议题、不持有 API 密钥，也不能交易或修改外部账户。

## 为什么网页结果有时不如完整 Agent 辩论丰富？

这是三个不同能力层，不是同一个模型换了界面：

| 模式 | 谁负责推理与检索 | 结果深度 | 成本 |
|---|---|---|---|
| 网页规则模式 | 本地规则与固定机制文本 | 快速形成结构和质询骨架，不代表实时研究 | 无模型成本 |
| 网页 AI 深度模式 | 服务端 OpenAI Responses API | 可检索、引用并生成完整角色辩论 | OpenAI Platform API 单独计费 |
| ChatGPT / Plus + MCP | 当前 ChatGPT 会话 | 使用会话可用模型与检索能力，MCP 约束工作流并渲染报告 | 使用 ChatGPT 账号能力 |

因此，规则模式不会伪装成实时研究。要获得接近完整 Agent 圆桌的结果，请使用 AI 深度模式，或把公开 MCP 连接到 ChatGPT。

## 快速开始

### 安装 Agent Skill

Codex：

```bash
git clone https://github.com/niguangerlai/debate-and-forecast.git \
  ~/.codex/skills/debate-and-forecast
```

ZCode 或使用 `~/.agents/skills` 的 Agent：

```bash
git clone https://github.com/niguangerlai/debate-and-forecast.git \
  ~/.agents/skills/debate-and-forecast
```

同一台机器同时使用 Codex 与 ZCode 时，可以只保留一份 clone，再创建软链。不要让安装 Agent 静默删除已有目录。

### 运行网页工作台

需要 Node.js `>=22.13.0`。

```bash
cd workbench
npm install
npm run dev
```

规则模式不需要密钥。启用网页 AI 深度模式时，在 `workbench/.env.local` 配置服务端变量：

```text
OPENAI_API_KEY=your_server_side_key
OPENAI_MODEL=gpt-5.6-sol
```

不要提交 `.env.local`，也不要使用 `NEXT_PUBLIC_OPENAI_API_KEY`。

### 运行公开 MCP

```bash
cd mcp-server
npm install
npm run dev
```

本地端点默认为：

```text
http://localhost:3000/api/mcp
```

远程客户端需要稳定的公共 HTTPS 地址。

## 连接 ChatGPT / Plus

1. 在 ChatGPT 的 **Settings → Security and login** 开启 **Developer mode**；
2. 打开 [ChatGPT Plugins](https://chatgpt.com/plugins)；
3. 点击加号，新建 MCP 连接；
4. 名称可填写 `Debate Council`；
5. 地址填写：

```text
https://debate-council-mcp.meishanlu33.chatgpt.site/api/mcp
```

6. 检查发现的工具只有 `prepare_debate` 和 `render_debate_report`；
7. 在新对话的工具菜单中启用连接后提问。

示例：

```text
使用 Debate Council。
复盘上一轮 AI 基建推演，根据本次议题重新选角。
要求角色公开质询和让步，结合当前证据输出三情景、
触发条件、失效条件和下一验证事件。
```

> ChatGPT Plus 和 OpenAI Platform API 是不同产品。Plus 不能直接作为独立网页的 API 额度；MCP 入口的推理发生在 ChatGPT 对话中。

## 预测审计

上一轮每条预测保留原始措辞、时间窗口、条件和置信度，按以下状态判定：

| 状态 | 含义 |
|---|---|
| `confirmed` | 方向、窗口、条件和主要幅度得到验证 |
| `partially_confirmed` | 核心方向或机制命中，但时间、幅度或广度有偏差 |
| `contradicted` | 原窗口内出现实质相反结果 |
| `not_yet_verifiable` | 时间未到、数据缺失或条件未触发 |
| `not_falsifiable` | 原判断缺少时间、观测结果或失败条件 |
| `premise_changed` | 公平验证前，外部前提已发生重大变化 |

审计脚本：

```bash
python3 skill/scripts/audit_forecasts.py forecast-ledger.json --strict
```

## 验证

```bash
cd workbench
npm run lint
npm test

cd ../mcp-server
npm run lint
npm test
```

测试覆盖：

- 工作台服务端渲染；
- 未配置 API 密钥时明确失败，不用规则结果冒充 AI 研究；
- MCP 初始化与 CORS；
- 工具发现和只读注解；
- 沃什/FOMC/CTA/农场经营贷等议题的动态角色命中；
- 市场快照主源、备用源、时间戳和失败关闭逻辑；
- 市场快照不进入情景概率、触发器或失效条件的计算链；
- MCP App 秘书处报告资源。

## 安全与能力边界

- 所有 API 密钥只允许存在服务端环境变量；
- 公开 MCP 无状态、只读、无外部写入能力；
- MCP 只编排辩论协议，不伪造实时证据；
- 时效性问题应由调用 Agent 检索当前一级来源；
- 情景概率是条件判断，不是投资承诺；
- 市场、政策和公司结论必须保留分析时点与证伪条件；
- 工具不会执行交易、修改账户或替用户发送外部内容。

## 仓库结构

```text
debate-and-forecast-suite/
├── README.md
├── README_EN.md
├── skill/          # Agent Skill、参考规则和审计脚本
├── workbench/      # 私有网页工作台
└── mcp-server/     # 公开只读 Streamable HTTP MCP
```

## 来源与发布关系

- 独立技能仓库：<https://github.com/niguangerlai/debate-and-forecast>
- 完整套件仓库：<https://github.com/niguangerlai/debate-and-forecast-suite>
- 在线工作台：<https://debate-forecast-workbench.meishanlu33.chatgpt.site>
- 公开 MCP：<https://debate-council-mcp.meishanlu33.chatgpt.site>

本仓库中的三部分来自已经验证和部署的确定提交，不包含工作目录中尚未提交的实验改动。
