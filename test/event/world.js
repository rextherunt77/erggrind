/* The world around the phones: the monitors, which go on by themselves whatever the phones do, and the network between the phones. No app code but the pretend PM5. */
const http = require("node:http"), fs = require("node:fs"), path = require("node:path");
const PM5 = global.PM5 = require("../../src/pm5.js"), SimErg = require("../../src/sim.js"), ROOT = path.join(__dirname, "../..");
const sleep = ms => new Promise(r => setTimeout(r, ms));
const rng = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

/* A monitor on the gym floor. `total` is the truth: every calorie it has shown, over all pieces. */
class Monitor extends SimErg {
  constructor(id, kind, watts) {
    super(kind, watts); this.id = id; this.made = 0; this.feet = false; this.range = true; this.links = new Map(); this.mess = null; this.last = Date.now(); this.push = 0;
    this.live = true; this.iv = setInterval(() => this.tick(), 50); this.onmux = v => this.tell("0080", v); this.onctl = v => this.tell("0022", v); this.ready = true;
  }
  get total() { return this.made + Math.floor(this.cSum + 1e-6); }
  idle() { if (this.ready) this.made += Math.floor(this.cSum + 1e-6); super.idle(); this.run = !!this.feet; }
  pedal(on) { this.feet = on; this.push = on ? 1 : 0; if (on && this.ws === 0) this.run = true; }
  menu() { this.cmd(0x13, [1, 2]); }                              // the rider ends the piece on the monitor
  status() { super.status(); this.sent = Math.floor(this.cSum + 1e-6); }
  power() { this.cSum = this.sent || 0; this.idle(); this.p = { type: 1, list: [] }; }        // batteries out and in: the counter starts from zero, and what it had not sent yet nobody saw
  tell(c, v) { let list = [[...new Uint8Array(v.buffer, v.byteOffset, v.byteLength)]]; if (this.mess && c === "0080") list = this.mess(list[0]); for (const send of this.links.values()) for (const b of list) send({ k: "ble", c, b }); }
  setRange(on) { this.range = on; if (!on) { for (const send of this.links.values()) send({ k: "lost" }); this.links.clear(); } }
  stop() { clearInterval(this.iv); }
}

/* The network. Every pair of phones on the same channel has a link. A break shorter than 5 s only delays the messages, as WebRTC does; after that both
   ends see the other one leave, what was on its way is gone, and they find each other again when the break is over. */
class Hub {
  constructor(rnd) { this.rnd = rnd; this.ends = new Map(); this.links = new Map(); this.cuts = []; this.weather = {}; this.count = { sent: 0, lost: 0, twice: 0, late: 0, cut: 0 }; setInterval(() => this.watch(), 200).unref(); }
  link(a, b) { const k = a.bc + ">" + b.bc; let l = this.links.get(k); if (!l) this.links.set(k, l = { a, b, due: 0, held: [], since: 0, dead: false }); return l; }
  blocked(p, q) { return this.cuts.some(f => f(p, q) || f(q, p)); }
  cut(f) { this.cuts.push(f); return () => { this.cuts = this.cuts.filter(x => x !== f); this.watch(); }; }
  open(phone, inst, ch, bc, send) { const e = { phone, inst, ch, bc, send, me: "" }; this.ends.set(bc, e); }
  close(bc) { const e = this.ends.get(bc); if (!e) return; this.ends.delete(bc); setTimeout(() => { for (const [k, l] of this.links) if (l.a === e || l.b === e) this.links.delete(k); }, 8000).unref(); }
  gone(inst) { for (const e of [...this.ends.values()]) if (e.inst === inst) { this.close(e.bc); setTimeout(() => { for (const o of this.ends.values()) if (o.ch === e.ch && e.me) o.send({ k: "net", bc: o.bc, m: { k: "bye", from: e.me } }); }, 5000); } }   // a page that died: the others notice after a while
  watch() {
    const now = Date.now();
    for (const l of this.links.values()) {
      if (!this.ends.has(l.a.bc) || !this.ends.has(l.b.bc)) continue; const b = this.blocked(l.a.phone, l.b.phone);
      if (b && !l.since) l.since = now; else if (b && !l.dead && now - l.since > 5000) { l.dead = true; l.held = []; if (l.a.me) l.b.send({ k: "net", bc: l.b.bc, m: { k: "bye", from: l.a.me } }); }
      else if (!b && l.since) { l.since = 0; if (l.dead) { l.dead = false; if (l.a.me) l.b.send({ k: "net", bc: l.b.bc, m: { k: "hi", from: l.a.me } }); } else { const h = l.held; l.held = []; h.forEach(m => this.pass(l, m)); } }
    }
  }
  msg(bc, m) {
    const a = this.ends.get(bc); if (!a) return; if (m.from) a.me = m.from;
    for (const b of this.ends.values()) {
      if (b === a || b.ch !== a.ch || m.to && b.me !== m.to) continue; const l = this.link(a, b);
      if (this.blocked(a.phone, b.phone)) { if (!l.since) l.since = Date.now(); if (!l.dead) l.held.push(m); this.count.cut++; } else this.pass(l, m);
    }
  }
  pass(l, m) {
    const w = this.weather, r = this.rnd, ctl = m.k !== "a", go = (d, free) => { const at = Date.now() + d; if (!free) l.due = Math.max(l.due, at); setTimeout(() => l.b.send({ k: "net", bc: l.b.bc, m }), (free ? at : l.due) - Date.now()); };
    this.count.sent++; if (!ctl && r() < (w.loss || 0)) { this.count.lost++; return; }
    let d = 15 + r() * 60, free = !ctl && w.mix; if (!ctl && r() < (w.late || 0)) { d += 500 + r() * 3500; this.count.late++; } go(d, free);
    if (!ctl && r() < (w.twice || 0)) { this.count.twice++; go(d + r() * 1500, free); }
  }
}

function serve(hub, monitors, owner) {                             // owner: phone id -> monitor id
  const insts = new Map(), body = q => new Promise(r => { let s = ""; q.on("data", d => s += d); q.on("end", () => r(JSON.parse(s))); }), type = { ".html": "text/html; charset=utf-8", ".json": "application/json", ".png": "image/png", ".webmanifest": "application/json" };
  const srv = http.createServer(async (q, a) => {
    const u = new URL(q.url, "http://x");
    if (u.pathname === "/down") {
      const inst = u.searchParams.get("inst"), send = m => a.write("data: " + JSON.stringify(m) + "\n\n"); a.writeHead(200, { "content-type": "text/event-stream", "cache-control": "no-store" }); a.write(":\n\n"); insts.set(inst, send);
      q.on("close", () => { insts.delete(inst); for (const m of monitors.values()) m.links.delete(inst); hub.gone(inst); }); return;
    }
    if (u.pathname === "/up") { const b = await body(q), send = insts.get(b.inst); if (send) for (const m of b.list) m.k === "open" ? hub.open(b.phone, b.inst, m.ch, m.bc, send) : m.k === "close" ? hub.close(m.bc) : hub.msg(m.bc, m.m); a.end(); return; }
    if (u.pathname === "/ble") {
      const b = await body(q), m = monitors.get(owner[b.phone]), send = insts.get(b.inst), no = () => { a.writeHead(500); a.end(); };
      if (!m || !send) return no(); if (b.op === "disconnect") { m.links.delete(b.inst); return a.end(); } await sleep(b.op === "connect" ? 400 : 20); if (!m.range) return no();
      if (b.op === "connect") m.links.set(b.inst, send); else { if (!m.links.has(b.inst)) return no(); if (b.c === "0021") await m.write(b.b); } return a.end();
    }
    const f = path.join(ROOT, u.pathname === "/" ? "index.html" : path.normalize(u.pathname)); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { a.writeHead(404); return a.end(); }
    a.writeHead(200, { "content-type": type[path.extname(f)] || "text/plain", "cache-control": "no-store" }); fs.createReadStream(f).pipe(a);
  });
  return new Promise(r => srv.listen(0, "127.0.0.1", () => r({ url: `http://127.0.0.1:${srv.address().port}`, close: () => { srv.closeAllConnections(); srv.close(); } })));
}
module.exports = { Monitor, Hub, serve, sleep, rng, PM5 };
