const apiKey = process.env.AIRTABLE_API_KEY;
const baseId = process.env.AIRTABLE_BASE_ID;

if (!apiKey || !baseId) {
  console.error('Missing AIRTABLE_API_KEY or AIRTABLE_BASE_ID environment variable.');
  process.exit(1);
}

async function airtableFetch(path, options = {}) {
  const res = await fetch(`https://api.airtable.com/v0/meta/bases/${baseId}${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(`Airtable error (${res.status}): ${JSON.stringify(data)}`);
  }
  return data;
}

async function main() {
  console.log('Creating Prospects table...');
  const prospects = await airtableFetch('/tables', {
    method: 'POST',
    body: JSON.stringify({
      name: 'Prospects',
      fields: [
        { name: 'domain', type: 'singleLineText' },
        { name: 'companyName', type: 'singleLineText' },
        { name: 'overview', type: 'multilineText' },
        { name: 'signals', type: 'multilineText' },
        { name: 'leadScore', type: 'number', options: { precision: 0 } },
        { name: 'scoreReasoning', type: 'multilineText' },
        { name: 'suggestedAngle', type: 'multilineText' },
        {
          name: 'status',
          type: 'singleSelect',
          options: {
            choices: [
              { name: 'researched' },
              { name: 'contacted' },
              { name: 'replied' },
              { name: 'dead' },
            ],
          },
        },
        { name: 'lastResearched', type: 'dateTime', options: { dateFormat: { name: 'iso' }, timeFormat: { name: '24hour' }, timeZone: 'utc' } },
      ],
    }),
  });
  console.log('✓ Prospects table created:', prospects.id);

  console.log('Creating Outreach table...');
  const outreach = await airtableFetch('/tables', {
    method: 'POST',
    body: JSON.stringify({
      name: 'Outreach',
      fields: [
        { name: 'subjectLine', type: 'singleLineText' },
        { name: 'prospect', type: 'multipleRecordLinks', options: { linkedTableId: prospects.id } },
        { name: 'emailBody', type: 'multilineText' },
        { name: 'angleReasoning', type: 'multilineText' },
        {
          name: 'status',
          type: 'singleSelect',
          options: {
            choices: [{ name: 'draft' }, { name: 'sent' }, { name: 'replied' }],
          },
        },
        { name: 'createdAt', type: 'dateTime', options: { dateFormat: { name: 'iso' }, timeFormat: { name: '24hour' }, timeZone: 'utc' } },
      ],
    }),
  });
  console.log('✓ Outreach table created:', outreach.id);

  console.log('\nDone. Go delete "Table 1" manually in the Airtable UI if you want to clean up.');
}

main().catch((err) => {
  console.error('✗', err.message);
  process.exit(1);
});