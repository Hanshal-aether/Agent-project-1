# Prospecting Desk

**An AI agent that researches sales leads, scores them, and drafts outreach — so a sales rep spends their time talking to people, not googling companies.**

![status](https://img.shields.io/badge/status-working%20prototype-green) ![cost](https://img.shields.io/badge/cost-%240%20%2F%20free%20tier-blue)

---

## The problem

A sales rep is handed a list of 50 companies to reach out to. For each one, they have to:
research the company, figure out if it's actually a good fit, and write a personalized
first email — usually 15-20 minutes of manual work per company, most of it just reading.

By the time they've done the research for all 50, half their day is gone before a single
conversation has started.

## What this does

You give it a company name. In under a minute, it:

1. **Researches** the company using live web search *and* the company's own website
2. **Scores** it as a lead (1-100) with real reasoning — not a guess, a documented judgment call
3. **Saves** it to a shared pipeline so the whole team can see it
4. **Drafts** a personalized outreach email, grounded in real facts about that specific company

A rep can now triage 50 companies in the time it used to take to research 3 — and only
spend real time on the ones that actually look worth it.

## What it looks like

A dashboard shows every researched company, ranked by lead score, with a color-coded
gauge (green → amber → red as fit increases). Click into any company to see why it
scored the way it did, and read or generate its outreach draft.

## Try it

```bash
npm install
npm run research -- "Stripe"
npm run dashboard
```

Full setup (getting free API keys, running everything) is in **[docs/SETUP.md](docs/SETUP.md)**.

## Built with

Google Gemini · Vercel AI SDK · Tavily · Airtable (via MCP) · Chroma (vector database) ·
TypeScript — **entirely on free tiers, $0 to run.**

For the full technical writeup — architecture, every real bug hit and fixed, and how each
piece works — see **[docs/DOCUMENTATION.md](docs/DOCUMENTATION.md)**.
