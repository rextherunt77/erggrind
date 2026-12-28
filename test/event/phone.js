/* Runs in every pretend phone before the app: the app's own code stays as it is, only the radio and the network under it are the test's.
   window.__cfg = { phone, erg, skew } comes from run.js; skew is how wrong the phone's clock is, in ms. */
if (location.protocol === "http:") (() => {
  const C = window.__cfg, real = Date, inst = Math.random().toString(36).slice(2, 10); if (window.__phone) return;
  window.Date = class extends real { constructor(...a) { if (a.length) super(...a); else super(real.now() + C.skew); } static now() { return real.now() + C.skew; } };
  window.__phone = { inst, errors: [] };
  addEventListener("error", e => __phone.errors.push(String(e.message))); addEventListener("unhandledrejection", e => __phone.errors.push("promise: " + (e.reason && e.reason.message || e.reason)));

  const bcs = new Map(), chars = {}; let dev = null, out = [], busy = false;
  const post = (path, body) => fetch(path, { method: "POST", body: JSON.stringify({ phone: C.phone, inst, ...body }) });
  async function flush() { if (busy) return; busy = true; while (out.length) { const list = out; out = []; try { await post("/up", { list }); } catch (e) { } } busy = false; }   // one at a time, so the order holds
  const up = m => { out.push(m); flush(); };
  const es = new EventSource(`/down?phone=${C.phone}&inst=${inst}`), ready = new Promise(r => es.onopen = r);
  es.onmessage = ({ data }) => {
    const m = JSON.parse(data);
    if (m.k === "net") { const b = bcs.get(m.bc); if (b && b.onmessage) b.onmessage({ data: m.m }); }
    else if (m.k === "ble") { const c = chars[m.c]; if (c) { c.value = new DataView(Uint8Array.from(m.b).buffer); c.dispatchEvent(new Event("characteristicvaluechanged")); } }
    else if (m.k === "lost" && dev) dev.dispatchEvent(new Event("gattserverdisconnected"));
  };

  window.BroadcastChannel = class {                               // ?net=local talks through this; the hub in world.js passes it on, with faults
    constructor(ch) { this.ch = ch; this.id = Math.random().toString(36).slice(2, 10); bcs.set(this.id, this); ready.then(() => up({ k: "open", ch, bc: this.id })); }
    postMessage(m) { if (m.k === "bye" && __phone.dying) return; m = JSON.parse(JSON.stringify(m)); ready.then(() => up({ k: "msg", ch: this.ch, bc: this.id, m })); }
    close() { ready.then(() => { up({ k: "close", ch: this.ch, bc: this.id }); }); bcs.delete(this.id); }
  };
  addEventListener("pagehide", () => { __phone.dying = true; }, true);   // a page that dies says no goodbye; the others notice it later

  class Char extends EventTarget {
    constructor(id) { super(); this.id = id; this.properties = { write: true }; }
    async startNotifications() { return this; }
    async writeValue(v) { const r = await post("/ble", { op: "write", c: this.id, b: [...new Uint8Array(v.buffer || v)] }); if (!r.ok) throw new Error("GATT write failed"); }
    writeValueWithResponse(v) { return this.writeValue(v); }
  }
  const short = u => u.slice(4, 8), svc = { getCharacteristic: async u => chars[short(u)] || (chars[short(u)] = new Char(short(u))) };
  Object.defineProperty(navigator, "bluetooth", { configurable: true, value: { async requestDevice() {
    if (!C.erg) throw new DOMException("nothing chosen", "NotFoundError");
    if (!dev) { dev = new EventTarget(); dev.name = "PM5 " + C.erg; dev.id = C.erg; dev.gatt = { connect: async () => { const r = await post("/ble", { op: "connect" }); if (!r.ok) throw new Error("out of range"); return { getPrimaryService: async () => svc }; }, disconnect: () => { post("/ble", { op: "disconnect" }); } }; }
    return dev;
  } } });
})();
