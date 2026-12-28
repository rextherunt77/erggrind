/* ---- backup file: another phone opens it and becomes the coach's phone that broke, with its room, totals and place in the event ---- */
function bkSave() {
  const d = new Date(), z = n => String(n).padStart(2, "0"), o = { app: "erggrind-backup", v: 1, at: Date.now(), aid, name: S.name, code: Wod.role === "coach" ? Wod.code : "", ce: CE, logo: load("eg_logo", null), em: EM && { ...EM, gyms: { ...EM.gyms, [aid]: evMine() } } };
  saveFile(`erggrind-${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}-${z(d.getHours())}${z(d.getMinutes())}.json`, JSON.stringify(o), "application/json");
}
function bkPick() { const i = document.createElement("input"); i.type = "file"; i.accept = ".json,application/json"; i.onchange = async () => { if (i.files[0]) bkLoad(await i.files[0].text()); }; i.click(); }
async function bkLoad(text) {
  let o = null; try { o = JSON.parse(text); } catch (e) { } const ok = x => x && typeof x === "object" && !Array.isArray(x), num = x => typeof x === "number" && isFinite(x) && x >= 0;
  if (!ok(o) || o.app !== "erggrind-backup" || !ok(o.ce) || typeof o.ce.ev !== "string" || !ok(o.ce.by) || !ok(o.ce.who) || !num(o.ce.eaten) || typeof o.ce.base !== "number" || !Object.values(o.ce.by).every(x => ok(x) && num(x.b) && num(x.l)) || !Object.values(o.ce.who).every(w => ok(w) && [w.b, w.l].every(m => ok(m) && Object.values(m).every(x => Array.isArray(x) && num(x[0]) && typeof x[1] === "string"))) || !/^[a-z0-9]{4,20}$/.test(o.aid)) return ask(T("This is not an ERGGrind backup file."));
  if (busy()) return ask(T("End the workout first."));
  const ce = Object.assign({}, EV0, Object.fromEntries(Object.keys(EV0).map(k => [k, typeof o.ce[k] === typeof EV0[k] ? o.ce[k] : EV0[k]]))), kcal = ce.base + Object.values(ce.by).reduce((s, x) => s + x.b + x.l, 0);
  if (!await ask(T("Saved {0}: {1} kcal. This phone takes the place of the one that saved it, and what is counted here now is replaced. Close ERGGrind on the old phone first.", new Date(o.at).toLocaleString(S.lang === "fi" ? "fi-FI" : "en-GB"), nf(kcal, 0)), true)) return;
  const e = o.em; let em = null; if (ok(e) && /^C[A-Z0-9]{3}$/.test(e.code) && ok(e.cfg) && ok(e.gyms)) em = { code: e.code, main: !!e.main, name: cleanName(e.name), cfg: { rev: 0, by: "", run: String(e.cfg.run || "").slice(0, 12) }, gyms: {} };
  Wod.leaveNet(); clearInterval(evTimer); if (evNet) evNet.leave(); evNet = null; pool.forEach(g => g.drop());
  if (em) { EM = em; evCfg({ ...e.cfg, rev: Math.max(1, +e.cfg.rev || 0) }); for (const id in e.gyms) if (id !== o.aid) evGym(id, e.gyms[id]); ce.back = 1; em = { ...EM, main: e.main && EM.cfg.by === o.aid }; }
  if (/^E[A-Z0-9]{3}$/.test(o.code)) S.code = o.code; if (!S.name) S.name = cleanName(o.name); S.tab = "str"; S.char = true; save(); bkBusy = true;
  try { localStorage.setItem("eg_event", JSON.stringify(ce)); localStorage.setItem("eg_multi", JSON.stringify(em)); localStorage.setItem("eg_aid", JSON.stringify(o.aid)); localStorage.removeItem("eg_mycal"); if (Logo.ok(o.logo)) localStorage.setItem("eg_logo", JSON.stringify({ h: o.logo.h, d: o.logo.d })); } catch (x) { bkBusy = false; return ask(T("Could not save on this phone.")); }
  location.replace(location.pathname + (qp.get("relay") ? "?relay=" + encodeURIComponent(qp.get("relay")) : LOCAL ? "?net=local" : ""));
}
/* after a backup was opened: the other gyms may know newer numbers of this gym than the file. Their total is the floor while the riders'
   phones send theirs again; what an athlete still misses after 20 s was biked on a phone that is gone, and is added by hand */
let bkAth = [];
function bkHear(g) {
  if (!CE.back || !g) return; const cal = chNum(g.cal, 0, 1e8, 0); if (cal > chWhole()) CE.floor = cal; CE.eaten = Math.max(CE.eaten, chNum(g.eaten, 0, 1e7, 0)); chSave();
  if (!bkAth.length && Array.isArray(g.ath)) bkAth = g.ath.slice(0, 20).filter(Array.isArray).map(x => [cleanName(x[0]), chNum(x[1], 0, 1e7, 0)]);
}
setTimeout(() => {
  if (!CE || !CE.back) return; const have = chSum(false), was = CE.who.back || (CE.who.back = { tc: 0, b: {}, l: {} });
  for (const [n, c] of bkAth) { const z = have.find(q => q.n.toLowerCase() === n.toLowerCase()), miss = c - (z ? z.cal : 0); if (miss > 1) { const t = Object.values(CE.who).map(w => w.l[n] || w.b[n]).find(Boolean); const q = was.b[n] || (was.b[n] = [0, t ? t[1] : ""]); q[0] += miss; CE.base += miss; } }
  CE.base += Math.max(0, (CE.floor || 0) - chSumUp()); CE.floor = CE.back = 0; chSave(); chStat();
}, 20000);
