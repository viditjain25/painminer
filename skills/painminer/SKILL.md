---
name: painminer
description: Mine real customer pain points, subscription fatigue, and open-source/SaaS demand across Hacker News, Reddit, and GitHub without paid APIs.
---

# painminer

Run locally before scoping a product, SaaS, or open-source CLI:

```bash
npx painminer "tired of paying for" --sources hn,reddit,github --format json --top 15
```

Save a structured Markdown opportunity brief:

```bash
npx painminer "open source alternative to" --subreddit SaaS --format markdown --out brief.md
```
