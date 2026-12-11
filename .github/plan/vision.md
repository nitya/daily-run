# Original v1 plan

> This is the original plan for v1. Some details have changed since then; see
> [roadmap.md](roadmap.md) for current status.

## Goal

Create a new public repository, `nitya/daily-run`, which also hosts its GitHub Pages site. Each day of the calendar poses a familiar developer question, such as "Can AI design a sweater?" or "How does tokenization work?". A QR code opens a published HTML version of a notebook that answers the question by building something, observing it, breaking it and fixing it. The notebook contains the author's real outputs.

People can learn without access to a model by reading the published notebook. People who want to try it fork the repository, run setup to create `.env` for their own Foundry project, and run the notebook against pay-as-you-go (PAYG) models.

## Confirmed requirements

- **Name and brand:** `daily-run`. The wordmark subtly accents **ai** in d**ai**ly. "Run" refers to running a notebook and to the daily habit.
- **Calendar:** Content comes from JSON and renders through a reusable default template. Future calendars can be added with new data files or templates.
- **Default card:** Shows the date, weekday, the challenge as a developer question, and a QR code linking to the published notebook.
- **Navigation:** Opens on today's date in local time. Visitors can browse all dates with previous/next buttons and a date picker.
- **Notebook location:** Notebooks live in `challenges/` in this repository. Each challenge fits in one notebook.
- **Models:** Running the notebooks requires a Foundry account. Notebooks use only Foundry PAYG models.
- **Publishing:** The author runs each notebook. The executed notebook is converted to HTML and published on GitHub Pages as the QR destination.
- **Learner path:** Fork the repository, run setup to create `.env`, then run the notebook.
- **Notebook cells:** A cell shows latency and cost from the author's run. An empty "your turn" cell invites learners to try a variation.
- **Teaching approach:** Uses constructionism (learn by building) and debugging (observe, hypothesize, break, fix). Each notebook teaches one technique that makes models more effective and feels magical.
- **Site quality:** Responsive, with creative animations and transitions. Target Lighthouse 100 in all four categories on mobile and desktop, and report the measured scores.

## Repository layout

```
daily-run/
  challenges/
    day-01-tokenization/
      notebook.ipynb        # executed by the author, committed with outputs
      challenge.json        # question, date, model, learning goal, teaser
    ...
  setup/                    # setup script: Foundry endpoint/key/deployments -> .env
  .env.example
  requirements.txt          # pinned notebook dependencies
  site/                     # Astro static site
    src/data/calendars/default.json   # generated or curated calendar entries
    src/templates/          # default day-card template plus a registry
    src/pages/              # calendar routes
    public/notebooks/       # generated HTML notebooks (built, not hand-edited)
  scripts/
    publish_notebooks.py    # nbconvert executed notebooks to themed HTML
    build_calendar.py       # challenge.json files to calendar JSON entries
  .github/workflows/deploy.yml
```

## Notebook pattern

Each notebook follows the same teaching structure:

1. **The question:** The familiar developer question and why it matters.
2. **Build it naively:** The smallest working attempt, using a real PAYG model call.
3. **Observe and debug:** Show the surprising or failing output, form a hypothesis, then inspect tokens, logprobs, structure or another relevant signal.
4. **The spell:** Apply one technique, such as structured outputs, few-shot examples, tool calling, self-checks or tokenizer awareness, then compare before and after.
5. **The author's run:** A summary cell with latency, token counts and estimated cost. Pricing comes from a dated constant labeled with its source.
6. **Your turn:** An empty cell with a nudge such as "Change X and predict what happens".
7. **Takeaway:** One sentence the learner can reuse.

Notebook rules:

- Use a shared `.env` loader and one small helper for model calls, timing and usage capture. Keep the helper in the repository, not hidden in a package.
- Notebooks fail with a clear message when `.env` is missing. Publishing never requires a learner's key.
- Executed outputs are checked in. Before committing, check outputs and metadata for keys, endpoints and personal data.

## Starter challenges

Seven sample challenges will cover consecutive dates around launch. Each is a familiar question that leads to one memorable technique:

1. **How does tokenization work?** Count and visualize tokens, then explain why spelling and arithmetic can break.
2. **Can AI design a sweater?** Turn a free-form description into a structured pattern with JSON-schema output, then render it as a pixel grid.
3. **Why does the same prompt give different answers?** Explore temperature, seeds and sampling.
4. **Can a model check its own work?** Generate, critique and revise, then compare results.
5. **How do I get a model to call my code?** Build a tool-calling loop around a small local function.
6. **Why did my long prompt get ignored?** Compare instruction placement and how the model uses context.
7. **Which model should I use?** Run one task on two PAYG models and compare quality, latency and cost.

The author will run every notebook against real Foundry PAYG deployments before publishing.

## Site design

- **Stack:** Astro static output, TypeScript and plain CSS. A small navigation script, no client UI framework and no runtime API.
- **Data contract:** Calendar JSON entries include `id`, `date`, `question`, `teaser`, `notebookUrl` and optional `template`. The build validates unique dates, valid dates, safe URLs and known templates.
- **QR codes:** Generate local SVG QR codes at build time from each published notebook URL. A visible link sits beside each QR code for mobile visitors and accessibility.
- **Notebook pages:** Use nbconvert HTML with a light daily-run theme, a header linking back to the calendar day, and a footer with "Run it yourself" instructions.
- **Visual direction:** An editorial, desk-calendar style with tear-off card transitions on date changes. The **ai** accent animates subtly on load. Motion uses only transform and opacity and respects `prefers-reduced-motion`.
- **Missing dates:** Show an honest empty state with a link to the nearest available challenge.
- **Accessibility and performance:** Keyboard and focus handling, contrast, explicit image dimensions, system fonts or a single subset local font, and minimal JavaScript.

## Publishing and quality

- The workflow installs locked dependencies, builds calendar JSON from `challenges/*/challenge.json`, converts executed notebooks to HTML without running them in CI, builds the site and deploys with the official Pages actions. Permissions follow the least-privilege principle.
- Tests cover data validation, local-date handling, navigation boundaries, missing dates, URL restoration and QR decoding to the exact URLs.
- Check rendering at multiple viewport sizes, keyboard operation, reduced motion and project-subpath asset links.
- Run Lighthouse on the deployed calendar and a notebook page on mobile and desktop. Fix actionable failures and report the actual scores.
- The README explains how to fork the repository, run setup, run a notebook, add a challenge, add a calendar or template, and publish.

## Out of scope for v1

- Hall of Fame and submissions.
- Running notebooks in CI.
- Serving model calls from the site.
- Integrating with model-releases.
- Automating daily content.

## Phase 0: trial pages for review (do this first)

Build a small, local-only preview before committing to the full scope. Do not create the GitHub repository or deploy anything until the user approves the trial.

- Build a calendar trial with three sample days using the real JSON-to-template pipeline. Include the daily-run wordmark with the **ai** accent, the card design, tear-off transitions, previous/next, the date picker and an empty state for a missing date.
- Show two or three visual directions for the day card, switchable on the trial page, so the user can choose a direction.
- Publish one sample notebook page, "How does tokenization work?", through the nbconvert theme. Run the tokenizer-only cells locally so their outputs are real. Clearly mark the Foundry model-call cells and the cost/latency cell as "pending author run" if credentials aren't available.
- Serve the preview locally and open it in the Browser canvas for review on desktop and mobile widths. Run a quick local Lighthouse check to show the baseline scores.
- **Review gate:** Collect feedback on the name and logo, card design, motion, notebook structure and page theme. Update this plan before Phase 1.

## Phase 1: full scope (after trial approval)

The todos below apply to Phase 1. Reuse and refine the trial code rather than rebuilding it.

## Todos

1. Create the public `nitya/daily-run` repository. Scaffold the folder structure, branding (wordmark with the **ai** accent and favicon), Astro site and Pages configuration.
2. Add notebook infrastructure: setup script, `.env.example`, the shared helper for calls, timing and cost, pinned requirements, and a notebook template. Depends on 1.
3. Build calendar data and publishing: `challenge.json` contract, calendar builder, notebook-to-HTML publisher, theme and QR generation. Depends on 1.
4. Build the calendar experience: template registry, default card, navigation, URL state, empty states and motion. Depends on 3.
5. Write the seven starter notebooks. Depends on 2.
6. Execute the notebooks against PAYG deployments. This requires the author's Foundry credentials. Review outputs for secrets, then publish. Depends on 3 and 5.
7. Add tests and documentation, then verify locally. Depends on 4 and 6.
8. Deploy to GitHub Pages and verify the live site. Depends on 7.
9. Run the Lighthouse audit, iterate on fixes and report the scores. Depends on 8.

## Open considerations

- Notebook execution in step 6 needs the author's Foundry project and PAYG deployments. Choose the models when those deployments are known.
- Cost figures are estimates from dated public pricing. Label them that way.
- Published HTML notebooks may be heavy. Strip unused widget JavaScript to keep notebook pages fast.
