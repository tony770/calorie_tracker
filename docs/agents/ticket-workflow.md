# Ticket Workflow

The developer is learning this stack as the project is built. Run every ticket so they can follow it step by step, not as one large diff.

When run under `/implement`, this workflow still applies: plan and pause first, and commit per slice rather than once at the end.

1. **Plan first, no code.** Open with a short plain-English plan: what will change, which concepts are new to the codebase or to the developer, and which ADR in `docs/adr/` each choice follows. Then stop and wait for questions and approval.
2. **One commit per idea.** Split the work into small steps, e.g. migration → endpoint → test → UI. After each commit, pause so the developer can read it before you continue.
3. **A slice for the developer.** Pick one piece that copies a pattern already in the codebase, such as one endpoint or one component, and offer it to the developer to write. Review their version instead of writing it yourself.
4. **Handoff.** Finish with a short list of the ticket's key design choices, each mapped to the ADR it follows or flagged as a new decision.
5. **Point to /teach.** Name the ticket's commits so the developer can run a /teach session on them that quizzes them, not just one that explains.
