# Builds the listening page: /home/user/pomron-sounds/index.html (+ mp3 files) and standalone.html (sounds inside the page).
import json, os, shutil, base64, glob
OUT = '/home/user/pomron-sounds'
rep = json.load(open('report.json'))
os.makedirs(OUT + '/mp3', exist_ok=True)
for f in 'abc':
    os.makedirs(f'{OUT}/mp3/{f}', exist_ok=True)
    for p in glob.glob(f'mp3/{f}/*.mp3'): shutil.copy(p, f'{OUT}/mp3/{f}/')
shutil.copy('voice/v01.mp3', OUT + '/mp3/voice.mp3')
names = sorted(k for k in rep['sounds'])
HTML = r'''<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Yunhai sounds</title>
<style>
:root{color-scheme:light dark;--bg:#f5f5f7;--card:#fff;--ink:#1d1d1f;--dim:#6e6e73;--line:rgba(0,0,0,.1);--btn:rgba(0,0,0,.06);--on:#1d1d1f;--onink:#fff;--red:#b3261e}
@media(prefers-color-scheme:dark){:root{--bg:#000;--card:#1c1c1e;--ink:#f5f5f7;--dim:#98989d;--line:rgba(255,255,255,.14);--btn:rgba(255,255,255,.1);--on:#f5f5f7;--onink:#000;--red:#ff6b61}}
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.45 -apple-system,BlinkMacSystemFont,"SF Pro Text","Segoe UI",Roboto,sans-serif;padding:20px 16px calc(120px + env(safe-area-inset-bottom))}
main{max-width:720px;margin:0 auto}
h1{font-size:30px;letter-spacing:-.02em;margin:8px 0 6px}h1 span{color:var(--red)}
h2{font-size:21px;letter-spacing:-.01em;margin:36px 0 4px}
p{margin:6px 0;color:var(--dim)}p.lead{color:var(--ink)}
.card{background:var(--card);border-radius:18px;margin:12px 0;overflow:hidden}
.row{padding:14px 16px;border-top:1px solid var(--line)}.row:first-child{border-top:0}
.row b{display:block;font-weight:600}.row small{color:var(--dim);font-size:14px;display:block;margin:1px 0 9px}
.btns{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
button{font:inherit;color:var(--ink);background:var(--btn);border:0;border-radius:999px;min-height:44px;min-width:44px;padding:0 16px;cursor:pointer;touch-action:manipulation}
button:active{transform:scale(.96)}button.main{background:var(--on);color:var(--onink);font-weight:600}
button.sel{outline:2px solid var(--ink);outline-offset:-2px}
select,textarea{font:inherit;color:var(--ink);background:var(--btn);border:0;border-radius:12px;padding:10px 12px;min-height:44px;max-width:100%}
textarea{width:100%;min-height:92px;resize:vertical}
.rate{margin-left:auto}
.fam{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:4px}
.fam>div{background:var(--btn);border-radius:14px;padding:10px 8px;text-align:center}
.fam>div.sel{outline:2px solid var(--ink);outline-offset:-2px}
.fam i{display:block;font-style:normal;font-size:13px;color:var(--dim);margin-bottom:8px;min-height:36px}
.fam button{background:var(--card);padding:0 12px;margin:2px}
.fam label{display:block;font-size:14px;margin-top:8px;min-height:32px;line-height:32px}
.ringdemo{display:flex;align-items:center;gap:14px}
svg.ring{width:56px;height:56px;transform:rotate(-90deg)}svg.ring circle{fill:none;stroke-width:5}svg.ring .t{stroke:var(--btn)}svg.ring .f{stroke:var(--ink);stroke-linecap:round;stroke-dasharray:1;stroke-dashoffset:1}
.bar{position:fixed;left:0;right:0;bottom:0;padding:12px 16px calc(12px + env(safe-area-inset-bottom));background:color-mix(in srgb,var(--bg) 82%,transparent);backdrop-filter:blur(20px);-webkit-backdrop-filter:blur(20px);border-top:1px solid var(--line)}
.bar div{max-width:720px;margin:0 auto;display:flex;gap:10px;align-items:center}.bar span{color:var(--dim);font-size:14px;flex:1}
#state{font-size:14px;color:var(--dim)}
label.chk{display:flex;gap:10px;align-items:center;min-height:44px;color:var(--ink)}input[type=checkbox],input[type=radio]{width:20px;height:20px;accent-color:var(--ink)}
table{border-collapse:collapse;font-size:13px;width:100%}td,th{padding:5px 6px;border-top:1px solid var(--line);text-align:left;color:var(--dim)}th{color:var(--ink);font-weight:600}
details summary{cursor:pointer;min-height:44px;line-height:44px;color:var(--ink)}
</style></head><body><main>
<h1>Yunhai sounds<span>.</span></h1>
<p class="lead">Every sound here is a real recording: a plucked zither, a wood block, a small singing bowl, a hand bell, a drop of water. Nothing is made by a computer tone. Please listen on your phone, on its own speaker, at the volume you normally use, then press Copy result at the bottom and paste it back.</p>
<p id="state">Loading the sounds…</p>
<label class="chk"><input type="checkbox" id="withvoice"> Speak a sentence at the same time (to hear how sounds step back under the voice)</label>

<h2>1. Choose the five everyday sounds</h2>
<p>These play hundreds of times, so they matter most. Three instruments, same notes. Pick one column for each row (you can mix).</p>
<div class="card" id="five"></div>

<h2>2. The rest of the set</h2>
<p>For each: leave it, or say what is wrong with it.</p>
<div class="card" id="rest"></div>

<h2>3. Before, for comparison</h2>
<div class="card"><div class="row"><b>The sounds the app has today</b><small>Made by a sine tone in the browser.</small><div class="btns"><button data-old="yes">Right</button><button data-old="no">Wrong</button><button data-old="tap">Tap</button><button data-old="done">Finished</button></div></div></div>

<h2>4. Overall</h2>
<div class="card">
<div class="row"><b>Loudness of the effects against the voice</b><small>Tick the box at the top and play a few to judge.</small><select id="level"><option value="as is">About right</option><option value="quieter">Effects should be quieter</option><option value="louder">Effects should be louder</option></select></div>
<div class="row"><b>Touch sounds (tap and put down)</b><small>They are very quiet on purpose.</small><select id="touch"><option value="keep">Keep them, quiet like this</option><option value="louder">Keep them, a little louder</option><option value="off">No touch sounds at all</option></select></div>
<div class="row"><b>Anything else</b><small>What you would change, in your own words.</small><textarea id="notes" placeholder="For example: the wrong sound is too sad"></textarea></div>
</div>
<details><summary>Where each recording comes from</summary><div class="card"><div class="row"><table>
<tr><th>Sound</th><th>Recording</th><th>By</th><th>Licence</th></tr>
<tr><td>Zither notes and sweep</td><td>Dan Tranh, VCSL</td><td>Versilian Studios</td><td>CC0</td></tr>
<tr><td>Wood block, claves, hand bell, finger cymbals</td><td>VCSL</td><td>Versilian Studios</td><td>CC0</td></tr>
<tr><td>Kalimba, marimba</td><td>VCSL</td><td>Versilian Studios</td><td>CC0</td></tr>
<tr><td>Singing bowl</td><td>freesound 271370</td><td>inoshirodesign</td><td>CC0</td></tr>
<tr><td>Water drop</td><td>freesound 174718</td><td>paespedro</td><td>CC0</td></tr>
<tr><td>Bamboo</td><td>freesound 386888</td><td>michorvath</td><td>CC0</td></tr>
</table></div></div></details>
<div class="card" id="outbox" hidden><div class="row"><b>Result</b><small>If copying did not work, select this text and copy it.</small><textarea id="out" readonly></textarea></div></div>
</main>
<div class="bar"><div><span id="said">Nothing is sent anywhere. Copy, then paste it to Claude.</span><button class="main" id="copy">Copy result</button></div></div>
<script>
const EMBED = /*EMBED*/null/*END*/;
const NAMES = /*NAMES*/[]/*END*/;
const FIVE = [
  ['tap', 'Tap', 'Picking up a tile, a key, a choice. Press a few times quickly.', f => f === 'a' ? ['tap1', 'tap2', 'tap3'] : ['tap1', 'tap2'], 'takes'],
  ['right', 'Right answer', 'Five in a row climb five steps. Play 1 on its own, then the climb.', f => ['right1' + (f === 'a' ? 'a' : ''), 'right2', 'right3', 'right4', 'right5' + (f === 'a' ? 'a' : '')], 'steps'],
  ['wrong', 'Wrong answer', 'Gentle on purpose: two soft notes stepping down, no buzzer.', f => f === 'a' ? ['wrong1', 'wrong2'] : ['wrong1'], 'takes'],
  ['match', 'Pair matched', 'Each matched pair is the next note up, so a board plays a scale as it clears.', f => ['match1', 'match2', 'match3', 'match4', 'match5'], 'steps'],
  ['done', 'Stop finished', 'The end of a lesson.', f => ['done'], 'takes']
];
const FAMS = { a: 'Zither and wood block', b: 'Kalimba and claves', c: 'Marimba and bamboo' };
const REST = [
  ['drop', 'Tile put down', 'A tile dropped into place or sent back. Lower than the tap.', ['drop1', 'drop2']],
  ['reveal', 'New word shown', 'A drop of water and one high string, just before the voice says the word.', ['reveal']],
  ['allmatched', 'All pairs matched', 'A quick run up the strings.', ['allmatched']],
  ['star', 'Star', 'One, two, three stars: each a note higher.', ['star1', 'star2', 'star3'], 'steps'],
  ['ring', 'Ring filling, then closing', 'Strings climb while the ring sweeps round; the top note lands as it closes.', ['ring'], 'ring'],
  ['perfect', 'Perfect stop', 'No mistakes: the finish tune goes on up to the top note, with a bell.', ['perfect']],
  ['medal', 'Chapter medal', 'A singing bowl and a rolled chord.', ['medal']],
  ['unit', 'Unit finished', 'The biggest one: a sweep over all the strings, a chord and the bowl. Rare.', ['unit']],
  ['streak', 'Streak day', 'The calm one: the bowl and two slow notes.', ['streak']],
  ['turn', 'Your turn', 'In a role-play: two knocks on wood.', ['turn']],
  ['tick', 'Timer tick', 'The last seconds of a timer.', ['tick']]
];
const SILENT = 'Silent on purpose: pressing Check, changing page or tab, scrolling, opening a sheet, typing, and any tile that speaks its word.';
const $ = s => document.querySelector(s), AC = window.AudioContext || window.webkitAudioContext;
let ctx, out, under, bufs = {}, ready = false; const pick = { tap: 'a', right: 'a', wrong: 'a', match: 'a', done: 'a' }, rate = {};
const voiceEl = new Audio(EMBED ? 'data:audio/mpeg;base64,' + EMBED.voice : 'mp3/voice.mp3');
voiceEl.onplaying = () => duck(true); voiceEl.onended = voiceEl.onpause = () => duck(false);
function duck(on) { if (!ctx) return; const t = ctx.currentTime; under.gain.cancelScheduledValues(t); under.gain.setTargetAtTime(on ? .2 : 1, t, on ? .012 : .11); }
const b64 = s => { const bin = atob(s), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u.buffer; };
async function loadAll() {
  const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext, dec = new OAC(1, 1, 44100); let n = 0;
  await Promise.all(NAMES.map(async k => {
    try {
      const bytes = EMBED ? b64(EMBED[k]) : await (await fetch('mp3/' + k + '.mp3')).arrayBuffer();
      const b = await new Promise((ok, no) => { const p = dec.decodeAudioData(bytes, ok, no); p && p.then && p.then(ok, no); });
      const d = b.getChannelData(0); let i = 0; while (i < d.length && Math.abs(d[i]) < .002) i++;
      bufs[k] = [b, Math.max(0, i / b.sampleRate - .001)]; n++;
    } catch (e) {}
  }));
  ready = true; $('#state').textContent = n === NAMES.length ? 'Ready. Turn the phone\'s silent switch off and the media volume up.' : 'Loaded ' + n + ' of ' + NAMES.length + ' sounds. Some could not be read.';
}
function wake() { try { if (!ctx) { ctx = new AC({ latencyHint: 'interactive' }); out = ctx.createGain(); under = ctx.createGain(); under.connect(out); out.connect(ctx.destination); } if (ctx.state !== 'running') ctx.resume(); } catch (e) {} }
addEventListener('pointerdown', wake, true); addEventListener('keydown', wake, true);
function play(key, when = 0, touch = false) {
  wake(); const e = bufs[key]; if (!e || !ctx) return;
  const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = e[0];
  if (touch) { s.playbackRate.value = .97 + Math.random() * .06; g.gain.value = .84 + Math.random() * .32; }
  s.connect(g); g.connect(touch ? out : under); s.start(ctx.currentTime + when, e[1]);
}
function say() { if ($('#withvoice').checked) { voiceEl.currentTime = 0; voiceEl.play().catch(() => {}); } }
let lastTake = {};
function takeOf(list, id) { if (list.length < 2) return list[0]; let n; do n = list[Math.random() * list.length | 0]; while (n === lastTake[id]); return lastTake[id] = n; }
// 1. the five, three families side by side
$('#five').innerHTML = FIVE.map(([id, name, note, files, kind]) => `<div class="row"><b>${name}</b><small>${note}</small><div class="fam" data-ev="${id}">${Object.keys(FAMS).map(f => `<div data-f="${f}"${f === 'a' ? ' class="sel"' : ''}><i>${FAMS[f]}</i>${kind === 'steps' ? files(f).map((x, i) => `<button data-p="${f}/${x}">${i + 1}</button>`).join('') + `<button data-climb="${files(f).map(x => f + '/' + x).join(',')}">Climb</button>` : `<button data-takes="${files(f).map(x => f + '/' + x).join(',')}" data-touch="${id === 'tap' ? 1 : ''}">Play</button>`}<label><input type="radio" name="pick-${id}" value="${f}"${f === 'a' ? ' checked' : ''}> Use this</label></div>`).join('')}</div></div>`).join('');
// 2. the rest
const RATE = '<select class="rate"><option value="">Fine</option><option>Too loud</option><option>Too quiet</option><option>Too long</option><option>Do not like it</option><option>Not needed</option></select>';
$('#rest').innerHTML = REST.map(([id, name, note, files, kind]) => `<div class="row" data-id="${id}"><b>${name}</b><small>${note}</small><div class="btns">${kind === 'ring' ? `<div class="ringdemo"><svg class="ring" viewBox="0 0 40 40"><circle class="t" cx="20" cy="20" r="16"/><circle class="f" cx="20" cy="20" r="16" pathLength="1"/></svg><button data-ring>Play with the ring</button></div>` : kind === 'steps' ? files.map((x, i) => `<button data-p="a/${x}">${i + 1}</button>`).join('') + `<button data-climb="${files.map(x => 'a/' + x).join(',')}" data-gap="420">All three</button>` : `<button data-takes="${files.map(x => 'a/' + x).join(',')}" data-touch="${id === 'drop' || id === 'tick' ? 1 : ''}">Play</button>`}${RATE}</div></div>`).join('') + `<div class="row"><b>Silence</b><small>${SILENT}</small></div>`;
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.p) { say(); play(b.dataset.p); }
  else if (b.dataset.takes) { const l = b.dataset.takes.split(','); if (!b.dataset.touch) say(); play(takeOf(l, b.dataset.takes), 0, !!b.dataset.touch); }
  else if (b.dataset.climb) { const gap = (+b.dataset.gap || 1100) / 1000; b.dataset.climb.split(',').forEach((k, i) => play(k, i * gap)); }
  else if ('ring' in b.dataset) { const f = document.querySelector('.ring .f'); f.getAnimations().forEach(a => a.cancel()); f.animate({ strokeDashoffset: [1, 0] }, { duration: 900, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'forwards' }); play('a/ring'); if (navigator.vibrate) navigator.vibrate([0, 780, 14]); }
  else if (b.dataset.old) old(b.dataset.old);
});
document.addEventListener('change', e => {
  const r = e.target; if (r.type === 'radio') { const ev = r.name.slice(5); pick[ev] = r.value; r.closest('.fam').querySelectorAll('div').forEach(d => d.classList.toggle('sel', d.dataset.f === r.value)); }
  if (r.classList.contains('rate')) rate[r.closest('.row').dataset.id] = r.value;
});
// the app's sounds today: sine tones, exactly as js/audio.js makes them
const TUNE = { yes: [784, 1175], no: [330, 262], tap: [620], done: [659, 784, 988, 1319] };
function old(kind) { wake(); if (!ctx) return; TUNE[kind].forEach((f, i) => { const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + i * .09, loud = kind === 'tap' ? .025 : .08; o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud, t + .012); g.gain.exponentialRampToValueAtTime(.0008, t + (kind === 'tap' ? .09 : .42)); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + .45); }); }
function result() {
  const L = ['Yunhai sounds: my choices', ''];
  for (const [id, name] of FIVE) L.push(`${name}: ${pick[id].toUpperCase()} (${FAMS[pick[id]]})`);
  L.push(''); const bad = REST.filter(([id]) => rate[id]);
  L.push(bad.length ? 'To change:' : 'The rest of the set: fine as it is.'); for (const [id, name] of bad) L.push(`- ${name}: ${rate[id]}`);
  L.push('', `Effects against the voice: ${$('#level').value}`, `Touch sounds: ${$('#touch').value}`);
  const n = $('#notes').value.trim(); if (n) L.push('', 'Notes: ' + n);
  L.push('', `(pick=${FIVE.map(([id]) => id + ':' + pick[id]).join(',')}; device=${/Android/.test(navigator.userAgent) ? 'Android' : /iPhone|iPad/.test(navigator.userAgent) ? 'iOS' : 'other'}; heard=${Object.keys(bufs).length}/${NAMES.length})`);
  return L.join('\n');
}
$('#copy').onclick = async () => {
  const t = result(); $('#out').value = t; $('#outbox').hidden = false; let ok = false;
  try { await navigator.clipboard.writeText(t); ok = true; } catch (e) { try { $('#out').select(); ok = document.execCommand('copy'); } catch (e2) {} }
  $('#said').textContent = ok ? 'Copied. Paste it to Claude.' : 'Could not copy by itself: the text is shown above, select and copy it.';
  if (!ok) $('#outbox').scrollIntoView({ behavior: 'smooth', block: 'center' });
};
loadAll();
</script></body></html>'''
page = HTML.replace('/*NAMES*/[]/*END*/', json.dumps(names))
open(OUT + '/index.html', 'w').write(page)
emb = {k: base64.b64encode(open(f'mp3/{k}.mp3', 'rb').read()).decode() for k in names}; emb['voice'] = base64.b64encode(open('voice/v01.mp3', 'rb').read()).decode()
open(OUT + '/standalone.html', 'w').write(page.replace('/*EMBED*/null/*END*/', json.dumps(emb, separators=(',', ':'))))
print(len(names), 'sounds;', os.path.getsize(OUT + '/index.html'), os.path.getsize(OUT + '/standalone.html'))
