/* ================= charity ride: every biked calorie becomes food in a pile =================
   Each phone counts the calories its own erg adds, whatever the workout, and sends its running total. The coach's phone adds the
   phones up, keeps the event and tells everyone. ?stream=CODE is the picture for the live stream (web widget in PRISM Live or OBS). */
const STREAM = qp.get("stream") || "";
const TEST = STREAM === "test";                                      // the picture with made-up riders: no connection, nothing is saved
const EV0 = { on: false, ev: "", title: "", link: "", tu: "kcal", goalK: 90000, goalKg: 25, kind: "kuula", sponsor: "", food: "", g: 10, k: 359, eaten: 0, tow: "auto", snd: "on", base: 0, by: {}, who: {}, tb: "athlete" };   // target in kcal or in kg (tu says which one was set), g grams of one piece, k kcal in 100 g, base what the coach corrected by hand
const FOODS = { kuula: ["vihreä kuula", 10, 359], piirakka: ["lihapiirakka", 120, 285], pulla: ["korvapuusti", 70, 334], munkki: ["munkki", 75, 360], rinkeli: ["munkkirinkeli", 60, 400], viineri: ["viineri", 90, 370] };   // name, g of one, kcal in 100 g: starting points, the coach corrects them
/*{{gyms.js}}*/
/*{{backup.js}}*/
/*{{boing.js}}*/
let CE = null, CS = null, CV = null, chAt = 0;                      // CE the coach's event, CS what this phone has biked, CV what the coach says
const chNum = (x, a, b, d) => { x = +x; return isFinite(x) ? Math.min(b, Math.max(a, x)) : d; };
const chSumUp = () => CE.base + Object.values(CE.by).reduce((s, x) => s + x.b + x.l, 0), chWhole = () => Math.max(chSumUp(), CE.floor || 0);
const chGoal = () => CE.tu === "kg" ? CE.goalKg * CE.k * 10 : CE.goalK;
const chFull = v => v && Object.assign(v, { goal: v.goalK / v.k / 10 });      // the same target in kg
const chView = any => any || isCoach() ? CE.on || any ? chFull({ on: 1, ...(evIn() ? { gy: evGyms() } : {}), ev: CE.ev, title: CE.title, link: CE.link, tu: CE.tu, goalK: chGoal(), kind: CE.kind, sponsor: CE.sponsor, food: CE.food || T(FOODS[CE.kind][0]), g: CE.g, k: CE.k, eaten: evIn() ? evTotal("eaten") : CE.eaten, tow: CE.tow, snd: CE.snd, cal: evIn() ? evTotal("cal") : chWhole() }) : null : CV;
const chGoalText = v => v.tu === "kg" ? nf(v.goal, v.goal % 1 ? 1 : 0) + " kg" : nf(v.goalK, 0) + " kcal";
function renderChForm() {                                         // the WOD tab while the charity goal is on: nothing more to set up
  $("woBox").innerHTML = `<h2>${T("Workout")}</h2><p style="font-size:20px;margin:4px 0"><b>${esc(title({ ch: 1 }))}</b></p><p class="note">${T("Every erg rides freely towards the shared goal. Riders can swap at any time.")}</p>${evIn() && !EM.main ? "" : `<div class="row"><button id="chEdit">${T("Change the goal")}</button></div>`}`; renderBtns();
}
const chKg = (v, cal) => cal / v.k / 10;                            // kcal -> kg of food
function chInit() { CE = Object.assign({}, EV0, load("eg_event", {})); if (!FOODS[CE.kind]) CE.kind = "kuula"; if (!CE.by || typeof CE.by !== "object") CE.by = {}; if (!CE.who || typeof CE.who !== "object") CE.who = {}; CS = Object.assign({ ev: "", tc: 0, by: {} }, load("eg_mycal", {})); const m = STREAM ? null : load("eg_multi", null); EM = m && m.code && m.cfg && m.gyms ? m : null; if (CE.tb === "gym" && !EM && !TEST) CE.tb = "athlete"; }
const chSave = () => store("eg_event", CE);
function chMine() { const v = chView(); if (!v) return null; if (CS.ev !== v.ev) { CS = { ev: v.ev, tc: 0, by: {} }; store("eg_mycal", CS); } return CS; }
function chAdd(c) { const m = chMine(); if (!m || !(c > 0)) return; m.tc += c; m.by[S.name] = (m.by[S.name] || 0) + c; store("eg_mycal", m); }   // saved at once, so a reload loses nothing
function chLane() { const m = chMine(); return m ? { ev: m.ev, tc: m.tc, nc: m.by[S.name] || 0 } : {}; }
/* who biked how much: a phone sends all its athletes ([name, kcal, team]), the coach's phone keeps them also after they leave */
const chBy = () => { const m = chMine(); return m ? Object.entries(m.by).slice(-40).map(([n, c]) => [n, Math.round(c * 10) / 10, teamOf(n)]) : undefined; };
function chRename(a, b) { const m = chMine(); if (!m || a === b || !m.by[a]) return; m.by[b] = (m.by[b] || 0) + m.by[a]; delete m.by[a]; store("eg_mycal", m); }
function chWho(id, tc, by) {
  if (!Array.isArray(by)) return; const w = CE.who[id] || (CE.who[id] = { tc: 0, b: {}, l: {} }), put = (to, n, c, t) => { const z = to[n] || (to[n] = [0, ""]); z[0] += c; z[1] = t; };
  if (tc < w.tc) for (const n in w.l) put(w.b, n, w.l[n][0], w.l[n][1]);   // the phone lost its memory: keep what it had
  w.tc = tc; w.l = {}; for (const x of by.slice(0, 40)) if (Array.isArray(x) && cleanName(x[0])) { const n = cleanName(x[0]); put(w.l, n, chNum(x[1], 0, 1e6, 0), cleanName(x[2])); if (w.b[n]) w.b[n][1] = cleanName(x[2]); }
}
function chSum(team) {                                              // the athletes or teams of this room, most first
  const sum = new Map(); for (const w of Object.values(CE.who)) for (const o of [w.b, w.l]) for (const n in o) { const name = team ? o[n][1] : n, k = name.toLowerCase(), z = sum.get(k) || { n: name, cal: 0 }; z.cal += o[n][0]; sum.set(k, z); }
  return [...sum.values()].sort((a, b) => b.cal - a.cal);
}
function chBoard() {                                                // { by: "gym", "team" or "athlete", rows: [{ n, cal }] }, most first; n "" is riders without a team
  if (TEST || !isCoach()) return CV && CV.bd || { by: "athlete", rows: [] };
  const by = ["team", "gym"].includes(CE.tb) ? CE.tb : "athlete";
  return { by, rows: (evIn() ? evRows(by) : chSum(by === "team")).filter(z => z.cal >= 1).sort((a, b) => b.cal - a.cal || (a.n < b.n ? -1 : 1)).slice(0, 20) };
}
const chName = (n, by) => n || (by === "team" ? T("No team") : "?");
function chTake(id, ev, tc, by) {                                       // coach: a phone's running total; it only drops if that phone lost its memory
  if (!isCoach() || !CE.on || ev !== CE.ev) return; tc = chNum(tc, 0, 1e6, 0); chWho(id, tc, by); const x = CE.by[id] || (CE.by[id] = { b: 0, l: 0 }); if (tc === x.l) { if (by) { chSave(); chStat(); } return; }
  if (tc < x.l) x.b += x.l; x.l = tc; chSave(); chSend(); chStat();
}
function chSend(force) { if (Wod.role !== "coach") return; if (!force && Date.now() - chAt < 400) return; chAt = Date.now(); const v = chView(); Wod.send("ch", v ? { ...v, bd: chBoard() } : { on: 0 }); }
function chHear(m) {                                                // everyone else: the event as the coach tells it
  if (!m || !m.on || typeof m.ev !== "string") CV = null;
  else CV = chFull({ on: 1, tu: m.tu === "kg" ? "kg" : "kcal", ev: m.ev.slice(0, 12), title: String(m.title || "").slice(0, 60), link: String(m.link || "").slice(0, 80), food: String(m.food || "").slice(0, 30), sponsor: String(m.sponsor || "").slice(0, 60), kind: FOODS[m.kind] ? m.kind : "kuula", goalK: chNum(m.goalK, 10, 1e7, 90000), g: chNum(m.g, .1, 1e4, 10), k: chNum(m.k, 1, 900, 359), eaten: chNum(m.eaten, 0, 1e7, 0), tow: ["on", "off"].includes(m.tow) ? m.tow : "auto", snd: ["soft", "off"].includes(m.snd) ? m.snd : "on", cal: chNum(m.cal, 0, 1e8, 0), gy: Array.isArray(m.gy) ? m.gy.slice(0, 8).map(x => ({ n: cleanName(x && x.n), cal: chNum(x && x.cal, 0, 1e8, 0), w: chNum(x && x.w, 0, 1e5, 0), ch: chNum(x && x.ch, 0, 1e6, 0), r: chNum(x && x.r, 0, 99, 0) })) : null, bd: { by: m.bd && ["team", "gym"].includes(m.bd.by) ? m.bd.by : "athlete", rows: (m.bd && Array.isArray(m.bd.rows) ? m.bd.rows : []).slice(0, 20).map(x => ({ n: cleanName(x && x.n), cal: chNum(x && x.cal, 0, 1e8, 0) })) } });
  chStat();
}
const nf = (x, d) => x.toLocaleString(S.lang === "fi" ? "fi-FI" : "en-GB", { minimumFractionDigits: d, maximumFractionDigits: d });
function chLine(v) { const kg = chKg(v, v.cal), n = Math.floor(kg * 1000 / v.g + 1e-9); return { kg, n, left: Math.max(0, n - v.eaten), owe: Math.max(0, Math.ceil(v.eaten * v.g * v.k / 100 - v.cal)) }; }
function chStat() {
  const v = chView(), e = $("chStat"); if (!e || !v) return; const x = chLine(v);
  paint(e, `<div class="tiles"><div class="tile"><b>${nf(v.cal, 0)}</b><span>kcal / ${nf(v.goalK, 0)}</span></div><div class="tile"><b>${nf(x.kg, 2)}</b><span>kg / ${nf(v.goal, 1)}</span></div><div class="tile"><b>${nf(x.n, 0)}</b><span>${T("pieces")} / ${nf(v.goalK / v.k * 100 / v.g, 0)}</span></div></div><p class="note">${x.owe ? T("Eaten {0}, still to bike {1} kcal", nf(v.eaten, 0), nf(x.owe, 0)) : T("Eaten {0}, still to eat {1}", nf(v.eaten, 0), nf(x.left, 0))}</p>`);
  const t = $("chTeam"); if (t) { const d = chBoard(), top = d.rows.length ? d.rows[0].cal : 1; paint(t, d.rows.map((z, i) => `<div class="tb"><span>${i + 1}. <b>${esc(chName(z.n, d.by))}</b></span><span><b>${nf(Math.floor(chKg(v, z.cal) * 1000 / v.g + 1e-9), 0)}</b> ${T("pieces")} · ${nf(z.cal, 0)} kcal</span><i style="width:${(100 * z.cal / top).toFixed(1)}%"></i></div>`).join("") || `<p class="note">${T("Shows here when someone has biked.")}</p>`); }
  evStat(); const b = $("chBtns"); if (b && b.dataset.p !== X.phase) { b.dataset.p = X.phase; b.innerHTML = `<div class="row">${X.phase === "run" ? `<button class="p" id="chLive">${T("Live screen")}</button><button class="stop" id="chEnd">${T("End")}</button>` : `<button class="p big" id="chGo">${T("Start the ride")}</button>`}</div>`; }   // redrawn only when the phase changes, so no tap is lost
}
const chOpen = {};
function renderChar() {
  const c = $("charCard"), card = (h, x, id) => `<div class="card"${id ? ` id="${id}"` : ""}><h2>${T(h)}</h2>${x}</div>`;
  if (!isCoach()) { const on = !!CV; if (c.dataset.a !== String(on)) { c.dataset.a = on; c.innerHTML = on ? card("Charity ride", '<div id="chStat"></div>') + card("Who earned the most", '<div id="chTeam"></div>') : card("Charity stream", `<p class="note">${T("The coach turns this on. The total shows here.")}</p>`); } return chStat(); }
  delete c.dataset.a;
  const f = (id, l, v, mode) => `<div class="fld"><span>${l}</span><input type="text" id="${id}" ${mode ? 'inputmode="decimal"' : 'style="width:55%"'} value="${esc(v)}"></div>`;
  c.innerHTML = card("Charity stream", `<label class="sw"><span>${T("Turn biked calories into food")}<br><span class="note">${T("All ergs count, in every workout and also without one.")}</span></span><input type="checkbox" id="chOn" ${CE.on ? "checked" : ""}></label>` + (CE.on ? `<div id="chStat"></div><div id="chBtns"></div>
    <div class="row"><button class="p" data-eat="1">${T("+1 eaten")}</button><button data-eat="5">+5</button><button data-eat="-1">−1</button></div>
    <details id="chDone"><summary class="note">${T("Set what is already done")}</summary><p class="note">${T("If a phone crashed or its data is gone, type the totals here. Counting goes on from them.")}${evIn() ? " " + T("In an event, type only what your own gym has done.") : ""}</p>${f("chDoneV", CE.tu === "kg" ? T("Done (kg)") : T("Done (kcal)"), "", 1)}${f("chDoneE", T("Eaten (pieces)"), "", 1)}<div class="row"><button class="p" id="chSet">${T("Set")}</button></div></details>` : `<div class="row"><button id="chTry">${T("Try with test data")}</button></div><p class="note">${T("Shows the stream picture with made-up riders for a minute. Nothing is saved.")}</p>`)) + (CE.on ? card("Goal and food", evIn() && !EM.main ? `<p style="margin:4px 0"><b>${chGoalText(chView())} · ${esc(chView().food)}</b></p><p class="note">${T("The main screen of the event sets these.")}</p>` : `<div class="seg" id="chTu"><button data-v="kcal" class="${CE.tu === "kg" ? "" : "sel"}">${T("Target in kcal")}</button><button data-v="kg" class="${CE.tu === "kg" ? "sel" : ""}">${T("Target in kg")}</button></div>${CE.tu === "kg" ? f("chGoal", T("Target (kg)"), CE.goalKg, 1) : f("chGoal", T("Target (kcal)"), CE.goalK, 1)}<p class="note" id="chMeans"></p><div class="chips" id="chKind">${Object.keys(FOODS).map(k => `<button data-v="${k}" class="${CE.kind === k ? "sel" : ""}">${T(FOODS[k][0])}</button>`).join("")}</div><details id="chMore"><summary class="note">${T("Title, sponsor, weights and reset")}</summary><p class="note">${T("Weights and calories are estimates. Weigh a few pieces and check the package.")}</p>${f("chTitle", T("Title"), CE.title)}${f("chSponsor", T("Sponsor"), CE.sponsor)}${f("chLink", T("Donation link"), CE.link)}${f("chFood", T("Food"), CE.food || T(FOODS[CE.kind][0]))}${f("chG", T("One piece (g)"), CE.g, 1)}${f("chK", T("kcal in 100 g"), CE.k, 1)}<div class="row"><button class="stop" id="chNew">${T("Start from zero")}</button></div></details>`, "chGoalCard")
    + card("Stream picture", `<div class="row"><button id="chShare">${T("Share the stream link")}</button><button id="chOpen">${T("Open the stream view")}</button></div><p class="note">${T("Add the link as a web widget in PRISM Live or as a browser source in OBS.")}</p>
    <div class="note">${T("Food towers on the stream")}</div><div class="seg" id="chTow">${[["auto", "Now and then"], ["on", "Always"], ["off", "Off"]].map(([k, n]) => `<button data-v="${k}" class="${CE.tow === k ? "sel" : ""}">${T(n)}</button>`).join("")}</div><div class="note" style="margin-top:12px">${T("Boing when food lands")}</div><div class="seg" id="chSnd">${[["on", "Loud"], ["soft", "Quiet"], ["off", "Off"]].map(([k, n]) => `<button data-v="${k}" class="${CE.snd === k ? "sel" : ""}">${T(n)}</button>`).join("")}</div><p class="note">${T("If the stream view is silent in a browser, tap it once.")}</p><div class="row"><button id="chTry">${T("Try with test data")}</button></div><p class="note">${T("Shows the stream picture with made-up riders for a minute. Nothing is saved.")}</p>`)
    + card("Who earned the most", `<div class="seg" id="chTb">${evIn() ? `<button data-v="gym" class="${CE.tb === "gym" ? "sel" : ""}">${T("Gyms")}</button>` : ""}<button data-v="athlete" class="${CE.tb === "athlete" ? "sel" : ""}">${T("Athletes")}</button><button data-v="team" class="${CE.tb === "team" ? "sel" : ""}">${T("Teams")}</button></div><div id="chTeam"></div><p class="note">${T("Set a team by tapping the athlete's name on the WOD Code tab.")}</p>`)
    + evCard() : "")
    + card("Backup", `<p class="note">${T("Totals are saved on this phone all the time. In an event every coach's phone also keeps every gym's total. A file is for the case that this phone breaks: open it on another phone, and that phone takes its place.")}</p><div class="row">${CE.on ? `<button id="bkSave">${T("Save a backup file")}</button>` : ""}<button id="bkLoad">${T("Open a backup file")}</button></div>`);
  const num = s => parseFloat(String(s).replace(/\s/g, "").replace(",", ".")), up = o => { Object.assign(CE, o); chSave(); evPush(); chSend(true); chStat(); means(); if (CE.on && !$("woBox").contains(document.activeElement)) renderSetup(); drawLive(); };
  const means = () => { const e = $("chMeans"), v = chView(); if (e && v) e.textContent = T("{0} kcal = {1} kg = {2} pieces of {3}", nf(v.goalK, 0), nf(v.goal, 1), nf(v.goalK / v.k * 100 / v.g, 0), v.food); };
  $("chOn").onchange = e => { try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (x) { } up({ on: e.target.checked, ev: CE.ev || Math.random().toString(36).slice(2, 10) }); renderChar(); renderSetup(); myTick(true); if (CE.on ? !busy() : X.w.ch && X.phase === "set") CE.on ? sendWorkout() : endWorkout(); else if (!CE.on && X.w.ch && X.phase === "run") endWorkout(); };
  $("chTry").onclick = chTest; if ($("bkSave")) $("bkSave").onclick = bkSave; $("bkLoad").onclick = bkPick;
  if (!CE.on) return;
  for (const [id, k, n] of [["chTitle", "title", 60], ["chSponsor", "sponsor", 60], ["chLink", "link", 80], ["chFood", "food", 30]]) if ($(id)) $(id).onchange = e => up({ [k]: e.target.value.trim().slice(0, n) });
  for (const [id, k, a, b] of [CE.tu === "kg" ? ["chGoal", "goalKg", .01, 1e4] : ["chGoal", "goalK", 10, 1e7], ["chG", "g", .1, 1e4], ["chK", "k", 1, 900]]) if ($(id)) $(id).onchange = e => { up({ [k]: chNum(num(e.target.value), a, b, CE[k]) }); e.target.value = CE[k]; };
  $("chSet").onclick = () => {                                     // the total becomes what was typed; an empty field stays as it is
    const a = num($("chDoneV").value), e = num($("chDoneE").value), o = {}; if (a >= 0) { o.base = (CE.tu === "kg" ? a * CE.k * 10 : a) - (chSumUp() - CE.base); o.floor = 0; } if (e >= 0) o.eaten = Math.round(e);
    if (!("base" in o) && !("eaten" in o)) return; up(o); dlog("already done set by hand: " + chWhole() + " kcal, eaten " + CE.eaten); chOpen.chDone = false; renderChar();
  };
  c.querySelectorAll("details").forEach(d => { d.open = !!chOpen[d.id]; d.ontoggle = () => { chOpen[d.id] = d.open; }; });
  $("chTb").onclick = e => { const b = e.target.closest("button"); if (b) { up({ tb: b.dataset.v }); renderChar(); } };
  if ($("chTu")) $("chTu").onclick = e => { const b = e.target.closest("button"); if (!b || b.dataset.v === CE.tu) return; const v = chView(); up(b.dataset.v === "kg" ? { tu: "kg", goalKg: Math.round(v.goal * 10) / 10 } : { tu: "kcal", goalK: Math.round(v.goalK) }); renderChar(); };
  $("chSnd").onclick = e => { const b = e.target.closest("button"); if (b) { up({ snd: b.dataset.v }); renderChar(); } };
  $("chTow").onclick = e => { const b = e.target.closest("button"); if (b) { up({ tow: b.dataset.v }); renderChar(); } };
  if ($("chKind")) $("chKind").onclick = e => { const b = e.target.closest("button"); if (!b) return; const k = b.dataset.v; up({ kind: k, food: "", g: FOODS[k][1], k: FOODS[k][2] }); renderChar(); };
  c.querySelectorAll("[data-eat]").forEach(b => b.onclick = () => up({ eaten: Math.max(0, CE.eaten + +b.dataset.eat) }));
  const url = () => location.origin + location.pathname + "?stream=" + Wod.code + "&lang=" + S.lang + (LOCAL ? "&net=local" : "") + (qp.get("relay") ? "&relay=" + encodeURIComponent(qp.get("relay")) : "");
  const room = () => { if (Wod.role !== "coach") Wod.host(); };
  $("chShare").onclick = e => { room(); share(url(), e.target); }; $("chOpen").onclick = () => { room(); window.open(url(), "_blank"); };
  if ($("chNew")) $("chNew").onclick = e => arm(e.target, async () => { if (evIn()) { if (await ask(T("This sets every gym in the event to zero. Go on?"), true)) { evZero(); evBump({ run: evId() }); renderChar(); myTick(true); } return; } up({ ev: Math.random().toString(36).slice(2, 10), by: {}, who: {}, base: 0, floor: 0, eaten: 0 }); renderChar(); myTick(true); });
  chStat(); means();
}

/* ---- the stream picture: transparent, a jar of kuulat that fills as people bike ---- */
const Pile = {
  shown: 0, n: 0, b: [], key: "",
  sprite(r, kind) {                                               // drawn here: sugar-coated green jelly, meat pie or cinnamon bun, four of each
    const px = Math.max(4, Math.ceil(r * 2 * this.dpr)), blob = (g, R, f) => { g.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * Math.PI * 2, d = R * f(a); g.lineTo(R + Math.cos(a) * d, R + Math.sin(a) * d); } g.closePath(); };
    return [0, 1, 2, 3].map(s => {
      const c = document.createElement("canvas"); c.width = c.height = px; const g = c.getContext("2d"), R = px / 2, rad = (...st) => { const q = g.createRadialGradient(R * .7, R * .6, R * .1, R, R, R); st.forEach(([o, k]) => q.addColorStop(o, k)); return q; };
      if (kind === "kuula") {
        const h = 96 + s * 4, l = 34 + s * 2; g.fillStyle = rad([0, `hsl(${h - 10} 72% ${l + 32}%)`], [.55, `hsl(${h} 68% ${l + 6}%)`], [1, `hsl(${h + 8} 72% ${l - 16}%)`]); g.beginPath(); g.arc(R, R, R * .97, 0, 7); g.fill(); g.globalCompositeOperation = "source-atop"; g.fillStyle = "#ffffff70";
        for (let i = 0, m = Math.min(90, px * 1.5); i < m; i++) { const a = Math.random() * 7, d = Math.sqrt(Math.random()) * R; g.fillRect(R + Math.cos(a) * d, R + Math.sin(a) * d, Math.max(.7, px / 40), Math.max(.7, px / 40)); }
        return c;
      }
      g.translate(R, R); g.rotate([-.5, .35, -.1, .7][s]); g.translate(-R, -R); const l = s * 2;
      if (kind === "piirakka") {                                  // a half-moon meat pie, fried golden, with a crimped edge
        g.translate(0, R * .28); g.scale(1, .82); const half = (k, n) => { g.beginPath(); g.moveTo(R - R * k, R * 1.2); for (let i = 0; i <= 40; i++) { const a = Math.PI + i / 40 * Math.PI; g.lineTo(R + Math.cos(a) * R * k * (1 + n * Math.abs(Math.sin(i * .95))), R * 1.2 + Math.sin(a) * R * 1.15 * k * (1 + n * Math.abs(Math.sin(i * .95)))); } g.quadraticCurveTo(R, R * 1.55, R - R * k, R * 1.2); g.closePath(); };
        half(.93, .05); g.fillStyle = `hsl(28 66% ${32 + l}%)`; g.fill(); half(.8, 0); g.fillStyle = rad([0, `hsl(37 78% ${64 + l}%)`], [.6, `hsl(31 70% ${48 + l}%)`], [1, `hsl(26 66% ${36 + l}%)`]); g.fill();
        g.strokeStyle = "#5a2c0c80"; g.lineWidth = Math.max(.6, px / 45); for (let i = 1; i < 12; i++) { const a = Math.PI + i / 12 * Math.PI; g.beginPath(); g.moveTo(R + Math.cos(a) * R * .8, R * 1.2 + Math.sin(a) * R * .92); g.lineTo(R + Math.cos(a) * R * .92, R * 1.2 + Math.sin(a) * R * 1.06); g.stroke(); }
      } else if (kind === "munkki" || kind === "rinkeli") {        // a sugared doughnut, with or without the hole
        blob(g, R, a => .94 + .02 * Math.sin(a * 3 + s)); g.fillStyle = rad([0, `hsl(33 72% ${58 + l}%)`], [.6, `hsl(28 66% ${44 + l}%)`], [1, `hsl(24 64% ${29 + l}%)`]); g.fill();
        g.globalCompositeOperation = "source-atop"; if (kind === "munkki") { g.strokeStyle = "#f3cf94b0"; g.lineWidth = px / 11; g.beginPath(); g.arc(R, R * .1, R * 1.28, .5, 2.64); g.stroke(); }
        g.fillStyle = "#fff8e8e0"; for (let i = 0, m = Math.min(80, px * 1.2), k = Math.max(.8, px / 34); i < m; i++) { const a = Math.random() * 7, d = Math.sqrt(Math.random()) * R * .9; g.fillRect(R + Math.cos(a) * d, R + Math.sin(a) * d, k, k); }
        if (kind === "rinkeli") { g.strokeStyle = "#6b3812a0"; g.lineWidth = px / 18; g.beginPath(); g.arc(R, R, R * .33, 0, 7); g.stroke(); g.globalCompositeOperation = "destination-out"; g.beginPath(); g.arc(R, R, R * .3, 0, 7); g.fill(); }
      } else if (kind === "viineri") {                            // a danish: layers, jam in the middle, icing over it
        blob(g, R, a => .91 + .045 * Math.sin(a * 4 + s)); g.fillStyle = rad([0, `hsl(37 78% ${64 + l}%)`], [.65, `hsl(31 70% ${50 + l}%)`], [1, `hsl(26 66% ${34 + l}%)`]); g.fill();
        g.strokeStyle = "#8a4a16a0"; g.lineWidth = Math.max(.6, px / 34); for (const d of [.78, .62]) { g.beginPath(); g.arc(R, R, R * d, d * 4, d * 4 + 5.4); g.stroke(); }
        g.fillStyle = "#b81f35"; g.beginPath(); g.arc(R, R, R * .4, 0, 7); g.fill(); g.fillStyle = "#e8606f"; g.beginPath(); g.arc(R * .88, R * .86, R * .12, 0, 7); g.fill();
        g.strokeStyle = "#fffdf6"; g.lineWidth = Math.max(.9, px / 17); g.lineCap = g.lineJoin = "round"; g.beginPath(); for (let i = 0; i < 8; i++) g.lineTo(R * (.42 + i * .165), R * (i % 2 ? 1.42 : .58)); g.stroke();
      } else {                                                    // a cinnamon bun: swirl and pearl sugar
        blob(g, R, a => .92 + .04 * Math.sin(a * 3 + s)); g.fillStyle = rad([0, `hsl(35 76% ${62 + l}%)`], [.65, `hsl(29 68% ${46 + l}%)`], [1, `hsl(24 64% ${32 + l}%)`]); g.fill();
        g.strokeStyle = "#5b2a0cc0"; g.lineWidth = Math.max(.8, px / 16); g.lineCap = "round"; g.beginPath(); for (let i = 0; i < 70; i++) { const a = i * .24, d = R * (.06 + i * .0105); g.lineTo(R + Math.cos(a) * d, R + Math.sin(a) * d); } g.stroke();
        g.fillStyle = "#fffdf6"; for (let i = 0; i < 16; i++) { const a = i * 2.4 + s, d = R * (.2 + (i % 5) * .13), k = Math.max(.9, px / 17); g.fillRect(R + Math.cos(a) * d, R + Math.sin(a) * d, k, k * .8); }
      }
      return c;
    });
  },
  setup(v) {                                                      // sized so that the target fills the jar
    const cv = $("pile"), W = cv.clientWidth, H = cv.clientHeight, goal = Math.max(1, Math.min(4000, Math.round(v.goal * 1000 / v.g))), key = [W, H, goal, v.kind].join(); if (key === this.key || !W || !H) return; this.key = key;
    this.dpr = Math.min(2, devicePixelRatio || 1); cv.width = W * this.dpr; cv.height = H * this.dpr; this.scale = v.goal * 1000 / v.g / goal; this.W = W; this.H = H;
    this.r = Math.min(W / 5, H / 5, Math.sqrt((W - 8) * H * .65 / (goal * Math.PI))); this.look = ({ kuula: 1, piirakka: 1.4 }[v.kind] || 1.08); this.img = this.sprite(this.r * this.look, v.kind); this.e = 4 + this.r * (this.look - 1) * .7; this.cap = Math.ceil(goal * 1.06);
    this.bg = document.createElement("canvas"); this.bg.width = cv.width; this.bg.height = cv.height; this.lay(this.n);
  },
  lay(n) {                                                        // a pile already at rest, for what was done before this page opened
    const { W, H, r, e } = this, w = W - 2 * e, cols = Math.max(1, Math.floor(w / (2 * r))), gap = w / cols, o = [], rnd = Math.random;
    for (let j = 0; j < 4 * this.cap / cols + 4; j++) { const odd = j % 2 && cols > 1; for (let i = 0; i < cols - (odd ? 1 : 0); i++) { const x = e + gap * (i + .5 + (odd ? .5 : 0)); o.push({ x, y: H - e - r - j * r * Math.sqrt(Math.max(1, 4 - (gap / r) * (gap / r) / 4)), o: j + rnd() * .5 + Math.min(12, H / r / 9) * Math.pow(Math.abs(x - W / 2) / (w / 2), 1.6) }); } }
    o.sort((a, b) => a.o - b.o); this.b = o.slice(0, n).map(p => this.body(p.x, p.y, true)); this.n = this.b.length; this.dirty = true; this.cw = r * 2.04; this.nx = Math.ceil(W / this.cw) + 3; this.move = []; this.holes = []; this.still = new Map(); for (const p of this.b) this.into(this.still, p);
  },
  body(x, y, rest) { return { x, y, vx: 0, vy: 0, a: Math.random() * 6.3, w: 0, s: Math.random() * 4 | 0, z: rest, q: 0, hx: x, hy: y }; },
  stamp(g, p) { const k = this.dpr, R = this.r * this.look * k; g.setTransform(Math.cos(p.a), Math.sin(p.a), -Math.sin(p.a), Math.cos(p.a), p.x * k, p.y * k); g.drawImage(this.img[p.s], -R, -R, 2 * R, 2 * R); },
  cell(p) { return Math.floor(p.x / this.cw) + 1 + (Math.floor(p.y / this.cw) + 1000) * this.nx; },
  into(m, p) { p.c = this.cell(p); const g = m.get(p.c); if (g) g.push(p); else m.set(p.c, [p]); },
  wakeUp(p) { if (p.z) { const g = this.still.get(p.c), i = g ? g.indexOf(p) : -1; if (i >= 0) g.splice(i, 1); this.move.push(p); p.z = false; p.o = 0; p.t = Math.min(p.t || 0, 12); this.holes.push([p.x, p.y]); p.q = 0; } },
  tick(h) {                                                       // one small step: gravity, then bounces and friction between round bodies
    const { W, H, r, nx } = this, b = this.move, G = H * 2.6, D = 2 * r, grid = this.grid || (this.grid = new Map()), top = D / h * .3, e = this.e + r; this.hard = Math.min(top, H * 2.1); grid.clear();
    for (let i = 0; i < b.length; i++) { const p = b[i]; p.i = i; p.vy += G * h; if (p.b > 0) p.b -= h; const v = Math.hypot(p.vx, p.vy); if (v > top) { p.vx *= top / v; p.vy *= top / v; } p.x += p.vx * h; p.y += p.vy * h; p.a += p.w * h; this.into(grid, p); }
    const hit = (p, q, X, Y, deep) => {                           // X,Y points from p to q (or to a wall, q = null)
      const m = q && !q.z ? .5 : 1, rx = (q ? q.vx : 0) - p.vx, ry = (q ? q.vy : 0) - p.vy, vn = rx * X + ry * Y;
      if (deep > p.o) p.o = deep; const fix = Math.max(0, deep - r * .02) * .3 * m; p.x -= X * fix; p.y -= Y * fix; if (m === .5) { q.x += X * fix; q.y += Y * fix; }
      if (q && q.z && !(q.t > 25) && deep > r * .3 && p.t > 0) { q.vx = q.vy = 0; q.hx = q.x; q.hy = q.y; this.wakeUp(q); }   // wedged in: the neighbour gives way
      if (vn < -this.hard * .16 && (!q || q.z || Y > .3) && !(p.b > 0)) { p.b = .09; boing(this.kind, Math.min(1, -vn / this.hard)); }
      if (vn >= 0) return; const j = -(1 + (vn < -G * .055 ? .42 : 0)) * vn * m; p.vx -= X * j; p.vy -= Y * j; if (m === .5) { q.vx += X * j; q.vy += Y * j; }
      const tx = -Y, ty = X, vt = rx * tx + ry * ty - (p.w + (q ? q.w : 0)) * r; let f = Math.max(-j * .45, Math.min(j * .45, vt * m / 3)); p.vx += tx * f; p.vy += ty * f; p.w += 2 * f / r; if (m === .5) { q.vx -= tx * f; q.vy -= ty * f; q.w += 2 * f / r; }
      if (q && q.z && vn < -G * .16) { q.vx = -X * vn * .3; q.vy = -Y * vn * .3; q.hx = q.x; q.hy = q.y; this.wakeUp(q); }
    };
    const n0 = b.length; for (let turn = 0; turn < 4; turn++) for (let i = 0; i < n0; i++) {   // a few rounds, so that weight does not press pieces into each other
      const p = b[i];
      for (const d of [-nx - 1, -nx, -nx + 1, -1, 0, 1, nx - 1, nx, nx + 1]) for (const m of [grid, this.still]) { const g = m.get(p.c + d); if (!g) continue; for (const q of [...g]) { if (q === p || m === grid && q.i < p.i) continue; const X = q.x - p.x, Y = q.y - p.y, l2 = X * X + Y * Y; if (l2 >= D * D || !l2) continue; const l = Math.sqrt(l2); hit(p, q, X / l, Y / l, D - l); } }
      if (p.x < e) hit(p, null, -1, 0, e - p.x); if (p.x > W - e) hit(p, null, 1, 0, p.x - W + e); if (p.y > H - e) hit(p, null, 0, 1, p.y - H + e);
    }
    for (let i = 0; i < n0; i++) {
      const p = b[i]; if (p.z) continue; p.c = this.cell(p); p.vx *= 1 - .25 * h; p.w *= 1 - 1.5 * h;
      p.q += h; if (p.q > .35) { p.t = (p.t || 0) + 1; const go = Math.hypot(p.x - p.hx, p.y - p.hy); if (go < r * .12 && (p.o < r * .16 || p.t > 14) || p.t > 25 && go < r) { p.z = true; this.into(this.still, p); p.vx = p.vy = p.w = 0; this.stamp(this.bg.getContext("2d"), p); } else { if (Math.hypot(p.x - p.hx, p.y - p.hy) > r * .5) for (const d of [-nx - 1, -nx, -nx + 1]) for (const q of [...(this.still.get(p.c + d) || [])]) if (!(q.t > 25) && Math.hypot(q.x - p.hx, q.y - p.hy) < D * 1.05) { q.hx = q.x; q.hy = q.y; this.wakeUp(q); } } p.hx = p.x; p.hy = p.y; p.q = p.o = 0; }   // still for a moment: at rest; moved away: what leaned on it wakes up
    }
    if (b.some(p => p.z)) this.move = b.filter(p => !p.z);
  },
  draw() {
    const cv = $("pile"), g = cv.getContext("2d"), G = this.bg.getContext("2d");
    if (this.holes.length > 40) this.dirty = true;
    if (this.dirty) { this.dirty = false; this.holes = []; G.setTransform(1, 0, 0, 1, 0, 0); G.clearRect(0, 0, cv.width, cv.height); for (const p of this.b) if (p.z) this.stamp(G, p); }
    for (const [x, y] of this.holes) {                            // a resting piece started to move: repaint only its spot
      const k = this.dpr, R = this.r * this.look * 1.06, c = this.cell({ x, y }); x1 = Math.floor((x - R) * k), y1 = Math.floor((y - R) * k), wh = Math.ceil(2 * R * k) + 1; G.save(); G.setTransform(1, 0, 0, 1, 0, 0); G.beginPath(); G.rect(x1, y1, wh, wh); G.clip(); G.clearRect(x1, y1, wh, wh);
      for (let a = -2; a <= 2; a++) for (let e = -2; e <= 2; e++) for (const p of this.still.get(c + a * this.nx + e) || []) this.stamp(G, p); G.restore();
    }
    this.holes = [];
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.drawImage(this.bg, 0, 0); for (const p of this.move) this.stamp(g, p);
  },
  step(v, dt) {
    this.setup(v); this.kind = v.kind; if (!this.bg) return; const want = Math.min(this.cap, Math.floor(chKg(v, this.shown) * 1000 / v.g / this.scale + 1e-9));
    if (want < this.n || want - this.n > 250) { this.lay(Math.max(0, want < this.n ? want : want - 40)); this.dirty = true; }   // corrected by hand, or a lot at once
    this.due = Math.min(3, (this.due || 0) + dt * Math.min(45, 6 + (want - this.n))); while (this.due >= 1 && this.n < want) { this.due--; const p = this.body(this.W * (.5 + (Math.random() - .5) * .5), -this.r * (1 + Math.random() * 2)); p.vx = (Math.random() - .5) * this.W * .5; p.w = (Math.random() - .5) * 12; this.b.push(p); this.move.push(p); this.n++; }
    const live = this.move.length > 0; if (!live && !this.dirty) return;
    if (live) { this.acc = Math.min(.05, (this.acc || 0) + dt); while (this.acc >= 1 / 240) { this.acc -= 1 / 240; this.tick(1 / 240); } } this.draw();
  }
};
function streamDraw() {
  const v = CV, on = !!v && (Wod.role || TEST); $("stream").classList.toggle("wait", !on); if (!on) { paint($("stMsg"), `<b>ERGGrind</b> ${T("Waiting for the coach's phone…")}`); return; }
  const cal = Pile.shown, kg = chKg(v, cal), x = chLine(v), one = chKg(v, 1) * 1000 / v.g, part = (kg * 1000 / v.g) % 1;
  paint($("stTitle"), esc(v.title)); paint($("stSponsor"), v.sponsor ? `${T("Sponsor")}: <b>${esc(v.sponsor)}</b>` : ""); $("stSponsor").style.display = v.sponsor ? "" : "none"; $("stTitle").style.display = v.title ? "" : "none";
  const inKg = v.tu === "kg", K = nf(cal, 0), KG = nf(kg, kg < 100 ? 3 : 2), tK = nf(v.goalK, 0), tKG = nf(v.goal, v.goal % 1 ? 1 : 0);
  paint($("stKg"), inKg ? `${KG}<small> / ${tKG} kg</small>` : `${K}<small> / ${tK} kcal</small>`); paint($("stEq"), inKg ? `= <b>${K}</b> / ${tK} kcal` : `= <b>${KG}</b> / ${tKG} kg`); paint($("stGoal"), `${Math.floor(Math.min(100, cal / v.goalK * 100))} %`);
  $("stKg").style.fontSize = Math.min(5.9, 5.9 * 12 / (inKg ? KG + tKG : K + tK).length).toFixed(2) + "em";
  $("stBar").style.width = Math.min(100, cal / v.goalK * 100).toFixed(2) + "%";
  paint($("stSub"), `<span><b>${nf(x.n, 0)}</b> ${T("pieces")}</span><span><b>${nf(v.eaten, 0)}</b> ${T("eaten")}</span>${x.owe ? `<span><b>${nf(x.owe, 0)}</b> ${T("kcal to bike")}</span>` : `<span><b>${nf(x.left, 0)}</b> ${T("to eat")}</span>`}`);
  $("stream").classList.toggle("bake", v.kind !== "kuula"); paint($("stFood"), esc(v.food)); $("stNext").style.background = `conic-gradient(var(--fc) ${(part * 360).toFixed(0)}deg,#ffffff2e 0)`; $("stLink").textContent = v.link; $("stLink").style.display = v.link ? "" : "none";
  const ls = Object.values(lanes).filter(l => Date.now() - l.at < 8000 && l.s && l.s < 9).sort((a, b) => b.w - a.w || a.ci - b.ci).slice(0, 8);
  if (v.gy) paint($("stWho"), v.gy.map(g => `<div><b>${esc(g.n)}</b><span>${g.r ? T("{0} riding", g.r) : "–"}</span><span>${g.ch ? nf(g.ch, 0) + " cal/h" : "–"}</span><span>${nf(g.cal, 0)} kcal</span></div>`).join(""));
  else paint($("stWho"), ls.map(l => `<div><b>${esc(l.n)}</b><span>${l.w ? Math.round(l.w) + " W" : "–"}</span><span>${l.ch ? Math.round(l.ch) + " cal/h" : "–"}</span><span>${Math.round(l.nc || 0)} kcal</span></div>`).join(""));
  $("stream").classList.toggle("tow", towNow(v) && towers(v));
}
function chDemo() {                                               // three made-up riders fill the coach's own target in about a minute
  document.body.classList.add("test"); $("stTest").textContent = T("TEST · made-up numbers");
  const v = Object.assign(chView(true), { cal: 0, eaten: 0 }), who = [["Testi 1", "bike", 210], ["Testi 2", "row", 180], ["Testi 3", "ski", 150]], sum = [0, 0, 0], t0 = Date.now(); let last = t0;
  if (!v.title) v.title = T("Charity ride"); CV = v; const all = who.reduce((s, x) => s + x[2], 0);
  setInterval(() => {
    const n = Date.now(), dt = Math.min(1, (n - last) / 1000), add = v.cal < v.goalK ? v.goalK / 60 * dt : 0; last = n; v.cal = Math.min(v.goalK, v.cal + add); v.eaten = Math.floor(chKg(v, v.cal) * 1000 / v.g * Math.min(.7, (n - t0) / 80000));
    const tm = CE.tb !== "athlete", bd = [[T("Test gym") + " A", .3], [T("Test gym") + " B", .26], [T("Test gym") + " C", .2], [T("Test gym") + " D", .14], [T("Test gym") + " E", .1]];
    v.bd = { by: CE.tb, rows: (tm ? bd.map(([g, k], i) => ({ n: g, cal: v.cal * k * (1 + .12 * Math.sin(n / 9000 + i * 2)) })) : who.map((x, i) => ({ n: x[0], cal: sum[i] }))).sort((a, b) => b.cal - a.cal) };
    if (CE.tb === "gym") v.gy = v.bd.rows.map((z, i) => ({ n: z.n, cal: z.cal, r: 8 - i, w: 1500, ch: (8 - i) * 940 + 60 * Math.sin(n / 1500 + i) }));
    who.forEach(([name, m, w], i) => { sum[i] += add * w / all; const W = w + 14 * Math.sin(n / 1700 + i * 2); onLane({ aid: "test" + i, n: name, m, s: 4, sid: X.sid, t: 1, w: W, ch: W * 3.4416 + 300, nc: sum[i] }, "test" + i); });
  }, 250);
}
function chTest() {                                               // over the app, so an erg or a room stays connected behind it
  const d = document.createElement("div"); d.id = "chTest"; d.innerHTML = `<iframe src="${location.pathname}?stream=test&bg=dark&lang=${S.lang}" title="${T("Test")}" allow="autoplay"></iframe><button class="p">${T("Close the test")}</button>`; d.querySelector("button").onclick = () => d.remove(); document.body.appendChild(d);
}
/*{{towers.js}}*/
const TOWM = qp.get("towers") || "";                               // &towers=on or off in the stream link wins over the coach's choice; auto is 20 seconds of every minute
const towNow = v => { const m = TOWM || v.tow, s = Date.now() / 1000; return m === "on" || m !== "off" && (TEST ? s % 24 < 12 : s % 60 < 20); };
function streamStart() {
  document.body.classList.add("stream"); if (qp.get("bg")) document.documentElement.style.background = document.body.style.background = { green: "#00ff00", dark: "#0b0d10" }[qp.get("bg")] || "#0b0d10"; if (["fi", "en"].includes(qp.get("lang"))) S.lang = qp.get("lang");
  unlockAudio(); if (TEST) chDemo(); else Wod.join(STREAM); let last = performance.now(), first = true, slow = 0;
  const f = now => { if (now - last < 30) return requestAnimationFrame(f); const dt = Math.min(.1, (now - last) / 1000); last = now;   // 30 pictures a second like the video: the phone may be filming too
    if (CV) { if (first) { first = false; Pile.shown = TEST ? CV.cal : CV.cal * .985; } const d = CV.cal - Pile.shown; Pile.shown = Math.abs(d) < .02 || d < 0 || CV.cal >= CV.goalK && d < CV.goalK / 1000 ? CV.cal : Pile.shown + d * Math.min(1, dt * 1.5); Pile.step(CV, dt); } if (now - slow > 100) { slow = now; streamDraw(); } requestAnimationFrame(f); }; requestAnimationFrame(f);
}
