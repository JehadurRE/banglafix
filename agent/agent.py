"""BanglaFix — ASI:One chat agent (Fetch.ai / uAgents, Agent Chat Protocol 0.3.0).

Try the web app first: https://banglafix.vercel.app — paste Bijoy,
mixed, or messy Unicode Bangla and get clean Unicode back instantly,
no login. This agent does the same fix in ASI:One chat: it takes
pasted Bangla text and returns the cleaned Unicode version with a
short "what changed" list. The deterministic fix comes from the web
app's POST /api/fix endpoint (see fixer_client.py) — the agent never
re-implements the Bijoy mapping. Scope: encoding conversion and
Unicode normalisation only; spelling and grammar are left exactly as
written.

Setup (see README.md in this folder):
  1. Copy .env.example to .env and fill in AGENT_SEED.
     Never commit .env.
  2. pip install -r requirements.txt
  3. Run the fix server (or point WEB_API_URL at the hosted one).
  4. python agent.py — copy the agent1q... address, connect the
     mailbox in the Agentverse Inspector, and test in ASI:One Chat.
"""

import os
from datetime import datetime, timezone

from dotenv import load_dotenv

from fixer_client import fix_via_web_api

load_dotenv()

from uagents import Agent, Context, Protocol
from uagents_core.contrib.protocols.chat import (
    ChatAcknowledgement,
    ChatMessage,
    EndSessionContent,
    TextContent,
    chat_protocol_spec,
)

AGENT_NAME = "BanglaFix"
AGENT_DESCRIPTION = (
    "Try it at https://banglafix.vercel.app — paste legacy Bijoy, mixed, "
    "or messy Unicode Bangla and get clean Unicode back instantly, no "
    "login. This agent does the same fix in chat: it converts the Bijoy "
    "parts to Unicode and normalizes messy Unicode, leaving spelling "
    "and grammar exactly as written."
)
WEB_API_URL = os.environ.get("WEB_API_URL", "http://localhost:8787")
WEB_APP_URL = os.environ.get("WEB_APP_URL", "https://banglafix.vercel.app").strip()


def extract_text(msg: ChatMessage) -> str:
    """Pull the plain text out of a chat message's content blocks."""
    parts = []
    for block in msg.content or []:
        if isinstance(block, TextContent):
            parts.append(block.text)
    return "\n".join(parts).strip()


def build_reply(result: dict) -> str:
    """Fixed text first, then what changed, then the next step."""
    fixed = result["fixed"]
    if not result["changed"]:
        lines = [fixed, "", "Your text is already clean Unicode — nothing to fix."]
    else:
        lines = [fixed, "", "What I changed:"]
        for step in result["steps"]:
            lines.append(f"• {step}")
        if result["detected"] == "bijoy":
            lines.append("• Detected: Bijoy / Sutonny MJ text")
        elif result["detected"] == "mixed":
            lines.append(
                "• Detected: mixed Bijoy + Unicode text — only the Bijoy "
                "parts were converted, the Unicode parts are unchanged"
            )
    if WEB_APP_URL:
        lines += ["", f"Paste more text, or use the web app: {WEB_APP_URL}"]
    return "\n".join(lines)


def now():
    return datetime.now(timezone.utc)


agent = Agent(
    name=AGENT_NAME,
    seed=os.environ.get("AGENT_SEED", "banglafix-demo-seed-change-me"),
    port=8001,
    mailbox=True,
    publish_agent_details=True,
)

protocol = Protocol("BanglaFixChat")


@protocol.on_message(model=ChatMessage)
async def handle_fix_request(ctx: Context, sender: str, msg: ChatMessage):
    await ctx.send(
        sender,
        ChatAcknowledgement(
            timestamp=now(), acknowledged_msg_id=msg.msg_id
        ),
    )

    text = extract_text(msg)
    if not text:
        reply = (
            "Hi, I'm BanglaFix. Try the web app: https://banglafix.vercel.app "
            "— or paste Bangla text here and I will fix it: legacy Bijoy, "
            "mixed Bijoy + Unicode, or messy Unicode, showing exactly what "
            "changed. Spelling and grammar stay as written.\n\n"
            "Try: আমি ঢাকা\u09DF থাকি। Avgvi ‡mvbvi evsjv|"
        )
    else:
        try:
            result = fix_via_web_api(text, WEB_API_URL)
        except Exception:
            reply = (
                "The fixer is busy right now — please try the web app instead"
                + (f": {WEB_APP_URL}" if WEB_APP_URL else ".")
            )
            await ctx.send(
                sender,
                ChatMessage(timestamp=now(), msg_id=msg.msg_id, content=[TextContent(type="text", text=reply)]),
            )
            await ctx.send(
                sender,
                ChatMessage(timestamp=now(), msg_id=msg.msg_id, content=[EndSessionContent(type="end-session")]),
            )
            return

        reply = build_reply(result)

    await ctx.send(
        sender,
        ChatMessage(timestamp=now(), msg_id=msg.msg_id, content=[TextContent(type="text", text=reply)]),
    )
    await ctx.send(
        sender,
        ChatMessage(timestamp=now(), msg_id=msg.msg_id, content=[EndSessionContent(type="end-session")]),
    )


agent.include(protocol, publish_manifest=True)

if __name__ == "__main__":
    print(f"BanglaFix agent starting (protocol {chat_protocol_spec.name} {chat_protocol_spec.version})")
    print(f"Fixer API: {WEB_API_URL}")
    agent.run()
