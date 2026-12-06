export type SourceName = 'hn' | 'reddit' | 'github';

export type PainTheme =
  | 'pricing-fatigue'
  | 'missing-feature'
  | 'privacy-selfhost'
  | 'reliability-speed'
  | 'general-demand';

export interface RawMention {
  source: SourceName;
  id: string;
  title: string;
  body: string;
  url: string;
  author: string;
  createdAt: string;
  upvotes: number;
  comments: number;
  community?: string | undefined;
}

export interface ScoredOpportunity {
  source: SourceName;
  title: string;
  url: string;
  community?: string | undefined;
  createdAt: string;
  upvotes: number;
  comments: number;
  score: number;
  themes: PainTheme[];
  painMatches: string[];
  wtpMatches: string[];
  excerpt: string;
}

export interface MineReport {
  query: string;
  sources: SourceName[];
  totalMentions: number;
  themeCounts: Record<PainTheme, number>;
  opportunities: ScoredOpportunity[];
}
