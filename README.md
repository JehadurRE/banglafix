# BanglaFix

**Try it now: <https://banglafix.vercel.app>** — no login, paste and
get clean Unicode back instantly.

*Paste legacy Bijoy, mixed Bijoy + Unicode, or messy Unicode Bangla
and get clean Unicode back — with the converted parts highlighted.*

**বিজয়, মিশ্র বা অগোছালো Unicode বাংলা পেস্ট করুন — পরিষ্কার Unicode
ফেরত পান, কোন অংশ বদলেছে হাইলাইটে দেখতে দেখতে।**

![Mixed Bijoy + Unicode sample in BanglaFix: the Bijoy sentence is highlighted green in the After panel as converted, the Unicode sentences around it are unhighlighted and unchanged, with a legend explaining converted vs unchanged](docs/mixed-highlight.png)

The screenshot is the one-click mixed sample
(<https://banglafix.vercel.app/?sample=mixed>): only the Bijoy
sentence converts (green); the Unicode sentences around it come back
exactly as written (unhighlighted). Amber marks words whose Unicode
character forms were standardised. Spelling and grammar are never
changed — BanglaFix fixes encoding, not wording.

BanglaFix started as an entry for
[Merry Shipmas 2026](https://merryshipmas.com) (Fetch.ai Main
Challenge — *Get your agent hired*). The website above is the main
product; a thin ASI:One chat agent (`@banglafix` on Agentverse) does
the same fix in chat. One shared fixer powers both, so the web app
and the agent can never disagree.

[![BanglaFix demo: Bijoy text is pasted in and converted to clean Unicode Bangla, with a before/after diff](docs/demo.gif)](docs/demo.png)

Demo recorded with [rolltape](https://github.com/JehadurRE/rolltape) 0.6.0 ([demo/demo.tape](demo/demo.tape)) — Bangla title card and captions, chapters, spring camera.
Poster frame: [docs/demo.png](docs/demo.png). Interactive player (self-contained, works offline): [docs/demo.html](docs/demo.html). CI re-renders it on every PR via `JehadurRE/rolltape@v0` ([.github/workflows/rolltape.yml](.github/workflows/rolltape.yml)).

## Real examples

These are real outputs from the fixer, checked by the test suite
(`npm test`, `python agent/test_agent.py`).

| You paste | You get back | What happened |
|---|---|---|
| `Avgvi ‡mvbvi evsjv` | `আমার সোনার বাংলা` | Bijoy / Sutonny MJ detected and converted to Unicode |
| `আমি ঢাকায় থাকি। Avgvi ‡mvbvi evsjv\| আমি তোমায় ভালোবাসি।` | `আমি ঢাকায় থাকি। আমার সোনার বাংলা। আমি তোমায় ভালোবাসি।` | Mixed Bijoy + Unicode — only the Bijoy sentence converted (highlighted green in the app); the Unicode sentences unchanged |
| `আমার বাড়ি ঢাকা। তোমায় ভালোবাসি।` — typed with decomposed nukta (ড + nukta, য + nukta; looks identical, different bytes) | `আমার বাড়ি ঢাকা। তোমায় ভালোবাসি।` — same words, nukta composed into clean Unicode | Unicode normalised — nukta forms composed |
| `আমার সোনার বাংলা, আমি তোমায় ভালোবাসি।` | unchanged | Already clean Unicode — nothing to fix |
| `Hello world, this is English only.` | unchanged | No Bangla text — left alone |

The web app shows the same thing as a before/after view with segment
highlights — converted parts green, Unicode-standardised parts amber,
unchanged parts plain — plus a legend and a "what changed" list
underneath. Try it in one click on
<https://banglafix.vercel.app>: `?sample=bijoy`, `?sample=mixed`,
`?sample=messy`, `?sample=clean`.

## How it works

One module is the single source of truth — `shared/fixer.mjs`:

1. **Segment** — split the paste into Bijoy spans, Unicode Bangla
   spans, and everything else (English, numbers, URLs stay untouched).
   A Bijoy span is anchored on high-byte marker tokens (`‡`, `†`, `Ü`
   …) and expanded over adjacent plausible Bijoy words, stopping at
   English words and sentence punctuation.
2. **Convert** — only the Bijoy spans, with `convertBijoyToUnicode`.
   Converting mixed text whole would corrupt the Unicode parts, so
   they are never fed to the converter.
3. **Normalise** — nukta, composition and invisible characters with
   `bangla-normalize`.
4. **Report** — per-segment spans (`converted` / `normalized` /
   `unchanged`) for the highlight view, plus a word-level diff.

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
npm test                    # fixer: Bijoy, mixed, messy Unicode, clean, English
python agent/test_agent.py  # agent returns the same cleaned text as the web app
```

## The agent

`agent/` is a Python [uAgents](https://fetch.ai) chat agent (Agent Chat
Protocol 0.3.0) that does the same fix as the
[website](https://banglafix.vercel.app) inside ASI:One chat: pasted
Bangla text in, fixed text plus a short "what changed" list out.
Scope is encoding conversion and Unicode normalisation only —
spelling and grammar are left exactly as written.

```bash
cp agent/.env.example agent/.env   # fill in AGENT_SEED (yours, never shared)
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
shared/fixer.mjs        # the one fixer: segment → convert → normalise → report
src/                    # web app (Vite + React + TypeScript)
public/samples/         # bijoy / mixed / messy-unicode / clean sample texts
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
