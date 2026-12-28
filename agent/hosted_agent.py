"""BanglaFix — hosted ASI:One chat agent (Agentverse).

Try the web app first: https://banglafix.vercel.app — paste Bijoy,
mixed, or messy Unicode Bangla and get clean Unicode back instantly,
no login.

Paste this into Agentverse "Create an Agent" (hosted). It does the
same fix in ASI:One chat: pasted Bangla text in, clean Unicode with
a short "what changed" list out. The fix comes from the BanglaFix
web app's public POST /api/fix endpoint, so the agent and the web
app always agree. Scope: encoding conversion and Unicode
normalisation only; spelling and grammar are left exactly as written.
"""

import json
import urllib.request
from datetime import datetime, timezone
from uuid import uuid4

from uagents import Agent, Context, Protocol
from uagents_core.contrib.protocols.chat import (
    ChatAcknowledgement,
    ChatMessage,
    EndSessionContent,
    TextContent,
    chat_protocol_spec,
)

FIX_API_URL = "https://banglafix.vercel.app/api/fix"
WEB_APP_URL = "https://banglafix.vercel.app"

agent = Agent(name="BanglaFix")
protocol = Protocol(spec=chat_protocol_spec)


def fix_text(text: str) -> dict:
    payload = json.dumps({"text": text}).encode("utf-8")
    req = urllib.request.Request(
        FIX_API_URL,
        data=payload,
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=15) as resp:
        return json.loads(resp.read().decode("utf-8"))


def build_reply(result: dict) -> str:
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
    lines += ["", f"Paste more text, or use the web app: {WEB_APP_URL}"]
    return "\n".join(lines)


@protocol.on_message(ChatMessage)
async def handle_message(ctx: Context, sender: str, msg: ChatMessage):
    await ctx.send(
        sender,
        ChatAcknowledgement(
            timestamp=datetime.now(timezone.utc), acknowledged_msg_id=msg.msg_id
        ),
    )
    text = "\n".join(
        block.text for block in (msg.content or []) if isinstance(block, TextContent)
    ).strip()

    if not text or text.lower() in {"hi", "hello", "hey", "help", "start"}:
        reply = (
            "Hi, I'm BanglaFix. Try the web app: https://banglafix.vercel.app "
            "— or paste Bangla text here and I will fix it: legacy Bijoy, "
            "mixed Bijoy + Unicode, or messy Unicode, showing exactly what "
            "changed. Spelling and grammar stay as written.\n\n"
            "Try: আমি ঢাকা\u09DF থাকি। Avgvi ‡mvbvi evsjv|"
        )
    else:
        try:
            reply = build_reply(fix_text(text))
        except Exception:
            reply = f"The fixer is busy right now — please try the web app: {WEB_APP_URL}"

    await ctx.send(
        sender,
        ChatMessage(
            timestamp=datetime.now(timezone.utc),
            msg_id=uuid4(),
            content=[
                TextContent(type="text", text=reply),
                EndSessionContent(type="end-session"),
            ],
        ),
    )


@protocol.on_message(ChatAcknowledgement)
async def handle_ack(ctx: Context, sender: str, msg: ChatAcknowledgement):
    ctx.logger.info(f"Acknowledgement from {sender}")


agent.include(protocol, publish_manifest=True)

if __name__ == "__main__":
    agent.run()
