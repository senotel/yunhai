// Cloud: the language intelligence hub. The Cloud Translator leads; Dictionary, Explorer and Sentence Analyzer stand beside it.
// Routes: #cloud, #cloud.translate, #cloud.dictionary(.word), #cloud.explorer(.word), #cloud.analyzer
// The translator's model is one function in js/cloud-model.js. What is remembered lives under pomron.cloud (js/cloud-store.js).
import { stop } from './audio.js';
import { icon } from './icons.js';
import { top, ask } from './ui.js';
import { $, $$, main, esc, say, openSheet, closeSheet, hidePop } from './core.js';
import { MODES, LANGS, modeName, translate, loadExamples, examplesNow } from './cloud-model.js';
import { C, keep, remember, isSaved, toggleSaved, clearHistory } from './cloud-store.js';
import { loadLex } from './cloud-lex.js';
import { zline, dialHTML, dial, copy, PUNCT } from './cloud-ui.js';
import { dictionaryPage } from './cloud-dict.js';
import { analyzerPage } from './cloud-analyzer.js';
import { explorerPage } from './cloud-explorer.js';
import { pronunciationPage } from './cloud-pron.js';

const SUB = { dictionary: dictionaryPage, analyzer: analyzerPage, explorer: explorerPage, pronunciation: pronunciationPage };   // the other tools
const mline = id => MODES.find(m => m[0] === id)?.[2] || '';
const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
// swap what a box shows so that the new content rises into place
function swap(el, html) { el.innerHTML = html; if (calm()) return; el.classList.remove('cin'); void el.offsetWidth; el.classList.add('cin'); }

/* ---------- the hub ---------- */
const TOOLS = [
  ['dictionary', '典', 'Dictionary', 'What does it mean?'],
  ['explorer', '辨', 'Word Explorer', 'What words are related to it?'],
  ['pronunciation', '音', 'Pronunciation', 'How do I say it correctly?'],
  ['analyzer', '析', 'Sentence Analyzer', 'How is this sentence built?']
];
const SHOW = 'eat';   // the line the hub plays with
function hub() {
  stop();
  main.innerHTML = `<div class="page cl chub"><h1 class="big">Cloud</h1>
    <section class="chero glass" aria-label="Cloud Translator">
      <a class="chead" href="#cloud.translate"><i class="ymk" aria-hidden="true"></i><span><b>Cloud Translator</b><small>English to Chinese, eight modes</small></span>${icon('right')}</a>
      <div class="cdemo" aria-live="polite"><p class="cden"></p><div class="cdzh"></div></div>
      ${dialHTML(MODES, C.mode)}
      <p class="cmline">${esc(mline(C.mode))}</p>
      <a class="btn main wide cgo" href="#cloud.translate">Translate something</a>
    </section>
    <div class="ctiles">${TOOLS.filter(t => SUB[t[0]]).map(([r, g, name, what]) => `<a class="ctile glass" href="#${SUB[r] ? 'cloud.' + r : r === 'dictionary' ? 'words' : 'cloud.' + r}"><b class="cg" lang="zh-CN" aria-hidden="true">${g}</b><span><b>${name}</b><small>${what}</small></span></a>`).join('')}</div></div>`;
  const zh = $('.cdzh'), en = $('.cden');
  const paint = (m, first) => { const e = examplesNow()?.find(x => x.id === SHOW); if (!e) return; en.textContent = e.en; const r = e.m[m]; first ? (zh.innerHTML = zline(r.t, r.p, { cls: 'l' })) : swap(zh, zline(r.t, r.p, { cls: 'l' })); };
  dial($('.cdial'), { onInput: m => { C.mode = m; $('.cmline').textContent = mline(m); paint(m); }, onChange: keep });
  loadExamples().then(() => { if (zh.isConnected) paint(C.mode, true); }, () => {});
  loadLex().catch(() => {});
}

/* ---------- the translator ---------- */
const T = { text: '', res: null, cmp: '', busy: 0 };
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
  const button = () => { go.disabled = !input.value.trim() || fresh(); go.hidden = fresh(); };
  const tries = () => { const ex = examplesNow() || []; $('.ctryrow').innerHTML = ex.map(e => `<button data-ex="${e.id}">${esc(e.label)}</button>`).join(''); };

  const card = (r, { second = false, dif = [] } = {}) => `<div class="cres${second ? ' two' : ''}">
      <p class="cmode">${esc(modeName(r.mode))}</p>
      <div class="czh${C.py ? '' : ' nopy'}">${zline(r.t, r.p, { cls: second || T.cmp ? '' : 'l', dif })}</div>
      <div class="cacts">${say(r.zh, 'Listen')}<button class="cpy" aria-pressed="${!!C.py}" aria-label="Pinyin">${'pīn'}</button><button class="ctxt ccopy" data-zh="${esc(r.zh)}">Copy</button>${second ? '' : `<button class="star csave" aria-pressed="${isSaved(r)}" aria-label="Save this translation">${icon('star')}</button>`}</div>
      <div class="cwhy"><h3>Why this wording</h3><p>${esc(r.note)}</p></div></div>`;
  const paintRes = (rise = true) => {
    const r = T.res; let html = '';
    if (!r) html = '';
    else if (!r.ok) html = r.reason === 'empty' ? '' : `<div class="csoon"><h2>${esc(r.reason === 'soon' ? 'Free translation opens soon' : r.reason === 'language' ? 'This pair opens soon' : 'No answer just now')}</h2><p>${esc(r.reason === 'soon' ? 'These lines are ready now, each in all eight modes.' : r.message)}</p>${(r.near.length ? r.near : (examplesNow() || []).slice(0, 3)).map(e => `<button class="cnear" data-ex="${e.id}"><span>${esc(e.en)}</span>${icon('right')}</button>`).join('')}</div>`;
    else {
      const b = T.cmp && T.cmp !== r.mode ? T.other : null;
      html = b ? `<div class="cpair">${card(r, { dif: difs(r, b) })}${card(b, { second: true, dif: difs(b, r) })}</div><button class="btn soft wide cuncmp">Close the comparison</button>`
        : `${card(r)}<div class="ccmp"><h3>Compare with</h3><div class="ccmprow">${MODES.filter(m => m[0] !== r.mode).map(m => `<button data-cmp="${m[0]}">${m[1]}</button>`).join('')}</div></div>`;
    }
    rise ? swap(out, html) : (out.innerHTML = html); button();
  };
  const run = async (save = true) => {
    const text = input.value.trim(), turn = ++T.busy; hidePop();
    if (!text) { T.res = null; T.cmp = ''; return paintRes(false); }
    const r = await translate({ text, mode: C.mode, from: C.from, to: C.to });
    if (turn !== T.busy || !out.isConnected) return;
    T.res = { ...r, text, mode: C.mode }; T.text = text;
    if (r.ok && T.cmp && T.cmp !== C.mode) { const o = await translate({ text, mode: T.cmp, from: C.from, to: C.to }); T.other = o.ok ? o : null; if (!o.ok) T.cmp = ''; } else T.cmp = '';
    if (turn !== T.busy) return;
    if (r.ok && save) remember(T.res);
    paintRes();
  };
  const useExample = id => { const e = examplesNow()?.find(x => x.id === id); if (!e) return; input.value = e.en; grow(); run(); };

  input.addEventListener('input', () => { T.text = input.value; grow(); button(); });
  input.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); input.blur(); run(); } });
  clr.onclick = () => { input.value = ''; T.text = ''; T.res = null; T.cmp = ''; grow(); paintRes(false); input.focus(); };
  go.onclick = () => run();
  const dl = dial($('.cdial'), {
    onInput: m => { C.mode = m; $('.cmline').textContent = mline(m); if (T.res?.ok && input.value.trim() === T.res.text) run(false); else button(); },
    onChange: () => { keep(); if (T.res?.ok) remember(T.res); }
  });
  $('.page').addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.ex) useExample(b.dataset.ex);
    else if (b.matches('.cpy')) { C.py = !C.py; keep(); $$('.czh').forEach(z => z.classList.toggle('nopy', !C.py)); $$('.cpy').forEach(x => x.setAttribute('aria-pressed', C.py)); }
    else if (b.matches('.ccopy')) copy(b.dataset.zh);
    else if (b.matches('.csave')) { const on = toggleSaved(T.res); b.setAttribute('aria-pressed', on); }
    else if (b.dataset.cmp) { T.cmp = b.dataset.cmp; const o = await translate({ text: T.res.text, mode: T.cmp, from: C.from, to: C.to }); T.other = o.ok ? o : null; if (!o.ok) T.cmp = ''; paintRes(); }
    else if (b.matches('.cuncmp')) { T.cmp = ''; paintRes(); }
    else if (b.matches('.chist')) history(useLine);
    else if (b.matches('.clang')) languages();
  });
  const useLine = it => { input.value = it.text; grow(); if (it.mode !== C.mode) { C.mode = it.mode; keep(); dl.set(it.mode); $('.cmline').textContent = mline(it.mode); } run(); };
  loadExamples().then(() => { if (!input.isConnected) return; tries(); if (T.text) run(false); }, () => {});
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
  if (SUB[a]) return SUB[a](b.join('.'));
  hub();
}
