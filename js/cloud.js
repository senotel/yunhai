// Cloud: the review first, then what looks things up (Flashcards, Dictionary, Translator, Pronunciation, Sentence Analyzer, Word Explorer), then practice.
// Routes: #cloud, #cloud.translate, #cloud.dictionary(.word), #cloud.explorer(.word), #cloud.analyzer(.text), #cloud.check
// The translator's model is one function in js/cloud-model.js. What is remembered lives under pomron.cloud (js/cloud-store.js).
import { toolsPart } from './tools.js';
import { stop } from './audio.js';
import { icon } from './icons.js';
import { top, ask } from './ui.js';
import { $, $$, main, esc, say, openSheet, closeSheet, hidePop } from './core.js';
import { MODES, LANGS, ASK, modeName, translate, loadExamples, examplesNow } from './cloud-model.js';
import { C, keep, remember, isSaved, toggleSaved, clearHistory } from './cloud-store.js';
import { loadLex } from './cloud-lex.js';
import { zline, dialHTML, dial, copyBtn, hold, PUNCT } from './cloud-ui.js';
import { dictionaryPage } from './cloud-dict.js';
import { analyzerPage } from './cloud-analyzer.js';
import { explorerPage } from './cloud-explorer.js';
import { checkPage } from './cloud-check.js';
import { centerPage, centerHero } from './review-center.js';
import { open as online } from './cloud-server.js';
import { pronunciationPage } from './cloud-pron.js';

const SUB = { dictionary: dictionaryPage, analyzer: analyzerPage, explorer: explorerPage, pronunciation: pronunciationPage, check: checkPage, review: centerPage };   // the other tools
const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
// swap what a box shows so that the new content rises into place
function swap(el, html, cls = 'cin') { el.innerHTML = html; if (calm()) return; el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }
// the same place, another text: no travel, and it is there at once
const put = (el, html) => { if (el && el.innerHTML !== html) swap(el, html, 'cnow'); };

/* ---------- the hub ---------- */
const LOOK = [
  ['cards', 'cards', 'Flashcards'],
  ['cloud.dictionary', 'book', 'Dictionary'],
  ['cloud.translate', 'literal', 'Translator'],
  ['cloud.pronunciation', 'speaking', 'Pronunciation'],
  ['cloud.analyzer', 'puzzle', 'Sentence Analyzer'],
  ['cloud.explorer', 'match', 'Word Explorer'],
  ['cloud.check', 'pencil', 'Writing Check']
];
function hub() {
  stop();
  main.innerHTML = `<div class="page cl chub"><h1 class="big">Cloud</h1>${centerHero()}
    <ul class="nodes clook">${LOOK.filter(t => t[0] !== 'cloud.check' || online()).map(([to, ic, name]) => `<li><a href="#${to}"><i class="sq">${icon(ic)}</i><span><b>${name}</b></span>${icon('right')}</a></li>`).join('')}</ul>${toolsPart()}</div>`;
  loadExamples().catch(() => {}); loadLex().catch(() => {});
}

/* ---------- the translator ---------- */
const T = { text: '', res: null, cmp: '', other: null, sense: '', busy: 0, all: false };
const HAD = new Map();   // answers of this visit: a mode seen once is never asked for again
// the words one version has and the other does not; when nearly everything differs, marking it all would say nothing
const difs = (a, b) => { const d = a.t.map((w, i) => PUNCT.test(w) || b.t.includes(w) ? -1 : i).filter(i => i >= 0), n = a.t.filter(w => !PUNCT.test(w)).length; return d.length > n * .6 ? [] : d; };
// Without a server only the ready sentences can be answered: they are the page then, chosen by a tap, and there is no field that would
// lead nowhere. The field, the button and free text come back by themselves once js/cloud-server.js has an address.
function translator() {
  stop(); const free = online(); if (ASK.text) { T.text = ASK.text; T.res = null; T.cmp = T.sense = ''; ASK.text = ''; }
  const lname = (set, v) => (LANGS[set].find(l => l[0] === v) || LANGS[set][0])[1], from = C.from, to = C.to;
  main.innerHTML = `<div class="page subp cl tin ctr">${top('Translator', { back: '#cloud', right: `<button class="ib chist" aria-label="History and saved">${icon('clock')}</button>` })}
    ${free ? '' : '<p class="cready">These sentences are ready, each in eight styles. Your own text can’t be translated yet.</p>'}
    <${PAIRS ? 'button' : 'p'} class="clang" aria-label="Languages: ${lname('from', from)} to ${lname('to', to)}"><b>${lname('from', from)}</b>${icon('arrow')}<b>${lname('to', to)}</b></${PAIRS ? 'button' : 'p'}>
    <div class="cin0"${free ? '' : ' hidden'}><label class="cfield"><span class="vh">English to translate</span><textarea id="cin" rows="2" maxlength="600" placeholder="Type or paste English" autocomplete="off" autocapitalize="sentences" spellcheck="true" enterkeyhint="go">${esc(T.text)}</textarea></label>
      <button class="ib cclr" aria-label="Clear" hidden>${icon('x')}</button></div>
    ${free ? '<div class="ctry"><span>Try</span><div class="ctryrow"></div></div>' : '<ul class="nodes cpick"></ul><section class="cgot" hidden><p></p><button class="ib cback" aria-label="Choose another sentence">' + icon('x') + '</button></section>'}
    <div class="cdialw"${free ? '' : ' hidden'}>${dialHTML(MODES, C.mode)}</div>
    <div class="cout" aria-live="polite"></div>
    <div class="cbar"${free ? '' : ' hidden'}><button class="btn main wide cdo" disabled>Translate</button></div></div>`;
  const input = $('#cin'), out = $('.cout'), go = $('.cdo'), clr = $('.cclr');
  const grow = () => { input.style.height = 'auto'; input.style.height = Math.min(220, input.scrollHeight) + 'px'; clr.hidden = !input.value; };
  const fresh = () => !!T.res && T.res.text === input.value.trim() && T.res.mode === C.mode;
  const button = () => { const f = fresh(); go.disabled = f || !input.value.trim(); go.classList.toggle('at-ease', f); };   // it keeps its place; only its ink goes
  const tries = () => { const ex = examplesNow() || []; if (!free) $('.cpick').innerHTML = [...ex.slice(1), ...ex.slice(0, 1)].map(e => `<li><button data-ex="${e.id}"><span><b>${esc(e.en)}</b></span>${icon('right')}</button></li>`).join(''); else $('.ctryrow').innerHTML = ex.map(e => `<button data-ex="${e.id}">${esc(e.label)}</button>`).join(''); };
  const get = async mode => {
    const k = [C.from, C.to, mode, T.sense, input.value.trim()].join('|'); if (HAD.has(k)) return HAD.get(k);
    const r = await translate({ text: input.value.trim(), mode, from: C.from, to: C.to, sense: T.sense }); if (r.ok) HAD.set(k, r); return r;
  };

  /* The card is built once for a text. Another mode, meaning or comparison only changes the words inside it: the buttons, the note and
     everything under them stay where they are, and what is added arrives below without touching the rest. */
  const line = (r, second, dif) => zline(r.t, r.p, { cls: second ? '' : 'l', dif });
  const meaning = m => !m ? '' : m.options ? `<h3>A note on the meaning</h3><p>${esc(m.ask)}</p><div class="cmeans" role="radiogroup" aria-label="Which meaning">${m.options.map(o => `<button role="radio" data-sense="${esc(o.id)}"><span><b>${esc(o.label)}</b><small lang="zh-CN">${esc(o.zh)}</small></span><i class="pk-tick">${icon('check')}</i></button>`).join('')}</div>`
    : `<h3>A note on the meaning</h3><p>${esc(m.alt)}</p><div class="calt">${m.t ? zline(m.t, m.p) : `<span lang="zh-CN">${esc(m.zh)}</span>`}</div>`;
  const card = second => `<div class="cres${second ? ' two' : ''}"><p class="cmode"></p><div class="czh${C.py ? '' : ' nopy'}"></div>
      <div class="cacts">${say('', 'Listen')}<button class="cpy" aria-pressed="${!!C.py}" aria-label="Pinyin">pīn</button>${copyBtn('')}${second ? '' : `<button class="star csave" aria-label="Save this translation">${icon('star')}</button>`}</div>
      ${second ? '' : '<div class="cmean" hidden></div>'}<div class="cwhy"><h3>Why this wording</h3><p></p></div></div>`;
  const every = () => { const e = T.res?.source === 'example' && examplesNow()?.find(x => x.id === T.res.id); return e ? (e.senses ? e.senses.list : [e]).flatMap(x => Object.values(x.m)) : null; };
  const room = (box, second) => { const all = every(), zh = $('.czh', box), p = $('.cwhy p', box); if (all) { hold(zh, all.map(r => line(r, second, []))); hold(p, all.map(r => esc(r.n))); } };
  const fill = (box, r, second, dif = []) => {
    const zh = $('.czh', box), p = $('.cwhy p', box); if (!every()) for (const x of [zh, p]) x.style.minHeight = x.offsetHeight + 'px';
    put(zh, line(r, second, dif)); put(p, esc(r.note)); $('.cmode', box).textContent = modeName(r.mode);
    $('.say', box).dataset.say = r.zh; $('.ccopy', box).dataset.copy = r.zh; $('.csave', box)?.setAttribute('aria-pressed', isSaved(r));
    if (second) return;
    const m = r.meaning, el = $('.cmean', box); if (!m) { el.hidden = true; return; }
    if (el.hidden || !el.firstChild) { el.innerHTML = meaning(m); el.hidden = false; }
    m.options?.forEach(o => { const b = $(`[data-sense="${o.id}"]`, el); if (b) { b.setAttribute('aria-checked', o.id === r.sense); $('small', b).textContent = o.zh; } });
  };
  // two styles worth comparing, the most formal and the most casual that is not already shown; the others behind one button
  const versus = (mode, b) => {
    const two = [['formal', 'business'], ['casual', 'conversational']].map(x => x.find(m => m !== mode)); if (T.cmp && !two.includes(T.cmp)) T.all = true;
    const row = $('.ccmprow', out), list = T.all ? MODES.map(m => m[0]).filter(m => m !== mode) : two, html = list.map(m => `<button data-cmp="${m}" aria-pressed="${!!b && m === T.cmp}">${modeName(m)}</button>`).join('') + (T.all ? '' : '<button data-all>More styles</button>');
    if (row.dataset.l !== list.join() || !row.firstChild) { row.dataset.l = list.join(); row.innerHTML = html; } else $$('[data-cmp]', row).forEach(x => x.setAttribute('aria-pressed', !!b && x.dataset.cmp === T.cmp));
  };
  // without a server: the list of sentences, or the one that was chosen with its answer
  const stage = on => { $('.cready').hidden = $('.cpick').hidden = on; $('.cgot').hidden = $('.cdialw').hidden = !on; if (on) { $('.cgot p').textContent = T.res.text; dispatchEvent(new Event('resize')); } };
  const paint = isNew => {
    const r = T.res, b = r?.ok && T.cmp && T.cmp !== r.mode ? T.other : null; button(); if (!free) stage(!!r?.ok);
    if (!r) { out.innerHTML = ''; return; }
    if (!r.ok) { swap(out, r.reason === 'empty' ? '' : `<div class="csoon"><h2>${esc(r.reason === 'language' ? 'This pair is not ready yet' : 'No answer just now')}</h2><p>${esc(r.message)}</p>${(r.near.length ? r.near : (examplesNow() || []).slice(0, 3)).map(e => `<button class="cnear" data-ex="${e.id}"><span>${esc(e.en)}</span>${icon('right')}</button>`).join('')}</div>`); return; }
    if (isNew || !$('.cres', out)) { swap(out, `${card()}<div class="ccmp"><h3>Compare with</h3><div class="ccmprow"></div></div><div class="cside"></div>`); room($('.cres', out)); }
    fill($('.cres', out), r, false, b ? difs(r, b) : []);
    versus(r.mode, b);
    const side = $('.cside', out);
    if (!b) side.innerHTML = ''; else { if (!side.firstChild) { swap(side, card(true)); room(side.firstChild, true); } fill(side.firstChild, b, true, difs(b, r)); }
  };
  const run = async (save = true) => {
    const text = input.value.trim(), turn = ++T.busy; hidePop();
    if (!text) { T.res = null; T.cmp = ''; return paint(); }
    const isNew = !T.res?.ok || T.res.text !== text; if (T.res && T.res.text !== text) { T.sense = ''; T.cmp = ''; }
    const wait = setTimeout(() => out.classList.add('busy'), 160), r = await get(C.mode); clearTimeout(wait);
    if (turn !== T.busy || !out.isConnected) return; out.classList.remove('busy');
    T.res = { ...r, text, mode: C.mode }; T.text = text;
    if (T.cmp && r.ok && T.cmp !== C.mode) { const o = await get(T.cmp); T.other = o.ok ? o : null; if (turn !== T.busy) return; } else T.cmp = '';
    if (r.ok && save) remember(T.res);
    paint(isNew);
  };
  const choose = () => { input.value = ''; T.text = ''; T.res = null; T.cmp = ''; T.sense = ''; grow(); paint(); };
  const useExample = id => { const e = examplesNow()?.find(x => x.id === id); if (!e) return; input.value = e.en; T.all = false; grow(); if (!free) scrollTo(0, 0); run(); };

  input.addEventListener('input', () => { if (!free) return; T.text = input.value; grow(); button(); });
  input.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); input.blur(); run(); } });
  clr.onclick = () => { choose(); input.focus(); };
  go.onclick = () => run();
  const same = () => T.res?.ok && input.value.trim() === T.res.text;
  const dl = dial($('.cdial'), {
    // ready answers follow the finger; an answer that has to be made is asked for once, when the finger lifts
    onInput: m => { C.mode = m; if (same() && T.res.source === 'example') run(false); else button(); },
    onChange: () => { keep(); if (same() && T.res.source === 'example') remember(T.res); else if (same()) run(); }
  });
  $('.page').addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.ex) useExample(b.dataset.ex);
    else if (b.matches('.cback')) { choose(); scrollTo(0, 0); }
    else if (b.hasAttribute('data-all')) { T.all = true; versus(T.res.mode, T.cmp ? T.other : null); }
    else if (b.matches('.cpy')) { C.py = !C.py; keep(); $$('.czh').forEach(z => z.classList.toggle('nopy', !C.py)); $$('.cpy').forEach(x => x.setAttribute('aria-pressed', C.py)); }
    else if (b.dataset.sense) { if (b.dataset.sense !== T.res.sense) { T.sense = b.dataset.sense; $$('[data-sense]').forEach(x => x.setAttribute('aria-checked', x === b)); run(); } }
    else if (b.matches('.csave')) { const on = toggleSaved(T.res); b.setAttribute('aria-pressed', on); }
    else if (b.dataset.cmp) { T.cmp = T.cmp === b.dataset.cmp ? '' : b.dataset.cmp; if (T.cmp) { const o = await get(T.cmp); T.other = o.ok ? o : null; } paint(); }
    else if (b.matches('.chist')) history(useLine);
    else if (b.matches('.clang')) languages();
  });
  const useLine = it => { input.value = it.text; T.sense = it.sense || ''; if (T.res) T.res.text = ''; grow(); if (it.mode !== C.mode) { C.mode = it.mode; keep(); dl.set(it.mode); } run(); };
  loadExamples().then(() => { if (!input.isConnected) return; tries(); if (T.text) { T.res = null; run(false); } }, () => {});
  loadLex().catch(() => {});
  grow(); button(); if (!free) stage(false);
}
// History and saved lines, in one sheet
function history(use) {
  let tab = C.saved.length && !C.hist.length ? 'saved' : 'hist';
  const row = (it, i) => `<li><button data-i="${i}"><span><b>${esc(it.text)}</b><small lang="zh-CN">${esc(it.zh)}</small></span><em>${esc(modeName(it.mode))}</em></button></li>`;
  const paint = () => {
    const list = C[tab];
    openSheet(`<h1 class="mid">Translations</h1><div class="seg" role="group" aria-label="Show" style="--n:2;--i:${tab === 'hist' ? 0 : 1}"><button data-v="hist" aria-pressed="${tab === 'hist'}">Recent</button><button data-v="saved" aria-pressed="${tab === 'saved'}">Saved</button></div>
      ${list.length ? `<ul class="nodes chl">${list.map(row).join('')}</ul>${tab === 'hist' ? '<button class="btn soft wide cwipe">Clear recent</button>' : ''}` : `<div class="blank">${icon(tab === 'hist' ? 'clock' : 'star')}<h2>${tab === 'hist' ? 'Nothing translated yet' : 'Nothing saved yet'}</h2><p>${tab === 'hist' ? '' : 'Tap the star under a translation to keep it here.'}</p></div>`}`, 'csheet chsheet');
    const sh = $('#sheet');
    $('.seg', sh).onclick = e => { const b = e.target.closest('button'); if (b && b.dataset.v !== tab) { tab = b.dataset.v; setTimeout(paint, 160); } };
    $$('.chl button', sh).forEach(b => { b.onclick = () => { const it = C[tab][+b.dataset.i]; closeSheet(); use(it); }; });
    if ($('.cwipe', sh)) $('.cwipe', sh).onclick = async () => { if (await ask({ title: 'Clear recent translations?', text: 'Saved lines stay.', yes: 'Clear', danger: true })) clearHistory(); };
  };
  paint();
}
// Our own language list. With one pair there is nothing to choose, so the pair is a label and not a button.
const PAIRS = LANGS.from.length + LANGS.to.length > 2;
function languages() {
  const col = (set, title) => `<h3>${title}</h3><ul class="nodes pick">${LANGS[set].map(([v, n]) => `<li><button data-set="${set}" data-v="${v}" aria-pressed="${C[set] === v}"><span><b>${n}</b></span><i class="dot"></i></button></li>`).join('')}</ul>`;
  openSheet(`<h1 class="mid">Languages</h1>${col('from', 'From')}${col('to', 'To')}`, 'csheet');
  $$('#sheet .pick button').forEach(b => { b.onclick = () => { C[b.dataset.set] = b.dataset.v; keep(); closeSheet(); }; });
}

export function cloudPage(rest = '') {
  const [a, ...b] = rest.split('.');
  if (a === 'translate') return translator();
  if (SUB[a] && (a !== 'check' || online())) return SUB[a](b.join('.'));
  hub();
}
