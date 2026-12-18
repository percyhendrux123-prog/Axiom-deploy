#!/usr/bin/env python3
"""A1222: validate every JSON-LD block on the site against the schema.org vocabulary (local equivalent of the validator).

Checks: block parses as JSON; every @type is a schema.org type; every property is a schema.org property whose
domainIncludes covers the node's type (or a supertype); page nodes carry dateModified; @id references inside a
page resolve to a node defined on that page or on the homepage graph.
Usage: schema_check.py <site dir or base URL> [paths...]
"""
import json, re, sys, urllib.request
from pathlib import Path

VOCAB = json.load(open(Path.home() / ".hermes/cache/scratch/schemaorg.jsonld"))["@graph"]
def short(x): return x.split(":", 1)[1] if isinstance(x, str) and x.startswith("schema:") else x
def ids(v):
    if v is None: return []
    v = v if isinstance(v, list) else [v]
    return [short(i["@id"]) for i in v]
types, sup, domains = set(), {}, {}
for n in VOCAB:
    t = n["@type"] if isinstance(n["@type"], list) else [n["@type"]]
    nid = short(n["@id"])
    if "rdfs:Class" in t:
        types.add(nid); sup[nid] = ids(n.get("rdfs:subClassOf"))
    if "rdf:Property" in t:
        domains[nid] = set(ids(n.get("schema:domainIncludes")))
def ancestors(t, seen=None):
    seen = seen or set()
    if t in seen: return seen
    seen.add(t)
    for s in sup.get(t, []): ancestors(s, seen)
    return seen

PAGE_TYPES = {"WebPage", "AboutPage", "CollectionPage"}
PATHS = ["/", "/facts/", "/proof/", "/plugins/", "/results/", "/operator-layer/", "/baton-rouge/", "/baton-rouge/free-ai-help/", "/create/", "/create/know-your-worth/"]

def fetch(base, p):
    if base.startswith("http"):
        return urllib.request.urlopen(urllib.request.Request(base.rstrip("/") + p, headers={"User-Agent": "a1222-schema-check"})).read().decode()
    return (Path(base) / p.strip("/") / "index.html").read_text() if p != "/" else (Path(base) / "index.html").read_text()

def walk(node, errs, where, defined, refs):
    if isinstance(node, list):
        for x in node: walk(x, errs, where, defined, refs)
        return
    if not isinstance(node, dict): return
    t = node.get("@type")
    if "@id" in node and len(node) > 1: defined.add(node["@id"])
    elif "@id" in node: refs.add(node["@id"])
    tl = t if isinstance(t, list) else ([t] if t else [])
    anc = set()
    for ty in tl:
        if ty not in types: errs.append(f"{where}: unknown type {ty}")
        anc |= ancestors(ty)
    for k, v in node.items():
        if k.startswith("@"): continue
        if k not in domains: errs.append(f"{where}: unknown property {k}"); continue
        if tl and not (domains[k] & anc): errs.append(f"{where}: {k} not expected on {'/'.join(tl)}")
        walk(v, errs, where, defined, refs)

def main():
    base = sys.argv[1]
    errs, total = [], 0
    home_defined = set()
    pages = {}
    for p in PATHS:
        html = fetch(base, p)
        blocks = re.findall(r'<script type="application/ld\+json">(.*?)</script>', html, re.S)
        pages[p] = []
        for b in blocks:
            total += 1
            try: pages[p].append(json.loads(b))
            except Exception as e: errs.append(f"{p}: JSON parse error {e}")
    for p, blocks in pages.items():
        defined, refs = set(), set()
        for d in blocks:
            nodes = d.get("@graph", [d])
            walk(nodes, errs, p, defined, refs)
            pg = [n for n in nodes if n.get("@type") in PAGE_TYPES]
            if not pg: errs.append(f"{p}: no page node")
            for n in pg:
                if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", n.get("dateModified", "")): errs.append(f"{p}: page node without dateModified")
        if p == "/": home_defined = defined
        pages[p] = (defined, refs)
    for p, (defined, refs) in pages.items():
        for r in refs - defined - home_defined:
            errs.append(f"{p}: @id reference not defined on the page or the homepage graph: {r}")
    print(f"blocks parsed: {total} on {len(PATHS)} pages")
    for e in errs: print("FAIL", e)
    print("RESULT", "PASS" if not errs else f"{len(errs)} problems")
    sys.exit(1 if errs else 0)

main()
