import { generateObject } from 'ai';
import { google } from '@ai-sdk/google';
import { z } from 'zod';
import { readFileSync, existsSync } from 'node:fs';
import { getAirtableMcp, getProspectByDomain, createOutreach, normalizeDomain } from '../tools/airtable.ts';

const MODEL = google('gemini-2.0-flash');

export const OutreachSchema = z.object({
  subjectLine: z.string().max(80),
  emailBody: z.string(),
  angleReasoning: z.string(),
});
export type Outreach = z.infer<typeof OutreachSchema>;

const PREFS_PATH = new URL('../memory/preferences.md', import.meta.url).pathname;
const outreachPrompt = readFileSync(new URL('./prompts/outreach.md', import.meta.url).pathname, 'utf8');

export async function draftOutreach(companyNameOrDomain: string) {
  if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
    throw new Error('GOOGLE_GENERATIVE_AI_API_KEY is missing. Add it to .env or Codespaces secrets.');
  }

  const domain = normalizeDomain(companyNameOrDomain);

  const client = await getAirtableMcp();
  let prospect;
  try {
    prospect = await getProspectByDomain(client, domain);
    if (!prospect) {
      throw new Error(`Research ${companyNameOrDomain} first. No prospect record found.`);
    }

    const preferences = existsSync(PREFS_PATH) ? readFileSync(PREFS_PATH, 'utf8') : '';

    const { object } = await generateObject({
      model: MODEL,
      schema: OutreachSchema,
      system: outreachPrompt,
      prompt: `Prospect record:\n${JSON.stringify(prospect, null, 2)}\n\nUser preferences:\n${preferences || '(none saved)'}`,
    });

    await createOutreach(client, prospect.id as string, object);

    return object;
  } finally {
    await client.close();
  }
}
