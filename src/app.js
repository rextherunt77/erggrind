const VERSION = "0.20.0", KEY = "erggrind", $ = id => document.getElementById(id), qp = new URLSearchParams(location.search);
const dlog = m => { try { GrindDiag.log(m); } catch (e) { } };
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const load = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
let bkBusy = false;                                                 // a backup is being put in place: nothing else may write
const store = (k, v) => { if (qp.get("stream") || bkBusy) return true; try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
const W0 = { k: "one", u: "m", v: 2000, n: 5, r: 60, sc: "m", x2: false, clk: "pm" };
const S = Object.assign({ name: "", names: [], lang: /^fi/i.test(navigator.language || "") ? "fi" : "en", voice: true, beep: true, cd: 10, tab: "erg", code: "", w: W0 }, load(KEY, {}));
const save = () => store(KEY, S);
const aid = (() => { let a = qp.get("stream") ? null : load("eg_aid", null); if (!a) { a = Math.random().toString(36).slice(2, 12); store("eg_aid", a); } return a; })();
// athletes who use this phone: the chosen one's name goes on the board
if (!Array.isArray(S.names)) S.names = []; if (!S.teams || typeof S.teams !== "object") S.teams = {};   // teams: athlete name -> team
 if (S.name && !S.names.includes(S.name)) S.names.push(S.name);
const cleanName = n => String(n || "").replace(/\s+/g, " ").trim().slice(0, 20);
const teamOf = n => S.teams[n] || "", under = t => t ? `<small class="gym">${esc(t)}</small>` : "";   // under: a gym or team in small text below the name
function setTeam(n, t) { t = cleanName(t); if (t) S.teams[n] = t; else delete S.teams[n]; }
function setName(n, old) {                                        // old: rename this one, else add or choose
  n = cleanName(n); if (!n) return; myTick(true); const i = S.names.indexOf(old); if (i >= 0) S.names[i] = n; else S.names.push(n);
  if (i >= 0 && S.pw && S.pw[old]) { S.pw[n] = S.pw[old]; if (n !== old) delete S.pw[old]; } S.names = [...new Set(S.names)].slice(-12); for (const k in S.teams) if (!S.names.includes(k) && k !== n) delete S.teams[k]; if (i < 0 || S.name === old) { S.name = n; if (my.fin && X.phase === "run") my.fin.n = n; }
  save(); myTick(true); Wod.publish(); renderAll();
}
function namedByCoach(d) { const n = cleanName(d.n), old = S.name; if (!n) return; if ("tm" in d) setTeam(n, d.tm); if (n === old) return setName(n); if (d.fix) chRename(old, n); d.add ? setName(n) : renameMe(n); }   // fix: a typo, the calories follow the name; add: a new rider on this erg
const renameMe = n => { n = cleanName(n); setName(n, S.names.includes(n) ? null : S.name); };
const T = (s, ...a) => a.reduce((r, v, i) => r.split("{" + i + "}").join(v), S.lang === "fi" && FI[s] || s);

/* ================= workout: one model for all phones =================
   k one|iv|free, u m|s|c, v amount, n rounds, r rest s, sc score of a timed piece m|c, x2 BikeErg rides double metres, clk ranking clock pm|go */
function cleanW(o) {                                              // also run on what other phones send
  const n = (x, a, b, d) => { x = Math.round(+x); return isFinite(x) ? Math.min(b, Math.max(a, x)) : d; }; o = o || {};
  if (o.k === "tri") { const n_ = n(o.n, 1, 12, 10), M3 = ["row", "ski", "bike"], ord = Array.isArray(o.ord) && o.ord.length === 3 && M3.every(m => o.ord.includes(m)) ? o.ord.slice() : M3; return { k: "tri", u: "s", v: n_ * 240 - 60, n: n_, r: 60, sc: "c", x2: false, clk: "pm", ord }; }
  const w = { k: ["one", "iv", "free"].includes(o.k) ? o.k : "one", u: ["m", "s", "c"].includes(o.u) ? o.u : "m", sc: o.sc === "c" ? "c" : "m", x2: !!o.x2, clk: o.clk === "go" ? "go" : "pm" }, L = PM5.LIM[w.u];
  if (o.ch) return { ...w, k: "free", ch: 1, v: W0.v, n: 5, r: 60, x2: false }; w.v = n(o.v, L[0], w.k === "iv" ? { m: 50000, s: 3599, c: 999 }[w.u] : L[1], W0.v); if (w.x2 && w.u === "m") w.v = Math.min(w.v, 25000 * (w.k === "iv" ? 1 : 2)); if (w.x2 && w.u === "m" && w.k === "one") w.v = Math.min(w.v, 50000);
  w.n = n(o.n, 2, 50, 5); w.r = n(o.r, 0, 595, 60); return w;
}
const mult = (w, m) => w.x2 && m === "bike" ? 2 : 1;
const target = (w, m) => w.u === "m" ? w.v * mult(w, m) : w.v;
const plan = (w, m) => w.k === "free" ? { k: "free" } : w.k === "one" ? { k: "one", u: w.u, v: target(w, m) } : { k: "iv", list: Array.from({ length: w.n }, (_, i) => ({ u: w.u, v: target(w, m), r: i < w.n - 1 ? w.r : 0 })) };
const ft = (s, dec) => { s = Math.max(0, s); const k = dec ? 10 : 1; s = Math.floor(s * k + 1e-6) / k; const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, x = (s % 60).toFixed(dec ? 1 : 0).padStart(dec ? 4 : 2, "0"); return h ? h + ":" + String(m).padStart(2, "0") + ":" + x : m + ":" + x; };
const amount = (u, v) => u === "s" ? ft(v) : v + (u === "m" ? " m" : " cal");
function title(w) {
  if (w.ch) { const v = chView(); return T("Charity ride") + (v ? " · " + chGoalText(v) : ""); }
  if (isTri(w)) return "Mikko's Triangle" + (w.n === 10 ? "" : " · " + (w.n === 1 ? T("1 round") : T("{0} rounds", w.n)));
  const a = amount(w.u, w.v), t = w.k === "free" ? T("Free") : w.k === "one" ? a : `${w.n} × ${a}${w.r ? " / " + ft(w.r) + " " + T("rest") : ""}`;
  return t + (w.k !== "free" && w.u === "s" ? " · " + T(w.sc === "c" ? "max cal" : "max metres") : "") + (w.x2 && w.u !== "c" && w.k !== "free" ? " · BikeErg ×2" : "");
}
const MN = { bike: "BikeErg", row: "RowErg", ski: "SkiErg" };
const per = m => m === "bike" ? 1000 : 500, rateU = m => m === "bike" ? "rpm" : "spm";
const timed = w => w.k === "free" || w.u === "s";
const total = (w, m) => (w.k === "iv" ? w.n : 1) * target(w, m);
const byCal = w => w.ch || w.sc === "c" && w.k !== "free", calOf = (w, l) => w.ch ? l.nc || 0 : l.cal;   // in a charity ride a rider's calories go on over breaks
const score = (w, l) => byCal(w) ? calOf(w, l) : l.d / mult(w, l.m);
const have = (w, l) => w.u === "m" ? l.d : w.u === "s" ? l.t : l.cal;
const prog = (w, l) => w.k === "free" ? 0 : l.s === 6 ? 1 : Math.min(1, have(w, l) / total(w, l.m));
const ftime = (w, l) => w.clk === "go" && l.ti ? l.ti : l.t;
function better(w, a, b) {
  const g = l => l.s === 6 ? 0 : l.s === 7 && !timed(w) ? 2 : 1;
  return timed(w) ? score(w, b) - score(w, a) : g(a) - g(b) || (g(a) === 0 ? ftime(w, a) - ftime(w, b) : prog(w, b) - prog(w, a));
}
// equal results share a place; the name and id only keep the order the same on every phone
const rank = (w, ls) => ls.slice().sort((a, b) => better(w, a, b) || (a.n < b.n ? -1 : a.n > b.n ? 1 : a.id < b.id ? -1 : 1));
const placeOf = (w, ls, l) => 1 + ls.filter(o => better(w, o, l) < 0).length;

/* ================= session: what the coach decides, the same on every phone =================
   phase idle -> set (on the ergs) -> run (go = coach's clock at GO) -> done */
S.w = cleanW(S.w); let X = { sid: 0, phase: "idle", w: cleanW(S.w), go: 0 };
let off = 0;                                                      // coach's clock minus this phone's clock
const cnow = () => Date.now() + off, isCoach = () => Wod.role !== "athlete";
const lanes = {}, traces = {};                                    // by phone id
function setX(n) {
  const p = X; X = n;
  if (n.sid !== p.sid) { for (const k in lanes) { const l = lanes[k]; if (Date.now() - l.at > 6000) delete lanes[k]; else Object.assign(l, { tri: null, t: 0, d: 0, cal: 0, ti: 0, early: 0, s: Math.min(l.s, 2) }); } for (const k in traces) delete traces[k]; my.fin = null; my.early = 0; my.sid = 0; cued.clear(); saved = 0; }
  if (n.phase !== "idle" && n.phase !== "done" && (n.sid !== p.sid || my.sid !== n.sid)) programMine();
  if (n.phase === "run" && p.phase !== "run") { openLive(); if (erg && erg.tr.go && !isTri(n.w)) erg.tr.go(Math.max(0, n.go - cnow()) + 200 + Math.random() * 900); }
  if ((n.phase === "done" || n.phase === "idle" && p.w.ch && n.sid === p.sid) && p.phase === "run") { stopMine(); setTimeout(saveSession, 1200); setTimeout(saveSession, 4000); }
  if (isCoach()) { store("eg_x", Object.assign({ at: Date.now() }, X)); Wod.publish(); }
  myTick(true); renderAll();
}
const newSid = () => Math.floor(Math.random() * 2 ** 31) + 1;
const busy = () => X.phase === "run" && Object.values(lanes).some(l => l.s === 4 || l.s === 5);
async function sendWorkout() { if (busy() && !await ask(T("Someone is still going. Replace the workout?"), true)) return; X.phase === "run" && saveSession(); setX({ sid: newSid(), phase: "set", w: nextW(), go: 0 }); }
const nextW = () => cleanW(CE.on ? { ch: 1 } : S.w);                  // with the charity goal on, that is the workout
async function startWorkout() {
  if (pool.length && isTri(nextW())) { const no = triMiss(nextW()); if (no.length && !await ask(T("Not connected: {0}. Those minutes count as 0. Start anyway?", no.map(m => MN[m]).join(", ")), true)) return; }
  const same = X.phase === "set" && JSON.stringify(X.w) === JSON.stringify(nextW());
  if (!same) { await sendWorkout(); if (X.phase !== "set") return; }
  const not = Object.values(lanes).filter(l => l.s === 8 || l.s === 9 || isTri(X.w) && l.s < 3 && l.id !== aid);
  if (same && not.length && !await ask(T("Not ready: {0}. Start anyway?", not.map(l => l.n).join(", ")), true)) return;
  setX(Object.assign({}, X, { phase: "run", go: Date.now() + S.cd * 1000 }));
}
function endWorkout() { if (X.phase === "run") setX(Object.assign({}, X, { phase: "done" })); else setX(Object.assign({}, X, { phase: "idle" })); }

/* ================= my erg ================= */
let erg = null;
const my = { s: 0, sid: 0, fin: null, early: 0, err: "" };          // s: 0 none 1 idle 2 setting up 3 ready 4 going 5 rest 6 finished 7 stopped 8 set-up failed 9 Bluetooth lost
const canBle = () => !!(navigator.bluetooth && navigator.bluetooth.requestDevice);
async function connectErg(demo) {
  unlockAudio(); my.err = "";
  if (!S.name) { const n = await askText(T("Athlete's name on the leaderboard?")); if (n) setName(n); }
  const tr = demo ? new SimErg(demo, 150 + Math.random() * 90, +qp.get("simx") || 1) : new PM5.Ble();
  try { await tr.pick(); } catch (e) { dlog("pick " + e); if (e.name !== "NotFoundError") { my.err = T("Bluetooth did not open: {0}", e.message || e); } renderErg(); return; }
  const twin = tr.dev && pool.find(g => g.tr.dev === tr.dev); if (twin) dropErg(twin);   // the same monitor picked again
  const g = new PM5.Erg(tr), first = !erg; pool.push(g); if (first) erg = g; g.log = m => dlog((g.m ? g.m + " " : "") + m); g.onchange = () => { if (g === erg) myTick(); }; g.oncal = c => { if (g === erg) chAdd(c); };
  { const z = load("eg_mon", null); if (!demo && tr.name !== "PM5" && z && z.n === tr.name && Math.abs(Date.now() - z.at) < 120000) g.c0 = { c: z.c, at: z.at }; let q = {}; g.onc0 = z => { if (g === erg && !demo && (z.c !== q.c || z.at - q.at > 5000)) store("eg_mon", { n: tr.name, ...(q = z) }); }; }   // the page was reloaded and it is the same monitor: what was biked meanwhile counts too
  g.onraw = c => triRaw(g, c); g.keep = () => X.phase === "run"; if (demo) g.maxRate = 2 * (+qp.get("simx") || 1); g.onend = r => { if (erg === g) ended(r); };
  my.linking = true; renderErg();
  try { await g.connect(); awake(); } catch (e) { dlog("connect " + e); pool.splice(pool.indexOf(g), 1); if (erg === g) erg = pool[0] || null; my.err = T("Could not connect. Keep the phone near the monitor, open Connect on the PM5 and try again. The PM5 takes one connection at a time, so close ErgData and other tabs. If it still hangs, remove the PM5 from the phone's Bluetooth settings and try again."); g.drop(); my.linking = false; renderErg(); return; }
  await g.until(() => g.m, 4000); my.linking = false; if (!demo) { S.paired = 1; if (g.m) S.mach = g.m; save(); } if (isTri(X.w)) triArm(); else if (first) my.sid = 0;
  if (first && (X.phase === "set" || X.phase === "run")) programMine();
  myTick(true); renderAll();
}
function dropErg(g) {
  if (!g) return; g.drop(); if (g === erg) store("eg_mon", null); pool.splice(pool.indexOf(g), 1); if (g !== erg) { myTick(true); renderAll(); return; }
  erg = null; if (pool.length) { useErg(pool[0]); return; } my.fin = null; my.sid = 0; myTick(true); Wod.bye(); delete lanes[aid]; renderAll(); }
async function programMine() {
  if (isTri(X.w)) return triArm();
  if (!erg || !erg.on || my.sid === X.sid) return; const g = erg, x = X, p = plan(x.w, g.m), type = p.k === "free" ? 1 : p.k === "iv" ? 8 : PM5.KIND[p.u];
  if (x.phase === "run" && g.riding && g.type === type) { my.sid = x.sid; dlog("joined a piece in progress"); return; }   // page reloaded mid-workout
  my.sid = x.sid; my.setting = true; my.bad = ""; my.fin = null; myTick(true);
  try { await g.program(p); if (g.tr.go && X.sid === x.sid && X.phase === "run") g.tr.go(Math.max(0, X.go - cnow()) + 500); }
  catch (e) { dlog("program " + e); if (X.sid === x.sid) my.bad = String(e.message || e); }
  if (X.sid === x.sid) my.setting = false; myTick(true); renderAll();
}
function stopMine() {                                             // the coach ended it
  if (isTri(X.w)) return triStop(); if (!erg || my.fin || my.sid !== X.sid) return;
  if (erg.t > 0) { const e = erg; ended({ official: true, done: X.w.k === "free", at: Date.now(), t: e.t, d: e.d, cal: e.cal, watts: e.avgW, rate: e.rate, hr: e.hrs[1] ? Math.round(e.hrs[0] / e.hrs[1]) : 0, iv: e.ivs.slice() }); e.ended = true; }
  if (erg.ws !== 0) erg.terminate().catch(e => dlog("terminate " + e));
}
function ended(r) {
  if (isTri(X.w) || my.sid !== X.sid || X.phase !== "run" && X.phase !== "done") return;
  if (my.fin) { if (r.official && my.fin.done === r.done) { my.fin = Object.assign(r, { ti: my.fin.ti, n: my.fin.n }); myTick(true); } return; }
  my.fin = Object.assign(r, { n: S.name, ti: Math.max(0, (r.at + off - X.go) / 1000), done: r.done || X.w.k === "free" });
  if (X.w.ch && X.phase === "run") { const x = X.sid; dlog("charity: piece over, ready again"); setTimeout(() => { if (X.sid === x && X.phase === "run" && my.fin && erg && erg.on) { my.fin = null; my.sid = 0; programMine(); } }, 6000); return; }   // a rider got off: the erg waits for the next one
  dlog("finished " + JSON.stringify(r).slice(0, 200)); myTick(true); if (r.done) { beep("finish"); say(T("Finished")); }
}
const calH = (c, t) => t > 0 ? Math.round(c * 3600 / t) : 0;          // average calories an hour
function mine() {
  if (isTri(X.w) && X.phase !== "idle") return triLane();
  if (!erg) return null; const g = erg, f = my.fin, on = PM5.RIDING(g.ws) || g.resting, pace = g.m === "bike" || !g.pace500 ? (g.speed > .1 ? per(g.m) / g.speed : 0) : g.pace500;
  if (X.phase === "run" && g.riding && cnow() < X.go - 300) my.early = 1;
  const s = g.lost || !g.on ? 9 : f ? (f.done ? 6 : 7) : my.bad ? 8 : my.setting ? 2 : g.resting ? 5 : g.riding ? 4 : my.sid === X.sid && X.phase !== "idle" && X.phase !== "done" ? 3 : 1;
  const fresh = Date.now() - g.wAt < 4000 && g.speed > .1;
  return { ...chLane(), tm: teamOf(f ? f.n : S.name), aid, n: (f ? f.n : S.name) || T("Athlete"), m: g.m || "bike", s, sid: X.sid, t: f ? f.t : g.t, d: f ? f.d : g.d, cal: f ? f.cal : g.cal, w: f ? f.watts : fresh ? g.watts : 0, ch: f ? calH(f.cal, f.t) : fresh ? g.calh : 0, p: f ? (f.d ? per(g.m) * f.t / f.d : 0) : on ? pace : 0, r: f ? f.rate : g.speed > .1 ? g.rate : 0, h: f ? f.hr : g.hr, df: g.df, pw: pwOf(f ? f.n : S.name), iv: g.iv, rest: g.resting ? g.rest : 0, ti: f ? f.ti : 0, early: my.early, ivs: f ? f.iv.map(x => [x.t, x.d]).slice(0, 50) : 0 };
}
let sentAt = 0, sentS = -1, byAt = 0;
function myTick(force) {
  const d = mine(); if (!d) return; const n = Date.now();
  if (d.s !== sentS || force || n - sentAt >= (d.s === 4 || d.s === 5 ? 250 : 1000)) { sentAt = n; sentS = d.s; onLane(isCoach() ? { ...d, by: chBy() } : d, null); Wod.send("d", force || n - byAt > 2000 ? (byAt = n, { ...d, by: chBy() }) : d); }
}
setInterval(myTick, 250);
/* ---- lanes: every phone sends its own numbers straight to every other phone ---- */
function onLane(o, peer) {
  if (!o || typeof o.aid !== "string") return; const id = o.aid.slice(0, 20); if (peer && id === aid) return;
  const n = (x, hi) => { x = +x; return isFinite(x) ? Math.min(hi, Math.max(0, x)) : 0; };
  if (o.s === 0) { if (lanes[id] && !(lanes[id].t > 0)) delete lanes[id]; draw(); return; }
  if (!lanes[id] && Object.keys(lanes).length >= 40) return;
  const l = lanes[id] || (lanes[id] = { id, ci: freeColor() });
  chTake(id, o.ev, o.tc, o.by, o.ck);
  const same = o.sid === X.sid; Object.assign(l, { peer, at: Date.now(), n: String(o.n || "?").slice(0, 20), m: MN[o.m] ? o.m : "bike", s: same ? n(o.s, 9) : Math.min(n(o.s, 9), 1), t: same ? n(o.t, 1e6) : 0, d: same ? n(o.d, 1e7) : 0, cal: same ? n(o.cal, 1e6) : 0, w: n(o.w, 5000), ch: n(o.ch, 2e4), p: n(o.p, 6000), r: n(o.r, 300), h: n(o.h, 250), df: n(o.df, 255), pw: n(o.pw, 1500), iv: n(o.iv, 60), rest: n(o.rest, 6000), ti: n(o.ti, 1e6), nc: n(o.nc, 1e6), tm: cleanName(o.tm), tri: same ? triClean(o.tri, n) : null, early: o.early ? 1 : 0, ivs: Array.isArray(o.ivs) ? o.ivs.slice(0, 50).map(x => [n(x && x[0], 1e6), n(x && x[1], 1e7)]) : l.ivs });
  if (same && X.phase === "run" && (l.s === 4 || l.s >= 6 && l.s <= 7) && l.t > 0) { const tr = traces[id] || (traces[id] = []), z = tr[tr.length - 1]; if (!z || l.t - z[0] >= 1) tr.push([+l.t.toFixed(1), Math.round(l.d), Math.round(l.w), +l.p.toFixed(1), l.r, l.h, l.cal]); }
  draw();
}
const freeColor = () => { const u = Object.values(lanes).map(l => l.ci); for (let i = 0; i < 99; i++) if (!u.includes(i)) return i; };
const COL = ["#338ced", "#e76624", "#00a888", "#d28e05", "#e24d8b", "#0aac23", "#9887ef", "#eb6263"], col = i => COL[i] || "#8a95a3";
setInterval(() => {
  for (const k in lanes) if (Date.now() - lanes[k].at > 15000 && !(lanes[k].t > 0 && X.phase !== "idle")) { delete lanes[k]; draw(); }
  if (Wod.role !== "athlete" && X.phase === "run" && !X.w.ch && cnow() > X.go + 3000) { const a = Object.values(lanes).filter(l => l.s >= 3); if (a.length && a.every(l => l.s === 6 || l.s === 7)) { if (!autoAt) autoAt = Date.now(); else if (Date.now() - autoAt > 2500) { autoAt = 0; setX(Object.assign({}, X, { phase: "done" })); } } else autoAt = 0; }
}, 1000);
let autoAt = 0;

/* ================= results and history (kept on this phone) ================= */
let saved = 0;
function saveSession() {
  if (X.w.ch) return;                                              // the charity total is kept with the event
  if (!X.go || saved === X.sid && X.phase !== "done") return; const ls = Object.values(lanes).filter(l => l.t > 0); if (!ls.length) return;
  const e = { sid: X.sid, at: X.go, w: X.w, lanes: rank(X.w, ls.map(l => { const tr = traces[l.id] || [], st = Math.max(1, Math.ceil(tr.length / 240)), r = { id: l.id, ci: l.ci, n: l.n, m: l.m, s: l.s === 6 ? 6 : 7, t: +l.t.toFixed(1), ti: +l.ti.toFixed(1), d: Math.round(l.d), cal: Math.round(l.cal), w: Math.round(l.w), r: l.r, h: l.h, early: l.early, tr: tr.filter((_, i) => i % st === 0 || i === tr.length - 1) }; if (l.tm) r.tm = l.tm; if (l.ivs && l.ivs.length) r.ivs = l.ivs; if (l.tri) { r.tri = l.tri; r.m = X.w.ord[0]; } if (timed(X.w) && l.s !== 7) r.s = 6; return r; })) };
  const h = load("eg_hist", []).filter(x => x.sid !== e.sid); h.push(e); while (h.length > 60) h.shift();
  while (!store("eg_hist", h) && h.length > 1) h.shift();
  if (saved !== X.sid && S.tab === "erg") { closeLive(); showTab("res"); } saved = X.sid; renderRes(); renderHist();
}
const resVal = (w, l) => timed(w) ? (byCal(w) ? calOf(w, l) + " cal" : l.d + " m") : l.s === 6 ? ft(ftime(w, l), 1) : T("stopped at {0}", w.u === "m" ? l.d + " m" : l.cal + " cal");
const pace = l => l.d > 0 && l.t > 0 ? ft(per(l.m) * l.t / l.d, 1) + "/" + per(l.m) : "–";
const day = t => new Date(t).toLocaleString(S.lang === "fi" ? "fi-FI" : [], { day: "numeric", month: "numeric", year: "2-digit", hour: "2-digit", minute: "2-digit" });
function table(e) {
  if (isTri(e.w)) return triTable(e);
  const w = e.w, two = !timed(w);
  let h = `<div class="tw"><table><thead><tr><th></th><th>${T("Name")}</th><th>${T("Result")}</th><th>cal/h</th><th>${T("Pace")}</th><th>W</th><th>${T("Rate")}</th><th>cal</th><th>HR</th></tr></thead><tbody>` + e.lanes.map(l => `<tr><td>${placeOf(w, e.lanes, l)}</td><td><i style="background:${col(l.ci)}"></i><b>${esc(l.n)}</b> <span class="note">${MN[l.m]}${l.early ? ` · <span class="warn">${T("early start")}</span>` : ""}</span>${under(l.tm)}</td><td><b>${resVal(w, l)}</b>${two && l.s === 6 && l.ti ? `<br><span class="note">${w.clk === "go" ? T("monitor") + " " + ft(l.t, 1) : T("from GO") + " " + ft(l.ti, 1)}</span>` : ""}</td><td>${calH(l.cal, l.t) || "–"}</td><td>${pace(l)}</td><td>${l.w || "–"}</td><td>${l.r || "–"}</td><td>${l.cal}</td><td>${l.h || "–"}</td></tr>`).join("") + "</tbody></table></div>";
  const iv = e.lanes.filter(l => l.ivs && l.ivs.length > 1);
  if (iv.length) { const N = Math.max(...iv.map(l => l.ivs.length)); h += `<h2 style="margin-top:14px">${T("Rounds")}</h2><div class="tw"><table><thead><tr><th></th><th>${T("Name")}</th>${Array.from({ length: N }, (_, i) => `<th>${i + 1}</th>`).join("")}</tr></thead><tbody>${iv.map(l => `<tr><td></td><td>${esc(l.n)}</td>${Array.from({ length: N }, (_, i) => `<td>${l.ivs[i] ? (w.u === "s" ? l.ivs[i][1] + " m" : ft(l.ivs[i][0], 1)) : ""}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`; }
  return h;
}
/* ---- line chart over workout time: distance, pace or watts; touch it to read everyone at that moment ---- */
let chM = "d"; const CH = {};
const val = (r, m) => m === "d" ? r[1] : m === "p" ? r[3] : r[2], show = (v, m) => m === "d" ? Math.round(v) + " m" : m === "p" ? ft(v, 1) : Math.round(v) + " W";
function chart(e, key) {
  const ls = e.lanes.filter(l => l.tr && l.tr.length > 2); if (!ls.length) return `<p class="note">${T("No chart: this phone has no live data from this workout.")}</p>`;
  CH[key] = { ls }; const W = 640, H = 300, L = 52, R = ls.length <= 4 ? 90 : 14, B = 26, Tp = 12, m = chM, vs = ls.flatMap(l => l.tr.slice(m === "d" ? 0 : 3).map(r => val(r, m))).filter(v => v > 0).sort((a, b) => a - b);
  const xm = Math.max(10, ...ls.map(l => l.tr[l.tr.length - 1][0])); let lo = m === "d" ? 0 : vs[Math.floor(vs.length * .02)] || 0, hi = m === "p" ? vs[Math.floor(vs.length * .97)] || 1 : vs[vs.length - 1] || 1; if (m === "w") lo = 0; if (m === "p") { lo -= 3; hi += 3; } else hi *= 1.05;
  const X_ = t => L + t / xm * (W - L - R), Y = v => { const f = Math.min(1, Math.max(0, (v - lo) / (hi - lo))); return m === "p" ? Tp + f * (H - Tp - B) : H - B - f * (H - Tp - B); };
  const nice = r => { const p = 10 ** Math.floor(Math.log10(r)), f = r / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p; }, sy = m === "p" ? [1, 2, 5, 10, 15, 30, 60, 120, 300].find(x => (hi - lo) / x <= 5) || 600 : nice((hi - lo) / 4), sx = [5, 10, 15, 30, 60, 120, 300, 600, 900, 1800].find(x => xm / x <= 7) || 3600;
  let g = ""; for (let v = Math.ceil(lo / sy) * sy; v <= hi; v += sy) g += `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" stroke="#2a313b"/><text x="${L - 6}" y="${Y(v) + 4}" text-anchor="end">${m === "p" ? ft(v) : Math.round(v)}</text>`;
  for (let t = 0; t <= xm; t += sx) g += `<text x="${X_(t)}" y="${H - 7}" text-anchor="middle">${ft(t)}</text>`;
  const ends = []; ls.forEach(l => { const pts = l.tr.filter((r, i) => m === "d" || i > 2 && val(r, m) > 0), z = pts[pts.length - 1]; if (!z) return; g += `<polyline fill="none" stroke="${col(l.ci)}" stroke-width="2" stroke-linejoin="round" points="${pts.map(r => X_(r[0]).toFixed(1) + "," + Y(val(r, m)).toFixed(1)).join(" ")}"/><circle cx="${X_(z[0])}" cy="${Y(val(z, m))}" r="4" fill="${col(l.ci)}" stroke="#1b2027" stroke-width="2"/>`; ends.push({ x: X_(z[0]) + 8, y: Y(val(z, m)) + 4, n: l.n }); });
  if (ls.length > 1 && ls.length <= 4) { ends.sort((a, b) => a.y - b.y); ends.forEach((a, i) => { if (i) a.y = Math.max(a.y, ends[i - 1].y + 14); }); g += ends.map(a => `<text x="${a.x}" y="${a.y}" style="fill:#e9edf2">${esc(a.n.length > 10 ? a.n.slice(0, 9) + "…" : a.n)}</text>`).join(""); }
  Object.assign(CH[key], { L, R, W, xm, X_ });
  return `<div class="ch" data-k="${key}"><svg viewBox="0 0 ${W} ${H}" font-size="12" fill="#8a95a3" role="img" aria-label="${T("Chart")}">${g}<line class="cur" y1="${Tp}" y2="${H - B}" stroke="#8a95a3" style="display:none"/></svg><div class="tip"></div></div>` + (ls.length > 1 ? `<div class="lg">${ls.map(l => `<span><i style="background:${col(l.ci)}"></i>${esc(l.n)}</span>`).join("")}</div>` : "");
}
function hover(ev) {
  const c = ev.target.closest && ev.target.closest(".ch"); if (!c) return; const k = CH[c.dataset.k]; if (!k) return; const r = c.getBoundingClientRect(), x = (ev.clientX - r.left) / r.width * k.W, t = Math.max(0, Math.min(k.xm, (x - k.L) / (k.W - k.L - k.R) * k.xm));
  const cur = c.querySelector(".cur"), tip = c.querySelector(".tip"); cur.style.display = ""; cur.setAttribute("x1", k.X_(t)); cur.setAttribute("x2", k.X_(t));
  const at = l => { let b = null; for (const q of l.tr) { if (q[0] <= t + .5) b = q; else break; } return b; };
  tip.innerHTML = `<b>${ft(t)}</b>` + k.ls.filter((l, i) => i < 8 || l.id === aid).map(l => { const q = at(l); return `<div><i style="background:${col(l.ci)}"></i><b>${q ? show(val(q, chM), chM) : "–"}</b> ${esc(l.n)}</div>`; }).join(""); tip.style.display = "block";
  const px = k.X_(t) / k.W * r.width; tip.style.left = px > r.width / 2 ? "" : px + 12 + "px"; tip.style.right = px > r.width / 2 ? r.width - px + 12 + "px" : "";
}
document.addEventListener("pointermove", hover); document.addEventListener("pointerdown", hover);
const chSeg = () => `<div class="seg" data-ch>${[["d", T("Distance")], ["p", T("Pace")], ["w", T("Watts")]].map(([k, n]) => `<button data-m="${k}" class="${chM === k ? "sel" : ""}">${n}</button>`).join("")}</div>`;
const report = (e, key) => table(e) + `<div style="margin-top:12px">${chSeg()}</div><div style="margin-top:10px">${chart(e, key)}</div><div class="row" data-x="${key}"><button data-a="share">${T("Share")}</button><button data-a="csv">CSV</button></div>${sendBox(e, key)}`;
const EV = {};
function renderRes() {
  const h = load("eg_hist", []), e = h[h.length - 1]; if (e) EV.r = e;
  $("resCard").innerHTML = e ? `<h2>${T("Results")}</h2><p style="margin:0 0 8px"><b>${esc(title(e.w))}</b> <span class="note">${day(e.at)}</span></p>` + report(e, "r") : `<h2>${T("Results")}</h2><p class="note">${T("The results show here when a workout ends.")}</p>`;
}
let open_ = null;
function renderHist() {
  const h = load("eg_hist", []).slice().reverse();
  $("histCard").innerHTML = `<h2>${T("History")}</h2>` + (h.map(e => { const k = "h" + e.sid, a = e.lanes[0]; EV[k] = e; return `<button class="hi" data-h="${k}"><span><b>${esc(title(e.w))}</b><small>${day(e.at)} · ${T("athletes: {0}", e.lanes.length)}</small></span><span>${esc(a.n)} <b>${resVal(e.w, a)}</b></span></button>${open_ === k ? `<div class="hb">${report(e, k)}<div class="row"><button data-del="${k}">${T("Delete this workout")}</button></div></div>` : ""}`; }).join("") || `<p class="note">${T("Finished workouts are saved here on this phone.")}</p>`);
  // best result of each person, per workout and machine
  const g = {}; h.forEach(e => { if (e.w.k === "free") return; e.lanes.forEach(l => { if (l.s !== 6) return; const w = Object.assign({}, e.w, { clk: "pm", v: target(e.w, l.m), x2: false }), k = title(w) + "|" + (isTri(w) ? "" : l.m), v = timed(w) ? -score(w, l) : l.t, b = (g[k] = g[k] || { w, m: l.m, by: {}, at: e.at }).by; if (!b[l.n] || v < b[l.n].v) b[l.n] = { v, l, at: e.at }; }); });
  const ks = Object.keys(g).sort((a, b) => g[b].at - g[a].at);
  $("bestCard").innerHTML = `<h2>${T("Leaderboard of all workouts")}</h2>` + (ks.map(k => { const x = g[k]; return `<p style="margin:12px 0 4px"><b>${esc(title(x.w))}</b> <span class="note">${mnOf(x.w, x.m)}</span></p><table><tbody>${Object.values(x.by).sort((a, b) => a.v - b.v).slice(0, 10).map((r, i) => `<tr><td style="width:2em">${i + 1}</td><td><b>${esc(r.l.n)}</b> <span class="note">${new Date(r.at).toLocaleDateString(S.lang === "fi" ? "fi-FI" : [])}</span></td><td><b>${resVal(x.w, r.l)}</b></td></tr>`).join("")}</tbody></table>`; }).join("") || `<p class="note">${T("Everyone's best result for each workout and machine, from the history on this phone.")}</p>`);
}
function saveFile(name, text, type) { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
const fname = e => "erggrind_" + new Date(e.at).toISOString().slice(0, 16).replace(/[:T]/g, "-");
const csvS = s => '"' + String(s).replace(/^([=+\-@\t])/, "'$1").replace(/"/g, '""') + '"';
function csv(e) { return "rank,name,machine,result,monitor_time_s,time_from_go_s,distance_m,calories,cal_per_hour,avg_watts,rate,avg_hr,finished\n" + e.lanes.map((l, i) => [i + 1, csvS(l.n), MN[l.m], csvS(resVal(e.w, l)), l.t, l.ti, l.d, l.cal, calH(l.cal, l.t), l.w, l.r, l.h, l.s === 6 ? "yes" : "no"].join(",")).join("\n") + "\n\nname,time_s,distance_m,watts,pace_s,rate,hr,calories\n" + e.lanes.flatMap(l => (l.tr || []).map(r => [csvS(l.n), ...r].join(","))).join("\n") + "\n" + (isTri(e.w) ? triCsv(e) : ""); }
/*{{send.js}}*/
/*{{tri.js}}*/
async function share(text, el) { try { if (navigator.share) { await navigator.share({ text }); return; } } catch (e) { if (e && e.name === "AbortError") return; } try { await navigator.clipboard.writeText(text); el.textContent = T("Copied"); } catch (e) { } }
document.addEventListener("click", async ev => {
  const b = ev.target.closest("button"); if (!b) return;
  if (b.parentNode.dataset.ch != null) { chM = b.dataset.m; renderRes(); renderHist(); }
  else if (b.dataset.h) { open_ = open_ === b.dataset.h ? null : b.dataset.h; renderHist(); }
  else if (b.dataset.del) { if (await ask(T("Delete this workout from this phone?"), true)) { const id = EV[b.dataset.del].sid; store("eg_hist", load("eg_hist", []).filter(x => x.sid !== id)); delete EV.r; renderHist(); renderRes(); } }
  else if (b.parentNode.dataset.x) {
    const e = EV[b.parentNode.dataset.x], a = b.dataset.a; if (!e) return;
    if (a === "csv") saveFile(fname(e) + ".csv", csv(e), "text/csv");
    sendDo(a, e, b.parentNode.dataset.x, b);
    if (a === "share") share(`ERGGrind ${title(e.w)}, ${day(e.at)}\n` + e.lanes.map(l => `${placeOf(e.w, e.lanes, l)}. ${l.n} (${isTri(e.w) ? triAvg(e.w, l).map(x => triName(x.m) + " " + d1(x.avg)).join(", ") : MN[l.m]}) ${resVal(e.w, l)}`).join("\n"), b);
  }
});

/* ================= sound and screen (as in WODGrind) ================= */
let ac = null, wl = null; const cued = new Set(), once = (k, f) => { if (!cued.has(k)) { cued.add(k); f(); } };
function unlockAudio() { try { if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== "running") ac.resume(); } catch (e) { } }
document.addEventListener("pointerdown", unlockAudio);
function tone(f, d, w = 0) { if (!ac) return; const o = ac.createOscillator(), g = ac.createGain(), t0 = ac.currentTime + w; o.type = "square"; o.frequency.value = f; g.gain.setValueAtTime(.0001, t0); g.gain.exponentialRampToValueAtTime(.35, t0 + .01); g.gain.setValueAtTime(.35, t0 + d - .03); g.gain.exponentialRampToValueAtTime(.0001, t0 + d); o.connect(g).connect(ac.destination); o.start(t0); o.stop(t0 + d + .02); }
function beep(k) { if (!S.beep) return; if (k === "short") tone(880, .12); else if (k === "long") tone(1320, .6); else { tone(1320, .3); tone(1320, .3, .4); tone(1760, .8, .8); } }
function say(t) { if (!S.voice || !("speechSynthesis" in window)) return; try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t), v = speechSynthesis.getVoices().find(v => v.lang.toLowerCase().startsWith(S.lang)); if (v) u.voice = v; u.lang = S.lang === "fi" ? "fi-FI" : "en-US"; speechSynthesis.speak(u); } catch (e) { } }
async function awake() { try { if ("wakeLock" in navigator && !wl) { wl = await navigator.wakeLock.request("screen"); wl.addEventListener("release", () => wl = null); } } catch (e) { } }

/* ================= WOD Code: phones connected straight to each other (Trystero, as in WODGrind) ================= */
const RELAYS = qp.get("relay") && location.hostname === "localhost" ? [qp.get("relay")] : ["wss://relay.primal.net", "wss://relay.nostr.net", "wss://relay.snort.social", "wss://nostr-pub.wellorder.net", "wss://relay.ditto.pub", "wss://relay.angor.io", "wss://relay.nostrhub.fr", "wss://nostr-01.yakihonne.com", "wss://nostr.hifish.org", "wss://fanfares.nostr1.com"];
const TURN = [];                                                   // a paid relay for networks that block direct connections goes here: { urls: "turn:…", username, credential }
const APP_ID = "erggrind-wodcode-v1", CODE_CH = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789", LOCAL = qp.get("net") === "local";
const newCode = () => "E" + [...crypto.getRandomValues(new Uint32Array(3))].map(x => CODE_CH[x % CODE_CH.length]).join("");   // ERGGrind codes start with E
const normCode = r => (r || "").toUpperCase().replace(/[^A-Z0-9]/g, "").replace(/O/g, "0").replace(/I/g, "1").slice(0, 4);
function netJoin(code) {
  if (LOCAL) {                                                    // test stand-in: tabs of one browser
    const me = Math.random().toString(36).slice(2, 9), bc = new BroadcastChannel("eg-" + code), h = { join: [], leave: [] }, on = {}, peers = new Set(); let open = true;
    const post = m => { if (open) bc.postMessage(m); };
    bc.onmessage = ({ data: m }) => { if (m.to && m.to !== me) return; if (m.k === "hi") { if (!peers.has(m.from)) { peers.add(m.from); h.join.forEach(f => f(m.from)); post({ k: "hi", from: me, to: m.from }); } } else if (m.k === "bye") { peers.delete(m.from); h.leave.forEach(f => f(m.from)); } else if (on[m.a]) on[m.a](m.d, m.from); };
    setTimeout(() => post({ k: "hi", from: me }), 50); addEventListener("pagehide", () => post({ k: "bye", from: me }));
    return { send: (a, d, to) => post({ k: "a", a, from: me, to, d }), on: (a, f) => on[a] = f, onJoin: f => h.join.push(f), onLeave: f => h.leave.push(f), onErr: () => { }, leave: () => { post({ k: "bye", from: me }); open = false; bc.close(); } };
  }
  if (!window.Trystero || !window.RTCPeerConnection) throw new Error("no WebRTC");
  const room = Trystero.joinRoom({ appId: APP_ID, password: "eg-" + code, relayConfig: { urls: RELAYS }, turnConfig: TURN }, "wod-" + code), A = {}, pid = c => c && c.peerId !== undefined ? c.peerId : c;
  for (const n of ["hello", "st", "ping", "pong", "d", "nm", "ch", "gy", "lg"]) A[n] = room.makeAction(n);
  return { send: (a, d, to) => { try { const r = A[a].send(d, to ? { target: to } : undefined); r && r.catch && r.catch(() => { }); } catch (e) { } }, on: (a, f) => A[a].onMessage((d, c) => { try { f(d, pid(c)); } catch (e) { console.warn(e); } }), onJoin: f => room.onPeerJoin(c => f(pid(c))), onLeave: f => room.onPeerLeave(c => f(pid(c))), onErr: f => { if (room.onError) room.onError(f); }, leave: () => { try { room.leave(); } catch (e) { } } };
}
const Wod = {
  net: null, role: "", code: "", err: "", coach: null, last: 0, seen: {}, best: null, timer: 0, peers: new Set(),
  send(a, d, to) { if (this.net) this.net.send(a, d, to); },
  bye() { this.send("d", { aid, s: 0 }); },
  publish(to) { if (this.role === "coach") this.send("st", { app: "erggrind", v: 1, sent: Date.now(), x: X, name: S.name }, to); },
  relays() { if (LOCAL) return RELAYS.length; try { return Object.values(Trystero.getRelaySockets()).filter(w => w && w.readyState === 1).length; } catch (e) { return 0; } },
  connect(code, role) {
    this.leaveNet(); this.err = "";
    try { this.net = netJoin(code); } catch (e) { dlog("join failed " + e); this.err = T("This browser can't connect phones to each other."); renderWod(); return false; }
    Object.assign(this, { code, role, at: Date.now(), coach: null, last: 0, best: null, seen: {} }); this.peers.clear(); dlog("wod " + role + " " + code);
    const n = this.net, hello = p => n.send("hello", { app: "erggrind", v: 1 }, p);
    n.onErr(e => { dlog("net " + (e && (e.code || e.message) || e)); if (e && e.code === "relay-failed") { this.err = T("Could not reach the connection service. Check the internet connection."); renderWod(); } });
    n.on("hello", (d, p) => { if (this.role === "coach" && d && d.app === "erggrind") { this.seen[p] = Date.now(); this.publish(p); } });
    n.on("ping", (d, p) => { if (this.role === "coach" && d) { this.seen[p] = Date.now(); n.send("pong", { t: d.t, tc: Date.now() }, p); } });
    n.on("pong", (d, p) => { if (p !== this.coach || !d) return; const t = Date.now(), rtt = t - d.t; if (!(rtt >= 0 && rtt < 10000) || !isFinite(d.tc)) return; if (!this.best || rtt <= this.best.rtt * 1.5 || t - this.best.at > 60000) { this.best = { rtt, at: t }; off = d.tc - (d.t + rtt / 2); } });
    n.on("st", (m, p) => this.onSt(m, p)); n.on("d", (d, p) => onLane(d, p));
    n.on("ch", (d, p) => { if (this.role === "athlete" && p === this.coach) { chHear(d); if (CV && (STREAM || $("stView"))) Logo.need(CV.logo, n, p); } });
    n.on("lg", (d, p) => { if (this.role === "coach" ? d && d.ask : p === this.coach && d && !d.ask) Logo.hear(d, n, p, CV && CV.logo); });   // the sponsor's logo, for the stream picture
    n.on("nm", (d, p) => { if (this.role === "athlete" && p === this.coach && d && d.aid === aid) namedByCoach(d); });   // the coach names the athlete on this erg
    n.onJoin(p => { this.peers.add(p); dlog("peer in, relays " + this.relays()); role === "coach" ? this.publish(p) : hello(p); myTick(true); renderWod(); });
    n.onLeave(p => { this.peers.delete(p); delete this.seen[p]; if (p === this.coach) this.coach = null; renderWod(); draw(); });
    this.timer = setInterval(() => {
      if (role === "coach") { if (++this.k % 3 === 0) this.publish(); chSend(true); }
      else if (this.coach && Date.now() - this.heard < 14000) { store("eg_room", { c: code, at: Date.now() }); n.send("ping", { t: Date.now() }, this.coach); }
      else { this.coach = null; hello(); if (Date.now() - this.at > 15000) { const s = this.last; this.connect(code, role); this.last = s; return; } }
      renderWod();
    }, 1500);
    renderAll(); return true;
  }, k: 0,
  host(code) { off = 0; store("eg_room", null); S.code = code || newCode(); save(); this.connect(S.code, "coach"); this.publish(); },
  join(raw) {
    const c = normCode(raw); if (c[0] === "C" && c.length === 4) { S.char = true; save(); chTab(); this.err = T("That is an event code for coaches. Join the event on the Charity tab."); renderWod(); return; } const other = { R: "REPGrind", W: "WODGrind" }[c[0]];
    if (c.length !== 4 || c[0] !== "E") { this.err = other && c.length === 4 ? T("That is a {0} code. Join it in {0}.", other) : T("ERGGrind codes have 4 characters and start with E."); renderWod(); return; }
    S.code = ""; save(); store("eg_room", { c, at: Date.now() }); for (const k in lanes) if (k !== aid) delete lanes[k]; X = { sid: 0, phase: "idle", w: X.w, go: 0 }; my.sid = 0; my.fin = null; this.connect(c, "athlete"); showTab("erg");
  },
  onSt(m, p) {                                                    // only the first coach found decides
    if (this.role !== "athlete" || !m || m.app !== "erggrind" || !m.x) return; if (this.coach && p !== this.coach) return;
    if (p !== this.coach) { this.coach = p; this.last = 0; this.best = null; this.send("ping", { t: Date.now() }, p); if (!off && isFinite(m.sent)) off = m.sent - Date.now(); } this.heard = Date.now(); this.cname = String(m.name || "").slice(0, 20);
    if (m.end) { this.leave(); return; } if (m.sent < this.last) return; this.last = m.sent;
    const x = m.x, n = { sid: Math.floor(+x.sid) || 0, phase: ["idle", "set", "run", "done"].includes(x.phase) ? x.phase : "idle", w: cleanW(x.w), go: +x.go || 0 };
    if (JSON.stringify(n) !== JSON.stringify(X)) setX(n); else if (n.phase !== "idle" && n.phase !== "done" && erg && erg.on && my.sid !== n.sid) programMine();
  },
  leaveNet() { clearInterval(this.timer); if (this.net) { const n = this.net; this.net = null; n.leave(); } },
  leave() { CV = null; store("eg_room", null); if (this.role === "coach") this.send("st", { app: "erggrind", v: 1, end: 1, x: X, sent: Date.now() }); else this.bye(); const n = this.net; this.net = null; clearInterval(this.timer); setTimeout(() => n && n.leave(), 400); this.role = this.code = ""; this.coach = null; off = 0; S.code = ""; save(); for (const k in lanes) if (k !== aid) delete lanes[k]; X = Object.assign({}, X, { phase: X.phase === "done" ? "done" : "idle" }); try { history.replaceState(null, "", location.pathname + (LOCAL ? "?net=local" : "")); } catch (e) { } renderAll(); }
};
let hid = 0; document.addEventListener("visibilitychange", () => { if (document.visibilityState !== "visible") { hid = Date.now(); return; } if (erg || X.phase === "run") awake(); if (Wod.net && Date.now() - hid > 5000) Wod.connect(Wod.code, Wod.role); });

/*{{charity.js}}*/
/*{{guide.js}}*/
/* ================= screens ================= */
const ST = () => ["", T("connected"), T("setting up…"), T("ready"), "", T("rest"), T("finished"), T("stopped"), T("set-up failed"), T("Bluetooth lost")];
function board(w, big) {
  const ls = X.phase === "idle" || X.phase === "set" ? Object.values(lanes).sort((a, b) => a.ci - b.ci) : rank(w, Object.values(lanes)); if (!ls.length) return "";
  const lead = ls[0], ran = X.phase === "run" || X.phase === "done";
  let sty = ""; if (big && innerWidth >= 760 && !lanes[aid]) {      // TV: fit everyone on the screen
    const n = ls.length, c = n > 14 ? 3 : n > 6 ? 2 : 1, rows = Math.ceil(n / c), H = $("lvBody").clientHeight; sty = ` style="grid-template-columns:repeat(${c},minmax(0,1fr));grid-template-rows:repeat(${rows},auto);grid-auto-flow:column;font-size:${Math.max(10, Math.min(34, (H / rows - 32) / 2.75, innerWidth / c / 21)).toFixed(1)}px"`; }
  return `<div class="bd"${sty}>` + ls.map((l, i) => {
    const old = l.id !== aid && Date.now() - l.at > 5000, st = ST()[l.s]; let v = "", ok = "";
    if (ran && l.t > 0 || l.s === 6) { if (timed(w)) v = byCal(w) ? Math.floor(calOf(w, l)) + " cal" : Math.floor(l.d) + " m"; else if (l.s === 6) { v = ft(ftime(w, l), 1); ok = "ok"; } else v = w.u === "m" ? Math.max(0, Math.ceil(total(w, l.m) - l.d)) + " m" : Math.max(0, Math.ceil(total(w, l.m) - l.cal)) + " cal"; }
    else v = `<span style="font-size:.75em;color:${l.s === 3 ? "var(--ok)" : l.s >= 8 ? "var(--warn)" : "var(--mut)"}">${l.s === 3 ? "✓ " : ""}${st}</span>`;
    const sb = []; if (ran && l.t > 0) { if (l.p) sb.push(ft(l.p, 1) + "/" + per(l.m)); if (l.w) sb.push(Math.round(l.w) + " W"); if (l.ch) sb.push(Math.round(l.ch) + " cal/h"); if (l.r) sb.push(Math.round(l.r) + " " + rateU(l.m)); if (l.h) sb.push("♥ " + Math.round(l.h)); if (w.k === "iv" && l.s === 5) sb.push(T("rest") + " " + ft(l.rest)); else if (l.s !== 4 && st) sb.push(st); if (timed(w) && !w.ch && i && score(w, lead) > score(w, l)) sb.push("−" + Math.round(score(w, lead) - score(w, l)) + (byCal(w) ? " cal" : " m")); } else if (l.tri && l.tri.k < 3) sb.push(T("{0} of 3 ergs", l.tri.k)); else if (l.df && l.s < 4) sb.push(T("drag") + " " + l.df);
    if (l.early) sb.push(`<span class="warn">${T("early start")}</span>`); if (old) sb.push(`<span class="warn">${T("no signal")}</span>`);
    return `<div class="br ${l.id === aid ? "me" : ""} ${old ? "old" : ""}"><span class="rk">${ran && l.t > 0 ? placeOf(w, ls, l) : ""}</span><span class="nm"><i style="background:${col(l.ci)}"></i>${esc(l.n)}<small>${MN[l.m]}</small>${big ? "" : under(l.tm)}</span><span class="mv ${ok}">${v}</span>${sb.length ? `<span class="sb">${sb.map(x => `<span>${x}</span>`).join("")}</span>` : ""}${ran && w.k !== "free" ? `<div class="pg"><div style="width:${(prog(w, l) * 100).toFixed(1)}%;background:${col(l.ci)}"></div></div>` : ""}</div>`;
  }).join("") + "</div>";
}
const tile = (v, l) => `<div class="tile"><b>${v}</b><span>${l}</span></div>`;
function tiles(l) { return `<div class="tiles t4">${tile(l.p ? ft(l.p, 1) : "–", T("pace") + " /" + per(l.m))}${tile(l.w ? Math.round(l.w) : "–", "watts")}${tile(l.ch ? Math.round(l.ch) : "–", "cal/h")}${tile(l.r ? Math.round(l.r) : "–", rateU(l.m))}${tile(ft(l.t), T("time"))}${tile(Math.floor(l.d), "m")}${tile(Math.floor(l.cal), "cal")}${tile(l.h || "–", "♥ bpm")}</div>`; }
const paint = (el, h) => { if (el._h !== h) { el._h = h; el.innerHTML = h; } };
let athEd = false;                                                // the athlete row is being edited
const ico = k => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${{ pencil: '<path d="M4 20l1-5L16 4l4 4L9 19z"/>', bin: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/>' }[k]}</svg>`;
function renderErg() {
  const l = erg ? mine() : null; let h = `<h2>${T("Your erg")}</h2>`;
  if (!erg) {
    h += canBle() ? S.paired && !my.err ? `<details style="margin-bottom:10px"><summary class="note">${T("How to connect")}</summary>${How.html()}</details>` : How.html() : `<p class="note bad">${T("This browser can't read the erg. Use Chrome on an Android phone or a computer. You can still coach, join with a WOD Code and watch the leaderboard here.")}</p>`;
    h += `<div class="row">${canBle() ? `<button class="p big" id="eConn" ${my.linking ? "disabled" : ""}>${T("Connect to the erg")}</button>` : ""}</div><details style="margin-top:10px"><summary class="note">${T("No erg here? Try a demo erg")}</summary><div class="row">${["bike", "row", "ski"].map(m => `<button data-demo="${m}">${MN[m]}</button>`).join("")}</div></details>`;
    if (triForm()) h = h.replace("</h2>", "</h2>" + (X.phase === "run" ? `<p class="note bad">${T("Workout goes on. Connect the ergs again: their calories are not lost.")}</p>` : `<p class="note">${T("Bring the phone to each erg in turn, press Connect on its PM5 and pick it here. Then keep the phone close to all three.")}</p>`) + ergList()).replace('data-demo="bike">', 'data-demo3="1">' + T("Try with three demo ergs") + '</button><button data-demo="bike">') + triSex();
  } else {
    const tri = triForm(), need = !tri || triMiss(tri).length;
    h += ergList() + (need && canBle() ? `<div class="row"><button id="eConn" class="${tri ? "p" : ""}" ${my.linking ? "disabled" : ""}>${T("Connect another erg")}</button></div>` : "") + (need && pool.some(g => g.tr.go) ? `<div class="row">${TRI_M.filter(m => !triErg(m)).map(m => `<button data-demo="${m}">Demo ${MN[m]}</button>`).join("")}</div>` : "") + (tri ? triSex() : "") + (l && !tri ? `<div style="margin-top:10px">${tiles(l)}</div>` : "");
  }
  const chip = (n, i) => athEd ? `<span class="ed"><button data-ath="r${i}" title="${T("Edit")}"><span>${esc(n)}${under(teamOf(n))}</span>${ico("pencil")}</button><button class="cx" data-ath="x${i}" aria-label="${esc(T("Remove") + " " + n)}">${ico("bin")}</button></span>` : `<button data-ath="${i}" class="${n === S.name ? "sel" : ""}"><span>${esc(n)}${under(teamOf(n))}</span></button>`;
  h = h.replace("</h2>", () => `</h2><div class="chips ath">${S.names.map(chip).join("")}<button data-ath="+">${T("+ Athlete")}</button>${S.names.length ? `<button data-ath="e" class="${athEd ? "sel" : ""}">${athEd ? T("Done") : T("Edit")}</button>` : ""}</div>`);
  if (my.err) h += `<p class="note bad">${esc(my.err)}</p>`;
  if (erg && my.bad && !isTri(X.w)) h += `<p class="note bad">${T("The workout did not go to the monitor ({0}).", esc(my.bad))}</p><div class="row"><button id="eRetry">${T("Try again")}</button></div>`;
  paint($("ergCard"), h); How.mount();
}
function renderRoom() {
  const c = $("boardCard"), b = board(X.w), a = Wod.role === "athlete"; c.style.display = b || a ? "" : "none"; if (!b && !a) return;
  paint($("boardBox"), `<h2>${T("Leaderboard")}</h2>` + (a ? `<p style="margin:0 0 8px"><b>${X.phase === "idle" ? T("Waiting for the coach's workout") : esc(title(X.w))}</b> <span class="note">${Wod.coach ? (Wod.cname ? T("coach {0}", esc(Wod.cname)) : "") : T("looking for the coach's phone…")}</span></p>` : "") + (b || `<p class="note">${T("Connect your erg to get on the board.")}</p>`));
}
const secs = t => { t = String(t).trim().replace(",", "."); if (/^\d+(\.\d+)?$/.test(t)) return +t * 60; const p = t.split(":").map(Number); return p.some(isNaN) ? NaN : p.reduce((a, b) => a * 60 + b, 0); };   // "20" = 20 minutes, "1:30", "1:00:00"
function renderSetup() {                                          // the coach's workout form
  $("woCard").style.display = isCoach() ? "" : "none"; if (!isCoach()) return; if (CE.on) return renderChForm(); const w = S.w = cleanW(S.w), sel = (k, v) => w[k] === v ? "sel" : "";
  const tri = w.k === "tri", pre = w.k === "iv" ? [["m", 500, 5, 60], ["m", 250, 8, 60], ["s", 60, 8, 60], ["s", 20, 8, 10], ["c", 15, 5, 60]] : [["m", 500], ["m", 1000], ["m", 2000], ["m", 5000], ["s", 60], ["s", 1200], ["c", 50], ["c", 100]];
  $("woBox").innerHTML = `<h2>${T("Workout")}</h2><div class="seg" id="wk">${[["one", T("Single")], ["iv", T("Intervals")], ["free", T("Free")]].map(([k, n]) => `<button data-v="${k}" class="${sel("k", k) || tri && k === "one" ? "sel" : ""}">${n}</button>`).join("")}</div>` + (w.k === "free" ? `<p class="note">${T("No goal: everyone goes until you press End.")}</p>` : `
    <div class="chips">${pre.map(p => `<button data-p="${p.join()}" class="${p[0] === w.u && p[1] === w.v && (p.length < 3 || p[2] === w.n && p[3] === w.r) ? "sel" : ""}">${p.length > 2 ? p[2] + " × " : ""}${amount(p[0], p[1])}</button>`).join("")}<button id="wTri" class="${tri ? "sel" : ""}">Mikko's Triangle</button></div>` + (tri ? triSetup(w) : `
    <div class="seg" id="wu">${[["m", T("Distance")], ["s", T("Time")], ["c", T("Calories")]].map(([k, n]) => `<button data-v="${k}" class="${sel("u", k)}">${n}</button>`).join("")}</div>
    <div class="fld"><span>${w.u === "m" ? T("Metres") : w.u === "s" ? T("Time (min:s)") : T("Calories")}</span><input type="text" id="wv" inputmode="${w.u === "s" ? "text" : "numeric"}" value="${w.u === "s" ? ft(w.v) : w.v}"></div>` + (w.k === "iv" ? `<div class="fld"><span>${T("Rounds")}</span><input type="text" id="wn" inputmode="numeric" value="${w.n}"></div><div class="fld"><span>${T("Rest (min:s)")}</span><input type="text" id="wr" value="${ft(w.r)}"></div>` : "") + (w.u === "s" ? `<div class="seg" id="ws"><button data-v="m" class="${sel("sc", "m")}">${T("Rank by metres")}</button><button data-v="c" class="${sel("sc", "c")}">${T("Rank by calories")}</button></div>` : `<div class="seg" id="wc"><button data-v="pm" class="${sel("clk", "pm")}">${T("Time on the monitor")}</button><button data-v="go" class="${sel("clk", "go")}">${T("Time from GO")}</button></div>`) + (w.u === "c" ? "" : `<label class="sw"><span>${T("BikeErg counts double metres")}<br><span class="note">${T("For mixed machines: 1000 m on the rower or ski is 2000 m on the bike.")}</span></span><input type="checkbox" id="wx" ${w.x2 ? "checked" : ""}></label>`)));
  const up = o => { Object.assign(S.w, o); S.w = cleanW(S.w); save(); renderSetup(); renderErg(); };
  const seg = (id, k) => { const e = $(id); if (e) e.onclick = v => { const b = v.target.closest("button"); if (!b) return; const o = { [k]: b.dataset.v }; if (k === "k" && w.k === "tri") Object.assign(o, { u: "m", v: 2000, n: 5, sc: "m" }); if (k === "u") o.v = { m: 1000, s: 300, c: 50 }[b.dataset.v]; up(o); }; };
  if ($("wTri")) $("wTri").onclick = () => { up({ k: "tri", n: 10, ord: S.w.ord || S.triO }); renderErg(); }; { const o = $("wo"); if (o) o.onchange = () => { S.triO = o.value.split(","); up({ ord: S.triO }); renderErg(); }; }
  seg("wk", "k"); seg("wu", "u"); seg("ws", "sc"); seg("wc", "clk");
  $("woBox").querySelectorAll("[data-p]").forEach(b => b.onclick = () => { const [u, v, n, r] = b.dataset.p.split(","); up(Object.assign(tri ? { k: "one", n: 5, sc: "m" } : {}, { u, v: +v }, n ? { n: +n, r: +r } : {})); });
  const f = (id, k, p) => { const e = $(id); if (e) e.onchange = () => { const v = p(e.value); up(isFinite(v) ? { [k]: v } : {}); }; };
  f("wv", "v", w.u === "s" ? secs : Number); f("wn", "n", Number); f("wr", "r", secs); const x = $("wx"); if (x) x.onchange = () => up({ x2: x.checked });
  renderBtns();
}
function renderBtns() {
  const run = X.phase === "run", same = X.phase === "set" && JSON.stringify(X.w) === JSON.stringify(nextW()), r = Object.values(lanes), ok = r.filter(l => l.s === 3).length;
  paint($("woBtn"), run ? `<div class="row"><button class="big p" id="bLive">${T("Live screen")}</button>${X.w.ch ? `<button class="big p" data-view="stream">${T("Live stream")}</button></div><div class="row">` : ""}<button class="big stop" id="bEnd">${T("End")}</button></div>` : `<div class="row"><button class="big" id="bSend">${T("Send to the ergs")}</button><button class="big p" id="bGo">${T("Start")}</button></div><p class="note">${same && r.length ? T("{0} of {1} ergs ready", ok, r.length) : T("Start also sends the workout if you have not sent it, and counts down {0} s on every phone.", S.cd)}</p>`);
}
function renderWod() {
  let h = `<h2>WOD Code</h2>`;
  if (Wod.role) { const n = Wod.peers.size; h += `<div class="wodbig">${esc(Wod.code)}</div><p class="note">${Wod.role === "coach" ? T("Athletes open ERGGrind on the phone at their erg and join with this code. A phone or TV without an erg shows the leaderboard.") : T("You follow the coach's workout. Your erg is set up for you.")}</p><div class="row">${Wod.role === "coach" ? `<button class="p" id="wShare">${T("Share the code")}</button>` : `<button class="p" id="wLive">${T("Live screen")}</button>`}<button id="wLeave">${Wod.role === "coach" ? T("Close the room") : T("Leave")}</button></div><p class="note" style="margin-top:12px"><span class="dot ${n ? "on" : "wait"}"></span> ${T("{0} other phones connected", n)} · ${T("connection service {0}/{1}", Wod.relays(), RELAYS.length)}</p>`; }
  if (Wod.role === "coach") { const ls = Object.values(lanes).sort((a, b) => a.ci - b.ci); h += `<h2 style="margin-top:16px">${T("Athletes")}</h2>` + (ls.map(l => `<button class="hi" data-nm="${esc(l.id)}"><span><b><i class="cd" style="background:${col(l.ci)}"></i>${esc(l.n)}</b><small>${l.tm ? esc(l.tm) + " · " : ""}${MN[l.m]}${ST()[l.s] ? " · " + ST()[l.s] : ""}</small></span><span>✎</span></button>`).join("") || `<p class="note">${T("Athletes show here when their erg is connected.")}</p>`) + (ls.length ? `<p class="note">${T("Tap a name to change it. It changes on the athlete's phone too.")}</p>` : ""); }
  if (!Wod.role) h += `<p class="note">${T("Several ergs in one workout: the coach makes a code, everyone else joins with it. The coach sets the workout on every erg and starts it.")}</p><div class="row"><button class="p" id="wHost">${T("Make a code (coach)")}</button></div><div class="row"><input id="wCode" class="code" maxlength="4" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="E___"><input type="text" id="wName" maxlength="20" autocomplete="off" placeholder="${T("Athlete's name")}" value="${esc(S.name)}" style="flex:1;min-width:0"><button id="wJoin">${T("Join")}</button></div>`;
  if (Wod.err) h += `<p class="note bad">${esc(Wod.err)}</p>`;
  paint($("wodCard"), h);
  const b = $("wodBadge"); b.style.display = Wod.role && $("runPill").style.display === "none" ? "inline-flex" : "none"; $("ver").style.display = Wod.role ? "none" : ""; b.textContent = (Wod.role === "coach" ? T("COACH") : T("ATHLETE")) + " " + Wod.code + (Wod.role === "coach" ? " · " + Wod.peers.size : Wod.coach ? " ✓" : " …");
}
function openLive() { if (STREAM) return; $("live").classList.add("on"); streamClose(true); Back.sync(); awake(); drawLive(); }
function closeLive() { $("live").classList.remove("on"); Back.sync(); }
function drawLive() {
  if (!$("live").classList.contains("on")) return; const w = X.w, l = lanes[aid], left = (X.go - cnow()) / 1000, run = X.phase === "run", cd = run && left > 0;
  $("live").classList.toggle("noerg", !l); paint($("lvT"), `<b>${X.phase === "idle" ? "ERGGrind" : esc(title(w))}</b>${Wod.code ? " · " + esc(Wod.code) : ""}${l ? "" : zoneKey()}`); paint($("lvClk"), run ? ft(Math.max(0, -left)) : "");
  const c = $("lvCd"), n = Math.ceil(left); c.className = cd ? "on" : run && left > -1 ? "on go" : ""; paint(c, cd ? `<b>${n}</b><span>${esc(title(w))}</span>` : `<b>GO</b>`);
  drawViews(w, l, run ? ft(Math.max(0, -left)) : "");
  $("lvStr").style.display = chView() ? "" : "none"; $("lvEnd").style.display = isCoach() && run ? "" : "none";
}
/*{{views.js}}*/
/*{{back.js}}*/
/*{{pm5look.js}}*/
/*{{tour.js}}*/
function cues() {
  if (X.phase !== "run") return; if (isTri(X.w)) triCues(); const left = (X.go - cnow()) / 1000;
  for (const n of [3, 2, 1]) if (left <= n && left > n - .6) once(n, () => { beep("short"); say(String(n)); });
  if (left <= 0 && left > -1.5) once(0, () => { beep("long"); say(T("Go!")); });
}
let dq = 0; function draw() { if (dq) return; dq = 1; setTimeout(() => { dq = 0; if (Wod.role === "coach") renderWod(); if (!isCoach()) renderChar(); else chStat(); Guide.place(); renderErg(); renderRoom(); renderBtns(); drawLive(); }, 100); }
setInterval(() => { cues(); drawLive(); }, 100); setInterval(draw, 1000);
function showTab(t) { S.tab = t; save(); document.querySelectorAll(".pane").forEach(p => p.classList.toggle("on", p.dataset.t === t)); document.querySelectorAll("#tabbar button").forEach(b => b.classList.toggle("on", b.dataset.t === t)); scrollTo(0, 0); }
function arm(b, f) { if (b.classList.contains("armed")) { b.classList.remove("armed"); f(); } else { b.classList.add("armed"); const t = b.textContent; b.textContent = T("Tap again to end"); setTimeout(() => { if (b.isConnected) { b.classList.remove("armed"); b.textContent = t; } }, 2500); } }
function dlg(msg, o) {                                            // o.team: a second field, the answer is then { n, tm }
  return new Promise(res => {
    const t = "team" in o; $("dlgT").textContent = msg; $("dlgI").style.display = o.input ? "" : "none"; $("dlgI").value = o.val || ""; $("dlgTm").style.display = t ? "" : "none"; $("dlgTm").value = o.team || ""; $("dlgTm").placeholder = T("Team or gym (optional)");
    if (t) $("dlgTeams").innerHTML = [...new Set([...Object.values(S.teams), ...Object.values(lanes).map(l => l.tm)].filter(Boolean))].map(x => `<option value="${esc(x)}">`).join("");
    $("dlgOk").textContent = o.ok || "OK"; $("dlgNo").style.display = o.no ? "" : "none"; $("dlgNo").textContent = o.no && o.no !== true && o.no !== 1 ? o.no : T("Cancel"); $("dlg").classList.add("on"); if (o.input) $("dlgI").focus();
    const end = v => { $("dlg").classList.remove("on"); res(v); }; $("dlgOk").onclick = () => end(t ? { n: cleanName($("dlgI").value), tm: cleanName($("dlgTm").value) } : o.input ? $("dlgI").value.trim() : true); $("dlgNo").onclick = () => end(t ? null : o.none ? null : o.input ? "" : false);
  });
}
const ask = (m, no) => dlg(m, { no }), askWho = (m, val, team) => dlg(m, { input: 1, no: 1, val, team: team || "" }), askText = (m, val) => dlg(m, { input: 1, no: 1, val });
async function athTap(k) {                                         // the same as in REPGrind: a tap chooses, Edit shows a pencil and a bin for everyone
  if (k === "e") { athEd = !athEd; return renderErg(); }
  if (k === "+") { const a = await askWho(T("Name of the athlete")); if (a && a.n) { setTeam(a.n, a.tm); setName(a.n); } return; }
  const n = S.names[+k.replace(/\D/, "")]; if (!n) return;
  if (k[0] === "x") {
    if (!await ask(T("Remove {0} from this phone's list? Results stay in the history.", n), true)) return; S.names = S.names.filter(x => x !== n); delete S.teams[n]; if (!S.names.length) athEd = false;
    if (S.name !== n) { save(); return renderErg(); } S.name = ""; if (S.names.length) return setName(S.names[0]); save(); myTick(true); Wod.publish(); return renderAll();
  }
  if (k[0] !== "r") return setName(n); const a = await askWho(T("Name of the athlete"), n, teamOf(n)); if (!a || !a.n) return;
  setTeam(a.n, a.tm); if (a.n !== n) chRename(n, a.n); setName(a.n, n);
}
async function nameLane(id) {
  const l = lanes[id]; if (!l) return; const was = l.n, a = await askWho(T("Name of the athlete"), was, l.tm), d = { aid: id, ...a }; if (!a || !a.n || !lanes[id]) return;
  if (a.n !== was && chView() && l.nc >= 1) { d.add = await dlg(T("{0} has biked {1} kcal. Is {2} a new rider?", was, Math.floor(l.nc), a.n), { ok: T("New rider"), no: T("Only the name was wrong") }); d.fix = !d.add; }
  if (id === aid) return namedByCoach(d); l.n = a.n; l.tm = a.tm; Wod.send("nm", d, l.peer || undefined); renderAll();
}
document.addEventListener("click", ev => {
  if (!ev.target.closest("#appMenu,#bApps")) $("appMenu").classList.remove("on");
  const b = ev.target.closest("button"); if (!b) return; if (b.dataset.ath) return athTap(b.dataset.ath); if (b.dataset.nm) return nameLane(b.dataset.nm); if (b.dataset.demo) return connectErg(b.dataset.demo);
  const f = { eConn: () => connectErg(), eRetry: () => { my.sid = 0; my.bad = ""; programMine(); }, bSend: sendWorkout, bGo: () => { unlockAudio(); startWorkout(); }, bLive: openLive, wLive: openLive, lvClose: closeLive, bEnd: () => arm(b, endWorkout), lvEnd: () => arm(b, endWorkout), wHost: () => { Wod.host(); }, wJoin: () => { const c = $("wCode").value, n = cleanName($("wName").value); if (n && n !== S.name) setName(n); Wod.join(c); }, wLeave: () => Wod.leave(), wodBadge: () => showTab("wod"), chOffW: () => chSwitch(false), runPill: openLive, bSet: () => showTab("set"), chGo: () => { unlockAudio(); if (CE.step) { up({ step: 0, done: true }); renderChar(); } startWorkout(); }, chEnd: () => arm(b, endWorkout), chLive: openLive, chEdit: () => { showTab("str"); chGoStep(1); }, bApps: () => $("appMenu").classList.toggle("on"), newMore: () => { newOpen = !newOpen; renderPrefs(); }, instGo: install, boardLive: openLive,
    wShare: () => { const u = location.origin + location.pathname + "?wod=" + Wod.code + (LOCAL ? "&net=local" : ""); share(T("Join my ERGGrind workout with the code {0}", Wod.code) + "\n" + u, b); } }[b.id]; if (f) f();
});
$("tabbar").onclick = ev => { const b = ev.target.closest("button"); if (b) showTab(b.dataset.t); };
/* the other Grind apps, installing and what's new: as in REPGrind and WODGrind */
const PAGES = /github\.io$/.test(location.hostname), GRIND = PAGES ? location.origin : "https://rextherunt77.github.io";
const APPS = { Rep: [GRIND + "/repgrind/", "Rep counter – count reps, results, export"], Wod: [GRIND + "/wodgrind/", "Workout timer for coaches"], Met: [GRIND + "/metgrind/", "Camera counts your metcon"], Erg: ["", "Live Concept2 leaderboard"] };
let instEv = null, newOpen = false;
const installed = () => navigator.standalone || matchMedia("(display-mode: standalone)").matches;
addEventListener("beforeinstallprompt", e => { e.preventDefault(); instEv = e; renderPrefs(); });
addEventListener("appinstalled", () => { instEv = null; dlog("installed"); renderPrefs(); });
async function install() { const e = instEv; if (!e) return; instEv = null; e.prompt(); try { await e.userChoice; } catch (x) { } renderPrefs(); }
const newsHTML = l => l.map(([v, en, fi]) => `<div class="nw"><b>${v}</b><ul>${(S.lang === "fi" ? fi : en).map(x => `<li>${esc(x)}</li>`).join("")}</ul></div>`).join("");
function renderPrefs() {
  $("prefCard").innerHTML = `<h2>${T("Setup")}</h2><div class="seg" id="pLang"><button data-v="en" class="${S.lang === "en" ? "sel" : ""}">English</button><button data-v="fi" class="${S.lang === "fi" ? "sel" : ""}">Suomi</button></div><div class="seg" id="pCd">${[5, 10, 20].map(n => `<button data-v="${n}" class="${S.cd === n ? "sel" : ""}">${T("Countdown {0} s", n)}</button>`).join("")}</div><label class="sw">${T("Beeps")}<input type="checkbox" id="pBeep" ${S.beep ? "checked" : ""}></label><label class="sw">${T("Voice")}<input type="checkbox" id="pVoice" ${S.voice ? "checked" : ""}></label>`;
  $("instCard").innerHTML = `<h2>${T("Install")}</h2>` + (installed() ? `<p class="note">${T("ERGGrind is installed on this phone.")}</p>` : instEv ? `<p class="note">${T("Opens full screen from the home screen, like the other Grind apps.")}</p><div class="row"><button class="p" id="instGo">${T("Install app")}</button></div>` : `<p class="note">${T("In Chrome open the ⋮ menu and choose Install app. In Safari: Share, then Add to Home Screen.")}</p>`);
  $("appsCard").innerHTML = `<h2>${T("Grind apps")}</h2>` + ["Rep", "Wod", "Met"].map(k => `<a class="app" href="${APPS[k][0]}">${$("app" + k).querySelector("svg").outerHTML}<div>${$("app" + k).querySelector("b").outerHTML}<small>${T(APPS[k][1])}</small></div></a>`).join("");
  $("newCard").innerHTML = `<h2>${T("What's new")}</h2>` + newsHTML(newOpen ? NEWS : NEWS.slice(0, 3)) + (NEWS.length > 3 ? `<div class="row"><button id="newMore">${newOpen ? T("Show fewer") : T("Show older versions") + " (" + (NEWS.length - 3) + ")"}</button></div>` : "");
  $("helpCard").innerHTML = `<h2>${T("How it works")}</h2><ol class="note" style="padding-left:20px;margin:0"><li>${T("Put a phone at each erg, open ERGGrind and connect to the PM5.")}</li><li>${T("The coach makes a WOD Code and the athletes join with it.")}</li><li>${T("The coach picks the workout and presses Send to the ergs. Each PM5 shows the workout.")}</li><li>${T("Start runs the countdown on every phone. Each monitor's own clock starts from the first pull or pedal stroke.")}</li><li>${T("Keep the page open and the screen on during the workout.")}</li></ol><p class="note">${T("The damper is a lever on the machine, so nobody can set it remotely. The board shows each erg's drag factor.")}</p><div class="row"><button id="tourAgain">${T("Show the tour again")}</button></div>`;
  $("bugCard").innerHTML = `<h2>${T("Problems?")}</h2><p class="note">${T("The app keeps a short log on this phone. Copy it into a message if something goes wrong.")}</p><div class="row"><button id="bugCopy">${T("Copy the log")}</button></div><p class="note">ERGGrind ${VERSION}. ${T("Not made or endorsed by Concept2.")}</p>`;
  $("pLang").onclick = e => { const b = e.target.closest("button"); if (b) { S.lang = b.dataset.v; save(); renderAll(true); } }; $("pCd").onclick = e => { const b = e.target.closest("button"); if (b) { S.cd = +b.dataset.v; save(); renderPrefs(); renderBtns(); } };
  $("pBeep").onchange = e => { S.beep = e.target.checked; save(); }; $("pVoice").onchange = e => { S.voice = e.target.checked; save(); };
  $("bugCopy").onclick = e => share(GrindDiag.report(`ERGGrind ${VERSION}`, [`room ${Wod.role || "-"} ${Wod.code} peers ${Wod.peers.size} relays ${Wod.relays()}`, `ergs ${pool.map(g => `${g.tr.name} ${g.m} ws ${g.ws} type ${g.type}${g.on ? "" : " off"}`).join("; ") || "-"}`, `phase ${X.phase} ${title(X.w)}`], 0), e.target);
}
function renderAll() {
  document.documentElement.lang = S.lang; for (const [t, n] of [["erg", "WOD"], ["res", "Results"], ["hist", "History"], ["wod", "WOD Code"], ["str", "Charity"], ["set", "Setup"]]) $("tb_" + t).textContent = T(n); $("lvClose").textContent = "← " + T("Back"); $("lvStr").textContent = T("Live stream"); if (!$("lvEnd").classList.contains("armed")) $("lvEnd").textContent = T("End"); $("boardLive").textContent = T("Live screen");
  for (const k in APPS) { const e = $("app" + k); if (APPS[k][0]) e.href = APPS[k][0]; e.querySelector("div>small").textContent = T(APPS[k][1]); }
  chTab(); renderErg(); renderRoom(); if (!$("woBox").contains(document.activeElement) || document.activeElement.tagName !== "INPUT") renderSetup(); renderBtns(); renderWod(); if (!$("charCard").contains(document.activeElement)) renderChar(); renderPrefs(); renderEff(); renderRes(); renderHist(); drawLive(); Guide.render();
}
/* update notice, as in REPGrind and WODGrind: never during a workout; Later hides it until the next version */
const vNum = v => String(v).split(/[.-]/).map(Number), vNewer = (a, b) => { const x = vNum(a), y = vNum(b); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); return false; };
let updV = null, updNotes = "";
async function vCheck() {
  if (!PAGES && !qp.get("vcheck")) return;
  try { const r = await fetch("version.json?t=" + Date.now(), { cache: "no-store" }); if (!r.ok) return; const j = await r.json(); if (j && vNewer(j.version, VERSION)) { updV = String(j.version); updNotes = (j.notes || []).slice(0, 3).join(" · "); } } catch (e) { }
  vShow();
}
function vShow() {
  const on = !!updV && load("eg_vskip", "") !== updV && X.phase !== "run" && !(erg && erg.riding); $("updBar").classList.toggle("on", on);
  if (on) { $("updT").textContent = T("ERGGrind {0} is available", updV); $("updN").textContent = updNotes; $("updGo").textContent = T("Update"); $("updLater").textContent = T("Later"); }
  const run = X.phase === "run" && !$("live").classList.contains("on"), p = $("runPill"); p.style.display = run ? "" : "none"; const bd = $("wodBadge"); bd.style.display = Wod.role && !run ? "inline-flex" : "none"; $("ver").style.display = run || Wod.role ? "none" : ""; if (run) p.textContent = "● " + ft(Math.abs(cnow() - X.go) / 1000);
}
$("updGo").onclick = () => location.reload(); $("updLater").onclick = () => { store("eg_vskip", updV); vShow(); };
setTimeout(vCheck, 4000); setInterval(vCheck, 600000); setInterval(vShow, 1000);
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") vCheck(); });
{ const seen = load("eg_seenv", ""); store("eg_seenv", VERSION);   // once after an update; a first visit gets nothing
  const fresh = seen && seen !== VERSION ? NEWS.filter(([v]) => vNewer(v, seen) && !vNewer(v, VERSION)) : [];
  if (fresh.length) setTimeout(() => { if (X.phase !== "run") ask(T("ERGGrind {0}: what's new", VERSION) + "\n\n" + fresh.map(([, en, fi]) => (S.lang === "fi" ? fi : en).map(x => "• " + x).join("\n")).join("\n")); }, 1200); }

chInit(); if (STREAM) S.voice = S.beep = false;
dlog("ERGGrind v" + VERSION);
$("ver").textContent = "v" + VERSION;
{ const o = load("eg_x", null); if (o && (S.code || o.phase === "run" && o.w && o.w.k === "tri" && Date.now() - o.go < 2700e3) && Date.now() - o.at < 3 * 3600e3) { X = { sid: o.sid, phase: o.phase, w: cleanW(o.w), go: o.go }; if (X.phase === "run" && X.go < Date.now()) [3, 2, 1, 0].forEach(n => cued.add(n)); } }
renderAll(); showTab(["erg", "res", "hist", "wod", "str", "set"].includes(S.tab) ? S.tab : "erg");
if (EM && !qp.get("event")) evConnect();
if (qp.get("event") && !STREAM) { const c = normCode(qp.get("event")); if (S.code) Wod.host(S.code); if (EM && EM.code === c) evConnect(); else (async () => { if (!EM || await ask(T("Leave event {0} and join {1}?", EM.code, c), true)) { if (EM) evLeave(); evStart(c); } else evConnect(); })(); try { history.replaceState(null, "", location.pathname + (qp.get("relay") ? "?relay=" + encodeURIComponent(qp.get("relay")) : LOCAL ? "?net=local" : "")); } catch (e) { } }
else if (STREAM) streamStart(); else if (qp.get("wod")) Wod.join(qp.get("wod")); else if (S.code) Wod.host(S.code); else { const r = load("eg_room", null); if (r && Math.abs(Date.now() - r.at) < 3600e3) Wod.join(r.c); }   // a rider who typed the code and reloaded is back in the same room
if (qp.get("demo") && MN[qp.get("demo")]) { S.name = S.name || qp.get("name") || "Demo"; connectErg(qp.get("demo")); }
Tour.auto();
