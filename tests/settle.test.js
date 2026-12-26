import test from 'node:test';
import assert from 'node:assert/strict';
import { tooSoon } from '../js/settle.js';
test('the second half of a double tap does nothing, the first and every later tap work', () => {
  assert.equal(tooSoon(95, 0, -1e9), false);        // the first tap: nothing has changed yet
  assert.equal(tooSoon(240, 70, 96), true);         // down before the change, over after it
  assert.equal(tooSoon(330, 190, 96), true);        // down in the blink after it
  assert.equal(tooSoon(330, 190, 96, false), false); // as quick, but somewhere else: meant
  assert.equal(tooSoon(520, 420, 96), false);       // a tap of its own
  assert.equal(tooSoon(5000, -1e9, 4990), false);   // a key, or the app itself
});
