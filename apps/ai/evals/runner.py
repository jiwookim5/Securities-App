from __future__ import annotations

import asyncio
import os
from dataclasses import dataclass

from app.graph import chat_graph
from evals.profile_cases import EvaluationCase, ExpectedAction, EVALUATION_CASES, snapshot_for


@dataclass(frozen=True)
class EvaluationResult:
    case_id: str
    profile_id: str
    passed: bool
    expected_type: str
    actual_type: str | None
    reason: str
    trace: list[str]


def payload_matches(actual: dict, expected: dict) -> bool:
    for key, expected_value in expected.items():
        if key not in actual:
            return False
        actual_value = actual[key]
        if isinstance(expected_value, list):
            if actual_value != expected_value:
                return False
        elif actual_value != expected_value:
            return False
    return True


def validate_result(result: dict, expected: ExpectedAction) -> tuple[bool, str, str | None]:
    actions = result.get("actions") or []
    if expected.type == "CLARIFY":
        if actions:
            return False, f"clarify expected no actions, got {actions}", actions[0].type
        assistant_message = result.get("assistant_message", "")
        if "하나" not in assistant_message:
            return False, f"clarify message missing single-action guidance: {assistant_message}", None
        return True, "ok", None

    if not actions:
        return False, "no actions returned", None

    first_action = actions[0]
    actual_type = first_action.type
    if actual_type != expected.type:
        return False, f"action type mismatch: {actual_type}", actual_type

    if expected.payload and not payload_matches(first_action.payload, expected.payload):
        return False, f"payload mismatch: {first_action.payload}", actual_type

    context = result.get("latest_context")
    if expected.active_panel and context.activePanel != expected.active_panel:
        return False, f"activePanel mismatch: {context.activePanel}", actual_type

    if expected.layout_preset and context.currentLayoutPreset != expected.layout_preset:
        return False, f"layout mismatch: {context.currentLayoutPreset}", actual_type

    return True, "ok", actual_type


async def run_case(case: EvaluationCase) -> EvaluationResult:
    result = await chat_graph.ainvoke(
        {
            "message": case.message,
            "snapshot": snapshot_for(case.profile_id),
            "trace": [],
        }
    )
    passed, reason, actual_type = validate_result(result, case.expected)
    return EvaluationResult(
        case_id=case.id,
        profile_id=case.profile_id,
        passed=passed,
        expected_type=case.expected.type,
        actual_type=actual_type,
        reason=reason,
        trace=result.get("trace", []),
    )


async def evaluate_cases(
    cases: list[EvaluationCase] | None = None,
    *,
    router_mode: str = "heuristic",
) -> list[EvaluationResult]:
    previous_mode = os.environ.get("AI_ROUTER_MODE")
    os.environ["AI_ROUTER_MODE"] = router_mode
    try:
        return [await run_case(case) for case in cases or EVALUATION_CASES]
    finally:
        if previous_mode is None:
            os.environ.pop("AI_ROUTER_MODE", None)
        else:
            os.environ["AI_ROUTER_MODE"] = previous_mode


def accuracy(results: list[EvaluationResult]) -> float:
    if not results:
        return 0
    return sum(1 for result in results if result.passed) / len(results)


def profile_summary(results: list[EvaluationResult]) -> dict[str, dict[str, int | float]]:
    summary: dict[str, dict[str, int | float]] = {}
    for result in results:
        profile = summary.setdefault(result.profile_id, {"passed": 0, "total": 0, "accuracy": 0.0})
        profile["total"] = int(profile["total"]) + 1
        if result.passed:
            profile["passed"] = int(profile["passed"]) + 1

    for profile in summary.values():
        total = int(profile["total"])
        passed = int(profile["passed"])
        profile["accuracy"] = passed / total if total else 0.0
    return summary


def evaluate_sync(
    router_mode: str = "heuristic",
    cases: list[EvaluationCase] | None = None,
) -> list[EvaluationResult]:
    return asyncio.run(evaluate_cases(cases, router_mode=router_mode))
