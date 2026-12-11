"""Publish executed notebooks as lightweight, themed HTML pages for GitHub Pages.

Notebooks are never executed here; the author's saved outputs are published as-is.
Calendar entries without a notebook yet get a "still cooking" placeholder page.
Run `python scripts/publish_notebooks.py` after saving notebook outputs or editing
calendar JSON. This also regenerates each page's visible and social PNG banner.
Install dependencies with `pip install -r scripts/requirements.txt`.
"""
from __future__ import annotations

import html
import json
import re
from pathlib import Path

from nbconvert import HTMLExporter
from pygments.formatters import HtmlFormatter
from social_banner import render_banner

ROOT = Path(__file__).resolve().parents[1]
CHALLENGES = ROOT / "challenges"
SITE = ROOT / "site"
OUT = SITE / "public" / "notebooks"
BASE = "/daily-run/"
REPO = "https://github.com/nitya/daily-run"
ORIGIN = "https://nitya.github.io"

SECRET_PATTERNS = [re.compile(p) for p in (r"AZURE_AI_API_KEY\s*=\s*\S{8,}", r"api[-_]?key[\"']?\s*[:=]\s*[\"'][A-Za-z0-9]{20,}", r"sk-[A-Za-z0-9]{20,}")]

CSS = """
:root{--soft:var(--ink-soft);--card:var(--paper);--grad:var(--ai-grad);
--mono:ui-monospace,"SF Mono",Menlo,Consolas,monospace;--heading:var(--font-sans)}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:1.0625rem/1.7 var(--font-sans)}
a{color:var(--accent)}:focus-visible{outline:3px solid var(--accent);outline-offset:3px;border-radius:4px}
.wrap{width:min(860px,100% - 2rem);margin-inline:auto}
.top{display:flex;justify-content:space-between;align-items:center;gap:1rem;flex-wrap:wrap;padding:1rem 0;border-bottom:1px solid var(--edge)}
.top .theme-control{margin:0}
.mark{font:700 1.5rem/1 var(--heading);text-decoration:none;color:var(--ink)}.mark b{background:var(--grad);color:#fff;border-radius:.16em;padding:0 .08em .04em;margin:0 .03em;font-weight:700}
.mark span{margin-left:.2em;font-weight:400;color:var(--accent)}
.back{font-size:.95rem;min-height:44px;display:inline-flex;align-items:center}
main{padding:1.5rem 0 3rem}
.solution-banner{display:block;width:100%;height:auto;border-radius:14px;margin:0 0 2rem}
.jp-Cell{margin:1.25rem 0}
.jp-MarkdownCell h1{font:700 clamp(2rem,6vw,3rem)/1.15 var(--heading);letter-spacing:-.025em;margin:.5rem 0 .75rem}
.jp-MarkdownCell h2{font:650 1.6rem/1.3 var(--heading);margin:2.5rem 0 .5rem;padding-top:1rem;border-top:1px dashed var(--edge);scroll-margin-top:1rem}
.jp-MarkdownCell h3{font:650 1.25rem/1.4 var(--heading)}
.jp-MarkdownCell p,.jp-MarkdownCell li{max-width:68ch}
.jp-MarkdownCell blockquote{margin:1rem 0;padding:.75rem 1rem;background:var(--card);border-left:4px solid var(--accent);border-radius:0 12px 12px 0}
.jp-MarkdownCell code,.jp-MarkdownCell pre{font-family:var(--mono);font-size:.92em;background:var(--code-tint);border-radius:4px;padding:.05em .3em}
.jp-InputArea,.jp-OutputArea{display:block}
.jp-InputPrompt,.jp-OutputPrompt{display:none}
.jp-CodeCell .jp-InputArea .highlight{background:#17212b;color:#f4f8fc;border-radius:14px 14px 0 0;padding:.9rem 1rem;overflow-x:auto}
.jp-CodeCell .jp-InputArea pre{margin:0;font:0.86rem/1.55 var(--mono)}
.jp-CodeCell .jp-OutputArea{background:var(--card);border:1px solid var(--edge);border-top:0;border-radius:0 0 14px 14px;padding:.75rem 1rem;overflow-x:auto}
.jp-CodeCell .jp-OutputArea:empty{display:none}
.jp-OutputArea pre{margin:0;font:0.86rem/1.5 var(--mono);white-space:pre-wrap}
.jp-RenderedHTMLCommon table{border-collapse:collapse}
.cell-tag{display:inline-block;font:600 .75rem/1 var(--mono);text-transform:uppercase;letter-spacing:.1em;color:var(--soft);margin-bottom:.35rem}
.pending{color:var(--accent);background:var(--code-tint);border-radius:6px;padding:.1rem .4rem}
footer{border-top:1px solid var(--edge);padding:1.5rem 0 3rem;color:var(--soft);font-size:.95rem}
footer ol{padding-left:1.25rem}
.cooking{text-align:center;padding:4rem 0}.cooking h1{font:700 clamp(2rem,6vw,3rem)/1.2 var(--heading)}
@media(max-width:540px){.top{flex-wrap:wrap}.top .theme-control{width:100%;margin:0}.jp-MarkdownCell h1{overflow-wrap:anywhere}}
@media (prefers-reduced-motion:no-preference){main{animation:in .5s cubic-bezier(.2,.9,.2,1) both}@keyframes in{from{opacity:0;transform:translateY(10px)}}}
"""
# Dark code blocks use a dark pygments theme.
PYG = HtmlFormatter(style="monokai").get_style_defs(".highlight")


def page(title: str, description: str, body: str, back: str, slug: str, banner_alt: str) -> str:
    canonical = f"{ORIGIN}{BASE}notebooks/{slug}.html"
    banner = f"{BASE}social/{slug}.png"
    share_banner = f"{ORIGIN}{BASE}social/{slug}-dark.png"
    escape = lambda value: html.escape(value, quote=True)
    return f"""<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>{html.escape(title)} · daily-run</title><meta name="description" content="{html.escape(description)}">
<link rel="canonical" href="{escape(canonical)}">
<meta property="og:type" content="article"><meta property="og:site_name" content="your daily run">
<meta property="og:title" content="{escape(title)}"><meta property="og:description" content="{escape(description)}">
<meta property="og:url" content="{escape(canonical)}"><meta property="og:image" content="{escape(share_banner)}">
<meta property="og:image:type" content="image/png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta property="og:image:alt" content="{escape(banner_alt)}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="{escape(title)}">
<meta name="twitter:description" content="{escape(description)}"><meta name="twitter:image" content="{escape(share_banner)}">
<meta name="twitter:image:alt" content="{escape(banner_alt)}">
<meta name="theme-color" content="#f5f8fc"><link rel="icon" href="{BASE}favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="{BASE}theme.css"><script src="{BASE}theme.js"></script><script defer src="{BASE}analytics.js"></script>
<style>{CSS}{PYG}.highlight .err{{background:none}}</style></head>
<body><div class="wrap">
<header class="top"><a class="mark" href="{BASE}" aria-label="daily-run home">d<b>ai</b>ly<span>run</span></a>
<a class="back" href="{back}"><svg class="icon" aria-hidden="true"><use href="{BASE}icons.svg#arrow-left"/></svg>&nbsp; Back to the calendar</a>
<div class="theme-control" role="group" aria-label="Color theme">
<button type="button" class="theme-option" data-theme-option="light" data-track="select_theme" data-track-theme="light" aria-pressed="false" title="Light mode"><svg class="icon" aria-hidden="true"><use href="{BASE}icons.svg#sun"/></svg>Light</button>
<button type="button" class="theme-option" data-theme-option="dark" data-track="select_theme" data-track-theme="dark" aria-pressed="false" title="Dark mode"><svg class="icon" aria-hidden="true"><use href="{BASE}icons.svg#moon"/></svg>Dark</button>
<button type="button" class="theme-option" data-theme-option="system" data-track="select_theme" data-track-theme="system" aria-pressed="true" title="Follow system theme"><svg class="icon" aria-hidden="true"><use href="{BASE}icons.svg#desktop"/></svg>Auto</button>
</div></header>
<main><picture><source data-theme-image media="(prefers-color-scheme: dark)" srcset="{escape(banner.replace('.png', '-dark.png'))}">
<img class="solution-banner" src="{escape(banner)}" width="1200" height="630" alt="{escape(banner_alt)}"></picture>{body}</main>
<footer><h2>Run it yourself</h2><ol>
<li>Fork <a href="{REPO}">nitya/daily-run</a> and open it locally or in a codespace.</li>
<li>Copy <code>.env.example</code> to <code>.env</code> and set your Foundry endpoint, API key and model deployment. Model calls use pay-as-you-go billing.</li>
<li>Open this challenge's notebook, run all cells, then make the <b>Your turn</b> cell your own.</li></ol></footer>
</div></body></html>"""


def calendar_entries() -> dict[str, dict]:
    entries = {}
    for f in sorted((SITE / "src/data/calendars").glob("*.json")):
        for run, entry in enumerate(json.loads(f.read_text())["entries"], start=1):
            entries.setdefault(entry["notebook"], {**entry, "run": run})
    return entries


def publish() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    exporter = HTMLExporter(template_name="basic")
    exporter.exclude_input_prompt = True
    exporter.exclude_output_prompt = True
    entries = calendar_entries()
    for slug, entry in entries.items():
        render_banner(entry, entry["run"], SITE / "public" / "social" / f"{slug}.png")
        render_banner(entry, entry["run"], SITE / "public" / "social" / f"{slug}-dark.png", dark=True)
    published = set()
    for nb_path in sorted(CHALLENGES.glob("day-*/notebook.ipynb")):
        slug = nb_path.parent.name
        body, _ = exporter.from_filename(str(nb_path))
        for pat in SECRET_PATTERNS:
            if pat.search(body):
                raise SystemExit(f"Refusing to publish {slug}: output looks like it contains a secret ({pat.pattern})")
        body = body.replace("⏸", '<span class="pending">⏸ pending</span>')
        if slug not in entries:
            raise SystemExit(f"Add {slug} to a calendar before publishing its solution banner")
        entry = entries[slug]
        back = f"{BASE}?d={entry['date']}"
        alt = f"{entry['date']} · {entry['technique']} · {entry['question']}"
        (OUT / f"{slug}.html").write_text(page(entry["question"], entry["teaser"], body, back, slug, alt))
        published.add(slug)
        print(f"published {slug}")
    for slug, entry in entries.items():
        if slug in published:
            continue
        date = entry["date"]
        body = f'<section class="cooking"><p class="cell-tag">still cooking</p><h1>This run is still in the oven.</h1><p>The notebook for this day will be published soon. Check back on {date}.</p></section>'
        alt = f"{date} · {entry['technique']} · {entry['question']}"
        (OUT / f"{slug}.html").write_text(page(entry["question"], entry["teaser"], body, f"{BASE}?d={date}", slug, alt))
        print(f"placeholder {slug}")


if __name__ == "__main__":
    publish()
