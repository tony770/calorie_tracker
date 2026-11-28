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
