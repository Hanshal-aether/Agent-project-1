import { generateText, generateObject, stepCountIs } from 'ai';
import { google } from '@ai-sdk/google';
import { z } from 'zod';
import { readFileSync } from 'node:fs';
import { searchWeb } from '../tools/tavily.ts';
import { listPreferences, addPreference, removePreference } from '../memory/preferences.ts';
import { getAirtableMcp, upsertProspect, normalizeDomain } from '../tools/airtable.ts';
import { indexCompanyWebsite } from '../rag/tool.ts';

// Free-tier model. Swap to 'gemini-2.5-flash' or similar for higher quality
// once you're past the free quota. See README "Swapping the model" section.
const MODEL = google('gemini-3.5-flash-lite');

export const ProspectSchema = z.object({
  companyName: z.string(),
  domain: z.string(),
  overview: z.string(),
  signals: z
    .array(
      z.object({
        name: z.string(),
        description: z.string(),
        strength: z.enum(['strong', 'moderate', 'weak']),
      }),
    )
    .min(1),
  leadScore: z.number().int().min(1).max(100),
  scoreReasoning: z.string(),
  suggestedAngle: z.string(),
  lastResearched: z.string().datetime(),
});
export type Prospect = z.infer<typeof ProspectSchema>;

const brainPrompt =
  readFileSync(new URL('./prompts/brain.md', import.meta.url).pathname, 'utf8') +
  `

## Additional instruction: website indexing (RAG)
After you've identified the company's official domain, call \`indexCompanyWebsite\` once
with that domain and its homepage URL (e.g. https://stripe.com). This stores the site's
own text in a vector database so outreach drafting can later ground itself in the
company's own words, not just search snippets. Do this once per run, early on.`;

export async function structureProspect(analysisText: string, companyName: string) {
  const { object } = await generateObject({
    model: MODEL,
    schema: ProspectSchema.omit({ domain: true, lastResearched: true }),
    prompt: `Extract a structured prospect for ${companyName} from the analysis below. Every field must come from the analysis text — do not invent values. Each signal's \`strength\` must be one of: strong, moderate, weak.

Analysis:
${analysisText}`,
  });
  return object;
}

export async function researchCompany(userMessage: string) {
  const result = await generateText({
    model: MODEL,
    system: brainPrompt,
    prompt: userMessage,
    tools: { searchWeb, listPreferences, addPreference, removePreference, indexCompanyWebsite },
    stopWhen: stepCountIs(8),
  });

  // naive company-name extraction from the message ("Research Stripe" -> "Stripe")
  const companyName = userMessage.replace(/research/i, '').trim() || userMessage;

  const partial = await structureProspect(result.text, companyName);
  const domain = normalizeDomain(companyName);

  const prospect: Prospect = ProspectSchema.parse({
    ...partial,
    domain,
    lastResearched: new Date().toISOString(),
  });

  const client = await getAirtableMcp();
  try {
    await upsertProspect(client, prospect as unknown as Record<string, unknown>);
  } finally {
    await client.close();
  }

  return { prospect, steps: result.steps };
}
