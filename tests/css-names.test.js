// One class name, one meaning: when two style sheets lay out the same bare name, one page quietly breaks the other
// (a card named "wait" once grew to the height of the screen).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { readFileSync, readdirSync } from 'node:fs';
test('no class is laid out by two style sheets', () => {
  const at = {};
  for (const f of readdirSync('css').filter(f => f.endsWith('.css'))) {
    const s = readFileSync('css/' + f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/@(?:media|supports|keyframes)[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, '');
    for (const [, sel, body] of s.matchAll(/([^{}]+)\{([^{}]*)\}/g)) if (/(^|;)\s*(display|grid|width|height|min-height|position|padding|flex|justify|place|align)/.test(body))
      for (const x of sel.split(',')) { const m = /^\s*\.([\w-]+)\s*$/.exec(x); if (m) (at[m[1]] ||= new Set()).add(f); }
  }
  assert.deepEqual(Object.entries(at).filter(([, v]) => v.size > 1).map(([k, v]) => k + ': ' + [...v].join(', ')), []);
});
test('a state name that a full-screen style uses is never given to a card', () => {
  for (const f of readdirSync('js').filter(f => f.endsWith('.js'))) assert.ok(!/class="(?!wait")[^"]*\bwait\b/.test(readFileSync('js/' + f, 'utf8').replace(/\$\{[^}]*\}/g, '')), f);
});
test('no media query sits inside another by a bracket in the wrong place, and every sheet closes', () => {
  for (const f of readdirSync('css').filter(f => f.endsWith('.css'))) {
    const s = readFileSync('css/' + f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/"[^"]*"/g, ''); let d = 0;
    for (const m of s.matchAll(/@media\([a-z-]+|[{}]/g)) { if (m[0] === '{') d++; else if (m[0] === '}') d--; else assert.equal(d, 0, `${f} near ${s.slice(m.index, m.index + 60)}`); }
    assert.equal(d, 0, f);
  }
});
// The meaning on every flashcard was once shrunk by a film page whose label had the same name
test('no two style sheets set the same property of the same bare class', () => {
  const at = {}, bad = [];
  for (const f of readdirSync('css').filter(f => f.endsWith('.css'))) {
    const s = readFileSync('css/' + f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/@(?:media|supports|keyframes)[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, '');
    for (const [, sel, body] of s.matchAll(/([^{}]+)\{([^{}]*)\}/g)) for (const x of sel.split(',')) {
      const m = /^\s*\.([\w-]+)\s*$/.exec(x); if (!m) continue;
      for (const p of body.split(';')) { const k = m[1] + ' ' + p.split(':')[0].trim(); if (!p.includes(':')) continue; if (at[k] && at[k] !== f) bad.push(`${k}: ${at[k]}, ${f}`); at[k] ||= f; }
    }
  }
  assert.deepEqual(bad.filter(b => !b.startsWith('sheet ')), []);   // the sheet itself is dressed in two places on purpose
});
// A star in the first lesson once wore the outline of a filter button, because its state was called what that button is called
test('a state given while the app runs is never the name of a ready-made piece', () => {
  const css = readdirSync('css').filter(f => f.endsWith('.css')).map(f => readFileSync('css/' + f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')).join('\n'), piece = new Set(), bad = new Set();
  for (const [, sel, body] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) if (/(^|;)\s*(box-shadow|padding|border-radius)/.test(body)) for (const x of sel.split(',')) { const m = /^\s*\.([\w-]+)\s*$/.exec(x); if (m) piece.add(m[1]); }
  for (const f of readdirSync('js').filter(f => f.endsWith('.js'))) for (const [, a] of readFileSync('js/' + f, 'utf8').matchAll(/classList\.(?:add|toggle|remove)\('([\w-]+)'/g)) if (piece.has(a)) bad.add(f + ': ' + a);
  assert.deepEqual([...bad], []);
});
test('nothing the introduction styles by a bare class is used anywhere else', () => {
  const css = fs.readFileSync(new URL('../css/begin.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, ''), own = new Set([...css.matchAll(/([^{}]+)\{/g)].flatMap(m => m[1].split(',')).map(s => s.trim().match(/^\.([\w-]+)$/)?.[1]).filter(Boolean)), dir = new URL('../js/', import.meta.url), bad = [];
  for (const f of fs.readdirSync(dir)) { if (!f.endsWith('.js') || f.startsWith('begin')) continue; for (const [, c] of fs.readFileSync(new URL(f, dir), 'utf8').matchAll(/class="([^"$]*)/g)) for (const x of c.split(/\s+/)) if (own.has(x) && !/^bg(again|mid)$/.test(x)) bad.push(`${f} .${x}`); }
  assert.deepEqual([...new Set(bad)], []);
});
