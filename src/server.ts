import express from 'express';
import session from 'express-session';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { researchCompany } from './agent/research.ts';
import { draftOutreach } from './agent/outreach.ts';
import { requireAuth, handleLogin, handleLogout } from './auth.ts';

const app = express();
const isProduction = process.env.NODE_ENV === 'production';

app.set('trust proxy', 1); // needed for secure cookies behind Render's proxy
app.use(helmet({ contentSecurityPolicy: false })); // CSP off for now — the dashboard is a single inline-script page
app.use(express.json());

const SESSION_SECRET = process.env.SESSION_SECRET;
if (isProduction && !SESSION_SECRET) {
  throw new Error('SESSION_SECRET must be set in production. Generate one with: openssl rand -base64 32');
}
app.use(
  session({
    secret: SESSION_SECRET ?? 'dev-only-insecure-secret-do-not-use-in-production',
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: isProduction, // only send the cookie over HTTPS in production
      sameSite: 'lax',
      maxAge: 12 * 60 * 60 * 1000, // 12 hours
    },
  }),
);

// Rate limit: applies to every request, protects the free Gemini/Tavily quotas
// from being drained by repeated hits (accidental or malicious).
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 100,
  standardHeaders: true,
  legacyHeaders: false,
});
app.use(limiter);

// A tighter limit specifically on the expensive AI-calling endpoints.
const aiLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 15, standardHeaders: true, legacyHeaders: false });

app.post('/login', handleLogin);
app.post('/logout', handleLogout);

// Login page and its assets must stay reachable without auth; everything else requires it.
app.use((req, res, next) => {
  if (req.path === '/login.html') return next();
  return requireAuth(req, res, next);
});

app.use(express.static(new URL('../public', import.meta.url).pathname));

const AIRTABLE_API_KEY = process.env.AIRTABLE_API_KEY;
const AIRTABLE_BASE_ID = process.env.AIRTABLE_BASE_ID;

function requireAirtableEnv(res: express.Response): boolean {
  if (!AIRTABLE_API_KEY || !AIRTABLE_BASE_ID) {
    res.status(500).json({ error: 'AIRTABLE_API_KEY / AIRTABLE_BASE_ID not set on the server.' });
    return false;
  }
  return true;
}

async function airtableGet(path: string): Promise<any> {
  const res = await fetch(`https://api.airtable.com/v0/${AIRTABLE_BASE_ID}${path}`, {
    headers: { Authorization: `Bearer ${AIRTABLE_API_KEY}` },
  });
  if (!res.ok) throw new Error(`Airtable ${res.status}: ${await res.text()}`);
  return res.json();
}

// List all prospects, sorted by leadScore descending.
app.get('/api/prospects', async (_req, res) => {
  if (!requireAirtableEnv(res)) return;
  try {
    const data = await airtableGet(
      `/Prospects?sort%5B0%5D%5Bfield%5D=leadScore&sort%5B0%5D%5Bdirection%5D=desc`,
    );
    res.json(data.records ?? []);
  } catch (err: any) {
    console.error('GET /api/prospects failed:', err);
    res.status(500).json({ error: isProduction ? 'Failed to load prospects.' : err.message });
  }
});

// Get outreach drafts linked to a given prospect record ID.
app.get('/api/outreach/:prospectId', async (req, res) => {
  if (!requireAirtableEnv(res)) return;
  try {
    const data = await airtableGet(`/Outreach`);
    const matches = (data.records ?? []).filter((r: any) =>
      (r.fields.prospect ?? []).includes(req.params.prospectId),
    );
    res.json(matches);
  } catch (err: any) {
    console.error('GET /api/outreach failed:', err);
    res.status(500).json({ error: isProduction ? 'Failed to load outreach.' : err.message });
  }
});

// Trigger a new research run.
app.post('/api/research', aiLimiter, async (req, res) => {
  const { company } = req.body ?? {};
  if (!company || typeof company !== 'string') {
    return res.status(400).json({ error: 'Missing "company" in request body.' });
  }
  try {
    const { prospect } = await researchCompany(`Research ${company}`);
    res.json({ prospect });
  } catch (err: any) {
    console.error('POST /api/research failed:', err);
    res.status(500).json({ error: isProduction ? 'Research failed. Please try again.' : err.message });
  }
});

// Trigger outreach drafting for an already-researched company.
app.post('/api/draft-outreach', aiLimiter, async (req, res) => {
  const { company } = req.body ?? {};
  if (!company || typeof company !== 'string') {
    return res.status(400).json({ error: 'Missing "company" in request body.' });
  }
  try {
    const outreach = await draftOutreach(company);
    res.json({ outreach });
  } catch (err: any) {
    console.error('POST /api/draft-outreach failed:', err);
    res.status(500).json({ error: isProduction ? 'Drafting failed. Please try again.' : err.message });
  }
});

app.get('/healthz', (_req, res) => res.status(200).send('ok'));

const PORT = process.env.PORT ? Number(process.env.PORT) : 3000;
app.listen(PORT, () => {
  console.log(`\n  Dashboard running → http://localhost:${PORT}\n`);
});