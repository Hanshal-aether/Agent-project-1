import express from 'express';
import { researchCompany } from './agent/research.ts';
import { draftOutreach } from './agent/outreach.ts';

const app = express();
app.use(express.json());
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

app.get('/api/prospects', async (_req, res) => {
  if (!requireAirtableEnv(res)) return;
  try {
    const data = await airtableGet(
      `/Prospects?sort%5B0%5D%5Bfield%5D=leadScore&sort%5B0%5D%5Bdirection%5D=desc`,
    );
    res.json(data.records ?? []);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/outreach/:prospectId', async (req, res) => {
  if (!requireAirtableEnv(res)) return;
  try {
    const data = await airtableGet(`/Outreach`);
    const matches = (data.records ?? []).filter((r: any) =>
      (r.fields.prospect ?? []).includes(req.params.prospectId),
    );
    res.json(matches);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/research', async (req, res) => {
  const { company } = req.body ?? {};
  if (!company || typeof company !== 'string') {
    return res.status(400).json({ error: 'Missing "company" in request body.' });
  }
  try {
    const { prospect } = await researchCompany(`Research ${company}`);
    res.json({ prospect });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/draft-outreach', async (req, res) => {
  const { company } = req.body ?? {};
  if (!company || typeof company !== 'string') {
    return res.status(400).json({ error: 'Missing "company" in request body.' });
  }
  try {
    const outreach = await draftOutreach(company);
    res.json({ outreach });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

const PORT = process.env.PORT ? Number(process.env.PORT) : 3000;
app.listen(PORT, () => {
  console.log(`\n  Dashboard running → http://localhost:${PORT}\n`);
});