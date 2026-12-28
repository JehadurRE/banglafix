# BanglaFix agent

**Try the web app first: <https://banglafix.vercel.app>** — paste
legacy Bijoy, mixed Bijoy + Unicode, or messy Unicode Bangla and get
clean Unicode back instantly, with the converted parts highlighted
and no login.

This folder is the same fixer as an ASI:One chat agent: it takes
pasted Bangla text in chat and returns clean Unicode with a short
"what changed" list. It never re-implements the Bijoy mapping —
every fix comes from the web app's `POST /api/fix` endpoint (the
same fixer the web app uses), so the agent and the web app always
agree. Scope: encoding conversion and Unicode normalisation only;
spelling and grammar are left exactly as written.

## Run it

```bash
cp .env.example .env   # fill in AGENT_SEED (yours, never shared)
pip install -r requirements.txt
node ../server/fix-server.mjs   # in another terminal, or point WEB_API_URL at a hosted one
python agent.py
```

Copy the `agent1q...` address from the startup log.

## Register it

1. Open the Agentverse Inspector URL from the log → **Connect → Mailbox**.
   Expect `Manifest published successfully: AgentChatProtocol` and
   `Registration on Almanac API successful`. The "not enough funds to
   register on Almanac contract" warning is normal — API-only
   registration needs no FET. Do not fund a wallet.
2. Fill in the Agentverse profile: name **BanglaFix**, handle
   `@banglafix`, description: *"Try it at https://banglafix.vercel.app
   — paste legacy Bijoy, mixed, or messy Unicode Bangla and get clean
   Unicode back instantly, no login. This agent does the same fix in
   chat: it converts the Bijoy parts to Unicode and normalizes messy
   Unicode, leaving spelling and grammar exactly as written."*
3. Test in ASI:One Chat (chat.asi1.ai):
   - `Convert this Bijoy text to Unicode: Avgvi ‡mvbvi evsjv` → expect `আমার সোনার বাংলা`
   - Mixed Bijoy + Unicode → only the Bijoy parts convert; the Unicode parts come back unchanged
   - Messy Unicode with decomposed nukta → composed, clean Unicode
   - English-only text → left alone
