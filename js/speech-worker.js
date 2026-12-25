// The listening model at work, away from the page so that nothing stutters. It listens along while the learner speaks,
// so that most of the work is done when they stop.
import { fbank, frames, pitch, FLOOR } from './speech-dsp.js';
import { verdict, V } from './speech-judge.js';
import { match } from './speech-text.js';
const PRE = 3200, POST = 9600, STEP = 32, SEE = 45;     // a little silence before and after; the model reads 45 frames at a time and moves on by 32
let ort, net, st, buf, len, done, out, queue = Promise.resolve();

async function load({ code, wasm, model }) {
  const url = URL.createObjectURL(new Blob([code], { type: 'text/javascript' }));
  ort = await import(url); URL.revokeObjectURL(url);
  ort.env.wasm.numThreads = 1; ort.env.wasm.wasmBinary = wasm; ort.env.logLevel = 'error';
  net = await ort.InferenceSession.create(new Uint8Array(model), { executionProviders: ['wasm'], graphOptimizationLevel: 'all' });
  reset(); await step(new Float32Array(SEE * 80).fill(FLOOR)); reset();       // the first run is the slow one: get it over with
}
function reset() {
  st = {}; buf = new Float32Array(16000 * 8); len = PRE; done = 0; out = [];
  for (const i of net.inputMetadata) {
    if (i.name === 'x') continue;
    const d = i.shape.map(v => typeof v === 'number' ? v : 1), n = d.reduce((a, b) => a * b, 1);
    st[i.name] = i.type === 'int64' ? new ort.Tensor('int64', new BigInt64Array(n), d) : new ort.Tensor('float32', new Float32Array(n), d);
  }
}
function push(x) {
  if (len + x.length > buf.length) { const b = new Float32Array(Math.max(buf.length * 2, len + x.length)); b.set(buf); buf = b; }
  buf.set(x, len); len += x.length;
}
async function step(feat) {
  const r = await net.run({ x: new ort.Tensor('float32', feat, [1, SEE, 80]), ...st });
  net.inputNames.slice(1).forEach((n, i) => { st[n] = r[net.outputNames[i + 1]]; });
  return r.logp.data.slice();
}
// everything the sound so far allows; at the end the last piece is filled up with silence
async function run(last) {
  for (;;) {
    const have = last ? frames(len) : frames(len - 280), a = done * STEP;                // the last frames still lack their right half
    if (last ? done && a + SEE - STEP >= have : a + SEE > have) return;
    const f = fbank(buf.subarray(0, len), a, Math.min(have, a + SEE)), p = f.length === SEE * 80 ? f : new Float32Array(SEE * 80).fill(FLOOR); if (p !== f) p.set(f);
    out.push(await step(p)); done++;
  }
}
const jobs = {
  load, reset, push: async x => { push(x); await run(false); },
  async judge({ x, want }) {              // x: the whole sound, when it was not sent along the way
    if (x) { reset(); push(x); }
    push(new Float32Array(x ? POST : 1600));                                // listening along, the pause after the last word is already in
    await run(true);
    const logp = new Float32Array(out.reduce((s, o) => s + o.length, 0)); let n = 0; for (const o of out) { logp.set(o, n); n += o.length; }
    const v = verdict({ logp, T: n / V, f0: pitch(buf.subarray(0, len)).f0 }, want, match); reset(); return v;
  }
};
self.onmessage = ({ data: [id, job, arg] }) => { queue = queue.then(() => jobs[job](arg)).then(r => self.postMessage([id, r]), e => self.postMessage([id, null, String(e?.message || e)])); };
