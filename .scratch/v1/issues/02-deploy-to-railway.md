# 02: Deploy to Railway

**What to build:** The walking skeleton is live on a public Railway URL backed by Railway Postgres, and every push to `main` that passes CI deploys automatically. Requires the author's Railway account and approvals. See spec: Architecture. ADR-0001.

**Blocked by:** 01 (Walking skeleton)

**Status:** ready-for-human

- [ ] Railway project contains the app service and a Postgres database
- [ ] Database connection is configured through environment variables, never committed
- [ ] Flyway migrations run on deploy
- [ ] JVM max heap is capped (around 256–384 MB) to keep memory cost predictable
- [ ] A Railway usage limit is set on the account
- [ ] Pushing to `main` deploys only after CI passes
- [ ] The public URL shows the status message from Postgres

## Comments

**2026-11-30: in-repo half done; Railway setup left for the human.** The repo now has the root `Dockerfile`, the `prod` profile and the CI `image` job. The one-time Railway steps are in the README under "Deploying (Railway)". Mark this ticket resolved once the public URL shows the status message.

Decisions not covered by an ADR:
- **Fail fast in prod (answers ticket 01's open question).** The `prod` profile marks `SPRING_DATASOURCE_URL`, `_USERNAME` and `_PASSWORD` as required (`RequireDatabaseVariablesInProd`), so a missing variable stops startup instead of silently using the localhost defaults. A plain `${VAR}` placeholder isn't enough: Spring Boot passes an unresolved placeholder through as literal text. Covered by `ProdProfileTest`.
- **Root Dockerfile, no `railway.json`.** Railway's config-as-code is deprecated, and the backend build reaches into `../frontend`, which a buildpack rooted at `backend/` can't see. The health check path (`/api/status`) is set in Railway's dashboard.
- **Image build skips tests.** Railway's "Wait for CI" only deploys commits whose CI run passed. `ci.yml` lists `main` explicitly under `on: push: branches` because Railway requires it; `'**'` keeps CI on every branch.
- **Heap `-Xmx320m` plus Serial GC**, set in `JAVA_TOOL_OPTIONS` so a Railway variable can override them without a rebuild. Serial GC has the least memory overhead for a small single-instance app.
- **Non-root runtime user** in the image.
- **CI `image` job** builds the production image and boots it against Postgres with `PORT` set. This proves the prod profile, port binding and migrations work before Railway deploys.
- **Migrations** run through Flyway at app startup. The health check only passes after they succeed, so no separate pre-deploy step is needed.
- **Unverified until the first deploy:** that Railway injects `PORT`, and the `PG*` variable names. If the app can't reach Postgres over the private network on an IPv6-only (older) Railway environment, try adding `-Djava.net.preferIPv6Addresses=true` to `JAVA_TOOL_OPTIONS`.
