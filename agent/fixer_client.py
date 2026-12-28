"""BanglaFix agent — client for the fixer API.

The agent never re-implements Bijoy conversion. It calls the same
POST /api/fix endpoint (served by server/fix-server.mjs, which runs the
shared fixer the web app uses), so the agent and the web app always
return the same cleaned text for the same input.

Pure standard library: no uagents import here, so this module can be
tested on its own. agent.py imports it for the chat workflow.
"""

import json
import os
import urllib.request


def fix_via_web_api(text, api_url=None):
    """Send text to the fixer API and return its result dict.

    Result keys: input, fixed, detected (bijoy | mixed | unicode |
    other | empty), steps, changed, changes, changedWords, segments
    (converted / normalized / unchanged spans of the result). Raises on network/HTTP errors so the caller can
    reply with a friendly fallback instead of a wrong answer.
    """
    base = (api_url or os.environ.get("WEB_API_URL", "http://localhost:8787")).rstrip("/")
    url = base + "/api/fix"
    payload = json.dumps({"text": text}).encode("utf-8")
    req = urllib.request.Request(
        url, data=payload, headers={"Content-Type": "application/json"}, method="POST"
    )
    with urllib.request.urlopen(req, timeout=10) as resp:
        return json.loads(resp.read().decode("utf-8"))
