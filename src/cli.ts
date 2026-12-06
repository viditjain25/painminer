#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { formatMarkdown, formatText } from './formatters.js';
import { analyzeMentions } from './scorer.js';
import { gatherMentions } from './sources.js';
import type { SourceName } from './types.js';

const VERSION = '0.1.0';

const HELP = `painminer v${VERSION}
Zero-API-fee local CLI for mining customer pain points & SaaS/OSS demand from HN, Reddit, and GitHub.

Usage:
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
`;

const VALID_SOURCES = new Set<SourceName>(['hn', 'reddit', 'github']);

async function main(): Promise<void> {
  const argv = process.argv.slice(2);
  if (argv.length === 0 || argv.includes('-h') || argv.includes('--help')) {
    console.log(HELP);
    return;
  }
  if (argv.includes('-v') || argv.includes('--version')) {
    console.log(VERSION);
    return;
  }

  let query = '';
  let sources: SourceName[] = ['hn', 'reddit', 'github'];
  let subreddit: string | undefined;
  let limit = 15;
  let top = 10;
  let format: 'text' | 'json' | 'markdown' = 'text';
  let outPath: string | undefined;

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (!arg) {
      continue;
    }
    if (arg === '--sources') {
      const raw = argv[++i] ?? '';
      sources = raw
        .split(',')
        .map((s) => s.trim() as SourceName)
        .filter((s) => VALID_SOURCES.has(s));
      if (sources.length === 0) {
        throw new Error('No valid sources specified (use hn, reddit, github)');
      }
    } else if (arg === '--subreddit') {
      subreddit = argv[++i];
    } else if (arg === '--limit') {
      limit = Math.max(1, Number.parseInt(argv[++i] ?? '15', 10));
    } else if (arg === '--top') {
      top = Math.max(1, Number.parseInt(argv[++i] ?? '10', 10));
    } else if (arg === '--format') {
      const val = argv[++i];
      if (val !== 'text' && val !== 'json' && val !== 'markdown') {
        throw new Error(`Invalid --format: ${val ?? ''}`);
      }
      format = val;
    } else if (arg === '--out') {
      outPath = argv[++i];
    } else if (arg.startsWith('-')) {
      throw new Error(`Unknown flag: ${arg}`);
    } else {
      query = query ? `${query} ${arg}` : arg;
    }
  }

  if (!query) {
    throw new Error('Missing search query. Example: painminer "tired of paying for"');
  }

  const { mentions, warnings } = await gatherMentions({
    query,
    sources,
    limitPerSource: limit,
    subreddit,
  });

  for (const w of warnings) {
    console.error(`warning: ${w}`);
  }

  const report = analyzeMentions(query, sources, mentions);
  const rendered =
    format === 'json'
      ? JSON.stringify(report, null, 2)
      : format === 'markdown'
        ? formatMarkdown(report, top)
        : formatText(report, top);

  if (outPath) {
    const abs = path.resolve(outPath);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, rendered + '\n', 'utf8');
  }
  console.log(rendered);
}

const isEntrypoint =
  process.argv[1] !== undefined &&
  (process.argv[1].endsWith('cli.js') || process.argv[1].endsWith('cli.ts'));

if (isEntrypoint) {
  main().catch((err: unknown) => {
    console.error(`painminer error: ${err instanceof Error ? err.message : String(err)}`);
    process.exitCode = 2;
  });
}
