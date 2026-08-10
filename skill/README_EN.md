<div align="center">

<img src="./assets/readme-banner.svg" alt="Debate and Forecast banner" width="100%">

# Debate and Forecast

**Turn multi-expert role-play into an auditable cycle of review, challenge, concession, forecasting, and falsification.**

[中文](./README.md) · [Skill definition](./SKILL.md) · [Role selection](./references/role-selection.md) · [Forecast audit](./references/forecast-audit.md)

![Skill](https://img.shields.io/badge/AI_Agent-Skill-0f766e)
![Language](https://img.shields.io/badge/Language-中文%20%7C%20English-2563eb)
![Python](https://img.shields.io/badge/Python-3.10%2B-3776ab)
![Repository](https://img.shields.io/badge/Repository-Public-16a34a)

</div>

## What is it?

`debate-and-forecast` is an adaptive multi-role debate and forecast-audit skill for AI agents.

Use it when you want an agent to:

- run a genuine expert roundtable instead of parallel role monologues;
- revisit a previous forecast after new events, prices, experiments, or evidence;
- state exactly what was right, wrong, partially right, or still unresolved;
- select topic-appropriate stakeholders instead of reusing a fixed panel;
- produce conditional scenarios with triggers, invalidations, and monitoring signals;
- separate facts, interpretations, mechanisms, positioning, and forecasts.

The skill first identifies the real axes of disagreement. It then selects the smallest useful panel of roles with distinct information, incentives, and causal models.

## Core workflow

```mermaid
flowchart LR
    Q["Question and time boundary"] --> P{"Previous forecast?"}
    P -- "Yes" --> A["Normalize claims<br/>Audit one by one"]
    P -- "No" --> F["Mark as first round"]
    A --> E["Build shared evidence ledger"]
    F --> E
    E --> C["Map 2–4 disagreement axes"]
    C --> R["Select and prune roles"]
    R --> D["Opening → Challenge → Rebuttal → Concession"]
    D --> S["Scenarios and falsification tests"]
    S --> M["Monitoring and next validation event"]
    M -. "New outcomes feed the next round" .-> A
```

### How it differs from ordinary role-play

| Ordinary role-play | Debate and Forecast |
|---|---|
| Fixed cast | Roles selected from the topic's disagreement axes |
| Independent expert essays | Required cross-examination and rebuttal |
| Current-state summary only | Prior forecast audited before any update |
| Vague “mostly correct” language | Original timing, conditions, breadth, and magnitude preserved |
| One narrative path | Conditional branches with triggers and invalidations |
| No follow-up discipline | Claim ledger retained for the next validation round |

## How are roles selected?

The default panel contains four to seven nonredundant roles.

```mermaid
flowchart TB
    X["Disagreement axes"] --> A["Domain expert<br/>What happened?"]
    X --> B["Mechanism/model expert<br/>Why did it happen?"]
    X --> C["Operator or affected stakeholder<br/>What are the real constraints?"]
    X --> D["Skeptic/adversarial reviewer<br/>What could disprove it?"]
    X --> E["Decision integrator<br/>What follows from shared facts?"]
    X -. "Add only when material" .-> F["Regulator / Customer / Supplier<br/>Engineer / Farmer / Consumer"]
```

A role is added only when it contributes a distinct mechanism, evidence source, incentive, or falsification test. See the full [role-selection guide](./references/role-selection.md).

## How is a previous forecast audited?

Every prior claim keeps its original wording, timestamp, horizon, trigger, and confidence. Outcomes are never used to rewrite the old forecast.

| Status | Meaning |
|---|---|
| ✅ `confirmed` | Direction, timing, conditions, and material scope matched |
| 🟨 `partially_confirmed` | Core direction or mechanism matched, but timing, magnitude, or breadth missed |
| ❌ `contradicted` | A materially opposite outcome occurred inside the original window |
| ⏳ `not_yet_verifiable` | Horizon is open, evidence is missing, or the conditional branch never triggered |
| 🌫️ `not_falsifiable` | The original claim lacked a time window, observable result, or failure condition |
| 🔀 `premise_changed` | An external change invalidated the setup before fair evaluation |

An untriggered condition is not a miss. A correct mechanism is not automatically a correct directional or magnitude forecast. See the [forecast-audit protocol](./references/forecast-audit.md).

## Installation

### Codex

```bash
git clone https://github.com/niguangerlai/debate-and-forecast.git \
  ~/.codex/skills/debate-and-forecast
```

Start a new task and invoke:

```text
Use $debate-and-forecast to audit the previous AI-infrastructure forecast,
select topic-appropriate roles for cross-examination,
and produce conditional paths for the next day, week, and month.
```

### ZCode or agents that discover `~/.agents/skills`

Install a separate copy:

```bash
git clone https://github.com/niguangerlai/debate-and-forecast.git \
  ~/.agents/skills/debate-and-forecast
```

When Codex and ZCode run on the same machine, keep one clone and create a symlink:

```bash
mkdir -p ~/.agents/skills
ln -s ~/.codex/skills/debate-and-forecast \
  ~/.agents/skills/debate-and-forecast
```

### Updating an existing installation

Do not delete the directory and clone it again. Pull the existing repository:

```bash
git -C ~/.codex/skills/debate-and-forecast pull --ff-only
```

For a separate `~/.agents/skills` installation, substitute that path.

> If the destination already exists but is not a Git repository, back it up or rename it before proceeding. Installation agents should never silently delete an existing skill.

## Prompt examples

### Markets and macro

```text
Use $debate-and-forecast.
Audit our previous FOMC and AI-infrastructure outlook using subsequent prices,
rates, earnings, and market breadth. Label every prior claim as confirmed,
partial, contradicted, or unresolved. Dynamically select a macroeconomist,
trader, CTA quant, CFO, industry engineer, and real-economy stakeholder,
make them cross-examine one another, and produce conditional paths for
the next day, week, and month.
```

### Engineering experiments

```text
Use $debate-and-forecast.
We predicted that raising cooling-pump speed would reduce peak temperature
but might worsen pressure loss and NVH. Audit those claims with the latest test,
select thermal, fluid, NVH, test, and DOE roles, run an adversarial debate,
and propose the next experiment with acceptance and falsification criteria.
```

### Policy and industry

```text
Use $debate-and-forecast without assuming a fixed cast.
First identify the implementation, fiscal, business, labor, and consumer
disagreement axes. Then choose the smallest sufficient panel, audit the
previous policy forecast, and produce evidence-backed conditional scenarios.
```

## Forecast-audit script

The script does not decide whether a prediction is true. It validates labels already assigned by an evidence-reviewing agent and calculates:

- resolved forecast accuracy;
- resolution coverage;
- forecastability rate;
- count and weight by audit status.

```bash
python3 scripts/audit_forecasts.py forecast-ledger.json --strict
```

JSON summary:

```bash
python3 scripts/audit_forecasts.py forecast-ledger.json \
  --strict --format json
```

See the [ledger JSON contract](./references/forecast-audit.md#7-ledger-json-contract).

## Required report structure

1. Executive verdict;
2. as-of boundary and evidence quality;
3. previous-round scorecard;
4. what changed since the prior round;
5. selected roles and pruning rationale;
6. openings, challenges, rebuttals, and concessions;
7. facts separated from interpretations;
8. conditional scenarios, triggers, and invalidations;
9. monitoring checklist;
10. limitations and the next validation event.

## Repository structure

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

## Share

- Repository: <https://github.com/niguangerlai/debate-and-forecast>
- Raw skill: <https://raw.githubusercontent.com/niguangerlai/debate-and-forecast/main/SKILL.md>
- ZIP archive: <https://github.com/niguangerlai/debate-and-forecast/archive/refs/heads/main.zip>

Issues and pull requests are welcome. New role packs should add an independent mechanism or evidence source—not merely another title.
