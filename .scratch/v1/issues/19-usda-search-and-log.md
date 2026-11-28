# 19: USDA search and log

**What to build:** The user searches USDA foods, picks a serving in grams or one of the food's portions with a quantity, and logs it to a meal. The first time anyone logs a USDA food it is copied into our food table with its portions; each food log stores a snapshot of its kcal and macros. When USDA is slow or rate-limited, search shows a clear message and logging otherwise keeps working. Needs the author to obtain a free USDA FoodData Central API key. See spec: Food module, USDA client; user stories 90, 91, 98, 105. ADR-0007.

**Blocked by:** 18 (Quick-add food and Diary)

**Status:** ready-for-agent

- [ ] USDA access sits behind a single interface (search, fetch details) with a real implementation and a fake used in tests
- [ ] The API key is server-side, from an environment variable
- [ ] Search goes through the backend; results show name, brand if any, and kcal per serving
- [ ] Serving picker offers grams and the food's portions, with a quantity
- [ ] First log copies the food and portions into our tables; later logs reuse the copy without calling USDA
- [ ] Food logs store a snapshot of kcal and macros
- [ ] Timeouts and rate limits produce a clear message instead of an error page
- [ ] Integration tests with the fake client: copy on first log, no second fetch, snapshot math for grams and portions, rate-limit handling
