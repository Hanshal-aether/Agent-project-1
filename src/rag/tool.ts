import { tool } from 'ai';
import { z } from 'zod';
import { fetchWebsiteText } from './fetchWebsite.ts';
import { indexCompanyText } from './vectorStore.ts';
import { normalizeDomain } from '../tools/airtable.ts';

export const indexCompanyWebsite = tool({
  description:
    "Fetch a company's website and store it in the vector database (Chroma) for later semantic retrieval, so outreach can be grounded in the company's own words. Call this once per research run, on the company's homepage or about page.",
  inputSchema: z.object({
    domain: z.string().describe('The company name or domain, e.g. "Stripe" or "stripe.com" — it will be normalized automatically.'),
    url: z.string().url().describe('The URL to fetch, e.g. https://stripe.com'),
  }),
  execute: async ({ domain, url }) => {
    const normalized = normalizeDomain(domain);
    const text = await fetchWebsiteText(url);
    const { chunksIndexed } = await indexCompanyText(normalized, url, text);
    return `Indexed ${chunksIndexed} chunks from ${url} into the vector store for "${normalized}".`;
  },
});