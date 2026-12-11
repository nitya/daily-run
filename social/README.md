# Social posts

Short MP4 posts made from saved outputs in this repo, with the [social-video-posts](https://github.com/nitya/my-skills/tree/main/skills/social-video-posts) skill. Nothing here calls a model.

- `posts/*.json`: one file per post (see the skill's `schemas/post.schema.json`)
- `captions/*.md`: LinkedIn and X/Bluesky copy, alt text and hashtags
- `theme.json` (optional): overrides on top of the theme in `social.config.json`

```bash
node <skill>/engine/cli.mjs all --project social   # render, check, write output/index.html
```

`output/` and `.work/` are generated and ignored by git.
