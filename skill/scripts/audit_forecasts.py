#!/usr/bin/env python3
"""Validate and summarize an evidence-reviewed forecast ledger.

The script never decides whether a forecast is true. A human or agent must
assign statuses from timestamped evidence before running it.
"""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path
from typing import Any


STATUSES = {
    "confirmed",
    "partially_confirmed",
    "contradicted",
    "not_yet_verifiable",
    "not_falsifiable",
    "premise_changed",
}

RESOLVED = {"confirmed", "partially_confirmed", "contradicted"}
POINTS = {"confirmed": 1.0, "partially_confirmed": 0.5, "contradicted": 0.0}
CLAIM_TYPES = {"direction", "level", "catalyst", "mechanism", "condition", "risk"}


class LedgerError(ValueError):
    pass


def _text(value: Any) -> str:
    if value is None:
        return ""
    return str(value).strip()


def load_ledger(path: Path) -> dict[str, Any]:
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except FileNotFoundError as exc:
        raise LedgerError(f"ledger not found: {path}") from exc
    except json.JSONDecodeError as exc:
        raise LedgerError(f"invalid JSON at line {exc.lineno}, column {exc.colno}: {exc.msg}") from exc

    if not isinstance(data, dict):
        raise LedgerError("ledger root must be a JSON object")
    if not isinstance(data.get("predictions"), list) or not data["predictions"]:
        raise LedgerError("ledger.predictions must be a non-empty array")
    return data


def validate(data: dict[str, Any], strict: bool) -> list[str]:
    errors: list[str] = []
    seen: set[str] = set()

    if strict and not _text(data.get("forecast_as_of")):
        errors.append("forecast_as_of is required in strict mode")
    if strict and not _text(data.get("audit_as_of")):
        errors.append("audit_as_of is required in strict mode")

    for index, item in enumerate(data["predictions"], start=1):
        prefix = f"prediction[{index}]"
        if not isinstance(item, dict):
            errors.append(f"{prefix} must be an object")
            continue

        claim_id = _text(item.get("id"))
        if not claim_id:
            errors.append(f"{prefix}.id is required")
        elif claim_id in seen:
            errors.append(f"{prefix}.id duplicates {claim_id}")
        else:
            seen.add(claim_id)

        for field in ("claim", "window", "status"):
            if not _text(item.get(field)):
                errors.append(f"{prefix}.{field} is required")

        status = _text(item.get("status"))
        if status and status not in STATUSES:
            errors.append(f"{prefix}.status must be one of {sorted(STATUSES)}")

        claim_type = _text(item.get("type"))
        if claim_type and claim_type not in CLAIM_TYPES:
            errors.append(f"{prefix}.type must be one of {sorted(CLAIM_TYPES)}")

        weight = item.get("weight", 1)
        if isinstance(weight, bool) or not isinstance(weight, (int, float)) or weight <= 0:
            errors.append(f"{prefix}.weight must be a positive number")

        evidence = item.get("evidence", [])
        if evidence is None:
            evidence = []
        if not isinstance(evidence, list):
            errors.append(f"{prefix}.evidence must be an array")
            evidence = []

        if status in RESOLVED:
            if not evidence:
                errors.append(f"{prefix}.evidence is required for resolved status {status}")
            for evidence_index, entry in enumerate(evidence, start=1):
                ep = f"{prefix}.evidence[{evidence_index}]"
                if not isinstance(entry, dict):
                    errors.append(f"{ep} must be an object")
                    continue
                for field in ("observation", "event_time", "source"):
                    if not _text(entry.get(field)):
                        errors.append(f"{ep}.{field} is required")
                if strict and not (_text(entry.get("url")) or _text(entry.get("source_id"))):
                    errors.append(f"{ep} requires url or source_id in strict mode")

        if strict and status == "partially_confirmed":
            if not _text(item.get("hit")) or not _text(item.get("miss")):
                errors.append(f"{prefix} partially_confirmed requires both hit and miss")

        if strict and status == "premise_changed" and not _text(item.get("premise_change")):
            errors.append(f"{prefix} premise_changed requires premise_change")

    return errors


def summarize(data: dict[str, Any]) -> dict[str, Any]:
    counts = {status: 0 for status in sorted(STATUSES)}
    weights = {status: 0.0 for status in sorted(STATUSES)}
    total_weight = 0.0
    resolved_weight = 0.0
    weighted_points = 0.0
    falsifiable_weight = 0.0

    for item in data["predictions"]:
        status = _text(item["status"])
        weight = float(item.get("weight", 1))
        counts[status] += 1
        weights[status] += weight
        total_weight += weight

        if status in RESOLVED:
            resolved_weight += weight
            weighted_points += weight * POINTS[status]
        if status != "not_falsifiable":
            falsifiable_weight += weight

    def ratio(numerator: float, denominator: float) -> float | None:
        return None if denominator == 0 else numerator / denominator

    return {
        "counts": counts,
        "weights": weights,
        "total_weight": total_weight,
        "resolved_weight": resolved_weight,
        "resolved_accuracy": ratio(weighted_points, resolved_weight),
        "resolution_coverage": ratio(resolved_weight, total_weight),
        "forecastability_rate": ratio(falsifiable_weight, total_weight),
    }


def percentage(value: float | None) -> str:
    return "n/a" if value is None else f"{value:.1%}"


def escape_cell(value: Any) -> str:
    return _text(value).replace("|", "\\|").replace("\n", " ")


def render_markdown(data: dict[str, Any], summary: dict[str, Any]) -> str:
    lines = [
        "# Forecast Audit",
        "",
        f"- Forecast as of: {escape_cell(data.get('forecast_as_of')) or 'not provided'}",
        f"- Audit as of: {escape_cell(data.get('audit_as_of')) or 'not provided'}",
        f"- Resolved accuracy: {percentage(summary['resolved_accuracy'])}",
        f"- Resolution coverage: {percentage(summary['resolution_coverage'])}",
        f"- Forecastability rate: {percentage(summary['forecastability_rate'])}",
        "",
        "| ID | Claim | Window / condition | Status | Evidence | Hit | Miss / open |",
        "|---|---|---|---|---|---|---|",
    ]

    for item in data["predictions"]:
        condition = _text(item.get("condition"))
        window = _text(item.get("window"))
        window_condition = window if not condition else f"{window}; {condition}"
        evidence_text = "; ".join(
            f"{_text(entry.get('event_time'))}: {_text(entry.get('observation'))} ({_text(entry.get('source'))})"
            for entry in item.get("evidence", [])
            if isinstance(entry, dict)
        )
        lines.append(
            "| "
            + " | ".join(
                [
                    escape_cell(item.get("id")),
                    escape_cell(item.get("claim")),
                    escape_cell(window_condition),
                    escape_cell(item.get("status")),
                    escape_cell(evidence_text),
                    escape_cell(item.get("hit")),
                    escape_cell(item.get("miss") or item.get("open")),
                ]
            )
            + " |"
        )

    lines.extend(["", "## Status distribution", ""])
    for status in sorted(STATUSES):
        lines.append(
            f"- {status}: {summary['counts'][status]} claims, "
            f"weight {summary['weights'][status]:g}"
        )
    return "\n".join(lines)


def render_json(summary: dict[str, Any]) -> str:
    return json.dumps(summary, ensure_ascii=False, indent=2, sort_keys=True)


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Validate and summarize an evidence-reviewed forecast ledger."
    )
    parser.add_argument("ledger", type=Path, help="Path to the ledger JSON file")
    parser.add_argument(
        "--format",
        choices=("markdown", "json"),
        default="markdown",
        help="Output format (default: markdown)",
    )
    parser.add_argument(
        "--strict",
        action="store_true",
        help="Require timestamps, source links/IDs, and detailed partial/premise fields",
    )
    return parser.parse_args()


def main() -> int:
    args = parse_args()
    try:
        data = load_ledger(args.ledger)
        errors = validate(data, args.strict)
        if errors:
            for error in errors:
                print(f"ERROR: {error}", file=sys.stderr)
            return 2
        summary = summarize(data)
    except LedgerError as exc:
        print(f"ERROR: {exc}", file=sys.stderr)
        return 2

    if args.format == "json":
        print(render_json(summary))
    else:
        print(render_markdown(data, summary))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
