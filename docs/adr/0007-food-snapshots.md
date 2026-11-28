# ADR-0007: Copy USDA foods locally; food logs snapshot nutrition

Status: accepted (2026-11-28)

## Context
USDA FoodData Central search is noisy and rate-limited per API key. Recent and favorite re-logs must be instant.

## Decision
- The backend proxies USDA search. On the first log of a USDA food, it is copied into our `foods` table (with portions).
- Custom foods and quick-add exist alongside USDA foods.
- Each food log stores kcal/protein/carbs/fat as logged, so later food edits never rewrite history.

## Alternatives considered
- Live API on every interaction: rate limits and latency on re-logs.
- Importing the full dataset: hundreds of MB and heavy cleanup.

## Consequences
- Recents and favorites never call USDA.
- Some data is duplicated on purpose; history stays accurate.
