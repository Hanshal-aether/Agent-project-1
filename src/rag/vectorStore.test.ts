import { test } from 'node:test';
import assert from 'node:assert/strict';
import { collectionNameFor } from './vectorStore.ts';
import { normalizeDomain } from '../tools/airtable.ts';

// Regression test for a real bug found during manual testing: the Brain
// (LLM) inconsistently passed "stripe" vs "stripe.com" as the domain
// argument to indexCompanyWebsite, producing two different Chroma
// collections for the same company ("company_stripe" and
// "company_stripecom"), silently breaking RAG retrieval since Airtable's
// stored domain never matched the second one.
//
// The fix: normalizeDomain() now always runs in our own code before the
// domain is used as a storage key — never trusting the model's raw string.

test('regression: differently-formatted inputs for the same company produce the same collection name', () => {
  const variants = ['Stripe', 'stripe.com', 'https://stripe.com', 'https://www.stripe.com', 'STRIPE'];
  const collectionNames = variants.map((v) => collectionNameFor(normalizeDomain(v)));

  const uniqueNames = new Set(collectionNames);
  assert.equal(
    uniqueNames.size,
    1,
    `expected all variants to collapse to one collection name, got: ${[...uniqueNames].join(', ')}`,
  );
  assert.equal([...uniqueNames][0], 'company_stripe');
});

test('collectionNameFor: strips characters Chroma does not allow in collection names', () => {
  const name = collectionNameFor('acme & co.');
  assert.match(name, /^company_[a-zA-Z0-9_-]+$/, 'collection name must only contain Chroma-safe characters');
});
