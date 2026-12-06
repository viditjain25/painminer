import type { MineReport } from './types.js';

export function formatText(report: MineReport, top = 10): string {
  const lines: string[] = [];
  lines.push(
    `painminer: "${report.query}" — ${report.totalMentions} unique thread(s) across [${report.sources.join(', ')}]`,
  );
  lines.push(
    `Themes: pricing-fatigue=${report.themeCounts['pricing-fatigue']}, privacy-selfhost=${report.themeCounts['privacy-selfhost']}, missing-feature=${report.themeCounts['missing-feature']}, reliability-speed=${report.themeCounts['reliability-speed']}`,
  );
  lines.push('');

  for (const opp of report.opportunities.slice(0, top)) {
    lines.push(
      `[Score ${opp.score}/100 | ${opp.source} | ${opp.community ?? ''}] ${opp.title}`,
    );
    lines.push(`  Engagement: ${opp.upvotes} upvotes, ${opp.comments} comments | Themes: ${opp.themes.join(', ')}`);
    if (opp.painMatches.length > 0 || opp.wtpMatches.length > 0) {
      lines.push(
        `  Signals   : pain=[${opp.painMatches.join(', ')}] wtp=[${opp.wtpMatches.join(', ')}]`,
      );
    }
    lines.push(`  URL       : ${opp.url}`);
    lines.push('');
  }
  return lines.join('\n').trimEnd();
}

export function formatMarkdown(report: MineReport, top = 15): string {
  const lines: string[] = [];
  lines.push(`# Opportunity Brief: ${report.query}`);
  lines.push('');
  lines.push(`- **Sources:** ${report.sources.join(', ')}`);
  lines.push(`- **Unique Mentions Analyzed:** ${report.totalMentions}`);
  lines.push(
    `- **Theme Breakdown:** Pricing Fatigue (${report.themeCounts['pricing-fatigue']}), Privacy/Self-Host (${report.themeCounts['privacy-selfhost']}), Missing Features (${report.themeCounts['missing-feature']}), Reliability/Speed (${report.themeCounts['reliability-speed']})`,
  );
  lines.push('');
  lines.push('## Top Validated Pain Points');
  lines.push('');

  for (const opp of report.opportunities.slice(0, top)) {
    lines.push(`### [${opp.score}/100] ${opp.title}`);
    lines.push(`- **Source:** ${opp.source} (${opp.community ?? 'N/A'}) — ${opp.upvotes} upvotes, ${opp.comments} comments`);
    lines.push(`- **Themes:** ${opp.themes.join(', ')}`);
    lines.push(`- **Excerpt:** ${opp.excerpt}`);
    lines.push(`- **Link:** ${opp.url}`);
    lines.push('');
  }
  return lines.join('\n').trimEnd();
}
