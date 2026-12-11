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

# Dark code blocks use a dark pygments theme.
PYG = HtmlFormatter(style="monokai").get_style_defs(".highlight")


def notebook_exporter() -> HTMLExporter:
    return HTMLExporter(
        template_name="basic",
        exclude_input_prompt=True,
        exclude_output_prompt=True,
        raw_template="""{% extends 'classic/base.html.j2' %}
{% block output_group %}
<div class="notebook-output-label">Saved output</div>
{{ super() }}
{% endblock output_group %}""",
    )


def page(title: str, description: str, body: str, back: str, slug: str, banner_alt: str) -> str:
    canonical = f"{ORIGIN}{BASE}notebooks/{slug}.html"
    banner = f"{BASE}social/{slug}-dark.png"
    share_banner = f"{ORIGIN}{banner}"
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
<style>{PYG}.highlight .err{{background:none}}</style>
<link rel="stylesheet" href="{BASE}notebook.css"><script defer src="{BASE}notebook.js"></script></head>
<body><div class="wrap">
<header class="top"><a class="mark" href="{BASE}" aria-label="daily-run home">d<b>ai</b>ly<span>run</span></a>
<a class="back" href="{back}"><svg class="icon" aria-hidden="true"><use href="{BASE}icons.svg#arrow-left"/></svg>&nbsp; Back to the calendar</a>
<div class="theme-control" role="group" aria-label="Color theme">
<button type="button" class="theme-option" data-theme-option="light" data-track="select_theme" data-track-theme="light" aria-pressed="false" title="Light mode"><svg class="icon" aria-hidden="true"><use href="{BASE}icons.svg#sun"/></svg>Light</button>
<button type="button" class="theme-option" data-theme-option="dark" data-track="select_theme" data-track-theme="dark" aria-pressed="false" title="Dark mode"><svg class="icon" aria-hidden="true"><use href="{BASE}icons.svg#moon"/></svg>Dark</button>
<button type="button" class="theme-option" data-theme-option="system" data-track="select_theme" data-track-theme="system" aria-pressed="true" title="Follow system theme"><svg class="icon" aria-hidden="true"><use href="{BASE}icons.svg#desktop"/></svg>Auto</button>
</div></header>
<main><img class="solution-banner" src="{escape(banner)}" width="1200" height="630" alt="{escape(banner_alt)}">{body}</main>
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


def banner_description(entry: dict) -> str:
    return f"{entry['date']} · {entry['technique']} · {entry['question']} {entry['bannerQuip']}"


def publish() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    exporter = notebook_exporter()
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
        alt = banner_description(entry)
        (OUT / f"{slug}.html").write_text(page(entry["question"], entry["teaser"], body, back, slug, alt))
        published.add(slug)
        print(f"published {slug}")
    for slug, entry in entries.items():
        if slug in published:
            continue
        date = entry["date"]
        body = f'<section class="cooking"><p class="cell-tag">still cooking</p><h1>This run is still in the oven.</h1><p>The notebook for this day will be published soon. Check back on {date}.</p></section>'
        alt = banner_description(entry)
        (OUT / f"{slug}.html").write_text(page(entry["question"], entry["teaser"], body, f"{BASE}?d={date}", slug, alt))
        print(f"placeholder {slug}")


if __name__ == "__main__":
    publish()
