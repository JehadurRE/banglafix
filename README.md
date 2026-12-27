# BanglaFix

**Paste Bijoy or messy Unicode Bangla. Get clean Unicode back — with a
before/after diff that shows exactly what changed.**

BanglaFix is the starter for [Merry Shipmas 2026](https://merryshipmas.com)
(Fetch.ai Main Challenge — *Get your agent hired*): a web app anyone can
open and paste into, plus a thin ASI:One chat agent that fixes text the
same way. One shared fixer powers both, so the web app and the agent can
never disagree.

[![BanglaFix demo: Bijoy text is pasted in and converted to clean Unicode Bangla, with a before/after diff](docs/demo.gif)](docs/demo.png)

Demo recorded with [rolltape](https://github.com/JehadurRE/rolltape) 0.6.0 ([demo/demo.tape](demo/demo.tape)) — Bangla title card and captions, chapters, spring camera.
Poster frame: [docs/demo.png](docs/demo.png). Interactive player (self-contained, works offline): [docs/demo.html](docs/demo.html). CI re-renders it on every PR via `JehadurRE/rolltape@v0` ([.github/workflows/rolltape.yml](.github/workflows/rolltape.yml)).

## Real examples

These are real outputs from the fixer, checked by the test suite
(`npm test`, `python agent/test_agent.py`).

| You paste | You get back | What happened |
|---|---|---|
| `Avgvi ‡mvbvi evsjv` | `আমার সোনার বাংলা` | Bijoy / Sutonny MJ detected and converted to Unicode |
| `আমার বাড়ি ঢাকা। তোমায় ভালোবাসি।` — typed with decomposed nukta (ড + nukta, য + nukta; looks identical, different bytes) | `আমার বাড়ি ঢাকা। তোমায় ভালোবাসি।` — same words, nukta composed into clean Unicode | Unicode normalised — nukta forms composed |
| `আমার সোনার বাংলা, আমি তোমায় ভালোবাসি।` | unchanged | Already clean Unicode — nothing to fix |
| `Hello world, this is English only.` | unchanged | No Bangla text — left alone |

The web app shows the same thing as a visual diff: removed words struck
through in red, added words highlighted in green, with a "what changed"
list underneath. Try it in one click: `?sample=bijoy`, `?sample=messy`,
`?sample=clean`.

## How it works

One module is the single source of truth — `shared/fixer.mjs`:

1. **Detect** — Bijoy, Unicode Bangla, other, or empty
   (`shouldConvertAsBijoy` / `hasBengaliUnicode` from `bijoy2unicode`).
2. **Convert** — Bijoy → Unicode with `convertBijoyToUnicode`.
3. **Normalise** — nukta, composition and invisible characters with
   `bangla-normalize`.
4. **Diff** — a word-level diff of before vs after.

The web app runs that module in the browser. The fix server
(`server/fix-server.mjs`) runs the same module behind `POST /api/fix`.
The agent calls that endpoint — it never re-implements the Bijoy
mapping. Same input, same cleaned text, everywhere.

## Run it

```bash
npm install

# Web app (paste → fix → diff)
npm run dev        # http://localhost:5173

# Fix server — the same fixer as an API, for the agent
npm run server     # POST http://localhost:8787/api/fix { "text": "..." }

# Tests
npm test                    # fixer: Bijoy, messy Unicode, clean, English
python agent/test_agent.py  # agent returns the same cleaned text as the web app
```

## The agent

`agent/` is a Python [uAgents](https://fetch.ai) chat agent (Agent Chat
Protocol 0.3.0). It chats on ASI:One, takes pasted Bangla text, and
replies with the fixed text plus a short "what changed" list. With an
ASI:One API key configured it also offers proofreading suggestions as a
separate list — never silent rewrites. Without a key, the deterministic
fix still works and proofreading stays off.

```bash
cp agent/.env.example agent/.env   # fill in ASI1_API_KEY + AGENT_SEED (yours, never shared)
pip install -r agent/requirements.txt
python agent/agent.py
```

Then connect the mailbox in the Agentverse Inspector, fill in the
Agentverse profile (name **BanglaFix**, handle `@banglafix`), and test
in ASI:One Chat with `Avgvi ‡mvbvi evsjv` → `আমার সোনার বাংলা`. Full
steps are in `agent/README.md` and the onboarding packet
(`docs/onboarding-packet.md` in the goal workspace — see below).

## Project layout

```
shared/fixer.mjs        # the one fixer: detect → convert → normalise → diff
src/                    # web app (Vite + React + TypeScript)
public/samples/         # bijoy / messy-unicode / clean sample texts
server/fix-server.mjs   # POST /api/fix + GET /health
agent/                  # ASI:One chat agent skeleton (Python, uAgents)
tests/test-fixer.mjs    # fixer tests
docs/CHANGELOG.md       # v0.1.0 → v1.0 (Day 1)
demo/demo.tape          # rolltape demo script (GIF + poster in docs/)
```

## Status

- **v0.1.0 (starter, 11 Dec 2026)** — web app, fix server, agent
  skeleton, tests passing. Ready for Saturday.
- **v1.0 (Day 1, Sat 12 Dec)** — public URL deployed, agent registered
  on Agentverse with mailbox connected, ASI:One Chat test passing.
  Deployment checklist: see the onboarding packet.

Built with [`bijoy2unicode`](https://www.npmjs.com/package/bijoy2unicode)
1.0.2 and [`bangla-normalize`](https://www.npmjs.com/package/bangla-normalize)
0.1.0 — both open source, by the same author.

## Licence

MIT
