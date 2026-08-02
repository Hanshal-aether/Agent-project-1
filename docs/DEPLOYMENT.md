# Deployment Guide — Render + Chroma Cloud

This gets your project running on a real public URL, with login-protected access,
instead of only inside a Codespace.

## Why this combination

- **Render** hosts your actual server (dashboard + agent) — free, no credit card. Free
  web services sleep after 15 minutes of inactivity and take 30-60 seconds to wake up on
  the next request. That's a normal, expected tradeoff of a free tier — just give it a
  minute to wake up before showing anyone, e.g. open it yourself a minute before an
  interview or demo.
- **Chroma Cloud** hosts your vector database — genuinely persists your data. Self-hosting
  Chroma on Render's free tier wouldn't work well: free services don't get a persistent
  disk, so your vector data would be wiped every time the service sleeps and restarts.
  Chroma Cloud is built specifically to solve this and has its own free tier.

## Step 1 — Set up Chroma Cloud

1. Go to `trychroma.com`, sign up free
2. Create a database — note the **tenant** and **database** name it gives you
3. Generate an API key from your Chroma Cloud dashboard

## Step 2 — Generate your login credentials

In your Codespace terminal, pick a real password and run:
```bash
npx tsx scripts/hash-password.ts "your-chosen-password"
```
This prints a hash — copy it. You'll use this hash (never the raw password) as an
environment variable. Also generate a session secret:
```bash
openssl rand -base64 32
```

## Step 3 — Push your code to GitHub

Make sure everything (including this deployment update) is committed and pushed —
Render deploys directly from your GitHub repo.

## Step 4 — Create the Render web service

1. Go to `render.com`, sign up free (no card required)
2. **New +** → **Web Service** → connect your GitHub repo
3. Settings:
   - **Build command:** `npm install`
   - **Start command:** `npx tsx src/server.ts`
   - **Instance type:** Free
4. Add environment variables (Render's dashboard → Environment):

| Key | Value |
|---|---|
| `GOOGLE_GENERATIVE_AI_API_KEY` | your key |
| `TAVILY_API_KEY` | your key |
| `AIRTABLE_API_KEY` | your key |
| `AIRTABLE_BASE_ID` | your base ID |
| `CHROMA_API_KEY` | from Chroma Cloud |
| `CHROMA_TENANT` | from Chroma Cloud |
| `CHROMA_DATABASE` | from Chroma Cloud |
| `ADMIN_USERNAME` | whatever you want to log in with |
| `ADMIN_PASSWORD_HASH` | the hash from Step 2 (not the raw password) |
| `SESSION_SECRET` | the random string from Step 2 |
| `NODE_ENV` | `production` |

5. Click **Create Web Service** — Render builds and deploys automatically

## Step 5 — Verify it

Once deployed, Render gives you a public URL like `your-app.onrender.com`. Open it —
you should land on the login page, not the dashboard directly. Log in with the
username/password you chose (not the hash — the actual password). You should see your
real prospects, pulled from the same Airtable base.

## Redeploying after future code changes

Render auto-redeploys whenever you push to your GitHub repo's main branch — no extra
steps needed.

## If something's wrong

- **Login page never appears, dashboard shows directly:** `ADMIN_USERNAME` or
  `ADMIN_PASSWORD_HASH` is probably missing on Render — check the Environment tab
- **500 error on research/outreach:** check Render's **Logs** tab for the real error —
  in production, error messages shown to the user are intentionally vague; the full
  detail is still logged server-side
- **RAG seems to return nothing:** confirm `CHROMA_API_KEY` is set correctly and matches
  the tenant/database you created
