# Recommendation Slot Design

## Status

This is deferred. The active v1 dynamic UI scope does not expose recommendation-row slot editing, item-count editing, or row-action visibility controls.

Current supported recommendation interactions:

- view the fixed `추천` tab
- refresh recommendations
- exclude one recommendation and refresh
- change the recommendation tab's view mode with `APPLY_VIEW_MODE`
- change the recommendation tab's density with `LOW | MEDIUM | HIGH`

Examples:

- `추천 탭 보여줘` -> `SET_ACTIVE_TAB`
- `추천 다시 해줘` -> `UPDATE_RECOMMENDATIONS`
- `추천 1위 빼고 다시 추천해줘` -> `UPDATE_RECOMMENDATIONS`
- `추천 탭은 정보를 자세히 보여줘` -> `APPLY_VIEW_MODE`, scope `RECOMMENDATIONS`, density `HIGH`

## Future Candidate

A later version may add a dedicated recommendation composition contract, but it should remain token-based and reducer-validated. The AI should still not generate arbitrary row JSX, CSS, or unbounded content blocks.
