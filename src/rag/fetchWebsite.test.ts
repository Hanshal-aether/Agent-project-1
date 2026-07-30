import { test } from 'node:test';
import assert from 'node:assert/strict';
import { htmlToText } from './fetchWebsite.ts';

test('htmlToText: strips script and style tags entirely, including their content', () => {
  const html = `
    <html><head><style>.hero { color: red; }</style></head>
    <body>
      <script>trackEvent('pageview');</script>
      <h1>Real content here</h1>
    </body></html>`;
  const text = htmlToText(html);
  assert.ok(!text.includes('trackEvent'), 'script contents should be removed');
  assert.ok(!text.includes('color: red'), 'style contents should be removed');
  assert.ok(text.includes('Real content here'), 'actual visible text should remain');
});

test('htmlToText: strips HTML comments', () => {
  const html = '<div><!-- internal note, not real content -->Visible text</div>';
  const text = htmlToText(html);
  assert.ok(!text.includes('internal note'));
  assert.ok(text.includes('Visible text'));
});

test('htmlToText: decodes common HTML entities and collapses whitespace', () => {
  const html = '<p>Terms &amp; Conditions</p>\n\n<p>  Extra   spaces   here  </p>';
  const text = htmlToText(html);
  assert.ok(text.includes('Terms & Conditions'));
  assert.ok(!text.includes('  '), 'no double-spaces should remain after collapsing');
});
