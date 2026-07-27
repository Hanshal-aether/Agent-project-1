import { researchCompany } from './agent/research.ts';
import { draftOutreach } from './agent/outreach.ts';

const [, , command, ...rest] = process.argv;
const arg = rest.join(' ');

async function main() {
  if (command === 'research') {
    if (!arg) throw new Error('Usage: npm run research -- "Stripe"');
    console.log(`\nResearching ${arg}...\n`);
    const { prospect } = await researchCompany(`Research ${arg}`);
    console.log(`\n✓ ${prospect.companyName} — score ${prospect.leadScore} — written to Airtable.\n`);
    console.log(JSON.stringify(prospect, null, 2));
    return;
  }

  if (command === 'outreach') {
    if (!arg) throw new Error('Usage: npm run outreach -- "Stripe"');
    console.log(`\nDrafting outreach for ${arg}...\n`);
    const outreach = await draftOutreach(arg);
    console.log(JSON.stringify(outreach, null, 2));
    return;
  }

  console.log('Usage:\n  npm run research -- "Company Name"\n  npm run outreach -- "Company Name"');
}

main().catch((err) => {
  console.error('\n✗ Error:', err.message);
  process.exit(1);
});
