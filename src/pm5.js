/* PM5 link: Concept2 PM CSAFE Communication Definition rev 0.31.
   Live data: multiplexed characteristic 0x0080. Workout set-up: CSAFE frames to 0x0021, answers on 0x0022.
   Works for BikeErg, RowErg and SkiErg: the monitor says which machine it is on. No DOM in this file. */
const PM5 = (() => {
  const uuid = x => `ce06${x}-43e5-11e4-916c-0800200c9a66`;
  const KIND = { free: 1, m: 3, s: 5, c: 10, iv: 8 };            // workout type numbers
  const DUR = { s: 0x00, c: 0x40, m: 0x80 }, IVT = { s: 0, m: 1, c: 6 };
  const machine = t => t >= 192 && t <= 207 || t === 226 ? "bike" : t >= 128 && t <= 143 || t === 225 ? "ski" : "row";

  /* ---- frames ---- */
  const be = (v, n) => Array.from({ length: n }, (_, i) => Math.floor(v / 2 ** (8 * (n - 1 - i))) & 255);
  function frame(contents) {
    const sum = contents.reduce((a, b) => a ^ b, 0), out = [0xF1];
    for (const b of [...contents, sum]) b >= 0xF0 && b <= 0xF3 ? out.push(0xF3, b - 0xF0) : out.push(b);
    return Uint8Array.from([...out, 0xF2]);
  }
  function unframe(bytes) {                                       // contents without checksum, or null
    const b = [...bytes]; if (b[0] !== 0xF1 || b[b.length - 1] !== 0xF2) return null;
    const o = []; for (let i = 1; i < b.length - 1; i++) o.push(b[i] === 0xF3 ? 0xF0 + b[++i] : b[i]);
    const sum = o.pop(); return o.reduce((a, x) => a ^ x, 0) === sum ? o : null;
  }
  // A control write is at most 20 bytes, so whole commands are packed into as many short frames as needed.
  function pack(cmds, max = 20) {
    const frames = []; let cur = [];
    const mk = c => { const p = c.flat(); return frame([0x76, p.length, ...p]); };
    for (const c of cmds) { if (cur.length && mk([...cur, c]).length > max) { frames.push(mk(cur)); cur = []; } cur.push(c); }
    if (cur.length) frames.push(mk(cur));
    return frames;
  }
  const raw = (u, v) => Math.round(u === "s" ? v * 100 : v);
  const durCmd = (id, u, v) => [id, 5, DUR[u], ...be(raw(u, v), 4)];
  const LIM = { m: [100, 50000], s: [20, 35999], c: [5, 65535] };
  const SPLITS = { m: [100, 200, 250, 500, 1000, 2000, 5000, 10000, 20000], s: [20, 30, 60, 120, 180, 240, 300, 360, 600, 900, 1200, 1800, 3600, 5400], c: [5, 10, 20, 25, 50, 100, 200, 500, 1000, 2000, 5000, 15000] };
  const splitFor = (u, v) => SPLITS[u].find(s => v / s <= 5) || SPLITS[u][SPLITS[u].length - 1];
  /* p: {k:'free'} | {k:'one',u,v,split?} | {k:'iv',list:[{u,v,r,pace?}]}  (u: m metres, s seconds, c calories) */
  function commands(p) {
    const c = [];
    if (p.k === "free") c.push([1, 1, 1]);
    else if (p.k === "one") c.push([1, 1, KIND[p.u]], durCmd(3, p.u, p.v), durCmd(5, p.u, p.split || Math.min(p.v, splitFor(p.u, p.v))), [0x14, 1, 1]);
    else p.list.forEach((i, n) => {
      c.push([0x18, 1, n]); if (!n) c.push([1, 1, 8]);
      c.push([0x17, 1, IVT[i.u]], durCmd(3, i.u, i.v), [4, 2, ...be(i.r || 0, 2)]);
      if (i.pace) c.push([6, 4, ...be(i.pace * 100, 4)]);
      c.push([0x14, 1, 1]);
    });
    c.push([0x13, 2, 1, 1]);
    return c;
  }
  const TERMINATE = [[0x13, 2, 1, 2]];

  /* ---- live data ---- */
  function parse(v) {                                             // DataView of 0x0080 -> {id, ...}
    const u8 = i => v.getUint8(i), u16 = i => v.getUint16(i, true), u24 = i => u16(i) + u8(i + 2) * 65536, id = u8(0), n = v.byteLength;
    if (id === 0x31 && n >= 20) return { id, t: u24(1) / 100, d: u24(4) / 10, type: u8(7), ivType: u8(8), ws: u8(9), rowing: u8(10), stroke: u8(11), dur: u24(15), durType: u8(18), df: u8(19) };
    if (id === 0x32 && n >= 17) { const h = u8(7); return { id, speed: u16(4) / 1000, rate: u8(6), hr: h && h < 255 ? h : 0, pace500: u16(8) / 100, rest: u24(14) / 100, avgW: n >= 19 ? u16(17) : 0, mt: n >= 20 ? u8(19) : null }; }
    if (id === 0x33 && n >= 19) return { id, iv: u8(4), cal: u16(5) };
    if (id === 0x36 && n >= 10) return { id, watts: u16(4), calh: u16(6), strokes: u16(8) };
    if (id === 0x37 && n >= 19) return { id, st: u24(7) / 10, sd: u24(10), no: u8(18) };
    if (id === 0x39 && n >= 19) return { id, t: u24(5) / 100, d: u24(8) / 10, rate: u8(11), hr: u8(13) && u8(13) < 255 ? u8(13) : 0, df: u8(16), type: u8(18) };
    if (id === 0x3A && n >= 19) return { id, cal: u16(8), watts: u16(10) };
    return { id: 0 };                                             // something else, or cut short
  }
  const RIDING = ws => ws === 1 || ws === 2 || ws >= 4 && ws <= 7, REST = ws => ws === 3 || ws === 8 || ws === 9;

  /* ---- Web Bluetooth transport: open/write/close + onmux/onctl/onclose ---- */
  class Ble {
    constructor() { this.onmux = this.onctl = this.onclose = () => { }; this.dev = null; this.want = false; }
    async pick() {
      this.dev = await navigator.bluetooth.requestDevice({ filters: [{ services: [uuid("0000")] }, { services: [uuid("0010")] }, { namePrefix: "PM5" }], optionalServices: [uuid("0010"), uuid("0020"), uuid("0030")] });
      this.dev.addEventListener("gattserverdisconnected", () => { this.rx = null; this.onclose(); });
      this.name = this.dev.name || "PM5";
    }
    open() { const p = Ble.q.then(() => this.link(), () => this.link()); Ble.q = Promise.race([p.catch(() => { }), new Promise(r => setTimeout(r, 20000))]); return p; }   // one at a time: phones do badly with several links being made at once
    async link() {
      const lim = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error("timeout")), ms))]);
      const g = await lim(this.dev.gatt.connect(), 15000);
      const ctl = await g.getPrimaryService(uuid("0020")), row = await g.getPrimaryService(uuid("0030"));
      const rx = await ctl.getCharacteristic(uuid("0021")), tx = await ctl.getCharacteristic(uuid("0022")), mux = await row.getCharacteristic(uuid("0080"));
      const bind = async (c, k) => { if (this["h" + k]) this["h" + k].c.removeEventListener("characteristicvaluechanged", this["h" + k].f); const f = e => this[k](e.target.value); this["h" + k] = { c, f }; c.addEventListener("characteristicvaluechanged", f); await c.startNotifications(); };
      await bind(tx, "onctl"); await bind(mux, "onmux");
      try { await (await row.getCharacteristic(uuid("0034"))).writeValue(Uint8Array.of(2)); } catch (e) { }   // status 4 times a second
      this.rx = rx;
    }
    async write(b) { if (!this.rx) throw new Error("not connected"); if (this.rx.properties.write && this.rx.writeValueWithResponse) await this.rx.writeValueWithResponse(b); else await this.rx.writeValue(b); }
    close() { try { this.dev && this.dev.gatt.disconnect(); } catch (e) { } }
  }

  Ble.q = Promise.resolve();

  /* ---- one erg: keeps workout totals over intervals, programs workouts, tells when the piece ends ----
     onchange(), onend({official, done, t, d, cal, watts, rate, hr, iv}): called at the end and again with the monitor's own summary */
  class Erg {
    constructor(tr) {
      this.tr = tr; this.on = false; this.lost = false; this.m = null; this.q = Promise.resolve(); this.busy = false;
      this.onchange = this.onend = () => { }; this.log = () => { }; this.oncal = this.onraw = this.onc0 = () => { }; this.c0 = this.odd = null; this.maxRate = 2; this.wake = []; this.reset(); this.ws = 0; this.type = -1; this.dur = 0; this.df = 0;
      tr.onmux = v => { try { this.data(parse(v)); } catch (e) { this.log("data " + e); } };
      tr.onctl = v => this.ctl(v); tr.onclose = () => this.closed();
    }
    reset() { this.b = { t: 0, d: 0, c: 0 }; this.l = { t: 0, d: 0, c: 0 }; this.ivs = []; this.sum = {}; this.speed = 0; this.pace500 = 0; this.rate = 0; this.hr = 0; this.watts = 0; this.calh = 0; this.avgW = 0; this.wAt = 0; this.rest = 0; this.iv = 0; this.ended = false; this.hrs = [0, 0]; this.laps = 0; this.stale = 0; this.sp = { d: 0, c: 0 }; }
    get t() { return this.b.t + this.l.t; } get d() { return this.b.d + this.l.d; } get cal() { return this.b.c + this.l.c; }
    get riding() { return RIDING(this.ws) && this.t > 0; } get resting() { return REST(this.ws); }
    async connect() { this.log("ble connecting"); await this.tr.open(); this.on = true; this.lost = false; this.log("ble connected"); this.onchange(); }
    async closed() {
      if (!this.on || this.quit) return; this.on = false; this.lost = true; this.log("ble lost"); this.onchange();
      for (let i = 0; (i < 40 || this.keep && this.keep()) && !this.quit; i++) { try { await this.connect(); return; } catch (e) { this.log("reconnect " + (e.message || e)); await new Promise(r => setTimeout(r, Math.min(1000 + i * 500, 5000))); } }
      this.lost = false; this.onchange();
    }
    drop() { this.quit = true; this.on = this.lost = false; this.tr.close(); this.onchange(); }
    data(o) {
      const ivl = [6, 7, 8, 9, 12, 13].includes(this.type);
      const add = (k, v, slack) => { if (ivl && v < this.l[k] - slack) { this.b[k] += this.l[k]; if (k === "t") this.laps++; } this.l[k] = v; };   // the monitor restarts its counters in every interval
      if (o.id === 0x31) {
        this.raw = o.t; this.ws = o.ws; this.type = o.type; this.dur = o.dur; if (o.df) this.df = o.df;
        if (o.ws === 0) { this.stale = 0; if (this.t > 0 || this.ended) this.reset(); }
        else if (RIDING(o.ws)) { if (this.t === 0 && o.t > 1 && o.t === this.old && this.stale++ < 8) return; if (!this.ended) { add("t", o.t, .5); add("d", o.d, 2); } }   // right after set-up the monitor can still show the previous piece
        else if (REST(o.ws) && !this.ended && o.t >= this.l.t) { const g = this.goal, gap = o.t - this.l.t > 1; this.l.t = o.t; if (g && g.u === "m") this.l.d = Math.min(g.v, Math.max(this.l.d, o.d)); else if (gap) this.l.d = Math.max(this.l.d, o.d); }   // rest metres are not work metres
        else if ((o.ws === 10 || o.ws === 12) && !this.ended && o.t >= this.l.t && o.t - this.l.t < 5) { this.l.t = o.t; this.l.d = Math.max(this.l.d, o.d); }
        if (this.rounds && !this.ended && !this.busy && this.type === 8 && this.t > 0) {   // some monitors keep adding intervals after the last one
          const n = Math.max(this.ivs.length, this.laps + (REST(o.ws) ? 1 : 0));
          if (n >= this.rounds && o.ws < 10) { this.end(true); setTimeout(() => { if (this.on && this.ended && this.ws > 0 && this.ws < 10) this.terminate().catch(() => { }); }, 3000); }
        }
        if (!this.ended && !this.busy && (o.ws === 10 || o.ws === 12) && this.t > 0) this.end(true);
        else if (!this.ended && !this.busy && o.ws === 11 && this.t > 0) this.end(false);
        this.wake = this.wake.filter(f => !f());
      } else if (o.id === 0x32) { this.speed = o.speed; this.pace500 = o.pace500; this.rate = o.rate; this.hr = o.hr; if (o.hr && this.riding) { this.hrs[0] += o.hr; this.hrs[1]++; } this.rest = o.rest; if (o.avgW) this.avgW = o.avgW; if (o.mt != null) this.m = machine(o.mt); }
      else if (o.id === 0x33) { this.count(o.cal); this.iv = o.iv; if (this.ws) add("c", o.cal, 0); this.onraw(o.cal); }
      else if (o.id === 0x36) { this.watts = o.watts; this.calh = o.calh || Math.round(o.watts * 3.4416 + 300); this.wAt = Date.now(); }
      if (o.id === 0x37 && o.st > 0 && this.type !== 8 && !this.ended) this.sp = { d: this.d, c: this.cal };   // a split ended: the monitor's split numbers start again
      if (o.id === 0x37 && this.type === 8 && o.st > 0) { const i = this.ivs.findIndex(x => x.no === o.no); const x = { no: o.no, t: o.st, d: o.sd }; if (i >= 0) this.ivs[i] = x; else this.ivs.push(x); }
      if (o.id === 0x39) this.sum.a = o; else if (o.id === 0x3A) this.sum.b = o;
      this.onchange();
    }
    count(c) {                                                    // calories added since the last message, across pieces, intervals and Bluetooth drops
      const n = Date.now(), z = this.c0, set = () => { this.c0 = { c, at: n }; this.odd = null; this.onc0(this.c0); }; if (!z || c === z.c) return set(); const add = c < z.c ? c : c - z.c;
      if (add <= 3 + (n - z.at + 2000) / 1000 * this.maxRate) { set(); if (add) this.oncal(add); }
      else if (this.odd != null && c >= this.odd && c - this.odd < 5) set(); else this.odd = c;   // more than anyone can do: a wild number if it comes once, an old counter if it stays
    }
    end(done) {                                                   // wait a moment for the monitor's own summary, it is the official result
      this.ended = true; const type = this.type, t = this.t, d = this.d, c = this.cal, hr = this.hrs, avgW = this.avgW, at = Date.now(), sum = this.sum;
      const fin = official => {
        const { a, b } = sum, r = { official, done, at, t, d, cal: c, watts: avgW, rate: this.rate, hr: hr[1] ? Math.round(hr[0] / hr[1]) : 0, iv: this.ivs.slice() };
        if (a && type !== 8 && a.t > 0) { r.t = a.t; r.d = a.d; }
        if (type === 8 && done && r.iv.length === this.rounds) { r.t = r.iv.reduce((s, x) => s + x.t, 0); r.d = r.iv.reduce((s, x) => s + x.d, 0); }   // the monitor's own interval results
        if (a) { r.rate = a.rate || r.rate; r.hr = a.hr || r.hr; } if (b) { r.cal = b.cal || r.cal; r.watts = b.watts || r.watts; }
        this.onend(r);
      };
      fin(false); let n = 0; const iv = setInterval(() => { if (sum.a && sum.b || ++n > 50) { clearInterval(iv); fin(true); } }, 100);   // the summary comes 1.5-2 s after the end
    }
    ctl(v) { const b = new Uint8Array(v.buffer, v.byteOffset, v.byteLength); if (b[0] === 0xF1) this.buf = []; if (!this.buf) return; this.buf.push(...b); if (b[b.length - 1] === 0xF2) { const c = unframe(this.buf); this.buf = null; if (c && this.ans) this.ans(c); } }
    async xfer(f) {                                               // one frame, wait for the answer; returns the status or null
      const got = new Promise(r => { this.ans = r; setTimeout(() => r(null), 1500); });
      await this.tr.write(f); const c = await got; this.ans = null;
      if (c && (c[0] & 0x30) === 0x10) throw new Error("rejected"); if (c && (c[0] & 0x30) === 0x20) throw new Error("bad frame");
      return c;
    }
    until(ok, ms) { return new Promise(res => { let done = false; const f = () => { if (done) return true; if (ok()) { done = true; res(true); return true; } return false; }; if (f()) return; this.wake.push(f); setTimeout(() => { if (!done) { done = true; res(false); } }, ms); }); }
    job(f) { const p = this.q.then(f, f); this.q = p.catch(() => { }); return p; }
    terminate() { return this.job(async () => { for (const f of pack(TERMINATE)) await this.xfer(f); }); }
    program(p) {
      return this.job(async () => {
        this.busy = true; this.old = this.raw; this.rounds = p.k === "iv" ? p.list.length : 0; this.goal = p.k === "iv" ? p.list[0] : null;
        try {
          if (this.ws !== 0) { for (const f of pack(TERMINATE)) await this.xfer(f); await this.until(() => this.ws === 0, 4000); }
          for (const f of pack(commands(p))) await this.xfer(f);
          const type = p.k === "free" ? 1 : p.k === "iv" ? 8 : KIND[p.u], dur = p.k === "one" ? raw(p.u, p.v) : null;
          const isType = () => this.type === type || p.k === "free" && this.type === 0;
          if (!await this.until(() => isType() && (dur == null || this.dur === dur), 3000)) { if (!isType()) throw new Error("the monitor did not take the workout"); this.log(`programmed, but duration reads ${this.dur}, expected ${dur}`); }
          this.reset(); this.log("programmed " + JSON.stringify(p).slice(0, 120));
        } finally { this.busy = false; }
      });
    }
  }
  return { Ble, Erg, frame, unframe, pack, commands, parse, machine, splitFor, LIM, RIDING, REST, KIND, TERMINATE };
})();
if (typeof module !== "undefined") module.exports = PM5;
