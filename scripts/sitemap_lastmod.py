#!/usr/bin/env python3
"""Set every sitemap <lastmod> to the date its page source last changed (A1222, H125 L1).

    python3 scripts/sitemap_lastmod.py          # rewrite sitemap.xml in place
    python3 scripts/sitemap_lastmod.py --check  # exit 1 if any lastmod is stale

A page with uncommitted edits counts as changed today (local date). Otherwise the date is the
committer date of the last commit that touched the page's index.html.
"""
import datetime, re, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE = "https://deployaxiom.com"

def source(path: str) -> str:
    rel = path.strip("/")
    return f"{rel}/index.html" if rel else "index.html"

def changed_on(f: str) -> str:
    dirty = subprocess.run(["git", "-C", str(ROOT), "status", "--porcelain", "--", f], capture_output=True, text=True).stdout.strip()
    if dirty:
        return datetime.date.today().isoformat()
    out = subprocess.run(["git", "-C", str(ROOT), "log", "-1", "--format=%cs", "--", f], capture_output=True, text=True).stdout.strip()
    if not out:
        sys.exit(f"no history for {f}")
    return out

def main() -> None:
    sm = ROOT / "sitemap.xml"
    text = sm.read_text()
    stale = []
    def fix(m):
        loc, old = m.group(1), m.group(2)
        f = source(loc[len(SITE):])
        if not (ROOT / f).exists():
            sys.exit(f"missing page source {f}")
        new = changed_on(f)
        if new != old:
            stale.append((loc, old, new))
        return f"<url><loc>{loc}</loc><lastmod>{new}</lastmod></url>"
    out = re.sub(r"<url><loc>([^<]+)</loc><lastmod>([^<]+)</lastmod></url>", fix, text)
    for loc, old, new in stale:
        print(f"{old} -> {new}  {loc}")
    if "--check" in sys.argv:
        sys.exit(1 if stale else 0)
    sm.write_text(out)

if __name__ == "__main__":
    main()
