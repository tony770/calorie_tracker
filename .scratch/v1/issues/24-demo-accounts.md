# 24: Demo accounts

**What to build:** A visitor taps "Try demo" on the sign-in screen and lands in their own throwaway account seeded with about 60 days of realistic history, where they can log food and sets like a real user. Demo accounts and all their data are deleted after 24 hours. The seeder is reused for local development data. See spec: Authentication and sessions (demo); user stories 14–18. ADR-0003.

**Blocked by:** 15 (Workout history and editing), 16 (Templates), 17 (Cardio logging), 20 (Custom foods), 21 (Recents, favorites, and remembered serving), 23 (Celebrations), 26 (Logo and app icons)

**Status:** ready-for-agent

- [ ] "Try demo" creates a new demo user, seeds it, and starts a session without Google
- [ ] Seeded history: weigh-ins with noise around a trend, lifting progression producing PRs, templates, cardio, food logs across meals with recents and favorites, and a goal change
- [ ] Each demo visitor's account is isolated from others
- [ ] A scheduled job deletes demo users older than 24 hours with all their data
- [ ] The seeder can populate a local development database
- [ ] Integration tests: demo creation, isolation between two demo users, cleanup deletes everything
