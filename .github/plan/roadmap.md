# Roadmap

## Current preview

- **Model Mondays warm-ups (December 21–31, 2026):** Eleven warm-ups promote
  Model Mondays Season 4 episodes. Each has a dark banner and a placeholder page
  for its episode recap.
- **Three-day trial (from January 1, 2027):** The countdown cover has a **Peek at
  day one** button. Day one's tokenization notebook has saved local outputs;
  model-call results are pending a configured author run. Days two and three
  have placeholder solution pages.
- **Calendar browser:** The top-left calendar icon opens a month/year view.
  Filled dates link directly to published posts. On the calendar page, the icon
  becomes a home icon, and the wordmark also links back to the desk.
- **Daily quips:** Each banner carries a short `bannerQuip` (an original pun or
  brainy one-liner). A pun bank is kept privately for review before publishing.

## Next

- [ ] **Markdown authoring.** Add one Markdown file per dated post, with front
  matter (`title`, `date`, `draft`, optional `video`, `notebook`, `tags`,
  `quip`). The build creates the calendar entry, detail page, banner and video
  embed. It flags missing titles and invalid or duplicate dates. Goal: make
  contributions easy and token-efficient, and make the calendar reusable for any
  AI-learning series.
- [ ] **Warm-up rewrite.** Frame each question around the episode's model
  provider or family (for example "When should you reach for Cohere models in a
  search agent?"). The detail page embeds the episode player, explains why that
  family fits the task, lists what to weigh, and suggests one small experiment.
  Episodes not tied to a provider (router, fine-tuning, research) keep the
  decision-oriented format.
- [ ] **Warm-up recaps.** Fill in the recap pages from episode transcripts.
- [ ] **Day one author run.** Run the model-call cells against Foundry PAYG
  deployments and add dated pricing.
- [ ] **Days two and three.** Write and run the notebooks.
- [ ] **Quips.** Review the pun bank and publish one quip a day.
- [ ] **Lighthouse audit.** Measure mobile and desktop scores on the live site and fix actionable issues.

## Ideas

- Starter challenges beyond day three (see [vision.md](vision.md#starter-challenges)).
- Additional calendars or card templates for other learning series.
