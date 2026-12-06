import { describe, expect, test } from 'bun:test';
import { analyzeMentions, formatMarkdown, gatherMentions, scoreMention } from '../src/index.js';
import type { RawMention } from '../src/types.js';

describe('scoreMention & analyzeMentions', () => {
  test('ranks high-pain willingness-to-pay threads above low-signal noise', () => {
    const highPain: RawMention = {
      source: 'reddit',
      id: '1',
      title: 'Tired of paying $99/mo for GummySearch — any open source alternative?',
      body: 'I am willing to pay or switch to a self-hosted CLI because this subscription is overpriced.',
      url: 'https://reddit.com/r/SaaS/comments/1',
      author: 'founder1',
      createdAt: '2026-12-01T00:00:00Z',
      upvotes: 120,
      comments: 45,
      community: 'r/SaaS',
    };

    const lowSignal: RawMention = {
      source: 'hn',
      id: '2',
      title: 'Weekly update thread',
      body: 'Sharing a small note from this week.',
      url: 'https://news.ycombinator.com/item?id=2',
      author: 'user2',
      createdAt: '2026-12-01T00:00:00Z',
      upvotes: 2,
      comments: 0,
      community: 'Hacker News',
    };

    const scoredHigh = scoreMention(highPain);
    const scoredLow = scoreMention(lowSignal);

    expect(scoredHigh.score).toBeGreaterThan(scoredLow.score);
    expect(scoredHigh.themes).toContain('pricing-fatigue');
    expect(scoredHigh.themes).toContain('privacy-selfhost');
    expect(scoredHigh.painMatches.length).toBeGreaterThanOrEqual(2);
    expect(scoredHigh.wtpMatches.length).toBeGreaterThanOrEqual(2);

    const report = analyzeMentions('gummysearch', ['reddit', 'hn'], [lowSignal, highPain, highPain]);
    expect(report.totalMentions).toBe(2);
    expect(report.opportunities[0]?.title).toContain('GummySearch');

    const md = formatMarkdown(report);
    expect(md).toContain('# Opportunity Brief: gummysearch');
  });
});

describe('gatherMentions with mocked fetch', () => {
  test('aggregates HN, Reddit, and GitHub mentions and survives partial source errors', async () => {
    const mockFetch: typeof fetch = async (input) => {
      const url = String(input);
      if (url.includes('hn.algolia.com')) {
        return new Response(
          JSON.stringify({
            hits: [
              {
                objectID: '999',
                title: 'Ask HN: Too expensive SaaS tools you replaced with CLI?',
                points: 85,
                num_comments: 40,
                author: 'pg',
                created_at: '2026-12-05T00:00:00Z',
              },
            ],
          }),
          { status: 200 },
        );
      }
      if (url.includes('reddit.com')) {
        return new Response('rate limited', { status: 429 });
      }
      return new Response(
        JSON.stringify({
          items: [
            {
              id: 123,
              title: 'Wish there was an offline CLI mode',
              body: 'Too slow and bloated today',
              html_url: 'https://github.com/org/repo/issues/123',
              repository_url: 'https://api.github.com/repos/org/repo',
              comments: 5,
              reactions: { total_count: 14 },
            },
          ],
        }),
        { status: 200 },
      );
    };

    const { mentions, warnings } = await gatherMentions({
      query: 'cli',
      sources: ['hn', 'reddit', 'github'],
      fetcher: mockFetch,
    });

    expect(mentions.length).toBe(2);
    expect(warnings.length).toBe(1);
    expect(warnings[0]).toContain('reddit:');
  });
});
