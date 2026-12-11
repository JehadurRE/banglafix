# v0.1.0 — starter (11 Dec 2026)

- Web app: paste Bijoy / messy Unicode Bangla, get clean Unicode back,
  with a before/after diff, copy button, and three try-it examples.
- Shared fixer (`shared/fixer.mjs`): detect → `convertBijoyToUnicode` →
  `bangla-normalize` → word diff. One module used by the web app, the
  fix server, and (via `POST /api/fix`) the agent.
- Fix server (`server/fix-server.mjs`): `POST /api/fix`, `GET /health`.
- Agent skeleton (`agent/`): ASI:One chat agent (Agent Chat Protocol
  0.3.0) that calls `/api/fix` and returns the same cleaned text as the
  web app; optional ASI:One proofreading when a key is configured.
- Tests: `npm test` (fixer) and `python agent/test_agent.py` (agent
  returns the same cleaned text as the web app) — both passing.

# v1.0 — Day 1 target (Sat 12 Dec 2026, evening)

- Public URL deployed (Vercel) and shared in the event chat.
- Agent registered on Agentverse with mailbox connected; ASI:One Chat
  test passes with the canonical Bijoy example.
- `?sample=bijoy` deep links live for one-click demos.
