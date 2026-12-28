/* ================= charity ride: every biked calorie becomes food in a pile =================
   Each phone counts the calories its own erg adds, whatever the workout, and sends its running total. The coach's phone adds the
   phones up, keeps the event and tells everyone. ?stream=CODE is the picture for the live stream (web widget in PRISM Live or OBS). */
const STREAM = qp.get("stream") || "";
const INAPP = STREAM === "app";                                      // the picture opened over the app
const TEST = STREAM === "test";                                      // the picture with made-up riders: no connection, nothing is saved
const EV0 = { on: false, ev: "", title: "", link: "", tu: "kcal", goalK: 80000, goalKg: 25, kind: "kuula", sponsor: "", food: "", g: 21.7, k: 320, eaten: 0, tow: "auto", snd: "on", step: 0, done: false, base: 0, by: {}, who: {}, tb: "athlete" };   // target in kcal or in kg (tu says which one was set), g grams of one piece, k kcal in 100 g, base what the coach corrected by hand
const FOODS = { kuula: ["vihreä kuula", 21.7, 320], piirakka: ["lihapiirakka", 120, 285], pulla: ["korvapuusti", 70, 334], munkki: ["munkki", 75, 360], rinkeli: ["munkkirinkeli", 60, 400], viineri: ["viineri", 90, 370] };   // name, g of one, kcal in 100 g (kuula from the boxes: 12 pieces are 260 g, 23 are 500 g, 320 kcal in 100 g; the others are estimates): starting points, the coach corrects them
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
  $("woBox").innerHTML = `<h2>${T("Workout")}</h2><p style="font-size:20px;margin:4px 0"><b>${esc(title({ ch: 1 }))}</b></p><p class="note">${T("Every erg rides freely towards the shared goal. Riders can swap at any time.")}</p><div class="row">${evIn() && !EM.main ? "" : `<button id="chEdit">${T("Change the goal")}</button>`}<button id="chOffW">${T("Turn off")}</button></div>`; renderBtns();
}
const chKg = (v, cal) => cal / v.k / 10;                            // kcal -> kg of food
function chOldKuula() {                                            // up to 0.9.0 a kuula was guessed as 10 g and 359 kcal: put right unless something has been biked or eaten, or another gym decides
  if (CE.kind !== "kuula" || CE.g !== 10 || CE.k !== 359 || chWhole() >= 1 || CE.eaten || EM && !EM.main) return; CE.g = FOODS.kuula[1]; CE.k = FOODS.kuula[2]; chSave(); evPush();
}
function chInit() { CE = Object.assign({}, EV0, load("eg_event", {})); if (!FOODS[CE.kind]) CE.kind = "kuula"; if (![0, 1, 2, 3].includes(CE.step)) CE.step = 0; if (CE.on && !CE.step) CE.done = true; if (!CE.by || typeof CE.by !== "object") CE.by = {}; if (!CE.who || typeof CE.who !== "object") CE.who = {}; CS = Object.assign({ ev: "", tc: 0, by: {} }, load("eg_mycal", {})); const m = STREAM ? null : load("eg_multi", null); EM = m && m.code && m.cfg && m.gyms ? m : null; if (CE.tb === "gym" && !EM && !TEST) CE.tb = "athlete"; chOldKuula(); }
const chSave = () => store("eg_event", CE);
function chMine() { const v = chView(); if (!v) return null; if (CS.ev !== v.ev) { CS = { ev: v.ev, k: evId(), tc: 0, by: {} }; store("eg_mycal", CS); } return CS; }   // k names this memory: a phone that lost its memory starts a new one, so its total never has to go down
let chHeld = 0, chTold = false;                                      // biked after a reload before the coach has told about the ride again
function chAdd(c) { const m = chMine(); if (!m && c > 0 && Wod.role === "athlete" && !chTold) chHeld += c; if (!m || !(c > 0)) return; m.tc += c; m.by[S.name] = (m.by[S.name] || 0) + c; store("eg_mycal", m); }   // saved at once, so a reload loses nothing
addEventListener("storage", e => { if (e.key !== "eg_mycal" || erg && erg.on) return; const n = load("eg_mycal", null); if (n && n.ev === CS.ev && n.k === CS.k && n.tc > CS.tc) CS = n; });   // the app is open in two tabs: the one without an erg follows
function chLane() { const m = chMine(); return m ? { ev: m.ev, ck: m.k, tc: m.tc, nc: m.by[S.name] || 0 } : {}; }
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
function chTake(id, ev, tc, by, ck) {                                   // coach: a phone's running total. With ck it only goes up: a late message or a second tab must not count the phone twice
  if (!isCoach() || !CE.on || ev !== CE.ev || typeof tc !== "number" || !(tc >= 0 && tc <= 1e6)) return; const k = /^[a-z0-9]{1,10}$/.test(ck) ? ck : ""; if (k) { id += "." + k; if (CE.by[id] && tc < CE.by[id].l) return; }
  chWho(id, tc, by); const x = CE.by[id] || (CE.by[id] = { b: 0, l: 0 }); if (tc === x.l) { if (by) { chSave(); chStat(); } return; }
  if (tc < x.l) x.b += x.l;                                        // only from phones up to 0.16.2, which send no ck: such a phone lost its memory
  x.l = tc; chSave(); chSend(); chStat();
}
function chSend(force) { if (Wod.role !== "coach") return; if (!force && Date.now() - chAt < 400) return; chAt = Date.now(); const v = chView(); Wod.send("ch", v ? { ...v, bd: chBoard(), ...(evIn() ? { run: EM.cfg.run, alt: evAlt() } : {}) } : { on: 0 }); }
function chHear(m) {                                                // everyone else: the event as the coach tells it
  if (STREAM && !Alt.hear(m)) return;
  if (!m || !m.on || typeof m.ev !== "string") CV = null;
  else CV = chFull({ on: 1, tu: m.tu === "kg" ? "kg" : "kcal", ev: m.ev.slice(0, 12), title: String(m.title || "").slice(0, 60), link: String(m.link || "").slice(0, 80), food: String(m.food || "").slice(0, 30), sponsor: String(m.sponsor || "").slice(0, 60), kind: FOODS[m.kind] ? m.kind : "kuula", goalK: chNum(m.goalK, 10, 1e7, 80000), g: chNum(m.g, .1, 1e4, 21.7), k: chNum(m.k, 1, 900, 320), eaten: chNum(m.eaten, 0, 1e7, 0), tow: ["on", "off"].includes(m.tow) ? m.tow : "auto", snd: ["soft", "off"].includes(m.snd) ? m.snd : "on", cal: chNum(m.cal, 0, 1e8, 0), gy: Array.isArray(m.gy) ? m.gy.slice(0, 8).map(x => ({ n: cleanName(x && x.n), cal: chNum(x && x.cal, 0, 1e8, 0), w: chNum(x && x.w, 0, 1e5, 0), ch: chNum(x && x.ch, 0, 1e6, 0), r: chNum(x && x.r, 0, 99, 0) })) : null, bd: { by: m.bd && ["team", "gym"].includes(m.bd.by) ? m.bd.by : "athlete", rows: (m.bd && Array.isArray(m.bd.rows) ? m.bd.rows : []).slice(0, 20).map(x => ({ n: cleanName(x && x.n), cal: chNum(x && x.cal, 0, 1e8, 0) })) } });
  { const c = chHeld; chHeld = 0; chTold = true; if (c && CV && CV.ev === CS.ev) chAdd(c); }
  chTab(); chStat();
}
const nf = (x, d) => x.toLocaleString(S.lang === "fi" ? "fi-FI" : "en-GB", { minimumFractionDigits: d, maximumFractionDigits: d });
function chLine(v) { const kg = chKg(v, v.cal), n = Math.floor(kg * 1000 / v.g + 1e-9); return { kg, n, left: Math.max(0, n - v.eaten), owe: Math.max(0, Math.ceil(v.eaten * v.g * v.k / 100 - v.cal)) }; }
function chStat() {
  chErgs(); evStat(); const v = chView(), e = $("chStat"); if (!e || !v) return; const x = chLine(v);
  paint(e, `<div class="tiles"><div class="tile"><b>${nf(v.cal, 0)}</b><span>kcal / ${nf(v.goalK, 0)}</span></div><div class="tile"><b>${nf(x.kg, 2)}</b><span>kg / ${nf(v.goal, 1)}</span></div><div class="tile"><b>${nf(x.n, 0)}</b><span>${T("pieces")} / ${nf(v.goalK / v.k * 100 / v.g, 0)}</span></div></div><p class="note">${x.owe ? T("Eaten {0}, still to bike {1} kcal", nf(v.eaten, 0), nf(x.owe, 0)) : T("Eaten {0}, still to eat {1}", nf(v.eaten, 0), nf(x.left, 0))}</p>`);
  const t = $("chTeam"); if (t) { const d = chBoard(), top = d.rows.length ? d.rows[0].cal : 1; paint(t, d.rows.map((z, i) => `<div class="tb"><span>${i + 1}. <b>${esc(chName(z.n, d.by))}</b></span><span><b>${nf(Math.floor(chKg(v, z.cal) * 1000 / v.g + 1e-9), 0)}</b> ${T("pieces")} · ${nf(z.cal, 0)} kcal</span><i style="width:${(100 * z.cal / top).toFixed(1)}%"></i></div>`).join("") || `<p class="note">${T("Shows here when someone has biked.")}</p>`); }
  const b = $("chBtns"); if (b && b.dataset.p !== X.phase) { b.dataset.p = X.phase; b.innerHTML = `<div class="row">${X.phase === "run" ? `<button class="p" id="chLive">${T("Live screen")}</button><button class="p" data-view="stream">${T("Live stream")}</button></div><div class="row"><button class="stop" id="chEnd">${T("End")}</button>` : `<button class="p big" id="chGo">${T("Start the ride")}</button>`}</div>`; }   // redrawn only when the phase changes, so no tap is lost
}
/*{{setup.js}}*/

/* ---- the stream picture follows the event: when its gym's phone is silent, it goes to the next gym that answers, and stays there ---- */
const Alt = {
  run: "", list: [], at: 0, wait: 12000, key: "eg_alt_" + STREAM,
  hear(m) {                                                       // false: this gym is no longer in the same event
    if (m && m.on && this.run && Wod.code !== normCode(STREAM) && m.run !== this.run) return false; this.at = Date.now(); this.wait = 12000;
    if (m && m.on && typeof m.run === "string" && m.run) { this.run = m.run; const l = [Wod.code, ...(Array.isArray(m.alt) ? m.alt : []).filter(c => /^E[A-Z0-9]{3}$/.test(c))].slice(0, 13); if (l.join() !== this.list.join()) { this.list = l; this.keep(); } } else if (Wod.code === normCode(STREAM)) { this.run = ""; if (this.list.length) { this.list = []; this.keep(); } }
    return true;
  },
  keep() { try { localStorage.setItem(this.key, JSON.stringify({ run: this.run, list: this.list, at: Date.now() })); } catch (e) { } },   // also after a reload, when the gym in the link is the silent one
  start() {
    const o = load(this.key, null); if (o && Array.isArray(o.list) && typeof o.run === "string" && Math.abs(Date.now() - o.at) < 12 * 3600e3) { this.run = o.run; this.list = o.list.filter(c => /^E[A-Z0-9]{3}$/.test(c)); }
    this.at = Date.now(); setInterval(() => this.tick(), 1000);
  },
  tick() {
    if (Date.now() - this.at < this.wait) return; const l = [...new Set([...this.list, normCode(STREAM)])]; if (l.length < 2) return;
    const c = l[(l.indexOf(Wod.code || this.now) + 1) % l.length]; this.now = c; this.at = Date.now(); this.wait = 20000; dlog("stream goes to " + c); for (const k in lanes) delete lanes[k]; Wod.connect(c, "athlete");   // finding a phone can take a while
  }
};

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
  const v = CV, on = !!v && (Wod.role || TEST || INAPP); $("stream").classList.toggle("wait", !on); if (!on) { paint($("stMsg"), `<b>ERGGrind</b> ${T("Waiting for the coach's phone…")}`); return; }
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
/*{{towers.js}}*/
const TOWM = qp.get("towers") || "";                               // &towers=on or off in the stream link wins over the coach's choice; auto is 20 seconds of every minute
const towNow = v => { const m = TOWM || v.tow, s = Date.now() / 1000; return m === "on" || m !== "off" && (TEST ? s % 24 < 12 : s % 60 < 20); };
function streamStart() {
  document.body.classList.add("stream"); if (qp.get("bg")) document.documentElement.style.background = document.body.style.background = { green: "#00ff00", dark: "#0b0d10" }[qp.get("bg")] || "#0b0d10"; if (["fi", "en"].includes(qp.get("lang"))) S.lang = qp.get("lang");
  unlockAudio(); if (TEST) chDemo(); else if (INAPP) streamFromApp(); else { Alt.start(); Wod.join(STREAM); } let last = performance.now(), first = true, slow = 0;
  const f = now => { if (now - last < 30) return requestAnimationFrame(f); const dt = Math.min(.1, (now - last) / 1000); last = now;   // 30 pictures a second like the video: the phone may be filming too
    if (CV) { if (first) { first = false; Pile.shown = TEST ? CV.cal : CV.cal * .985; } const d = CV.cal - Pile.shown; Pile.shown = Math.abs(d) < .02 || d < 0 || CV.cal >= CV.goalK && d < CV.goalK / 1000 ? CV.cal : Pile.shown + d * Math.min(1, dt * 1.5); Pile.step(CV, dt); } if (now - slow > 100) { slow = now; streamDraw(); } requestAnimationFrame(f); }; requestAnimationFrame(f);
}
