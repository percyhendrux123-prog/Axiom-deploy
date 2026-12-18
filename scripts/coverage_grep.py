#!/usr/bin/env python3
"""A1222 coverage grep: every defense tool and fixed count on every intended surface; stale strings gone.

    python3 coverage_grep.py https://deployaxiom.com            # after a deploy
    python3 coverage_grep.py https://a1222-fix-pass--axiom-deploy.netlify.app
Surfaces: Home HTML, Home JSON-LD, /facts/ HTML, /facts/ JSON-LD, /proof/ HTML, /proof/ JSON-LD, llms.txt.
"""
import re, sys, urllib.request, json

base = sys.argv[1].rstrip("/")
def get(p):
    return urllib.request.urlopen(urllib.request.Request(base + p + ("?a1222" if not p.endswith(".txt") else ""), headers={"User-Agent": "a1222-coverage"})).read().decode()
def ld(html): return " ".join(re.findall(r'<script type="application/ld\+json">(.*?)</script>', html, re.S))
def visible(html): return re.sub(r"<script.*?</script>", " ", html, flags=re.S)

home, facts, proof, plugins, llms = get("/"), get("/facts/"), get("/proof/"), get("/plugins/"), get("/llms.txt")
S = {"home": visible(home), "home-ld": ld(home), "facts": visible(facts), "facts-ld": ld(facts),
     "proof": visible(proof), "proof-ld": ld(proof), "llms.txt": llms}
TOOLS = ["tripwire", "send-lock-kit", "caution-wet-paint", "axiom-shield", "axiom-safe-tools", "very-scary-canaries"]
CHECKS = [(t, re.escape(t), list(S)) for t in TOOLS]
CHECKS += [
    ("Halo", r"Halo verifier", list(S)),
    ("13 plugins", r"(?i)\b(thirteen|13) (plugins|accepted|entries)|adding 13 plugins", ["home", "facts", "proof", "llms.txt"]),
    ("20 merged", r"20 (merged changes|changes reviewed and merged)", ["home", "facts", "llms.txt", "proof"]),
    ("17 agents", r"(?i)seventeen AI agents plus the orchestrator", ["home", "home-ld", "facts", "llms.txt"]),
    ("ledger as of", r"as of Dec 17, 2026</span>", ["home"]),
    ("public code", r"axiom-discovery-kit", ["facts", "llms.txt"]),
    ("H2 status", r"22 of 22 attempted sends stopped; the live-model run was inconclusive under our coverage rule", ["home-ld", "facts", "facts-ld", "llms.txt", "proof"]),
    ("proof table link", r"/proof/#results", ["facts", "llms.txt"]),
    ("H1 per action", r"one action at a time", ["home", "home-ld", "facts", "facts-ld", "llms.txt", "proof"]),
    ("H1 standing", r"(?i)(approve[sd]? (once|in advance)[^.]{0,40}by name|approved in advance by name|Approved in advance)", ["home", "facts", "llms.txt", "proof"]),
    ("dateModified", r'"dateModified": "2026-12-17"', ["home-ld", "facts-ld", "proof-ld"]),
]
STALE = [("132 live-model", r"132 live-model"), ("six plugins", r"(?i)six plugins|6 accepted"), ("sixteen agents", r"(?i)sixteen (specialist )?AI agents"), ("twenty agents", r"(?i)twenty AI agents"), ("Nov 9 ledger", r"as of Nov 9, 2026"),
         ("verified headline", r"Is Deploy Axiom verified"), ("axioma 0.3.1", r"0\.3\.1")]
fails, rows = 0, []
for name, rx, surfaces in CHECKS:
    for s in surfaces:
        n = len(re.findall(rx, S[s]))
        ok = n > 0; fails += not ok
        rows.append(f"{'PASS' if ok else 'FAIL'}  {name:18} {s:9} hits={n}")
for name, rx in STALE:
    for s, txt in list(S.items()) + [("plugins", plugins)]:
        n = len(re.findall(rx, txt))
        if n: fails += 1; rows.append(f"FAIL  stale {name:12} {s:9} hits={n}")
    rows.append(f"PASS  stale {name:12} absent from all surfaces" if not any(re.search(rx, t) for t in list(S.values()) + [plugins]) else "")
print(f"coverage grep against {base}")
print("\n".join(r for r in rows if r))
print("RESULT", "PASS" if not fails else f"FAIL ({fails})")
sys.exit(1 if fails else 0)
