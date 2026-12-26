/* ---- boing: the sound of a piece that lands. Drawn, not recorded: a spring that wobbles, deeper for heavy food, softer for small bounces ---- */
const SND = qp.get("sound") || "";                                  // &sound=off in the stream link wins over the coach's choice
const BOING = { kuula: [480, .34], piirakka: [210, .5], pulla: [270, .46], munkki: [300, .48], rinkeli: [340, .5], viineri: [370, .42] };   // pitch in Hz, length in s
const Boing = { out: null, last: 0, on: 0, tried: 0 };
function boingAt(ctx, out, t, kind, v, loud) {                      // v: how hard it lands, 0..1
  const [f0, len] = BOING[kind] || BOING.pulla, d = len * (.55 + .45 * v), f = f0 * (.92 + Math.random() * .16), N = 90, curve = new Float32Array(N);
  for (let i = 0; i < N; i++) { const x = i / (N - 1), s = x * d; curve[i] = f * (.8 + .75 * x) * (1 + .3 * Math.exp(-2.5 * x) * Math.sin(2 * Math.PI * 15 * s)); }
  const o = ctx.createOscillator(), lp = ctx.createBiquadFilter(), g = ctx.createGain(), peak = Math.max(.002, loud * v ** 1.3); o.type = "triangle"; o.frequency.setValueCurveAtTime(curve, t, d); lp.type = "lowpass"; lp.frequency.value = f * 6;
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + .008); g.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(lp).connect(g).connect(out); o.start(t); o.stop(t + d + .01); return o;
}
function boing(kind, v) {
  const how = SND || CV && CV.snd || "on"; if (how === "off" || !STREAM) return; const n = performance.now(); if (n - Boing.last < 110 || Boing.on >= 7) return;   // when many land at once a few are heard
  if (!ac || ac.state !== "running") { if (n - Boing.tried > 2000) { Boing.tried = n; unlockAudio(); } return; }   // the browser may want a tap first: see CHANGELOG
  if (!Boing.out) { Boing.out = ac.createDynamicsCompressor(); Boing.out.connect(ac.destination); }
  Boing.last = n; Boing.on++; boingAt(ac, Boing.out, ac.currentTime + .005, kind, v, how === "soft" ? .14 : .5).onended = () => { Boing.on--; };
}
