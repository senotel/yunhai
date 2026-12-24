const { chromium, webkit, firefox } = require('/opt/node-tools/node_modules/playwright');
(async () => {
  for (const [nm, eng] of [['chromium', chromium], ['webkit', webkit], ['firefox', firefox]]) {
    let b; try { b = await eng.launch(nm === 'chromium' ? { args: ['--autoplay-policy=document-user-activation-required'] } : {}); } catch (e) { console.log(nm, 'not installed'); continue; }
    const p = await b.newPage({ viewport: { width: 393, height: 852 } }), errs = [];
    p.on('pageerror', e => errs.push(e.message)); p.on('console', m => ['error', 'warning'].includes(m.type()) && errs.push(m.type() + ': ' + m.text()));
    await p.addInitScript(() => {
      window.__log = [];
      const P = (window.AudioBufferSourceNode || {}).prototype; if (P) { const s = P.start; P.start = function (w, o, d) { window.__log.push([+(o || 0).toFixed(4), +(d || 0).toFixed(4), this.buffer.length, this.context.state]); return s.apply(this, arguments); }; }
      window.__duck = []; const G = window.AudioParam && AudioParam.prototype; if (G) { const f = G.setTargetAtTime; G.setTargetAtTime = function (v) { window.__duck.push(v); return f.apply(this, arguments); }; }
      window.__vib = []; navigator.vibrate = p => { window.__vib.push(p); return true; };
    });
    await p.goto('http://localhost:8362/'); await p.waitForTimeout(1500);
    const before = await p.evaluate(async () => { const m = await import('./js/sfx.js'); window.M = m; return [m.sfx('right'), m.SOUNDS.length, window.__log.length]; });
    await p.mouse.click(5, 5); await p.waitForTimeout(1200);
    const r = await p.evaluate(async () => {
      const m = window.M, out = {}, wait = ms => new Promise(r => setTimeout(r, ms));
      out.first = []; for (const k of m.SOUNDS) { window.__log.length = 0; const ok = m.sfx(k); out.first.push(k + ':' + ok + ':' + JSON.stringify(window.__log[window.__log.length - 1] || null)); await wait(30); }
      // ladders
      window.__log.length = 0; m.sfx('wrong'); for (let i = 0; i < 7; i++) m.sfx('right'); m.sfx('wrong'); m.sfx('right'); out.ladder = window.__log.map(x => x[0]);
      window.__log.length = 0; m.sfxReset(); for (let i = 0; i < 6; i++) m.sfx('match'); m.sfx('allmatched'); m.sfx('match'); out.match = window.__log.map(x => x[0]);
      window.__log.length = 0; for (let i = 1; i <= 3; i++) m.sfx('star', { step: i }); m.chime('yes'); m.chime('no'); m.chime('tap'); m.chime('done'); m.sfx('nonsense'); out.misc = window.__log.map(x => x[0]);
      // setting off
      const st = (await import('./js/store.js')).state; const keep = st.opt.sound; st.opt.sound = 'off'; window.__log.length = 0; window.__vib.length = 0; out.off = [m.sfx('right'), window.__log.length, window.__vib.length]; st.opt.sound = keep;
      st.opt.haptic = 'off'; window.__vib.length = 0; m.sfx('wrong'); out.hapticOff = window.__vib.length; delete st.opt.haptic; m.sfx('wrong'); out.hapticOn = JSON.stringify(window.__vib);
      // the file as this browser decodes it: is every sound where the list says, with silence before it?
      const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext, dec = new OAC(1, 1, 44100), bytes = await (await fetch('sfx/yunhai.mp3')).arrayBuffer();
      const buf = await new Promise((ok, no) => { const q = dec.decodeAudioData(bytes, ok, no); q && q.then && q.then(ok, no); }), d = buf.getChannelData(0), sr = buf.sampleRate;
      let i = 0; while (i < sr && Math.abs(d[i]) < .004) i++; out.decode = { rate: sr, seconds: +(d.length / sr).toFixed(3), firstOnset: +(i / sr).toFixed(5) };
      const src = await (await fetch('js/sfx.js')).text(), AT = (0, eval)('(' + src.match(/const AT = (\{[\s\S]*?\});/)[1] + ')'), FIRST = +src.match(/FIRST = ([0-9.]+)/)[1], shift = i / sr - FIRST;
      const rms = (a, b) => { let s = 0; a = Math.max(0, Math.round(a * sr)); b = Math.min(d.length, Math.round(b * sr)); for (let j = a; j < b; j++) s += d[j] * d[j]; return Math.sqrt(s / Math.max(1, b - a)); };
      let bad = []; for (const [k, [a, l]] of Object.entries(AT)) { const pre = rms(a + shift - .04, a + shift - .003), head = rms(a + shift, a + shift + .03), post = rms(a + shift + l + .005, a + shift + l + .04); if (pre > .0015 || post > .0015 || head < .003) bad.push([k, pre.toFixed(4), head.toFixed(4), post.toFixed(4)]); }
      out.shiftMs = +(shift * 1000).toFixed(2); out.misplaced = bad; out.count = Object.keys(AT).length;
      window.__duck.length = 0; const a = new Audio('sfx/yunhai.mp3'); a.volume = 0.01; await a.play().catch(e => { out.playErr = e.message; }); await wait(400); a.pause(); await wait(200); out.duck = window.__duck.slice();
      window.__duck.length = 0; m.voice(true); m.voice(false); out.duck2 = window.__duck.slice();
      return out;
    });
    console.log('==', nm, 'before touch:', before, JSON.stringify(r, null, 0).slice(0, 2600)); console.log('console:', errs);
    await b.close();
  }
})();
