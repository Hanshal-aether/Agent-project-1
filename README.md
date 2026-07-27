# AI Sales Prospecting Agent (free-tier build)

This is your LinkedIn Learning "Vibe Coding Your First AI Agent" project, built to run
**entirely on free API tiers** instead of the paid Anthropic API the course video uses.

- **Brain (LLM):** Google Gemini (`gemini-2.0-flash`) — free, no credit card required
- **Search:** Tavily — free tier, 1,000 searches/month
- **Pipeline storage:** Airtable — free plan
- **Memory:** a local Markdown file — free, no external service

Everything else (the four-component agent architecture, the prompts, the loop) follows
the course's PRD.md exactly — only the Brain's model provider was swapped.

## 1. Get your free API keys

You need 4 keys. All are free.

| Key | Where to get it | Notes |
|---|---|---|
| `GOOGLE_GENERATIVE_AI_API_KEY` | https://aistudio.google.com/apikey | Sign in with any Google account, click "Create API key". No card needed. |
| `TAVILY_API_KEY` | https://app.tavily.com | Sign up free, key is on your dashboard. 1,000 searches/month free. |
| `AIRTABLE_API_KEY` | https://airtable.com/create/tokens | Create a **personal access token** with scopes: `data.records:read`, `data.records:write`, `schema.bases:read`, `schema.bases:write`. |
| `AIRTABLE_BASE_ID` | From your base's API docs page (`airtable.com/appXXXXXXXX/api/docs`) | Starts with `app...`. See step 2 below — you need to create the base first. |

## 2. Create the Airtable base

Before running the agent, create a base called **Sales Prospecting** with two tables.
Easiest way: ask Claude Code (inside your Codespace) to do it for you —

```
Provision an Airtable base called "Sales Prospecting" with a Prospects table and an
Outreach table, using the AIRTABLE_API_KEY environment variable to call the Airtable
REST API directly with fetch. Prospects fields: domain (single line text, primary),
companyName (single line text), overview (long text), signals (long text),
leadScore (number, integer), scoreReasoning (long text), suggestedAngle (long text),
status (single select: researched/contacted/replied/dead), lastResearched (date, include time).
Outreach fields: subjectLine (single line text, primary), prospect (linked record to
Prospects), emailBody (long text), angleReasoning (long text),
status (single select: draft/sent/replied), createdAt (date, include time).
```

Or create it manually in the Airtable UI following that same field list.

Once created, copy the base ID from the URL or API docs page into `AIRTABLE_BASE_ID`.

## 3. Add the keys

**In GitHub Codespaces (recommended):** go to `github.com/settings/codespaces` →
"Codespaces secrets" → add all 4 keys there. They'll be available as environment
variables automatically every time your Codespace starts — no file needed.

**Locally / as a fallback:** copy `.env.example` to `.env` and fill in the values.
`.env` is already in `.gitignore` — it will never be committed.

## 4. Install and run

```bash
npm install
npm run research -- "Stripe"
npm run outreach -- "Stripe"
```

Or, inside Claude Code (as the course teaches), just type in plain English:

```
Research Stripe
Draft outreach for Stripe
```

Claude Code will call `researchCompany` / `draftOutreach` directly.

## What's different from the course video

| Thing | Course video | This build |
|---|---|---|
| Brain / LLM | Claude (Anthropic API, pay-per-token) | Google Gemini `gemini-2.0-flash` (free tier) |
| Everything else | — | Same: Tavily search, Airtable MCP, Markdown memory, same prompts, same architecture |

## Swapping the model later

Once you outgrow the free tier (or want higher quality), open `src/agent/research.ts`
and `src/agent/outreach.ts` and change the `MODEL` constant, e.g.:

```ts
const MODEL = google('gemini-2.5-flash'); // still Google, better quality
```

or swap providers entirely (e.g. back to Claude) by installing `@ai-sdk/anthropic`
and changing the import — the rest of the code doesn't need to change.

## Project structure

```
src/
├── agent/
│   ├── research.ts        # the Brain — research loop + structuring + Airtable write
│   ├── outreach.ts         # drafts personalized outreach emails
│   └── prompts/
│       ├── brain.md         # system prompt for research
│       └── outreach.md      # system prompt for outreach
├── tools/
│   ├── tavily.ts            # web search tool
│   └── airtable.ts          # Airtable MCP connector + helpers
├── memory/
│   ├── preferences.ts       # 3 tools: list/add/removePreference
│   └── preferences.md       # where preferences are stored
└── index.ts                 # simple CLI for testing outside Claude Code
```

## Next steps (once this is working)

- Add the TDD test suite from the course (PRD §16) for real coverage
- Write a proper PRD update documenting this free-tier swap (I can help — just ask)
- Add evals to check research/outreach quality over time
- Consider a scalable version: queue-based, multi-user, scheduled runs
