# 21: Recents, favorites, and remembered serving

**What to build:** "+ Food" opens to the user's recent and favorite foods, each re-loggable in one tap using the last serving they used for that food. Users mark and unmark favorites. Recents and favorites never call USDA. See spec: Food module; user stories 92, 94, 95. ADR-0007.

**Blocked by:** 19 (USDA search and log)

**Status:** ready-for-agent

- [ ] The last serving per user per food is remembered and used as the default
- [ ] Recent foods list shows the user's most recently logged foods without duplicates
- [ ] Foods can be marked and unmarked as favorites
- [ ] One tap on a recent or favorite logs it to the current meal with the remembered serving
- [ ] No USDA call happens for recents or favorites (verified with the fake client)
- [ ] Seam 4 Playwright flow: search and log a food, then re-log it from recents
