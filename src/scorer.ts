import type {
  MineReport,
  PainTheme,
  RawMention,
  ScoredOpportunity,
  SourceName,
} from './types.js';

const PAIN_PHRASES: readonly string[] = [
  'tired of paying',
  'too expensive',
  'hate paying',
  'alternative to',
  'open source alternative',
  'wish there was',
  'looking for a free',
  'stopped paying',
  'cancelled my',
  'frustrating',
  'overpriced',
  'paywall',
  'vendor lock',
  'slow and bloated',
];

const WTP_PHRASES: readonly string[] = [
  'would pay',
  'willing to pay',
  'worth paying',
  '/mo',
  'per month',
  'per seat',
  'pricing',
  'subscription',
  'annual plan',
  'enterprise tier',
];

const THEME_PATTERNS: Array<{ theme: PainTheme; regex: RegExp }> = [
  {
    theme: 'pricing-fatigue',
    regex: /\b(expensive|overpriced|pricing|paywall|subscription|per seat|\/mo|tired of paying)\b/i,
  },
  {
    theme: 'privacy-selfhost',
    regex: /\b(self-?host|local|offline|privacy|on-?device|open[- ]source|byok)\b/i,
  },
  {
    theme: 'reliability-speed',
    regex: /\b(slow|bloated|crash|buggy|broken|downtime|timeout|unreliable)\b/i,
  },
  {
    theme: 'missing-feature',
    regex: /\b(wish there was|missing|feature request|does not support|no cli|no api|lack of)\b/i,
  },
];

function collectMatches(text: string, phrases: readonly string[]): string[] {
  const lower = text.toLowerCase();
  return phrases.filter((phrase) => lower.includes(phrase));
}

function classifyThemes(text: string): PainTheme[] {
  const matched = THEME_PATTERNS.filter((entry) => entry.regex.test(text)).map(
    (entry) => entry.theme,
  );
  return matched.length > 0 ? matched : ['general-demand'];
}

function buildExcerpt(title: string, body: string): string {
  const clean = body.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  if (!clean) {
    return title;
  }
  return clean.length > 200 ? `${clean.slice(0, 197)}...` : clean;
}

/**
 * Scores a raw discussion/issue mention for pain intensity, willingness-to-pay
 * signals, and community engagement (0-100 scale).
 */
export function scoreMention(mention: RawMention): ScoredOpportunity {
  const combined = `${mention.title}\n${mention.body}`;
  const painMatches = collectMatches(combined, PAIN_PHRASES);
  const wtpMatches = collectMatches(combined, WTP_PHRASES);
  const themes = classifyThemes(combined);

  const painPoints = Math.min(40, painMatches.length * 14);
  const wtpPoints = Math.min(25, wtpMatches.length * 10);
  const engagementPoints = Math.min(
    35,
    Math.round(Math.log10(Math.max(1, mention.upvotes + mention.comments * 2 + 1)) * 15),
  );

  const score = Math.min(100, painPoints + wtpPoints + engagementPoints);

  return {
    source: mention.source,
    title: mention.title,
    url: mention.url,
    community: mention.community,
    createdAt: mention.createdAt,
    upvotes: mention.upvotes,
    comments: mention.comments,
    score,
    themes,
    painMatches,
    wtpMatches,
    excerpt: buildExcerpt(mention.title, mention.body),
  };
}

/**
 * Deduplicates mentions by URL, scores each for demand strength, and builds a ranked report.
 */
export function analyzeMentions(
  query: string,
  sources: SourceName[],
  mentions: readonly RawMention[],
): MineReport {
  const seenUrls = new Set<string>();
  const opportunities: ScoredOpportunity[] = [];

  for (const mention of mentions) {
    if (!mention.url || seenUrls.has(mention.url)) {
      continue;
    }
    seenUrls.add(mention.url);
    opportunities.push(scoreMention(mention));
  }

  opportunities.sort((a, b) => b.score - a.score || b.upvotes - a.upvotes);

  const themeCounts: Record<PainTheme, number> = {
    'pricing-fatigue': 0,
    'missing-feature': 0,
    'privacy-selfhost': 0,
    'reliability-speed': 0,
    'general-demand': 0,
  };

  for (const opp of opportunities) {
    for (const theme of opp.themes) {
      themeCounts[theme] += 1;
    }
  }

  return {
    query,
    sources,
    totalMentions: opportunities.length,
    themeCounts,
    opportunities,
  };
}
