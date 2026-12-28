// node --test : checks the frames against the worked examples in Concept2's document, then runs whole workouts on the pretend PM5
const test = require("node:test"), assert = require("node:assert"), PM5 = global.PM5 = require("../src/pm5.js"), Sim = require("../src/sim.js");
const hex = s => s.trim().split(/\s+/).map(x => parseInt(x, 16)), one = p => [...PM5.pack(PM5.commands(p), 120)[0]];
test("Concept2 example frames", () => {
  assert.deepEqual(one({ k: "free" }), hex("F1 76 07 01 01 01 13 02 01 01 61 F2"));
  assert.deepEqual(one({ k: "one", u: "m", v: 2000, split: 400 }), hex("F1 76 18 01 01 03 03 05 80 00 00 07 D0 05 05 80 00 00 01 90 14 01 01 13 02 01 01 28 F2"));
  assert.deepEqual(one({ k: "one", u: "s", v: 1200, split: 240 }), hex("F1 76 18 01 01 05 03 05 00 00 01 D4 C0 05 05 00 00 00 5D C0 14 01 01 13 02 01 01 E0 F2"));
  assert.deepEqual(one({ k: "one", u: "c", v: 100, split: 20 }), hex("F1 76 18 01 01 0A 03 05 40 00 00 00 64 05 05 40 00 00 00 14 14 01 01 13 02 01 01 17 F2"));
  assert.deepEqual([...PM5.pack(PM5.TERMINATE)[0]], hex("F1 76 04 13 02 01 02 60 F2"));   // the document prints checksum 62; the XOR of these bytes is 60
  const body = f => f.slice(0, -2);   // bytes as printed; the printed checksum C6 is not the XOR of the printed bytes (09)
  assert.deepEqual(body(one({ k: "iv", list: [{ u: "m", v: 500, r: 60, pace: 100 }, { u: "s", v: 180, r: 0, pace: 100 }, { u: "m", v: 1000, r: 0, pace: 100 }, { u: "s", v: 300, r: 120, pace: 100 }] })),
    body(hex("F1 76 6F 18 01 00 01 01 08 17 01 01 03 05 80 00 00 01 F4 04 02 00 3C 06 04 00 00 27 10 14 01 01 18 01 01 17 01 00 03 05 00 00 00 46 50 04 02 00 00 06 04 00 00 27 10 14 01 01 18 01 02 17 01 01 03 05 80 00 00 03 E8 04 02 00 00 06 04 00 00 27 10 14 01 01 18 01 03 17 01 00 03 05 00 00 00 75 30 04 02 00 78 06 04 00 00 27 10 14 01 01 13 02 01 01 C6 F2")));
});
test("every frame fits one Bluetooth write and survives byte stuffing", () => {
  for (let v = 100; v < 9000; v += 7) for (const u of ["m", "s", "c"]) for (const f of PM5.pack(PM5.commands({ k: "one", u, v }))) { assert.ok(f.length <= 20); assert.ok(PM5.unframe(f)); }
});
test("splits stay inside the monitor's limits", () => { for (const u of ["m", "s", "c"]) for (let v = PM5.LIM[u][0]; v <= PM5.LIM[u][1]; v += 13) { const s = Math.min(v, PM5.splitFor(u, v)); assert.ok(v / s <= 50, u + v); } });
test("machine types", () => assert.deepEqual([0, 5, 128, 192, 194, 224, 225, 226].map(PM5.machine), ["row", "row", "ski", "bike", "bike", "row", "ski", "bike"]));
const ride = async (kind, p, stopAfter) => {
  const s = new Sim(kind, 200, 60), e = new PM5.Erg(s); await e.connect(); await e.program(p);
  const end = new Promise(r => e.onend = x => x.official && r(x)); s.go(); if (stopAfter) { await new Promise(r => setTimeout(r, stopAfter)); await e.terminate(); }
  const r = await end; r.m = e.m; e.drop(); return r;
};
test("2000 m on the RowErg", async () => { const r = await ride("row", { k: "one", u: "m", v: 2000 }); assert.equal(r.m, "row"); assert.ok(r.done && Math.abs(r.d - 2000) < 1 && r.t > 400 && r.t < 560, JSON.stringify(r)); });
test("5:00 on the BikeErg", async () => { const r = await ride("bike", { k: "one", u: "s", v: 300 }); assert.equal(r.m, "bike"); assert.ok(r.done && Math.abs(r.t - 300) < .1 && r.d > 2000, JSON.stringify(r)); });
test("50 cal on the SkiErg", async () => { const r = await ride("ski", { k: "one", u: "c", v: 50 }); assert.ok(r.done && r.cal === 50, JSON.stringify(r)); });
test("4 x 500 m with rest adds up", async () => { const r = await ride("row", { k: "iv", list: [60, 60, 60, 0].map(r => ({ u: "m", v: 500, r })) }); assert.ok(r.done && Math.abs(r.d - 2000) < 3 && r.iv.length === 4 && r.t < 560, JSON.stringify(r)); });
test("20 intervals", async () => { const r = await ride("bike", { k: "iv", list: Array.from({ length: 20 }, (_, i) => ({ u: "s", v: 20, r: i < 19 ? 10 : 0 })) }); assert.ok(r.done && Math.abs(r.t - 400) < 3 && r.iv.length === 20, JSON.stringify(r)); });
test("stopped early is not a finish", async () => { const r = await ride("row", { k: "one", u: "m", v: 5000 }, 800); assert.equal(r.done, false); assert.ok(r.d > 10 && r.d < 5000); });
test("a new workout replaces one in progress", async () => {
  const s = new Sim("bike", 200, 20), e = new PM5.Erg(s); let ends = 0; e.onend = () => ends++; await e.connect(); await e.program({ k: "one", u: "m", v: 9000 }); s.go(); await new Promise(r => setTimeout(r, 600)); assert.ok(e.riding);
  await e.program({ k: "one", u: "m", v: 1000 }); assert.equal(e.dur, 1000); assert.equal(e.ws, 0); assert.equal(e.t, 0); assert.equal(ends, 0); e.drop();
});
test("Bluetooth drop: reconnects and keeps the totals", async () => {
  const s = new Sim("row", 200, 10), e = new PM5.Erg(s); await e.connect(); await e.program({ k: "one", u: "m", v: 2000 }); s.go(); await new Promise(r => setTimeout(r, 500)); const d = e.d; s.cut(); assert.ok(e.lost || e.on); await new Promise(r => setTimeout(r, 600)); assert.ok(e.on && e.d > d); e.drop();
});

/* ---- real recordings ---- */
const fs = require("fs"), path = require("path"), T0 = { open() { }, close() { }, write() { } };
test("REAL capture: 3 x 250 m / 0:30 rest from a RowErg's PM5 (raw Bluetooth bytes)", () => {
  const e = new PM5.Erg({ ...T0 }), seen = []; e.on = true; e.goal = { u: "m", v: 250 }; let maxD = 0, back = 0, first = [0, 0];
  for (const line of fs.readFileSync(path.join(__dirname, "data/pm5-piece-250m.jsonl"), "utf8").trim().split("\n").slice(1)) {
    const r = JSON.parse(line), b = r.hex.split(" ").map(h => parseInt(h, 16)); if (r.char === "CE060031") e.tr.onmux(new DataView(Uint8Array.from([0x31, ...b]).buffer));
    if (r.char === "CE060032") e.tr.onmux(new DataView(Uint8Array.from([0x32, ...b.slice(0, 16), 0, 0, b[16]]).buffer)); if (e.d < maxD - .01) back++; maxD = Math.max(maxD, e.d); if (r.char === "CE060031" && !e.laps && r.seq > 249) first = [Math.max(first[0], (b[0] + b[1] * 256 + b[2] * 65536) / 100), Math.max(first[1], (b[3] + b[4] * 256) / 10)]; seen.push([r.phase, e.t, e.d]);
  }
  assert.equal(e.m, "row"); assert.equal(e.df > 100, true); assert.equal(back <= 1, true);   // one reset, when the first piece is armed
  const rest = seen.filter(x => x[0] === "intervalRest"); assert.ok(rest.length > 50); const z = rest[rest.length - 5]; assert.ok(Math.abs(z[1] - (first[0] + 60.31)) < .1 && Math.abs(z[2] - first[1] - 250) < .1, JSON.stringify(z));
});

test("calories an hour: the monitor's number, or Concept2's formula when it sends none", () => {
  const e = new PM5.Erg({ ...T0 }), msg = (w, c) => new DataView(Uint8Array.from([0x36, 0, 0, 0, w & 255, w >> 8, c & 255, c >> 8, 0, 0, ...Array(9).fill(0)]).buffer);
  e.tr.onmux(msg(200, 988)); assert.equal(e.calh, 988); e.tr.onmux(msg(200, 0)); assert.equal(e.calh, 988);
});

test('split numbers start again when the monitor reports a split', () => {
  const e = new PM5.Erg({}); e.type = 5; e.l = { t: 360, d: 3400, c: 118 }; assert.deepEqual(e.sp, { d: 0, c: 0 });
  e.data({ id: 0x37, st: 360, sd: 3400, no: 1 }); assert.deepEqual(e.sp, { d: 3400, c: 118 });
  e.l.c = 125; assert.equal(e.cal - e.sp.c, 7); e.reset(); assert.deepEqual(e.sp, { d: 0, c: 0 });
});
