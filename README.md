# Prospecting Desk

An AI agent that researches companies, scores them as sales leads, and drafts outreach —
so a sales rep spends their time talking to people instead of googling companies.

---

## The problem

Researching a company before reaching out takes 15-20 minutes — reading news, checking
their website, guessing if they're actually a good fit. Do that for 50 companies, and
half a day is gone before a single conversation has started.

## What it does

Type a company name into the dashboard. In under a minute:
- It researches the company using live web search and the company's own website
- Scores it as a lead (1-100) with real reasoning
- Saves it to a shared pipeline, ranked and visible to the whole team
- Drafts a personalized outreach email grounded in real facts about that company

## Usage

No terminal needed day-to-day — open the dashboard, type a company, click Research.

## Running it locally

```bash
npm install
npm run chroma      # terminal 1 — vector database
npm run dashboard    # terminal 2 — then open the forwarded port in your browser
```

Full setup, including free API keys, is in [docs/SETUP.md](docs/SETUP.md).

## Built with

Google Gemini · Vercel AI SDK · Tavily · Airtable (via MCP) · Chroma · TypeScript
— entirely on free tiers, $0 to run.