# 16: Templates

**What to build:** From a finished workout, the user saves it as a template holding exercises and set counts only. Templates can be renamed and their exercises reordered. Starting from a template creates an active workout whose sets prefill from last session. See spec: Template module; user stories 51, 77–79.

**Blocked by:** 11 (Last-session prefill and one-tap sets)

**Status:** ready-for-agent

- [ ] "Save as template" on a finished workout stores ordered exercises with set counts, never weights
- [ ] Templates can be listed, renamed, reordered, and deleted with undo
- [ ] "Start from template" creates an active workout with the template's exercises and set rows, prefilled from last session
- [ ] Integration tests: template contents, isolation
