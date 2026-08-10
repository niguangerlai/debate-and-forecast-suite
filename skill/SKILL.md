---
name: debate-and-forecast
description: Run adaptive multi-role debates and evidence-backed scenario forecasts. Use when the user asks for 扮演法, 多专家或多角色争论, roundtable analysis, debate, 复盘上次推演, evaluate what prior predictions got right or wrong, update a forecast using subsequent events or market moves, or produce a complete conditional outlook. Dynamically select nonredundant roles, audit prior claims without hindsight, verify time-sensitive evidence, conduct cross-examination and rebuttal, and output a falsifiable report with scenarios, triggers, invalidations, and unresolved items.
---

# Debate and Forecast

Produce a decision-useful debate, not parallel role monologues. Adapt the panel to the topic, force roles to challenge one another, audit the previous forecast before updating it, and preserve an evidence trail.

## Core workflow

### 1. Fix the question and time boundary

- State the decision question, current `as of` time, relevant event/session boundary, and forecast horizons.
- For current, recent, market, policy, legal, medical, product, or company claims, verify live sources before reasoning.
- Separate realized facts, reported facts, estimates, interpretations, and forward scenarios.
- Do not mix regular-session closes with after-hours reactions, preliminary figures with final data, or observations from materially different timestamps.

### 2. Recover and normalize the previous round

- Locate the prior report, debate, or forecast in the conversation or user-provided files.
- If none exists, label the work `first round`; do not invent a prior baseline.
- Convert each prior claim into a claim ledger:
  - `id`
  - exact claim
  - claim type: direction, level, catalyst, mechanism, condition, or risk
  - forecast window
  - stated probability or confidence
  - triggering condition
  - invalidation condition
  - evidence expected for resolution
- Preserve the original wording and timestamp. Do not rewrite vague claims into precise claims after the outcome is known.

### 3. Audit before updating

- Compare every prior claim with subsequent evidence.
- Assign exactly one status:
  - `confirmed`
  - `partially_confirmed`
  - `contradicted`
  - `not_yet_verifiable`
  - `not_falsifiable`
  - `premise_changed`
- A conditional prediction is not wrong when its trigger never occurred; mark it `not_yet_verifiable` or explain that the branch was not activated.
- Do not count a correct mechanism as a correct directional forecast, or a correct direction as a correct magnitude/timing forecast.
- Cite timestamped evidence for every resolved item.
- Read [references/forecast-audit.md](references/forecast-audit.md) for the adjudication rules and report table.
- When a structured ledger exists, run `python3 scripts/audit_forecasts.py <ledger.json> --strict` to validate and summarize it. The script checks labels and arithmetic; it does not judge truth.

### 4. Map controversies and select roles

- Identify two to four genuine disagreement axes before choosing roles.
- Choose the smallest panel that covers different information sets, incentives, mechanisms, and affected stakeholders.
- Default to four to seven roles. Expand only when a new role changes the analysis; remove roles that repeat another role's lens.
- Always include:
  - one subject-matter expert,
  - one mechanism/model expert,
  - one operator or directly affected stakeholder,
  - one skeptic or adversarial reviewer,
  - one integrator/decision owner.
- Add a regulator, customer, supplier, scientist, engineer, lawyer, clinician, farmer, consumer, or community representative only when materially connected to the topic.
- Read [references/role-selection.md](references/role-selection.md) for topic packs, role budgets, and deletion rules.
- Use real subagents only when the user explicitly asks for them and the environment permits delegation. Otherwise simulate clearly labeled role perspectives.

### 5. Build one shared evidence ledger

Collect evidence once for all roles. Prefer:

1. official releases, filings, transcripts, regulators, and primary datasets;
2. direct market or operational data;
3. reputable contemporaneous reporting;
4. secondary analysis;
5. social posts only as sentiment or leads, never as sole factual proof.

For each material observation record:

- source and direct link,
- publication time and event time,
- observation window/session,
- exact value or bounded statement,
- evidence confidence,
- which claims and roles it informs.

Expose missing, stale, conflicting, or inaccessible evidence. A source failure is not evidence.

### 6. Run an adversarial debate

Use this sequence:

1. **Opening:** each role states its objective/incentive, thesis, causal mechanism, strongest evidence, and main uncertainty.
2. **Cross-examination:** each role challenges at least one other role's assumption, timing, denominator, or causal link.
3. **Rebuttal:** challenged roles answer with evidence or concede the point.
4. **Prior-round update:** each role states what the audit made it retain, revise, or abandon.
5. **Conditional convergence:** identify common ground, irreducible disagreements, and observable tests that would decide them.

Do not let roles use different facts without acknowledging the mismatch. Do not create theatrical disagreement when the evidence is one-sided.

### 7. Synthesize conditional forecasts

- Lead with the integrated verdict and what changed since the previous round.
- Give a base case plus meaningful upside/downside or alternative branches.
- Probabilities must sum to 100 when numeric probabilities are used. Use ranges or qualitative weights when precision is unsupported.
- For every branch specify:
  - horizon,
  - causal chain,
  - required triggers,
  - confirmation indicators,
  - invalidation indicators,
  - expected beneficiaries/losers or decision consequences,
  - confidence and unresolved evidence.
- Distinguish immediate positioning/mechanical effects from medium-term fundamentals.
- Never present model estimates, technical proxies, or scenario thresholds as universal forced-action points.

## Required report

Use the smallest formatting that keeps the logic auditable. Include:

1. **Executive verdict**
2. **As-of boundary and evidence quality**
3. **Previous-round scorecard** — right, wrong, partial, unverified, premise changed
4. **What changed since the prior debate**
5. **Selected roles and why omitted roles were redundant**
6. **Condensed debate** — opening, challenges, rebuttals, concessions
7. **Evidence synthesis** — facts versus interpretations
8. **Scenario table** — horizon, probability/weight, triggers, invalidations, implications
9. **Monitoring checklist**
10. **Limitations and next validation event**

If the user asks for continuity across rounds, maintain a machine-readable claim ledger in a user-approved location. Never silently alter past entries; append outcomes and revisions.

## Quality gates

Before delivery, confirm:

- every current fact has an `as of` boundary;
- every resolved prior claim has dated evidence;
- unresolved claims are not counted as wins or losses;
- conditional branches are judged only when triggered;
- roles have distinct incentives or information, not cosmetic titles;
- at least one challenge caused a concession, revision, or explicit unresolved dispute;
- scenario probabilities and time horizons are internally consistent;
- conclusions separate fundamentals, positioning, liquidity, and valuation;
- the final verdict is more specific than any single role's opinion;
- the report states what evidence would prove it wrong.

