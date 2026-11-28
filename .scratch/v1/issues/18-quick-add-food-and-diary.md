# 18: Quick-add food and Diary

**What to build:** The thinnest food flow. From "+ Food" the user quick-adds calories (with optional protein, carbs, fat) to breakfast, lunch, dinner, or snacks, for today or a past date. Home updates eaten and remaining with the warm pulse and a "−N" label, and over goal shows "N over" with a second soft lap. The Diary tab shows the day's food logs by meal with macros, which can be edited or deleted with undo. See spec: Food module (food logs, snapshot), Dashboard read model; user stories 24, 93, 97, 99–104. ADR-0007, ADR-0008.

**Blocked by:** 07 (Quick weigh-in)

**Status:** ready-for-agent

- [ ] Quick-add food logs store meal, local date, and kcal/protein/carbs/fat with no food reference
- [ ] Dashboard eaten and protein include food logs; remaining updates accordingly
- [ ] Home animates food logs with warm pulse and "−N" label; over goal shows "N over" and a second soft ring lap, never red
- [ ] Protein shows against the target when one is set
- [ ] Diary tab shows a selected local date's logs grouped by meal with per-meal and daily macros
- [ ] Food logs can be edited and deleted with undo, using the optimistic update layer
- [ ] Past local dates can be chosen; a log after midnight goes on the date the user picks
- [ ] Integration tests: dashboard totals with food, past date, isolation
