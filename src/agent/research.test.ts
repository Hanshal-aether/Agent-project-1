import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ProspectSchema } from '../agent/research.ts';

const validProspect = {
  companyName: 'Stripe',
  domain: 'stripe',
  overview: 'A payments company.',
  signals: [{ name: 'Hiring', description: 'Growing fast', strength: 'strong' as const }],
  leadScore: 74,
  scoreReasoning: 'Strong fit due to scale.',
  suggestedAngle: 'Lead with support automation.',
  lastResearched: new Date().toISOString(),
};

test('ProspectSchema: accepts well-formed data', () => {
  const result = ProspectSchema.safeParse(validProspect);
  assert.equal(result.success, true);
});

test('ProspectSchema: rejects a lead score outside 1-100', () => {
  const result = ProspectSchema.safeParse({ ...validProspect, leadScore: 150 });
  assert.equal(result.success, false);
});

test('ProspectSchema: rejects an invalid signal strength value', () => {
  const result = ProspectSchema.safeParse({
    ...validProspect,
    signals: [{ name: 'Hiring', description: 'x', strength: 'super-strong' }],
  });
  assert.equal(result.success, false);
});

test('ProspectSchema: rejects a prospect with zero signals', () => {
  const result = ProspectSchema.safeParse({ ...validProspect, signals: [] });
  assert.equal(result.success, false);
});
