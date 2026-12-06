# painminer

Zero-API-fee **local CLI & SDK for mining real customer pain points, subscription fatigue, and build opportunities** from **Hacker News**, **Reddit**, and **GitHub Issues** (`CLI + SDK + Agent Skill`).

Replaces paid community-listening SaaS subscriptions using public endpoints and deterministic demand scoring.

## Why?

Founders and open-source builders waste weeks guessing what to build next instead of reading real threads where developers and users complain:
- *"I'm tired of paying $99/mo for X..."*
- *"Looking for an open-source / self-hosted alternative to Y..."*
- *"Wish there was a CLI for Z..."*

`painminer` queries public **Hacker News** (Algolia API), **Reddit** (public JSON search), and **GitHub Issues** in one command, deduplicates URLs, classifies pain themes, and ranks opportunities on a `0–100` score.

## Quick Start

```bash
npx painminer "tired of paying for"
npx painminer "alternative to" --subreddit SaaS --sources reddit,hn --format markdown --out brief.md
npx painminer "missing cli" --sources hn,github --limit 20 --top 10 --format json
```

### CLI Options

```text
painminer "<query>" [options]

Options:
  --sources <hn,reddit,github>   Comma-separated sources (default: hn,reddit,github)
  --subreddit <name>             Restrict Reddit search to one subreddit
  --limit <n>                    Results per source (default: 15)
  --top <n>                      Max ranked opportunities to display (default: 10)
  --format <text|json|markdown>  Output format (default: text)
  --out <path>                   Write report to file
  -h, --help                     Show help
  -v, --version                  Show version
```

## Demand Scoring Model (`0–100`)

| Signal | Max Points | Examples Detected |
| :--- | :---: | :--- |
| **Pain Intensity** | `40` | `tired of paying`, `too expensive`, `alternative to`, `paywall`, `vendor lock` |
| **Willingness to Pay** | `25` | `would pay`, `per month`, `per seat`, `subscription`, `pricing` |
| **Engagement** | `35` | Logarithmic score weighting upvotes + `2x` comment count |

Mentions are classified across `pricing-fatigue`, `privacy-selfhost`, `reliability-speed`, `missing-feature`, and `general-demand`.

## Programmatic SDK

```ts
import { gatherMentions, analyzeMentions, formatMarkdown } from 'painminer';

const { mentions } = await gatherMentions({ query: 'tired of paying', sources: ['hn', 'github'], limitPerSource: 10 });
const report = analyzeMentions('tired of paying', ['hn', 'github'], mentions);
console.log(formatMarkdown(report, 5));
```

## Contributing & Agent Skill

- Copy [`skills/painminer/SKILL.md`](./skills/painminer/SKILL.md) to use `painminer` inside coding/research agents.
- See [CONTRIBUTING.md](./CONTRIBUTING.md) for local setup and `good first issue` ideas.

## License

[MIT](./LICENSE)
