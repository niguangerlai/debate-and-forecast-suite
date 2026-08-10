# Forecast audit protocol

## Contents

1. Unit of evaluation
2. Status rules
3. Hindsight controls
4. Evidence requirements
5. Scorecard and metrics
6. Report template
7. Ledger JSON contract

## 1. Unit of evaluation

Evaluate atomic claims, not whole paragraphs. Split a prior statement when it makes separately testable claims about:

- direction;
- magnitude or level;
- timing;
- causal mechanism;
- trigger or condition;
- beneficiary/loser;
- risk.

Keep the original timestamp, horizon, conditions, and confidence. Do not add precision after the fact.

## 2. Status rules

### `confirmed`

The claim's direction, horizon, conditions, and material scope match the observed outcome. Minor noise does not change the result.

### `partially_confirmed`

The central direction or mechanism occurred, but timing, magnitude, breadth, or an important qualifier missed. State both the hit and the miss.

### `contradicted`

The relevant outcome occurred within the stated window and materially opposed the claim, or the claim's required mechanism was disproved.

### `not_yet_verifiable`

The horizon has not elapsed, required data is unavailable, or a conditional branch was never activated. Do not score it as right or wrong.

### `not_falsifiable`

The original wording lacks a time window, observable outcome, or failure condition. Exclude it from accuracy and count it as a forecast-quality defect.

### `premise_changed`

An external change invalidated the original setup before fair evaluation, such as a policy reversal, data redefinition, force majeure, or changed user objective. Explain the change; do not use this label merely to excuse a miss.

## 3. Hindsight controls

- Quote or faithfully preserve the original claim.
- Freeze the prior probability and horizon.
- Judge with data that became available after the forecast, while preserving event and publication timestamps.
- Do not promote an unstated alternative scenario into the prior base case.
- Do not claim a forecast was right merely because one causal link was plausible.
- Do not claim a forecast was wrong when its explicit trigger did not occur.
- Mark any material ambiguity rather than resolving it in the forecaster's favor.

## 4. Evidence requirements

For every `confirmed`, `partially_confirmed`, or `contradicted` claim, require at least one evidence item with:

- observation;
- event timestamp;
- source name;
- direct link or stable identifier.

Prefer a second independent or primary source for high-impact or disputed conclusions. Explain revisions, stale data, session boundaries, and conflicting sources.

## 5. Scorecard and metrics

Use the status distribution as the primary output. Accuracy is secondary.

If a numeric summary helps:

- confirmed = 1.0
- partially confirmed = 0.5
- contradicted = 0.0
- not yet verifiable, not falsifiable, and premise changed = excluded from resolved accuracy

Calculate:

- `resolved_accuracy = weighted_points / resolved_weight`
- `resolution_coverage = resolved_weight / total_weight`
- `forecastability_rate = falsifiable_weight / total_weight`

Never hide a low coverage or low forecastability rate behind a high resolved accuracy.

Weights must be fixed before observing the outcome or default to 1. Do not assign larger weights retroactively to correct calls.

## 6. Report template

| ID | Original claim | Window/condition | Outcome evidence | Status | What was right | What was wrong/open | Lesson |
|---|---|---|---|---|---|---|---|

After the table, state:

1. claims confirmed;
2. claims contradicted;
3. partial hits and exact shortfalls;
4. unresolved or untriggered branches;
5. premise changes;
6. recurring reasoning errors;
7. which indicators should be retained, dropped, or reweighted in the new round.

The new forecast must explicitly inherit, revise, or retire each material prior assumption.

## 7. Ledger JSON contract

Use this shape with `scripts/audit_forecasts.py`:

```json
{
  "forecast_as_of": "ISO-8601 timestamp",
  "audit_as_of": "ISO-8601 timestamp",
  "predictions": [
    {
      "id": "P1",
      "claim": "Exact prior claim",
      "type": "direction",
      "window": "1 week",
      "condition": "Optional original trigger",
      "weight": 1,
      "status": "partially_confirmed",
      "hit": "Observed part that matched",
      "miss": "Observed part that missed",
      "open": "Optional unresolved element",
      "premise_change": "Required only for premise_changed",
      "evidence": [
        {
          "observation": "Bounded observed fact",
          "event_time": "ISO-8601 timestamp",
          "source": "Source name",
          "url": "https://direct-source.example"
        }
      ]
    }
  ]
}
```

Allowed `type` values are `direction`, `level`, `catalyst`, `mechanism`, `condition`, and `risk`. Allowed statuses are the six statuses defined above. Use `source_id` instead of `url` only when the evidence is a stable local or connected-system identifier.
