// A number on a tab always has its twin on the control that clears it
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
const read = f => readFileSync(new URL('../js/' + f, import.meta.url), 'utf8');
test('every tab that can carry a number has the same number on its own page', () => {
  const tabs = [...read('app.js').matchAll(/show\('(\w+)'/g)].map(m => m[1]); assert.deepEqual([...new Set(tabs)].sort(), ['cloud', 'me']);   // a new one needs a line below
  assert.match(read('tools.js'), /tcgo">Review\$\{bdg\(due\.length\)\}/); assert.match(read('cloud.js'), /<h1 class="big">Cloud<\/h1>\$\{cardsHero\(\)\}/);
  assert.match(read('review.js'), /id === 'due' \? bdg\(n\)/); assert.match(read('pages.js'), /class="round bell"[\s\S]{0,160}icon\('bell'\)\}\$\{bdg\(news\)\}/);
});
