/* A pretend PM5 for trying the app without a machine and for tests. It speaks the same bytes as the real one:
   takes the CSAFE frames, and sends 0x0080 notifications. */
class SimErg {
  constructor(kind = "bike", watts = 180, speedup = 1) {
    this.kind = kind; this.w0 = watts; this.prof = typeof window === "object" && window.SIM_PROFILE || null; this.x = speedup; this.name = "Demo " + kind; this.onmux = this.onctl = this.onclose = () => { };
    this.p = { type: 1, list: [] }; this.cur = {}; this.tog = 0; this.push = 1; this.idle();
  }
  async pick() { } 
  async open() { this.live = true; clearInterval(this.iv); this.last = Date.now(); this.iv = setInterval(() => this.tick(), 50); }
  close() { this.live = false; clearInterval(this.iv); clearTimeout(this.goT); }
  cut() { this.close(); this.onclose(); }                       // test: Bluetooth drops, the machine keeps going
  idle() { this.ws = 0; this.t = this.d = this.c = this.tot = 0; this.i = 0; this.rest = 0; this.run = false; this.v = 0; this.cSum = 0; this.wSum = 0; this.wN = 0; this.T = this.D = 0; }
  go(delay = 0) { clearTimeout(this.goT); this.goT = setTimeout(() => { if (this.ws === 0) this.run = true; }, delay); }
  async write(f) {
    if (!this.live) throw new Error("not connected"); if (f.length > 20) throw new Error("write over 20 bytes");
    const c = PM5.unframe(f); let bad = !c;
    if (c && c[0] === 0x76) for (let i = 2; i < c.length;) { const id = c[i], n = c[i + 1], a = c.slice(i + 2, i + 2 + n); i += 2 + n; if (this.cmd(id, a) === false) bad = true; }
    this.tog ^= 0x80; const r = PM5.frame([this.tog | (bad ? 0x10 : 0) | 1]); setTimeout(() => this.onctl(new DataView(r.buffer)), 5);
  }
  cmd(id, a) {
    const n = a.reduce((s, b) => s * 256 + b, 0), dur = () => ({ u: { 0: "s", 64: "c", 128: "m" }[a[0]], v: a.slice(1).reduce((s, b) => s * 256 + b, 0) / (a[0] ? 1 : 100) });
    if (id === 0x18) { if (n === 0) this.np = { list: [] }; this.ci = n; this.np.list[n] = {}; }
    else if (id === 1) { if (n !== 8) { this.np = { list: [{}] }; this.ci = 0; } this.np.type = n; }
    else if (id === 3) Object.assign(this.np.list[this.ci], dur());
    else if (id === 5) { const s = dur(), g = this.np.list[0]; if (s.v > g.v || g.v / s.v > 50) return false; }
    else if (id === 4) this.np.list[this.ci].r = n;
    else if (id === 0x14) { const g = this.np.list[this.ci], L = PM5.LIM[g.u]; if (g.v < L[0]) return false; }
    else if (id === 0x13 && a[1] === 1) { if (this.ws !== 0) return false; this.old = [this.t, this.d]; this.p = this.np; this.idle(); this.linger = 3; }
    else if (id === 0x13 && a[1] === 2) { if (this.ws !== 0) { const mid = this.ws < 10; this.run = false; this.ws = 11; this.status(); if (mid && this.T + this.t > 0) this.summary(); setTimeout(() => this.idle(), 150); } }
  }
  tick() {
    const now = Date.now(), dt = (now - this.last) / 1000 * this.x; this.last = now; this.acc = (this.acc || 0) + (dt / this.x);
    const g = this.p.list[this.i] || {}, iv = this.p.type === 8;
    if (this.ws === 0 && this.run) this.t = this.d = 0, this.linger = 0, this.ws = iv ? (g.u === "s" ? 4 : 5) : 1;
    if (PM5.RIDING(this.ws)) {
      const W = this.w0 * (1 + .12 * Math.sin((this.T + this.t) / 9) + .05 * Math.sin((this.T + this.t) * 1.7)); this.w = W * this.push;
      let h = dt; const target = !this.push ? 0 : Math.cbrt(W / 2.8) * (this.kind === "bike" ? 2 : 1); this.v += (target - this.v) * Math.min(1, dt / 1.5);
      const P = this.prof; if (P) { const at = (this.T + this.t) % P[P.length - 1][0]; let q = P[0]; for (const r of P) { if (r[0] > at) break; q = r; } this.v = q[1] || .1; this.w = q[2]; this.pr = q[3]; this.ph = q[4]; }   // a recorded workout: [seconds, m/s, watts, rate, heart rate]
      const cps = !this.push ? 0 : (W * 4 * .8604 + 300) / 3600;
      if (g.u === "m" && this.d + this.v * h >= g.v) h = (g.v - this.d) / this.v; if (g.u === "s" && this.t + h >= g.v) h = g.v - this.t; if (g.u === "c" && this.c + cps * h >= g.v) h = (g.v - this.c) / cps;
      this.t += h; this.d += this.v * h; this.c += cps * h; this.cSum += cps * h; this.wSum += this.w * h;
      if (g.u && (g.u === "m" ? this.d : g.u === "s" ? this.t : this.c) >= g.v - 1e-6) {
        if (iv) this.emit(0x37, [...this.le(this.t * 100, 3), ...this.le(this.d * 10, 3), ...this.le(this.t * 10, 3), ...this.le(this.d, 3), ...this.le(g.r || 0, 2), 0, 0, g.u === "s" ? 0 : 1, this.i + 1]);
        this.T += this.t; this.D += this.d; this.t0 = this.t; this.d0 = this.d;
        if (iv && this.i < this.p.list.length - 1) { this.i++; this.rest = g.r || 0; this.ws = 3; if (!this.rest) this.next(); }
        else { if (iv) { this.t = this.t0; } this.T -= this.t; this.D -= this.d; this.ws = 10; this.status(); setTimeout(() => { if (this.ws !== 10) return; this.summary(); this.ws = 12; }, 1700); }
      }
    } else if (this.ws === 3) { this.rest -= dt; this.v *= .9; this.d += this.v * dt; if (this.rest <= 0) this.next(); }
    if (this.acc >= .2) { this.acc = 0; this.status(); }
  }
  next() { this.t = this.d = this.c = 0; this.ws = this.p.list[this.i].u === "s" ? 4 : 5; }
  le(v, n) { v = Math.floor(v + 1e-6); return Array.from({ length: n }, (_, i) => Math.floor(v / 256 ** i) & 255); }
  emit(id, a) { if (!this.live) return; const b = Uint8Array.from([id, ...a]); this.onmux(new DataView(b.buffer)); }
  status() {
    if (this.linger > 0 && this.old && this.ws === 0) { this.linger--; [this.t, this.d] = this.old; } else if (this.ws === 0) this.t = this.d = 0;
    const g = this.p.list[this.i] || {}, le = this.le, mt = { bike: 192, ski: 128, row: 0 }[this.kind], on = PM5.RIDING(this.ws), rate = on ? this.pr || { bike: 82, ski: 38, row: 27 }[this.kind] : 0;
    this.emit(0x31, [...le(this.t * 100, 3), ...le(this.d * 10, 3), this.p.type, 0, this.ws, on ? 1 : 0, on ? 2 : 0, ...le(this.D, 3), ...le(g.u ? (g.u === "s" ? g.v * 100 : g.v) : 0, 3), g.u === "s" || !g.u ? 0 : g.u === "c" ? 64 : 128, 112]);
    this.emit(0x32, [...le(this.t * 100, 3), ...le(on ? this.v * 1000 : 0, 2), rate, this.prof ? this.ph || 0 : 140 + Math.round(Math.min(30, (this.T + this.t) / 10)), ...le(on && this.v > .5 ? 50000 / this.v : 0, 2), 0, 0, 0, 0, ...le(Math.max(0, this.rest) * 100, 3), ...le(this.wSum / Math.max(1, this.T + this.t), 2), mt]);
    this.emit(0x33, [...le(this.t * 100, 3), this.i, ...le(this.cSum, 2), ...Array(12).fill(0)]);
    if (on) this.emit(0x36, [...le(this.t * 100, 3), ...le(this.w, 2), ...le(this.w * 3.4416 + 300, 2), ...le(this.t / 2, 2), ...Array(8).fill(0)]);
  }
  summary() {
    const le = this.le, T = this.T + this.t, D = this.D + this.d;
    this.emit(0x39, [0, 0, 0, 0, ...le(T * 100, 3), ...le(D * 10, 3), this.pr || { bike: 82, ski: 38, row: 27 }[this.kind], 150, this.prof ? this.ph || 0 : 148, 120, 160, 112, 0, this.p.type]);
    this.emit(0x3A, [0, 0, 0, 0, 0, 0, 1, ...le(this.cSum, 2), ...le(this.wSum / Math.max(1, T), 2), ...Array(7).fill(0)]);
  }
}
if (typeof module !== "undefined") module.exports = SimErg;
