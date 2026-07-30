import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeDomain } from './airtable.ts';

test('normalizeDomain: strips protocol and TLD from a full URL', () => {
  assert.equal(normalizeDomain('https://stripe.com'), 'stripe');
});

test('normalizeDomain: lowercases and strips a company name', () => {
  assert.equal(normalizeDomain('Stripe'), 'stripe');
});

test('normalizeDomain: same company always normalizes identically, regardless of how it was written', () => {
  // This is the exact bug we hit and fixed — "stripe.com" and "Stripe" must
  // collapse to the same key, or RAG storage/retrieval silently mismatches.
  assert.equal(normalizeDomain('stripe.com'), normalizeDomain('Stripe'));
  assert.equal(normalizeDomain('https://www.stripe.com'), normalizeDomain('Stripe'));
});

test('normalizeDomain: strips non-alphanumeric characters', () => {
  assert.equal(normalizeDomain('Acme, Inc.'), 'acmeinc');
});
