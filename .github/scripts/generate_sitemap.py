#!/usr/bin/env python3
"""Regenerate sitemap.xml from the site's index.html pages.

Run by .github/workflows/generate-sitemap.yml on every push to main.
Rules:
- Every index.html page is listed, except pages whose robots meta
  says noindex (e.g. embed/) and anything under a dot/underscore folder.
- Existing entries keep their order, changefreq and priority, so a
  hand-tuned value in sitemap.xml survives regeneration.
- lastmod is the later of the existing value and the date of the last
  commit that touched the page, so it never moves backwards.
- New pages get defaults by type/depth and are appended alphabetically.
"""

import datetime
import re
import subprocess
import sys
import xml.etree.ElementTree as ET
from pathlib import Path
from xml.sax.saxutils import escape

BASE_URL = "https://feecalculator.github.io/fee-calculator/"
ROOT = Path(__file__).resolve().parents[2]
SITEMAP = ROOT / "sitemap.xml"

POLICY_PAGES = {
    "about",
    "affiliate-disclosure",
    "contact",
    "cookie-policy",
    "corrections-policy",
    "disclaimer",
    "editorial-policy",
    "privacy",
    "terms",
}

ROBOTS_META = re.compile(
    r'<meta[^>]+name=["\']robots["\'][^>]+content=["\']([^"\']*)'
    r'|<meta[^>]+content=["\']([^"\']*)["\'][^>]+name=["\']robots["\']',
    re.IGNORECASE,
)


def existing_entries():
    """Return {loc: {lastmod, changefreq, priority, order}} from sitemap.xml."""
    entries = {}
    if not SITEMAP.exists():
        return entries
    try:
        root = ET.parse(SITEMAP).getroot()
    except ET.ParseError:
        return entries
    for url_el in root.iter():
        if not url_el.tag.endswith("}url") and url_el.tag != "url":
            continue
        fields = {}
        for child in url_el:
            fields[child.tag.rsplit("}", 1)[-1]] = (child.text or "").strip()
        loc = fields.get("loc")
        if loc:
            fields["order"] = len(entries)
            entries[loc] = fields
    return entries


def is_noindex(html):
    for match in ROBOTS_META.finditer(html):
        content = match.group(1) or match.group(2) or ""
        if "noindex" in content.lower():
            return True
    return False


def git_lastmod(path):
    result = subprocess.run(
        ["git", "log", "-1", "--format=%cs", "--", str(path.relative_to(ROOT))],
        cwd=ROOT,
        capture_output=True,
        text=True,
        check=False,
    )
    date = result.stdout.strip()
    return date or None


def defaults(slug, depth):
    if depth == 0:
        return "weekly", "1.0"
    if slug in POLICY_PAGES:
        return "yearly", "0.3"
    if depth == 1:
        return "monthly", "0.7"
    return "monthly", "0.6"


def main():
    existing = existing_entries()
    pages = []
    for path in sorted(ROOT.rglob("index.html")):
        rel_dir = path.parent.relative_to(ROOT)
        parts = () if str(rel_dir) == "." else rel_dir.parts
        if any(part.startswith((".", "_")) for part in parts):
            continue
        html = path.read_text(encoding="utf-8", errors="ignore")
        if is_noindex(html):
            continue
        url = BASE_URL + ("/".join(parts) + "/" if parts else "")
        slug = parts[-1] if parts else ""
        changefreq, priority = defaults(slug, len(parts))
        old = existing.get(url, {})
        changefreq = old.get("changefreq") or changefreq
        priority = old.get("priority") or priority
        dates = [d for d in (old.get("lastmod"), git_lastmod(path)) if d]
        lastmod = max(dates) if dates else datetime.date.today().isoformat()
        if url in existing:
            sort_key = (0, existing[url]["order"], "")
        else:
            sort_key = (1, 0, url)
        pages.append((sort_key, url, lastmod, changefreq, priority))

    urls = [page[1] for page in pages]
    if BASE_URL not in urls:
        print("error: homepage index.html not found", file=sys.stderr)
        return 1
    if len(urls) != len(set(urls)):
        print("error: duplicate URLs generated", file=sys.stderr)
        return 1

    pages.sort(key=lambda page: page[0])
    lines = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ]
    for _, url, lastmod, changefreq, priority in pages:
        lines.append(
            "  <url><loc>{}</loc><lastmod>{}</lastmod>"
            "<changefreq>{}</changefreq><priority>{}</priority></url>".format(
                escape(url), lastmod, changefreq, priority
            )
        )
    lines.append("</urlset>")
    output = "\n".join(lines) + "\n"

    added = [url for url in urls if url not in existing]
    removed = [url for url in existing if url not in urls]
    for url in added:
        print("added:   " + url)
    for url in removed:
        print("removed: " + url)

    if SITEMAP.exists() and SITEMAP.read_text(encoding="utf-8") == output:
        print("sitemap.xml already up to date ({} URLs)".format(len(urls)))
        return 0
    SITEMAP.write_text(output, encoding="utf-8")
    print("sitemap.xml regenerated with {} URLs".format(len(urls)))
    return 0


if __name__ == "__main__":
    sys.exit(main())
