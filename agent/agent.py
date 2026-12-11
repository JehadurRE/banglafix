"""BanglaFix — ASI:One chat agent (Fetch.ai / uAgents, Agent Chat Protocol 0.3.0).

What it does: chats with a user on ASI:One, takes pasted Bangla text,
and returns the cleaned Unicode version with a short "what changed"
list. The deterministic fix comes from the web app's POST /api/fix
endpoint (see fixer_client.py) — the agent never re-implements the
Bijoy mapping. Proofreading is an optional, clearly-labelled extra
layer that only runs when an ASI:One API key is configured.

Setup (see README.md in this folder):
  1. Copy .env.example to .env and fill in ASI1_API_KEY (from asi1.ai)
     and AGENT_SEED. Never commit .env.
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
    "Fixes Bangla text: converts legacy Bijoy / Sutonny MJ to Unicode, "
    "normalizes messy Unicode, and proofreads Bangla."
)
WEB_API_URL = os.environ.get("WEB_API_URL", "http://localhost:8787")
WEB_APP_URL = os.environ.get("WEB_APP_URL", "").strip()
ASI1_API_KEY = os.environ.get("ASI1_API_KEY", "").strip()

SYSTEM_PROMPT = (
    "You are BanglaFix, an expert assistant for Bangla text. You only help "
    "with Bangla text: converting legacy Bijoy / Sutonny MJ to Unicode, "
    "normalising messy Unicode Bangla, and proofreading Bangla. If the user "
    "asks about any other topic, politely say you only fix Bangla text and "
    "ask them to paste Bangla text. Never invent content. Never change the "
    "meaning. Preserve English words, names, and numbers unless the user "
    "asks you to change them. Always show what you changed."
)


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
    if WEB_APP_URL:
        lines += ["", f"Paste more text, or upload a .docx on the web app: {WEB_APP_URL}"]
    return "\n".join(lines)


def proofread_suggestions(fixed_text: str) -> list:
    """Optional ASI:One proofreading. Suggestions only, never rewrites.

    Returns a list of {original, suggestion, reason} (Bangla reasons).
    Returns [] when no key is configured or the call fails.
    """
    if not ASI1_API_KEY or not fixed_text.strip():
        return []
    try:
        from openai import OpenAI

        client = OpenAI(api_key=ASI1_API_KEY, base_url="https://api.asi1.ai/v1")
        prompt = (
            "Proofread this Bangla text. Return a JSON list of suggestions only: "
            "each with the original span, the suggested span, and a one-line "
            "reason in Bangla. Do not rewrite the whole text. Do not change "
            "the meaning, the person's name, or numbers. If the text is already "
            f"correct, return an empty list. Text: \"\"\"{fixed_text}\"\"\""
        )
        resp = client.chat.completions.create(
            model="asi1",
            messages=[
                {"role": "system", "content": SYSTEM_PROMPT},
                {"role": "user", "content": prompt},
            ],
        )
        import json

        return json.loads(resp.choices[0].message.content or "[]")
    except Exception:
        return []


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
            "Paste some Bangla text and I will fix it — Bijoy / Sutonny MJ "
            "or messy Unicode, and I will show you exactly what changed."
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
        suggestions = proofread_suggestions(result["fixed"])
        if suggestions:
            reply += "\n\nProofreading suggestions:"
            for s in suggestions[:5]:
                reply += (
                    f"\n• “{s.get('original', '')}” → “{s.get('suggestion', '')}”"
                    f" — {s.get('reason', '')}"
                )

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
    print("Proofreading:", "enabled (ASI:One)" if ASI1_API_KEY else "off — set ASI1_API_KEY to enable")
    agent.run()
