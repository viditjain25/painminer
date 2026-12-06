import type { RawMention, SourceName } from './types.js';

export type FetchLike = typeof fetch;

export interface FetchOptions {
  query: string;
  sources: SourceName[];
  limitPerSource?: number;
  subreddit?: string | undefined;
  fetcher?: FetchLike;
}

async function fetchJson<T>(
  url: string,
  fetcher: FetchLike,
  headers: Record<string, string> = {},
): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    const res = await fetcher(url, {
      headers: {
        'User-Agent': 'painminer-cli/0.1.0',
        Accept: 'application/json',
        ...headers,
      },
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} from ${url}`);
    }
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

interface AlgoliaResponse {
  hits?: Array<{
    objectID: string;
    title?: string;
    story_title?: string;
    story_text?: string;
    comment_text?: string;
    url?: string;
    author?: string;
    created_at?: string;
    points?: number;
    num_comments?: number;
  }>;
}

export async function fetchHackerNews(
  query: string,
  limit: number,
  fetcher: FetchLike = fetch,
): Promise<RawMention[]> {
  const url = `https://hn.algolia.com/api/v1/search?query=${encodeURIComponent(query)}&hitsPerPage=${limit}`;
  const data = await fetchJson<AlgoliaResponse>(url, fetcher);
  return (data.hits ?? []).map((hit) => ({
    source: 'hn',
    id: hit.objectID,
    title: hit.title ?? hit.story_title ?? 'HN Comment',
    body: hit.story_text ?? hit.comment_text ?? '',
    url: `https://news.ycombinator.com/item?id=${hit.objectID}`,
    author: hit.author ?? 'unknown',
    createdAt: hit.created_at ?? '',
    upvotes: hit.points ?? 0,
    comments: hit.num_comments ?? 0,
    community: 'Hacker News',
  }));
}

interface RedditResponse {
  data?: {
    children?: Array<{
      data: {
        id: string;
        title?: string;
        selftext?: string;
        permalink?: string;
        author?: string;
        created_utc?: number;
        ups?: number;
        num_comments?: number;
        subreddit_name_prefixed?: string;
      };
    }>;
  };
}

export async function fetchReddit(
  query: string,
  limit: number,
  subreddit?: string,
  fetcher: FetchLike = fetch,
): Promise<RawMention[]> {
  const base = subreddit
    ? `https://www.reddit.com/r/${encodeURIComponent(subreddit)}/search.json?restrict_sr=1&`
    : 'https://www.reddit.com/search.json?';
  const url = `${base}q=${encodeURIComponent(query)}&sort=relevance&limit=${limit}`;
  const data = await fetchJson<RedditResponse>(url, fetcher);

  return (data.data?.children ?? []).map(({ data: post }) => ({
    source: 'reddit',
    id: post.id,
    title: post.title ?? '',
    body: post.selftext ?? '',
    url: post.permalink ? `https://www.reddit.com${post.permalink}` : '',
    author: post.author ?? 'unknown',
    createdAt: post.created_utc ? new Date(post.created_utc * 1000).toISOString() : '',
    upvotes: post.ups ?? 0,
    comments: post.num_comments ?? 0,
    community: post.subreddit_name_prefixed ?? 'Reddit',
  }));
}

interface GitHubIssuesResponse {
  items?: Array<{
    id: number;
    title: string;
    body?: string | null;
    html_url: string;
    repository_url: string;
    user?: { login?: string };
    created_at?: string;
    comments?: number;
    reactions?: { total_count?: number };
  }>;
}

export async function fetchGitHubIssues(
  query: string,
  limit: number,
  fetcher: FetchLike = fetch,
): Promise<RawMention[]> {
  const q = `${query} is:issue is:open`;
  const url = `https://api.github.com/search/issues?q=${encodeURIComponent(q)}&sort=reactions&order=desc&per_page=${limit}`;
  const data = await fetchJson<GitHubIssuesResponse>(url, fetcher);

  return (data.items ?? []).map((item) => ({
    source: 'github',
    id: String(item.id),
    title: item.title,
    body: item.body ?? '',
    url: item.html_url,
    author: item.user?.login ?? 'unknown',
    createdAt: item.created_at ?? '',
    upvotes: item.reactions?.total_count ?? 0,
    comments: item.comments ?? 0,
    community: item.repository_url.replace('https://api.github.com/repos/', ''),
  }));
}

/**
 * Queries all requested public sources concurrently and returns combined raw mentions
 * alongside any non-fatal per-source warnings.
 */
export async function gatherMentions(
  options: FetchOptions,
): Promise<{ mentions: RawMention[]; warnings: string[] }> {
  const limit = options.limitPerSource ?? 15;
  const fetcher = options.fetcher ?? fetch;
  const warnings: string[] = [];
  const mentions: RawMention[] = [];

  const tasks = options.sources.map(async (source) => {
    try {
      if (source === 'hn') {
        mentions.push(...(await fetchHackerNews(options.query, limit, fetcher)));
      } else if (source === 'reddit') {
        mentions.push(...(await fetchReddit(options.query, limit, options.subreddit, fetcher)));
      } else if (source === 'github') {
        mentions.push(...(await fetchGitHubIssues(options.query, limit, fetcher)));
      }
    } catch (error) {
      warnings.push(`${source}: ${error instanceof Error ? error.message : String(error)}`);
    }
  });

  await Promise.all(tasks);
  return { mentions, warnings };
}
