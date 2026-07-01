from evals.profile_cases import EVALUATION_CASES, PROFILES
from evals.runner import accuracy, evaluate_sync


def test_profile_scenarios_cover_each_user_profile() -> None:
    covered_profiles = {case.profile_id for case in EVALUATION_CASES}

    assert len(PROFILES) == 20
    assert covered_profiles == set(PROFILES)
    assert len(EVALUATION_CASES) >= 560


def test_profile_scenario_accuracy_is_100_percent() -> None:
    results = evaluate_sync(router_mode="heuristic")
    failures = [result for result in results if not result.passed]

    assert accuracy(results) == 1
    assert failures == []
