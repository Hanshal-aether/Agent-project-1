import { tool } from 'ai';
import { z } from 'zod';

// SEO-spam / low-signal domains that show up for almost any company query
// and add no real buying-signal value.
const BLOCKLIST = [
  'tipranks.com',
  'seekingalpha.com',
  'fool.com',
  'benzinga.com',
  'pinterest.com',
  'quora.com',
];

type SearchResult = {
  title: string;
  url: string;
  snippet: string;
  publishedDate: string;
};

export const searchWeb = tool({
  description:
    'Search the web for recent, factual information about a company — news, hiring, funding, partnerships, product launches. Use focused queries (e.g. "Acme Corp hiring 2026") rather than just the bare company name.',
  inputSchema: z.object({
    query: z.string().describe('The search query. Be specific — combine the company name with a topic like hiring, funding, partnership, or product launch.'),
    recencyDays: z.number().int().positive().optional().describe('How many days back to search. Defaults to 90.'),
  }),
  execute: async ({ query, recencyDays }): Promise<SearchResult[]> => {
    const apiKey = process.env.TAVILY_API_KEY;
    if (!apiKey) {
      throw new Error(
        'TAVILY_API_KEY is missing. Get a free key at https://app.tavily.com and add it to your .env or Codespaces secrets.',
      );
    }

    const days = recencyDays ?? 90;

    const response = await fetch('https://api.tavily.com/search', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        api_key: apiKey,
        query,
        topic: 'news', // Tavily only reliably sets published_date on news-topic searches
        max_results: 5,
        days,
      }),
    });

    if (!response.ok) {
      throw new Error(`Tavily search failed (${response.status}): ${await response.text()}`);
    }

    const data = (await response.json()) as {
      results: { title: string; url: string; content: string; published_date?: string }[];
    };

    const cutoff = Date.now() - days * 24 * 60 * 60 * 1000;

    return (data.results ?? [])
      .filter((r) => {
        try {
          return new URL(r.url).hostname.replace(/^www\./, '');
        } catch {
          return false;
        }
      })
      .filter((r) => !BLOCKLIST.some((d) => new URL(r.url).hostname.replace(/^www\./, '').endsWith(d)))
      .filter((r) => {
        if (!r.published_date) return false;
        const t = Date.parse(r.published_date);
        return !Number.isNaN(t) && t >= cutoff;
      })
      .map((r) => ({
        title: r.title,
        url: r.url,
        snippet: r.content,
        publishedDate: r.published_date as string,
      }));
  },
});
