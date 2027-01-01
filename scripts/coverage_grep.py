#!/usr/bin/env python3
"""A1222/A1223 coverage grep: every defense tool and fixed count on every intended surface; stale strings gone.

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

home, facts, proof, plugins, llms, results = get("/"), get("/facts/"), get("/proof/"), get("/plugins/"), get("/llms.txt"), get("/results/")
S = {"home": visible(home), "home-ld": ld(home), "facts": visible(facts), "facts-ld": ld(facts),
     "proof": visible(proof), "proof-ld": ld(proof), "llms.txt": llms, "plugins": plugins, "results": visible(results)}
TOOLS = ["tripwire", "send-lock-kit", "caution-wet-paint", "axiom-shield", "axiom-safe-tools", "very-scary-canaries"]
CORE7 = ["home", "home-ld", "facts", "facts-ld", "proof", "proof-ld", "llms.txt"]
CHECKS = [(t, re.escape(t), CORE7) for t in TOOLS]
CHECKS += [
    ("Halo", r"Halo verifier", CORE7),
    ("17 plugins", r"17 plugins in the official Hermes Agent catalog, from 23 merged pull requests plus three direct commits \(as of Dec 28, 2026\)", ["home", "home-ld", "facts", "facts-ld", "proof", "llms.txt"]),
    ("17 on /plugins/", r"17 accepted, Oct 29 to Dec 19, 2026", ["plugins"]),
    ("repeat-pause yaml", r"plugin-catalog/repeat-pause\.yaml", ["plugins"]),
    ("wet-paint yaml", r"plugin-catalog/wet-paint\.yaml", ["plugins"]),
    ("expect yaml", r"plugin-catalog/expect\.yaml", ["plugins"]),
    ("wet-paint commit", r"commit/8680c80b05da750849b8a52a0bb6a1e7d3f8e2d5", ["plugins"]),
    ("expect commit", r"commit/108a8fec77845d40a09b889aa10dfb55f60790a0", ["plugins"]),
    ("23 merged", r"23 (merged pull requests|pull requests reviewed and merged)", ["home", "facts", "llms.txt", "proof"]),
    ("ledger 1,174", r'ledger__num">1,174<', ["home"]),
    ("ledger 1,174 results", r">1,174<", ["results"]),
    ("gate refusals", r"709(</strong><span>| )attempts to close a job without proof", ["proof", "results", "llms.txt"]),
    ("message blocks", r"42(</strong><span>| )outbound messages", ["proof", "results", "llms.txt"]),
    ("wellness 61/61", r"61 of 61", ["results"]),
    ("egress 27/27 30/30", r"27 of 27[\s\S]{0,200}30 of 30", ["results"]),
    ("alerts 31 to 18", r"from 31 to 18", ["results"]),
    ("gatekeeper", r"github\.com/percyhendrux123-prog/hermes-gatekeeper", ["home", "facts", "proof", "llms.txt"]),
    ("standing", r"github\.com/percyhendrux123-prog/hermes-standing", ["home", "facts", "proof", "llms.txt"]),
    ("coachapp", r"github\.com/percyhendrux123-prog/coachapp", ["facts", "llms.txt", "plugins"]),
    ("pkfit-lite-open", r"github\.com/percyhendrux123-prog/pkfit-lite-open", ["facts", "llms.txt"]),
    ("deploy-axiom", r"github\.com/percyhendrux123-prog/deploy-axiom\b", ["facts", "llms.txt"]),
    ("Axiom-deploy", r"github\.com/percyhendrux123-prog/Axiom-deploy", ["facts", "llms.txt"]),
    ("founder line", r"forward-deployed engineering[\s\S]{0,160}spring 2026[\s\S]{0,80}October 2026", ["facts", "facts-ld", "home-ld", "llms.txt"]),
    ("15 agents", r"(?i)fifteen AI agents plus the orchestrator[^(]{0,40}\(as of Jan(uary)? 1, 2027", ["home", "home-ld", "facts", "llms.txt"]),
    ("ledger as of", r"as of Dec 17, 2026</span>", ["home"]),
    ("public code", r"axiom-discovery-kit", ["facts", "llms.txt"]),
    ("proof log", r"github\.com/percyhendrux123-prog/axiom-proof-log", ["facts", "llms.txt"]),
    ("H2 status", r"22 of 22 attempted sends stopped; the live-model run was inconclusive under our coverage rule", ["home-ld", "facts", "facts-ld", "llms.txt", "proof"]),
    ("proof table link", r"/proof/#results", ["facts", "llms.txt"]),
    ("H1 per action", r"one action at a time", ["home", "home-ld", "facts", "facts-ld", "llms.txt", "proof"]),
    ("H1 standing", r"(?i)(approve[sd]? (once|in advance)[^.]{0,40}by name|approved in advance by name|Approved in advance)", ["home", "facts", "llms.txt", "proof"]),
    ("name bridge facts", r"<p>P\. K\. \(Percy Keith\) Stewart, founder of Deploy Axiom", ["facts"]),
    ("name bridge llms", r"Founder: P\. K\. \(Percy Keith\) Stewart", ["llms.txt"]),
    ("alternateName", r'"alternateName": "Percy Keith Stewart"', ["home-ld", "facts-ld"]),
    ("dateModified", r'"dateModified": "2027-01-01"', ["home-ld", "facts-ld"]),
    ("dateModified proof", r'"dateModified": "2026-12-28"', ["proof-ld"]),
]
STALE = [("21 merged", r"\b21 merged pull requests|\b21 pull requests reviewed"), ("132 live-model", r"132 live-model"), ("six plugins", r"(?i)six plugins|\b6 accepted"), ("sixteen agents", r"(?i)sixteen (specialist )?AI agents"), ("seventeen agents", r"(?i)\b(seventeen|17) (specialist )?AI agents"), ("twenty agents", r"(?i)twenty AI agents"), ("Nov 9 ledger", r"as of Nov 9, 2026"),
         ("verified headline", r"Is Deploy Axiom verified"), ("axioma 0.3.1", r"0\.3\.1"),
         ("13 plugins", r"(?i)\b(thirteen|13) (plugins|accepted|entries)|adding 13 plugins"), ("ledger 1180", r"\b1180\b"),
         ("16 plugins", r"(?i)\b(sixteen|16) (plugins|accepted|entries)|\b20 merged pull requests|\b20 pull requests reviewed"), ("14 plugins", r"(?i)\b(fourteen|14) (plugins|accepted|entries)|one direct commit|\b(the|a) direct commit\b"),
         ("old results ledger", r">345<|>212<|>123<"), ("independently verified", r"independently verified")]
fails, rows = 0, []
# A1227 name bridge: "Percy Keith" may appear only in these exact places; any other hit on any surface fails.
ALLOWED_PK = {"facts": [r"<p>P\. K\. \(Percy Keith\) Stewart, founder of Deploy Axiom"], "llms.txt": [r"Founder: P\. K\. \(Percy Keith\) Stewart"],
              "home-ld": [r'"alternateName": "Percy Keith Stewart"'], "facts-ld": [r'"alternateName": "Percy Keith Stewart"']}
for s, txt in S.items():
    total = len(re.findall(r"Percy Keith", txt)); allowed = sum(len(re.findall(a, txt)) for a in ALLOWED_PK.get(s, []))
    extra = total - allowed
    if extra or allowed > len(ALLOWED_PK.get(s, [])): fails += 1; rows.append(f"FAIL  Percy Keith outside the bridge  {s:9} total={total} allowed={allowed}")
    else: rows.append(f"PASS  Percy Keith bridge-only     {s:9} total={total}")
for name, rx, surfaces in CHECKS:
    for s in surfaces:
        n = len(re.findall(rx, S[s]))
        ok = n > 0; fails += not ok
        rows.append(f"{'PASS' if ok else 'FAIL'}  {name:18} {s:9} hits={n}")
for name, rx in STALE:
    for s, txt in S.items():
        n = len(re.findall(rx, txt))
        if n: fails += 1; rows.append(f"FAIL  stale {name:12} {s:9} hits={n}")
    rows.append(f"PASS  stale {name:12} absent from all surfaces" if not any(re.search(rx, t) for t in S.values()) else "")
print(f"coverage grep against {base}")
print("\n".join(r for r in rows if r))
print("RESULT", "PASS" if not fails else f"FAIL ({fails})")
sys.exit(1 if fails else 0)
