"""Verify the agent's fix path returns the same cleaned text as the web app.

Starts the real fix server (the same POST /api/fix the web app uses),
calls the agent's own fixer_client.fix_via_web_api on the canonical
samples, and asserts the exact cleaned results. Run: python test_agent.py
"""
import json
import subprocess
import sys
import time
import urllib.request
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
PORT = 8790
API = f"http://localhost:{PORT}"

# Samples use explicit escapes: \u09DC = ড়, \u09DF = য় (composed),
# \u09A1\u09BC = ড + nukta, \u09AF\u09BC = য + nukta (decomposed).
CASES = [
    ("Avgvi ‡mvbvi evsjv", "আমার সোনার বাংলা", "bijoy"),
    ("আমার বা\u09A1\u09BCি ঢাকা। তোমা\u09AF\u09BC ভালোবাসি।",
     "আমার বা\u09DCি ঢাকা। তোমা\u09DF ভালোবাসি।", "unicode"),
    ("আমার সোনার বাংলা, আমি তোমা\u09DF ভালোবাসি।",
     "আমার সোনার বাংলা, আমি তোমা\u09DF ভালোবাসি।", "unicode"),
    ("আমি ঢাকা\u09DF থাকি। Avgvi ‡mvbvi evsjv| আমি তোমা\u09DF ভালোবাসি।",
     "আমি ঢাকা\u09DF থাকি। আমার সোনার বাংলা। আমি তোমা\u09DF ভালোবাসি।", "mixed"),
    ("Hello world, this is English only.",
     "Hello world, this is English only.", "other"),
]


def wait_for_health(timeout=20):
    deadline = time.time() + timeout
    while time.time() < deadline:
        try:
            with urllib.request.urlopen(API + "/health", timeout=2) as r:
                if json.loads(r.read())["ok"]:
                    return True
        except Exception:
            time.sleep(0.5)
    return False


def main():
    sys.path.insert(0, str(HERE))
    from fixer_client import fix_via_web_api

    server = subprocess.Popen(
        ["node", str(ROOT / "server" / "fix-server.mjs")],
        env={"PORT": str(PORT), "PATH": "/usr/bin:/bin:/usr/local/bin"},
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    try:
        assert wait_for_health(), "fix server did not start"
        for text, expected_fixed, expected_detected in CASES:
            result = fix_via_web_api(text, API)
            assert result["fixed"] == expected_fixed, (
                f"agent fix mismatch for {text!r}: got {result['fixed']!r}, "
                f"expected {expected_fixed!r}"
            )
            assert result["detected"] == expected_detected, (
                f"agent detection mismatch for {text!r}: got {result['detected']!r}"
            )
            print(f"  ok: {text[:28]!r} -> {result['fixed'][:28]!r} [{result['detected']}]")
        print("agent test: all passed — agent returns the same cleaned text as the web app")
    finally:
        server.terminate()
        server.wait(timeout=5)


if __name__ == "__main__":
    main()
