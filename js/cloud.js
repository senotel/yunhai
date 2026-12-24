// Cloud: the language intelligence hub. The Cloud Translator leads; Dictionary, Explorer and Sentence Analyzer stand beside it.
// Routes: #cloud, #cloud.translate, #cloud.dictionary(.word), #cloud.explorer(.word), #cloud.analyzer(.text), #cloud.check
// The translator's model is one function in js/cloud-model.js. What is remembered lives under pomron.cloud (js/cloud-store.js).
import { toolsPart } from './tools.js';
import { stop } from './audio.js';
import { icon } from './icons.js';
import { top, ask } from './ui.js';
import { $, $$, main, esc, say, openSheet, closeSheet, hidePop } from './core.js';
import { MODES, LANGS, modeName, translate, loadExamples, examplesNow } from './cloud-model.js';
import { C, keep, remember, isSaved, toggleSaved, clearHistory } from './cloud-store.js';
import { loadLex } from './cloud-lex.js';
import { zline, dialHTML, dial, copyBtn, hold, PUNCT } from './cloud-ui.js';
import { dictionaryPage } from './cloud-dict.js';
import { analyzerPage } from './cloud-analyzer.js';
import { explorerPage } from './cloud-explorer.js';
import { checkPage } from './cloud-check.js';
import { open as online } from './cloud-server.js';
import { pronunciationPage } from './cloud-pron.js';

const SUB = { dictionary: dictionaryPage, analyzer: analyzerPage, explorer: explorerPage, pronunciation: pronunciationPage, check: checkPage };   // the other tools
const mline = id => MODES.find(m => m[0] === id)?.[2] || '';
const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
// swap what a box shows so that the new content rises into place
function swap(el, html, cls = 'cin') { el.innerHTML = html; if (calm()) return; el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }
// the same place, another text: no travel, and it is there at once
const put = (el, html) => { if (el && el.innerHTML !== html) swap(el, html, 'cnow'); };

/* ---------- the hub ---------- */
const TOOLS = [
  ['check', '改', 'Writing Check', 'Is my Chinese right?'],
  ['dictionary', '典', 'Dictionary', 'What does it mean?'],
  ['explorer', '辨', 'Word Explorer', 'What words are related to it?'],
  ['pronunciation', '音', 'Pronunciation', 'How do I say it correctly?'],
  ['analyzer', '析', 'Sentence Analyzer', 'How is this sentence built?']
];
const SHOW = 'eat';   // the line the hub plays with
function hub() {
  stop(); const part = toolsPart();
  main.innerHTML = `<div class="page cl chub"><h1 class="big">Cloud</h1>
    <section class="chero glass" aria-label="Cloud Translator">
      <a class="chead" href="#cloud.translate"><i class="ymk" aria-hidden="true"></i><span><b>Cloud Translator</b><small>English to Chinese, eight modes</small></span>${icon('right')}</a>
      <div class="cdemo" aria-live="polite"><p class="cden"></p><div class="cdzh"></div></div>
      ${dialHTML(MODES, C.mode)}
      <p class="cmline">${esc(mline(C.mode))}</p>
      <a class="btn main wide cgo" href="#cloud.translate">Translate something</a>
    </section>
    <div class="ctiles">${TOOLS.filter(t => SUB[t[0]] && (t[0] !== 'check' || online())).map(([r, g, name, what]) => `<a class="ctile glass" href="#${SUB[r] ? 'cloud.' + r : r === 'dictionary' ? 'words' : 'cloud.' + r}"><b class="cg" lang="zh-CN" aria-hidden="true">${g}</b><span><b>${name}</b><small>${what}</small></span></a>`).join('')}</div>${part.html}</div>`; part.bind();
  const zh = $('.cdzh'), en = $('.cden');
  const paint = (m, first) => { const e = examplesNow()?.find(x => x.id === SHOW); if (!e) return; en.textContent = e.en; const r = e.m[m]; first ? (zh.innerHTML = zline(r.t, r.p, { cls: 'l' })) : put(zh, zline(r.t, r.p, { cls: 'l' })); };
  const room = () => { const e = examplesNow()?.find(x => x.id === SHOW); if (e) hold(zh, Object.values(e.m).map(r => zline(r.t, r.p, { cls: 'l' }))); };
  dial($('.cdial'), { onInput: m => { C.mode = m; $('.cmline').textContent = mline(m); paint(m); }, onChange: keep });
  loadExamples().then(() => { if (zh.isConnected) { room(); paint(C.mode, true); document.fonts?.ready.then(room); } }, () => {});
  loadLex().catch(() => {});
}

/* ---------- the translator ---------- */
const T = { text: '', res: null, cmp: '', other: null, sense: '', busy: 0 };
const HAD = new Map();   // answers of this visit: a mode seen once is never asked for again
// the words one version has and the other does not; when nearly everything differs, marking it all would say nothing
const difs = (a, b) => { const d = a.t.map((w, i) => PUNCT.test(w) || b.t.includes(w) ? -1 : i).filter(i => i >= 0), n = a.t.filter(w => !PUNCT.test(w)).length; return d.length > n * .6 ? [] : d; };
function translator() {
  stop();
  const lname = (set, v) => (LANGS[set].find(l => l[0] === v) || LANGS[set][0])[1], from = C.from, to = C.to;
  main.innerHTML = `<div class="page subp cl tin ctr">${top('Cloud Translator', { back: '#cloud', right: `<button class="ib chist" aria-label="History and saved">${icon('clock')}</button>` })}
    <button class="clang" aria-label="Languages: ${lname('from', from)} to ${lname('to', to)}"><b>${lname('from', from)}</b>${icon('arrow')}<b>${lname('to', to)}</b></button>
    <div class="cin0"><label class="cfield"><span class="vh">English to translate</span><textarea id="cin" rows="2" maxlength="600" placeholder="Type or paste English" autocomplete="off" autocapitalize="sentences" spellcheck="true" enterkeyhint="go">${esc(T.text)}</textarea></label>
      <button class="ib cclr" aria-label="Clear" hidden>${icon('x')}</button></div>
    <div class="ctry"><span>Try</span><div class="ctryrow"></div></div>
    ${dialHTML(MODES, C.mode)}
    <p class="cmline">${esc(mline(C.mode))}</p>
    <div class="cout" aria-live="polite"></div>
    <div class="cbar"><button class="btn main wide cdo" disabled>Translate</button></div></div>`;
  const input = $('#cin'), out = $('.cout'), go = $('.cdo'), clr = $('.cclr');
  const grow = () => { input.style.height = 'auto'; input.style.height = Math.min(220, input.scrollHeight) + 'px'; clr.hidden = !input.value; };
  const fresh = () => !!T.res && T.res.text === input.value.trim() && T.res.mode === C.mode;
  const button = () => { const f = fresh(); go.disabled = f || !input.value.trim(); go.classList.toggle('rest', f); };   // it keeps its place; only its ink goes
  const tries = () => { const ex = examplesNow() || []; $('.ctryrow').innerHTML = ex.map(e => `<button data-ex="${e.id}">${esc(e.label)}</button>`).join(''); };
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
  const paint = isNew => {
    const r = T.res, b = r?.ok && T.cmp && T.cmp !== r.mode ? T.other : null; button();
    if (!r) { out.innerHTML = ''; return; }
    if (!r.ok) { swap(out, r.reason === 'empty' ? '' : `<div class="csoon"><h2>${esc(r.reason === 'soon' ? 'Free translation opens soon' : r.reason === 'language' ? 'This pair opens soon' : 'No answer just now')}</h2><p>${esc(r.reason === 'soon' ? 'These lines are ready now, each in all eight modes.' : r.message)}</p>${(r.near.length ? r.near : (examplesNow() || []).slice(0, 3)).map(e => `<button class="cnear" data-ex="${e.id}"><span>${esc(e.en)}</span>${icon('right')}</button>`).join('')}</div>`); return; }
    if (isNew || !$('.cres', out)) { swap(out, `${card()}<div class="ccmp"><h3>Compare with</h3><div class="ccmprow">${MODES.map(m => `<button data-cmp="${m[0]}" aria-pressed="false">${m[1]}</button>`).join('')}</div></div><div class="cside"></div>`); room($('.cres', out)); }
    fill($('.cres', out), r, false, b ? difs(r, b) : []);
    $$('.ccmprow button', out).forEach(x => { x.setAttribute('aria-pressed', !!b && x.dataset.cmp === T.cmp); x.disabled = x.dataset.cmp === r.mode; });
    const side = $('.cside', out);
    if (!b) side.innerHTML = ''; else { if (!side.firstChild) { swap(side, card(true)); room(side.firstChild, true); } fill(side.firstChild, b, true, difs(b, r)); }
  };
  const run = async (save = true) => {
    const text = input.value.trim(), turn = ++T.busy; hidePop();
    if (!text) { T.res = null; T.cmp = ''; return paint(); }
    const isNew = !T.res?.ok || T.res.text !== text; if (T.res && T.res.text !== text) { T.sense = ''; T.cmp = ''; }
    const wait = setTimeout(() => out.classList.add('wait'), 160), r = await get(C.mode); clearTimeout(wait);
    if (turn !== T.busy || !out.isConnected) return; out.classList.remove('wait');
    T.res = { ...r, text, mode: C.mode }; T.text = text;
    if (T.cmp && r.ok && T.cmp !== C.mode) { const o = await get(T.cmp); T.other = o.ok ? o : null; if (turn !== T.busy) return; } else T.cmp = '';
    if (r.ok && save) remember(T.res);
    paint(isNew);
  };
  const useExample = id => { const e = examplesNow()?.find(x => x.id === id); if (!e) return; input.value = e.en; grow(); run(); };

  input.addEventListener('input', () => { T.text = input.value; grow(); button(); });
  input.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); input.blur(); run(); } });
  clr.onclick = () => { input.value = ''; T.text = ''; T.res = null; T.cmp = ''; T.sense = ''; grow(); paint(); input.focus(); };
  go.onclick = () => run();
  const same = () => T.res?.ok && input.value.trim() === T.res.text;
  const dl = dial($('.cdial'), {
    // ready answers follow the finger; an answer that has to be made is asked for once, when the finger lifts
    onInput: m => { C.mode = m; $('.cmline').textContent = mline(m); if (same() && T.res.source === 'example') run(false); else button(); },
    onChange: () => { keep(); if (same() && T.res.source === 'example') remember(T.res); else if (same()) run(); }
  });
  $('.page').addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.ex) useExample(b.dataset.ex);
    else if (b.matches('.cpy')) { C.py = !C.py; keep(); $$('.czh').forEach(z => z.classList.toggle('nopy', !C.py)); $$('.cpy').forEach(x => x.setAttribute('aria-pressed', C.py)); }
    else if (b.dataset.sense) { if (b.dataset.sense !== T.res.sense) { T.sense = b.dataset.sense; $$('[data-sense]').forEach(x => x.setAttribute('aria-checked', x === b)); run(); } }
    else if (b.matches('.csave')) { const on = toggleSaved(T.res); b.setAttribute('aria-pressed', on); }
    else if (b.dataset.cmp) { T.cmp = T.cmp === b.dataset.cmp ? '' : b.dataset.cmp; if (T.cmp) { const o = await get(T.cmp); T.other = o.ok ? o : null; } paint(); }
    else if (b.matches('.chist')) history(useLine);
    else if (b.matches('.clang')) languages();
  });
  const useLine = it => { input.value = it.text; T.sense = it.sense || ''; if (T.res) T.res.text = ''; grow(); if (it.mode !== C.mode) { C.mode = it.mode; keep(); dl.set(it.mode); $('.cmline').textContent = mline(it.mode); } run(); };
  loadExamples().then(() => { if (!input.isConnected) return; tries(); if (T.text) { T.res = null; run(false); } }, () => {});
  loadLex().catch(() => {});
  grow(); button();
}
// History and saved lines, in one sheet
function history(use) {
  let tab = C.saved.length && !C.hist.length ? 'saved' : 'hist';
  const row = (it, i) => `<li><button data-i="${i}"><span><b>${esc(it.text)}</b><small lang="zh-CN">${esc(it.zh)}</small></span><em>${esc(modeName(it.mode))}</em></button></li>`;
  const paint = () => {
    const list = C[tab];
    openSheet(`<h1 class="mid">Translations</h1><div class="seg" role="group" aria-label="Show" style="--n:2;--i:${tab === 'hist' ? 0 : 1}"><button data-v="hist" aria-pressed="${tab === 'hist'}">Recent</button><button data-v="saved" aria-pressed="${tab === 'saved'}">Saved</button></div>
      ${list.length ? `<ul class="nodes chl">${list.map(row).join('')}</ul>${tab === 'hist' ? '<button class="btn soft wide cwipe">Clear recent</button>' : ''}` : `<div class="blank">${icon(tab === 'hist' ? 'clock' : 'star')}<h2>${tab === 'hist' ? 'Nothing translated yet' : 'Nothing saved yet'}</h2><p>${tab === 'hist' ? 'Each line you translate is kept here, on this device.' : 'Tap the star under a translation to keep it here.'}</p></div>`}`, 'csheet chsheet');
    const sh = $('#sheet');
    $('.seg', sh).onclick = e => { const b = e.target.closest('button'); if (b && b.dataset.v !== tab) { tab = b.dataset.v; setTimeout(paint, 160); } };
    $$('.chl button', sh).forEach(b => { b.onclick = () => { const it = C[tab][+b.dataset.i]; closeSheet(); use(it); }; });
    if ($('.cwipe', sh)) $('.cwipe', sh).onclick = async () => { if (await ask({ title: 'Clear recent translations?', text: 'Saved lines stay.', yes: 'Clear', danger: true })) clearHistory(); };
  };
  paint();
}
// Our own language list. One pair today; the control already has its final shape.
function languages() {
  const col = (set, title) => `<h3>${title}</h3><ul class="nodes pick">${LANGS[set].map(([v, n]) => `<li><button data-set="${set}" data-v="${v}" aria-pressed="${C[set] === v}"><span><b>${n}</b></span><i class="dot"></i></button></li>`).join('')}</ul>`;
  openSheet(`<h1 class="mid">Languages</h1>${col('from', 'From')}${col('to', 'To')}<p class="fine clmore">More languages will join this list.</p>`, 'csheet');
  $$('#sheet .pick button').forEach(b => { b.onclick = () => { C[b.dataset.set] = b.dataset.v; keep(); closeSheet(); }; });
}

export function cloudPage(rest = '') {
  const [a, ...b] = rest.split('.');
  if (a === 'translate') return translator();
  if (SUB[a] && (a !== 'check' || online())) return SUB[a](b.join('.'));
  hub();
}
