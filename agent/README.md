# BanglaFix agent — ASI:One chat agent

A thin chat agent: it takes pasted Bangla text on ASI:One and returns
clean Unicode with a short "what changed" list. It never re-implements
the Bijoy mapping — every fix comes from the web app's `POST /api/fix`
endpoint (same fixer the web app uses), so the agent and the web app
always agree.

## Run it

```bash
cp .env.example .env   # fill in ASI1_API_KEY + AGENT_SEED (yours, never shared)
pip install -r requirements.txt
node ../server/fix-server.mjs   # in another terminal, or point WEB_API_URL at a hosted one
python agent.py
```

Copy the `agent1q...` address from the startup log.

## Register it (you, on Saturday)

1. Open the Agentverse Inspector URL from the log → **Connect → Mailbox**.
   Expect `Manifest published successfully: AgentChatProtocol` and
   `Registration on Almanac API successful`. The "not enough funds to
   register on Almanac contract" warning is normal — API-only
   registration needs no FET. Do not fund a wallet.
2. Fill in the Agentverse profile: name **BanglaFix**, handle
   `@banglafix`, description: *"Fixes Bangla text: converts legacy
   Bijoy / Sutonny MJ to Unicode, normalizes messy Unicode, and
   proofreads Bangla."*
3. Test in ASI:One Chat (chat.asi1.ai):
   - `Convert this Bijoy text to Unicode: Avgvi ‡mvbvi evsjv` → expect `আমার সোনার বাংলা`
   - Messy Unicode with decomposed nukta → composed, clean Unicode
   - English-only text → left alone

## Proofreading

Optional. With `ASI1_API_KEY` set, the agent also asks ASI:One (`asi1`)
for proofreading suggestions and shows them as a separate list — never
as silent rewrites. Without a key, the deterministic fix still works
and proofreading simply stays off.
