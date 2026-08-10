<div align="center">

<img src="./assets/readme-banner.svg" alt="Debate and Forecast banner" width="100%">

# Debate and Forecast

**让AI不再只是“找几个专家轮流发言”，而是复盘、质询、让步、推演，并留下可验证的预测账本。**

[English](./README_EN.md) · [技能定义](./SKILL.md) · [角色选择规则](./references/role-selection.md) · [预测审计协议](./references/forecast-audit.md)

![Skill](https://img.shields.io/badge/AI_Agent-Skill-0f766e)
![Language](https://img.shields.io/badge/Language-中文%20%7C%20English-2563eb)
![Python](https://img.shields.io/badge/Python-3.10%2B-3776ab)
![Repository](https://img.shields.io/badge/Repository-Public-16a34a)

</div>

## 这是什么？

`debate-and-forecast` 是一个面向AI agent的自适应多角色辩论与预测复盘技能。

它适合这些请求：

- “用扮演法，从不同专家角度讨论并相互辩论。”
- “结合后续走势，复盘上次推演哪些对、哪些错、哪些没验证。”
- “不要让三个金融专家说同一种话，要加入企业、消费者、工程师等不同利益相关者。”
- “给出未来1天、1周、1个月的条件路径，并说明什么情况会证伪。”
- “把事实、解释、仓位机制和预测分开。”

它不是一个固定角色模板。技能会先识别真正的争议轴，再动态选择能够提供不同信息、激励和机制的角色，并删除重复角色。

## 核心流程

```mermaid
flowchart LR
    Q["问题与时间边界"] --> P{"是否有上一轮推演？"}
    P -- "有" --> A["拆分预测账本<br/>逐条审计"]
    P -- "没有" --> F["标记为首轮"]
    A --> E["建立共享证据账本"]
    F --> E
    E --> C["识别2–4个争议轴"]
    C --> R["动态选择并删减角色"]
    R --> D["开场 → 质询 → 反驳 → 让步"]
    D --> S["综合情景与证伪条件"]
    S --> M["监控清单与下一验证事件"]
    M -. "后续事实进入下一轮" .-> A
```

### 与普通“多专家回答”的区别

| 普通角色扮演 | Debate and Forecast |
|---|---|
| 固定角色名单 | 根据话题和争议轴动态选角 |
| 每个角色独立发表观点 | 必须交叉质询、回应和让步 |
| 只总结当前信息 | 先审计上一轮，再更新新判断 |
| 模糊地说“基本正确” | 按原时间、条件和幅度逐条判定 |
| 给一个单一路径 | 输出条件情景、触发与失效条件 |
| 预测结束后不追踪 | 保留账本，等待下一验证事件 |

## 角色如何选择？

默认选择4–7个非重复角色，而不是越多越好。

```mermaid
flowchart TB
    X["问题的争议轴"] --> A["领域专家<br/>知道发生了什么"]
    X --> B["机制/模型专家<br/>解释为什么发生"]
    X --> C["操作者或受影响者<br/>知道现实约束"]
    X --> D["怀疑者/反方<br/>寻找反证与遗漏"]
    X --> E["决策整合者<br/>统一事实与行动"]
    X -. "确有独立贡献时添加" .-> F["监管者 / 客户 / 供应商<br/>工程师 / 农场主 / 消费者"]
```

只有当新角色能够增加独立机制、事实来源或证伪信号时才会加入。详细规则见[角色选择参考](./references/role-selection.md)。

## 上一轮预测如何复盘？

每条原预测必须保留原始措辞、时间窗口、触发条件和置信度，不能看到结果后重新解释。

| 状态 | 含义 |
|---|---|
| ✅ `confirmed` | 方向、时间、条件和重要范围均得到验证 |
| 🟨 `partially_confirmed` | 核心方向或机制命中，但时间、幅度或广度有偏差 |
| ❌ `contradicted` | 在原窗口内出现了实质相反结果 |
| ⏳ `not_yet_verifiable` | 时间未到、数据缺失，或条件分支根本没有触发 |
| 🌫️ `not_falsifiable` | 原预测没有时间、观测结果或失败条件 |
| 🔀 `premise_changed` | 外部前提在公平验证前发生重大变化 |

条件没有触发，不得算错；机制正确，也不能冒充方向和幅度都正确。完整判定规则见[预测审计协议](./references/forecast-audit.md)。

## 安装

### Codex

```bash
git clone https://github.com/niguangerlai/debate-and-forecast.git \
  ~/.codex/skills/debate-and-forecast
```

新建任务后使用：

```text
使用 $debate-and-forecast，复盘上一轮AI基建推演，
动态选择角色进行交叉质询，并给出未来1天、1周和1个月的条件路径。
```

### ZCode / 使用 `~/.agents/skills` 的agent

独立安装：

```bash
git clone https://github.com/niguangerlai/debate-and-forecast.git \
  ~/.agents/skills/debate-and-forecast
```

如果Codex和ZCode在同一台机器上，推荐只保留一份Git clone，再创建软链：

```bash
mkdir -p ~/.agents/skills
ln -s ~/.codex/skills/debate-and-forecast \
  ~/.agents/skills/debate-and-forecast
```

### 已经安装时如何更新

不要删除目录后重新clone。使用：

```bash
git -C ~/.codex/skills/debate-and-forecast pull --ff-only
```

如果你独立安装在 `~/.agents/skills`，把命令中的路径替换成对应目录。

> 如果目标目录已经存在但不是Git仓库，请先备份或重命名，确认内容后再处理；不要让安装agent静默删除已有技能。

## 使用示例

### 市场与宏观

```text
使用 $debate-and-forecast。
读取上一轮关于FOMC和AI基建的推演，结合随后指数、利率、财报和板块广度，
逐条判断哪些预测已确认、部分确认、错误或尚未验证。
根据本轮争议动态选择经济学家、交易员、CTA量化、CFO、产业工程师和实体经营者，
让角色相互质询，最后给出1天、1周和1个月的条件情景。
```

### 工程试验

```text
使用 $debate-and-forecast。
上一轮预测提高冷却泵转速会降低峰值温度，但可能恶化压损和NVH。
结合最新试验结果做预测审计，动态选择热管理、流体、NVH、试验和DOE角色辩论，
给出下一轮试验方案、验收条件和可能证伪当前判断的数据。
```

### 政策与产业

```text
使用 $debate-and-forecast，
不要预设固定角色。先识别政策的执行、财政、企业、就业和消费者争议轴，
再选择最少但足够的角色辩论，并复盘上一轮政策推演。
```

## 预测审计脚本

脚本不会自动判断预测真假；它负责验证已由agent根据证据判定的标签，并计算：

- 已解决预测准确率；
- 预测验证覆盖率；
- 原预测可证伪率；
- 各状态的数量和权重。

```bash
python3 scripts/audit_forecasts.py forecast-ledger.json --strict
```

输出JSON摘要：

```bash
python3 scripts/audit_forecasts.py forecast-ledger.json \
  --strict --format json
```

账本格式见[Ledger JSON contract](./references/forecast-audit.md#7-ledger-json-contract)。

## 输出报告结构

1. 综合结论；
2. 时间边界和证据质量；
3. 上一轮预测记分卡；
4. 相比上轮发生了什么；
5. 本轮角色选择及删减理由；
6. 开场观点、交叉质询、反驳和让步；
7. 事实与解释分离；
8. 条件情景、概率/权重、触发和失效条件；
9. 监控清单；
10. 局限与下一验证事件。

## 项目结构

```text
debate-and-forecast/
├── SKILL.md
├── README.md
├── README_EN.md
├── agents/
│   └── openai.yaml
├── assets/
│   └── readme-banner.svg
├── references/
│   ├── forecast-audit.md
│   └── role-selection.md
└── scripts/
    └── audit_forecasts.py
```

## 分享

- 仓库主页：<https://github.com/niguangerlai/debate-and-forecast>
- Raw技能文件：<https://raw.githubusercontent.com/niguangerlai/debate-and-forecast/main/SKILL.md>
- ZIP下载：<https://github.com/niguangerlai/debate-and-forecast/archive/refs/heads/main.zip>

欢迎通过Issue或Pull Request补充新的话题角色包、审计规则和真实复盘案例。新增角色包应带来独立信息或机制，而不是只增加更多头衔。
