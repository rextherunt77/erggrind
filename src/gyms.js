/* ---- several gyms, one goal: every gym has its own WOD Code and coach; the coaches' phones share an event code ----
   Every phone in the event keeps the newest numbers of every gym and passes them on, so any of them can add up the total, also when
   one is away. The main one only decides the goal. A gym that was offline sends its running total when it is back: nothing is added twice. */
let EM = null, evNet = null;                                        // EM: { code, main, name, cfg: { rev, by, run, gone, goal… }, gyms: { id: { n, cal, eaten, at … } } }
const EVK = ["tu", "goalK", "goalKg", "kind", "g", "k", "title", "sponsor", "link", "food"], evHeard = {}; let evPeers = 0, evTick = 0, evJoined = 0, evTimer = 0, evLast = 0;
const evIn = () => !!EM && !STREAM, evId = () => Math.random().toString(36).slice(2, 10), evSave = () => store("eg_multi", EM);
const evGone = id => (EM.cfg.gone || []).includes(id);
function evMine() {                                                // this gym as the others see it
  const top = t => chSum(t).slice(0, 20).map(z => [z.n, Math.round(z.cal)]), ls = Object.values(lanes).filter(l => Date.now() - l.at < 8000 && l.s === 4);
  evLast = Math.max(evLast + 1, Date.now()); return { n: EM.name, cal: Math.round(chWhole() * 10) / 10, eaten: CE.eaten, at: evLast, r: ls.length, w: Math.round(ls.reduce((s, l) => s + l.w, 0)), ch: Math.round(ls.reduce((s, l) => s + l.ch, 0)), ath: top(false), team: top(true) };
}
function evAll() {                                                 // every gym that counts, this one with its numbers of this moment
  const o = { ...EM.gyms, [aid]: evMine() }; return Object.entries(o).filter(([id, g]) => !evGone(id) && (g.n || g.cal >= 1)).map(([id, g]) => ({ ...g, id, n: g.n || T("Main screen"), on: id === aid || Date.now() - (evHeard[id] || 0) < 9000 }));
}
const evTotal = k => Object.entries(EM.gyms).reduce((s, [id, g]) => id === aid || evGone(id) ? s : s + g[k], evGone(aid) ? 0 : k === "cal" ? chWhole() : CE.eaten);
function evRows(by) {                                              // one name is one gym or team, wherever it was typed; athletes of two gyms stay apart
  const m = new Map(); for (const g of evAll()) for (const [n, c] of by === "gym" ? [[g.n, g.cal]] : by === "team" ? g.team : g.ath) { const k = (by === "athlete" ? g.n + "|" : "") + n.toLowerCase(), z = m.get(k) || { n, cal: 0 }; z.cal += c; m.set(k, z); }
  return [...m.values()];
}
function evGyms() { const m = new Map(); for (const g of evAll()) { const k = g.n.toLowerCase(), z = m.get(k) || { n: g.n, cal: 0, w: 0, ch: 0, r: 0 }; z.cal += g.cal; if (g.on) { z.w += g.w; z.ch += g.ch; z.r += g.r; } m.set(k, z); } return [...m.values()].sort((a, b) => b.cal - a.cal).slice(0, 8); }

/* the main screen's settings; the highest rev is the newest */
function evPush() {                                                // main: tell the goal if it changed
  if (!evIn() || !EM.main) return; const o = Object.fromEntries(EVK.map(k => [k, CE[k]])), old = JSON.stringify(EVK.map(k => EM.cfg[k])); if (EM.cfg.rev && old === JSON.stringify(EVK.map(k => CE[k])) && EM.cfg.by === aid) return;
  Object.assign(EM.cfg, o, { rev: (EM.cfg.rev || 0) + 1, by: aid }); evSave(); evSend(true);
}
function evBump(o) { Object.assign(EM.cfg, o, { rev: (EM.cfg.rev || 0) + 1, by: aid }); evSave(); evSend(true); chSend(true); chStat(); }
function evZero() { Object.assign(CE, { ev: evId(), by: {}, who: {}, base: 0, floor: 0, back: 0, eaten: 0 }); EM.gyms = {}; chSave(); }
function evCfg(c) {
  if (!c || typeof c !== "object" || typeof c.run !== "string" || !c.run || typeof c.by !== "string") return; const rev = chNum(c.rev, 0, 1e9, 0), me = EM.cfg; if (!(rev > (me.rev || 0) || rev === me.rev && c.by > me.by)) return;
  const s = (x, n) => String(x || "").slice(0, n), n = { rev, by: s(c.by, 20), run: s(c.run, 12), gone: (Array.isArray(c.gone) ? c.gone : []).slice(0, 40).map(x => s(x, 20)), tu: c.tu === "kg" ? "kg" : "kcal", goalK: chNum(c.goalK, 10, 1e7, 90000), goalKg: chNum(c.goalKg, .01, 1e4, 25), kind: FOODS[c.kind] ? c.kind : "kuula", g: chNum(c.g, .1, 1e4, 10), k: chNum(c.k, 1, 900, 359), title: s(c.title, 60), sponsor: s(c.sponsor, 60), link: s(c.link, 80), food: s(c.food, 30) };
  if (me.run && n.run !== me.run) evZero();                         // the main screen started everything from zero
  EM.cfg = n; EM.main = n.by === aid; for (const k of EVK) CE[k] = n[k]; evSave(); chSave(); chSend(true); myTick(true); renderSetup();
  if (!$("charCard").contains(document.activeElement) || document.activeElement.tagName !== "INPUT") renderChar();
}
function evGym(id, g) {
  if (id === aid) return bkHear(g); if (typeof id !== "string" || !g) return; id = id.slice(0, 20); const o = EM.gyms[id], at = chNum(g.at, 0, 1e14, 0); if (o && at <= o.at || !o && Object.keys(EM.gyms).length >= 24) return;
  const rows = a => (Array.isArray(a) ? a : []).slice(0, 20).filter(Array.isArray).map(x => [cleanName(x[0]), chNum(x[1], 0, 1e7, 0)]);
  EM.gyms[id] = { n: cleanName(g.n), cal: chNum(g.cal, 0, 1e8, 0), eaten: chNum(g.eaten, 0, 1e7, 0), at, r: chNum(g.r, 0, 99, 0), w: chNum(g.w, 0, 1e5, 0), ch: chNum(g.ch, 0, 1e6, 0), ath: rows(g.ath), team: rows(g.team) }; if (o || Date.now() - at < 60000) evHeard[id] = Date.now();
}
/* own numbers every 1.5 s; everything that is known every 4.5 s, so two gyms that can't reach each other hear it through a third */
function evSend(all, to) {
  if (!evNet || !EM || CE.back && Date.now() - evJoined < 8000) return; const m = { app: "erggrind", run: EM.cfg.run || "", gyms: { [aid]: evMine() } }; if (all) { m.cfg = EM.cfg; m.gyms = { ...EM.gyms, ...m.gyms }; } evNet.send("gy", m, to);
}
function evHear(m) {
  if (!EM || !m || m.app !== "erggrind") return; if (m.cfg) evCfg(m.cfg); if (!EM.cfg.run || m.run !== EM.cfg.run || !m.gyms || typeof m.gyms !== "object") return;
  for (const id of Object.keys(m.gyms).slice(0, 24)) evGym(id, m.gyms[id]); evSave(); chSend(); chStat();
}
function evConnect() {
  if (evNet) { const n = evNet; evNet = null; setTimeout(() => n.leave(), 100); } clearInterval(evTimer); evPeers = 0; evJoined = Date.now(); if (!evIn()) return;
  let n; try { n = evNet = netJoin("C" + EM.code.slice(1)); } catch (e) { dlog("event join failed " + e); return; } const ps = new Set(); let alone = Date.now(); dlog("event " + EM.code);
  n.on("gy", m => { if (evNet === n) evHear(m); }); n.onErr(e => dlog("event net " + (e && (e.code || e.message) || e)));
  n.onJoin(p => { ps.add(p); if (evNet !== n) return; evPeers = ps.size; dlog("event peers " + evPeers); evSend(true, p); chStat(); }); n.onLeave(p => { ps.delete(p); if (evNet !== n) return; evPeers = ps.size; chStat(); });
  evTimer = setInterval(() => { if (ps.size) alone = Date.now(); else if (Date.now() - alone > (EM.main ? 45000 : 20000)) return evConnect(); evSend(++evTick % 3 === 0); chStat(); }, 1500);
}
async function evStart(code) {                                     // no code: make an event, this phone is the main one
  if (!evIn() && code !== undefined) { code = normCode(code); if (code.length !== 4 || code[0] !== "C") return ask(T("Event codes have 4 characters and start with C.")); }
  let name = await dlg(T("Name of your gym? Leave it empty if this screen only adds up the others."), { input: 1, no: 1, none: 1, val: EM && EM.name || "" }); if (name === null) return; name = cleanName(name);
  if (chWhole() >= 1 && !await dlg(T("This phone already has {0} kcal. Count them in the event?", nf(chWhole(), 0)), { ok: T("Count them"), no: T("Start from zero") })) { EM = EM || { gyms: {} }; evZero(); }
  EM = { code: code || "C" + newCode().slice(1), main: !code, name, cfg: code ? { rev: 0, by: "", run: "" } : { rev: 0, by: aid, run: evId(), gone: [] }, gyms: {} }; Object.assign(CE, { on: true, ev: CE.ev || evId(), tb: "gym" }); chSave(); evSave(); evPush();
  if (Wod.role !== "coach") { if (Wod.role) Wod.leave(); Wod.host(); } if (!busy() && !X.w.ch) sendWorkout(); evConnect(); showTab("str"); renderAll(); myTick(true);
}
function evLeave() { const n = evNet; evNet = null; clearInterval(evTimer); EM = null; store("eg_multi", null); if (n) n.leave(); if (CE.tb === "gym") CE.tb = "athlete"; chSave(); chSend(true); renderAll(); }
const evUrl = () => location.origin + location.pathname + "?event=" + EM.code + (LOCAL ? "&net=local" : "") + (qp.get("relay") ? "&relay=" + encodeURIComponent(qp.get("relay")) : "");
function evCard() {
  if (!evIn()) return `<div class="card"><h2>${T("Several gyms, one goal")}</h2><p class="note">${T("Each gym has its own coach and WOD Code. One phone or computer makes the event code, the other coaches join with it.")}</p><div class="row"><button id="evNew">${T("Make an event code")}</button></div><div class="row"><input type="text" id="evCode" maxlength="4" placeholder="C___" autocapitalize="characters" autocomplete="off" aria-label="${T("Event code")}" style="width:7em"><button id="evJoin">${T("Join the event")}</button></div></div>`;
  return `<div class="card"><h2>${T("Event for gyms")}</h2><div class="wodbig" style="font-size:34px">${EM.code}</div><p class="note">${EM.main ? T("This is the main screen: it sets the goal for every gym. Give the code to the other coaches, not to the athletes.") : T("The main screen sets the goal. Your athletes join with your own WOD Code.")}</p><div id="evList"></div><div class="row"><button id="evShare" class="p">${T("Share the event code")}</button><button id="evName">${T("Gym name")} ✎</button></div><div class="row"><button class="stop" id="evLeave">${T("Leave the event")}</button></div></div>`;
}
function evStat() {                                                // the gyms and whether they are heard
  const e = $("evList"); if (!e || !evIn()) return; const v = chView(), ago = id => { const s = Math.round((Date.now() - (evHeard[id] || 0)) / 1000); return !evHeard[id] ? T("not connected") : s < 60 ? T("not heard for {0} s", s) : T("not heard for {0} min", Math.round(s / 60)); }, by = EM.cfg.by, mainOff = !EM.main && EM.cfg.rev && Date.now() - (evHeard[by] || evJoined) > 30000;
  const ls = Object.entries({ ...EM.gyms, [aid]: evMine() }).filter(([id, g]) => g.n || g.cal >= 1 || id === by || id === aid).sort((a, b) => (b[0] === by) - (a[0] === by) || a[1].n.localeCompare(b[1].n));
  const lost = !evPeers, blocked = lost && !EM.main && Date.now() - evJoined > 20000, key = JSON.stringify([ls.map(([id]) => [id, evGone(id)]), EM.main, mainOff, lost, blocked, S.lang]);
  if (e.dataset.k !== key) {                                       // the rows are built only when something is added, so that no tap is lost; the numbers below change in place
    e.dataset.k = key; e.innerHTML = ls.map(([id]) => `<div class="ev ${evGone(id) ? "gone" : ""}"><span class="dot"></span><span></span><span></span>${EM.main && id !== aid ? `<button data-evg="${esc(id)}">${evGone(id) ? T("Count again") : T("Don't count")}</button>` : ""}</div>`).join("")
      + (lost ? `<p class="note ${blocked ? "bad" : ""}">${EM.main ? T("Waiting for the other gyms…") : T("Not connected to the event. Riding goes on and the calories are sent when the connection is back. If this stays, the network may block phone connections: try mobile data.")}</p>` : "")
      + (mainOff ? `<p class="note">${T("The main screen has not been heard. If it is gone for good, this phone can take over. No calories are lost.")}</p><div class="row"><button id="evTake">${T("Take over as the main screen")}</button></div>` : "");
  }
  ls.forEach(([id, g], i) => {
    const on = id === aid || Date.now() - (evHeard[id] || 0) < 9000, [dot, who, sum] = e.children[i].children; dot.className = "dot " + (on ? "on" : "wait");
    paint(who, `<b>${esc(g.n || (id === by ? T("Main screen") : T("Screen")))}</b><small>${[id === aid ? T("this phone") : "", id === by ? T("sets the goal") : "", evGone(id) ? T("not counted") : on ? T("{0} riding", g.r) : ago(id)].filter(Boolean).join(" · ")}</small>`); paint(sum, `<b>${nf(g.cal, 0)}</b> kcal`);
  });
}
async function evTap(b) {
  if (b.dataset.evg) { const id = b.dataset.evg, g = EM.cfg.gone || []; if (!evGone(id) && !await ask(T("Leave {0} out of the total?", EM.gyms[id] && EM.gyms[id].n || "?"), true)) return; evBump({ gone: g.includes(id) ? g.filter(x => x !== id) : [...g, id] }); return; }
  const f = { evNew: () => evStart(), evJoin: () => evStart($("evCode").value), evShare: () => share(T("Bring your gym to our ERGGrind charity ride. Event code {0}", EM.code) + "\n" + evUrl(), b), evTake: async () => { if (await ask(T("Take over as the main screen?"), true)) { EM.main = true; evBump({}); renderChar(); } },
    evName: async () => { const n = cleanName(await askText(T("Name of your gym?"), EM.name)); if (n && EM) { EM.name = n; evSave(); evSend(); chSend(true); chStat(); } }, evLeave: async () => { if (await ask(T("Leave the event? What your gym has biked stays in its total."), true)) evLeave(); } }[b.id]; if (f) f();
}
document.addEventListener("click", e => { const b = e.target.closest("#charCard button"); if (b && (b.dataset.evg || /^ev[A-Z]/.test(b.id))) evTap(b); });
