// A number on a tab always has its twin on the control that clears it
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, readdirSync } from 'node:fs';
const read = f => readFileSync(new URL('../js/' + f, import.meta.url), 'utf8');
test('every tab that can carry a number has the same number on the button that clears it', () => {
  const files = readdirSync(new URL('../js/', import.meta.url)).filter(f => f.endsWith('.js')), tabs = files.flatMap(f => [...read(f).matchAll(/\bshow\('(cloud|me|progress|learn|discover)'/g)].map(m => m[1]));
  assert.deepEqual([...new Set(tabs)].sort(), ['cloud', 'me', 'progress']);   // a new one needs a line below
  assert.match(read('cloud.js'), /<h1 class="big">Cloud<\/h1>\$\{centerHero\(\)\}/);
  // the button on Cloud says the number in words, "Review 13 words", and the page behind it opens with the same words chosen
  assert.match(read('review-center.js'), /return d\.length \? d : ks\.slice\(0, FIRST\)/); assert.match(read('review-center.js'), /rhgo"[^`]*`Review \$\{words\(n\)\}`/); assert.match(read('review-center.js'), /kept\.length \? kept : ready1\(rows\)/); assert.match(read('review.js'), /id === 'due' \? bdg\(n\)/);
  assert.match(read('pages.js'), /icon\('bell'\)\}\$\{bdg\(rest\)\}/); assert.match(read('pages.js'), /tops\.map\(n => cause\(/); assert.match(read('settings.js'), /unread = \(\) => news\(\)\.length/);
  // on Progress the milestone stands right under the one main button, above everything else
  assert.match(read('progress-tab.js'), /\$\{nextCard\(\)\}\s*\$\{mile \? cause\(\{ id: 'mile'/); assert.match(read('progress-tab.js'), /icon\('play'\)\}\$\{bdg\(wait \? 1 : 0\)\}/);
});
