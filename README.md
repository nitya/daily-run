# your daily run

**Be a model learner. Build the habit.**

Make every day count. Build model habits, one run at a time.

A desk calendar for hands-on AI learning, with a daily developer question and a
notebook to explore. Browse dates, flip pages, and see the year in weeks.

**[Open the calendar](https://nitya.github.io/daily-run/)**

## Current preview

The three-day preview starts January 1, 2027. Before then, the calendar shows a
countdown with a **Peek at day one** button. Day one's tokenization notebook has
saved local outputs; model-call results are pending a configured author run.
Days two and three currently have placeholder solution pages.

## Run the site locally

Use Node.js 24 or later.

```sh
cd site
npm ci
npm run dev
```

Open the `/daily-run/` path shown by Astro.

## Publish notebook pages

Use Python 3.12 or later. Publishing renders saved outputs; it does not execute
notebooks or make model calls.

```sh
python -m venv .venv
source .venv/bin/activate
python -m pip install -r scripts/requirements.txt
python -m unittest discover -s scripts -p 'test_*.py'
python scripts/publish_notebooks.py
cd site
npm run build
```

Calendar content lives in `site/src/data/calendars/`. Source notebooks live under
`challenges/`; published HTML and social banners live in `site/public/`.

To run a notebook interactively, install Jupyter, IPython, and the OpenAI Python
SDK in your Python environment. Copy `.env.example` to `.env` and set your existing
Foundry endpoint, API key, and model deployment name. Keep `.env` private.
The tokenizer exercises run without Foundry; model calls require credentials and
may incur pay-as-you-go charges.

## GitHub Pages

`.github/workflows/deploy-web.yml` builds and deploys on pushes to `main`, or when
run manually. Repository **Settings > Pages > Source** must be **GitHub Actions**.
The site URL and base path are set in `site/astro.config.mjs`.

Google Analytics is optional. Set the repository Actions variable `PUBLIC_GA_ID`
to a GA4 measurement ID and rebuild to enable it. Without an ID, analytics is
disabled. Tracking respects Do Not Track and Global Privacy Control; this preview
does not include a consent banner.
