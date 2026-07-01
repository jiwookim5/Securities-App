from __future__ import annotations

import argparse
import json
from pathlib import Path

from dotenv import load_dotenv

from evals.profile_cases import EVALUATION_CASES
from evals.runner import accuracy, evaluate_sync, profile_summary


def main() -> None:
    parser = argparse.ArgumentParser(description="Run LangGraph profile scenario evaluations.")
    parser.add_argument(
        "--router-mode",
        choices=["heuristic", "gemini"],
        default="heuristic",
        help="Use heuristic mode for deterministic CI, or gemini mode for live router checks.",
    )
    parser.add_argument("--profile", help="Run only cases for one profile id.")
    parser.add_argument("--one-per-profile", action="store_true", help="Run the first selected case for each profile.")
    parser.add_argument("--limit", type=int, help="Run only the first N selected cases.")
    parser.add_argument("--json", action="store_true", help="Print machine-readable JSON.")
    args = parser.parse_args()

    load_dotenv(Path(__file__).resolve().parents[1] / ".env")

    cases = EVALUATION_CASES
    if args.profile:
        cases = [case for case in cases if case.profile_id == args.profile]
    if args.one_per_profile:
        seen_profiles = set()
        one_each = []
        for case in cases:
            if case.profile_id in seen_profiles:
                continue
            one_each.append(case)
            seen_profiles.add(case.profile_id)
        cases = one_each
    if args.limit:
        cases = cases[: args.limit]

    results = evaluate_sync(router_mode=args.router_mode, cases=cases)
    score = accuracy(results)
    failures = [result for result in results if not result.passed]
    by_profile = profile_summary(results)

    if args.json:
        print(
            json.dumps(
                {
                    "routerMode": args.router_mode,
                    "accuracy": score,
                    "passed": len(results) - len(failures),
                    "total": len(results),
                    "failures": [
                        {
                            "caseId": result.case_id,
                            "profileId": result.profile_id,
                            "expectedType": result.expected_type,
                            "actualType": result.actual_type,
                            "reason": result.reason,
                            "trace": result.trace,
                        }
                        for result in failures
                    ],
                    "profiles": by_profile,
                },
                ensure_ascii=False,
                indent=2,
            )
        )
        return

    print(f"routerMode={args.router_mode}")
    print(f"accuracy={score:.2%} passed={len(results) - len(failures)}/{len(results)}")
    print("profiles:")
    for profile_id, profile in by_profile.items():
        print(
            f"- {profile_id}: {profile['passed']}/{profile['total']} "
            f"({float(profile['accuracy']):.2%})"
        )
    if failures:
        print("failures:")
        for result in failures:
            print(
                f"- {result.case_id}: expected={result.expected_type} "
                f"actual={result.actual_type} reason={result.reason} trace={result.trace}"
            )


if __name__ == "__main__":
    main()
