import { tool } from 'ai';
import { z } from 'zod';

/**
 * Fetches a webpage and strips it down to plain readable text.
 * This is intentionally simple (regex-based tag stripping) — good enough for
 * "about"/homepage pages. For heavier scraping needs, swap in a proper HTML
 * parser like `cheerio` later.
 */
export function htmlToText(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&[a-z]+;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export async function fetchWebsiteText(url: string): Promise<string> {
  const res = await fetch(url, {
    headers: { 'User-Agent': 'Mozilla/5.0 (compatible; SalesProspectingAgent/0.1)' },
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) {
    throw new Error(`Failed to fetch ${url}: HTTP ${res.status}`);
  }
  const html = await res.text();
  return htmlToText(html);
}

export const readCompanyWebsite = tool({
  description:
    "Fetch and read the plain text of a company's website (homepage or a specific page like /about). Use this to ground research in the company's own description of itself, not just search snippets.",
  inputSchema: z.object({
    url: z.string().url().describe('Full URL to fetch, e.g. https://stripe.com or https://stripe.com/about'),
  }),
  execute: async ({ url }) => {
    const text = await fetchWebsiteText(url);
    // Cap length so we don't blow the context window on one page.
    return text.slice(0, 8000);
  },
});
