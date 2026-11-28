# 20: Custom foods

**What to build:** The user creates their own foods (name, kcal and macros per 100 g or per a named portion) for home-cooked meals or items missing from USDA, logs them like any other food, and can edit them later without changing past food logs. See spec: Food module; user stories 96, 98. ADR-0007.

**Blocked by:** 19 (USDA search and log)

**Status:** ready-for-agent

- [ ] Custom foods can be created, edited, and deleted, and are visible only to their owner
- [ ] Custom foods appear in food search alongside USDA results
- [ ] A custom food can define portions
- [ ] Editing a custom food does not change previously logged totals
- [ ] Integration tests: snapshot survives edit, isolation
