/* A charity event on this computer: 5 gyms, 20 ergs, a coach's phone in every gym and the stream picture. Every phone is the real built page in a browser of its
   own, with its own memory and its own wrong clock. One thing after another goes wrong, and after each the riders stop and every calorie is checked.

     node test/event/run.js [--gyms 5] [--ergs 4] [--seed 1] [--only name,name] [--list] [--json file] [--shots folder]

   Needs Playwright (npm i -g playwright, NODE_PATH=$(npm root -g)). See README.md in this folder for what is real and what is pretended. */
const fs = require("node:fs"), path = require("node:path"), { chromium } = require("playwright"), { Monitor, Hub, serve, sleep, rng } = require("./world.js");
const arg = (n, d) => { const i = process.argv.indexOf("--" + n); return i < 0 ? d : process.argv[i + 1]; };
const GYMS = +arg("gyms", 5), ERGS = +arg("ergs", 4), SEED = +arg("seed", 1), N = GYMS * ERGS, rnd = rng(SEED), MIN = 60000, PHONE = fs.readFileSync(path.join(__dirname, "phone.js"), "utf8");
const CITY = ["Helsinki", "Tampere", "Turku", "Oulu", "Lahti", "Vaasa", "Kuopio", "Pori"], KIND = ["bike", "row", "ski"], within = (a, b) => a + rnd() * (b - a);

const monitors = new Map(), owner = {}, phones = new Map(), hub = new Hub(rng(SEED + 1)); let srv, browser;
class Phone {
  constructor(id, o) { Object.assign(this, { id, skew: 0, seed: {} }, o); if (this.erg) owner[id] = this.erg; phones.set(id, this); this.errors = []; }
  async open(query) {
    this.query = query; this.ctx = await browser.newContext({ viewport: this.big ? { width: 1280, height: 720 } : { width: 360, height: 700 }, deviceScaleFactor: 1 });
    await this.clock(this.skew); await this.ctx.addInitScript({ content: PHONE });
    await this.ctx.addInitScript({ content: `if (location.protocol === "http:" && !localStorage.eg_test) { localStorage.eg_test = 1; localStorage.eg_tour = 1; const s = ${JSON.stringify(this.seed)}; for (const k in s) localStorage.setItem(k, JSON.stringify(s[k])); }` });
    this.page = await this.tab(query);
  }
  async tab(query) { const p = await this.ctx.newPage(); p.on("pageerror", e => this.errors.push(e.message)); await p.goto(srv.url + "/?net=local" + (query || "")); return p; }
  async clock(skew) { this.skew = skew; await this.ctx.addInitScript({ content: `if (window.__cfg) window.__cfg.skew = ${skew}; else window.__cfg = ${JSON.stringify({ phone: this.id, erg: this.erg || "", skew })};` }); if (this.page) await this.page.evaluate(s => { __cfg.skew = s; }, skew); }
  do(f, a) { return this.page.evaluate(f, a); }
  click(id) { return this.do(id => { const e = document.getElementById(id); if (!e) throw new Error("no button " + id); e.click(); }, id); }
  async answer(text) { await this.page.waitForFunction(() => document.getElementById("dlg").classList.contains("on"), null, { timeout: 8000 }); await this.do(t => { if (t != null) document.getElementById("dlgI").value = t; document.getElementById("dlgOk").click(); }, text); }
  wait(f, a, ms = 20000) { return this.page.waitForFunction(f, a, { timeout: ms, polling: 200 }); }
  async pair(page = this.page) { await page.evaluate(() => { document.getElementById("eConn").click(); }); await page.waitForFunction(() => erg && erg.on && !my.linking, null, { timeout: 20000, polling: 200 }); }
  async reload(away = 0) { if (away) { await this.page.goto("about:blank"); await sleep(away); await this.page.goto(srv.url + "/?net=local" + (this.query || "")); } else await this.page.reload(); }
  async die() { await this.ctx.close(); this.dead = true; }
}

const coach = [], riders = []; let main = 0, stream, code;           // coach[g], riders[i]: gym is i / ERGS
const inGym = g => riders.filter(r => r.gym === g), mon = r => monitors.get(r.erg), live = () => coach.filter(c => !c.dead);
const pedal = on => riders.forEach(r => mon(r).pedal(on));
const some = (n, from = riders) => { const a = from.slice(), o = []; while (o.length < n && a.length) o.push(a.splice(Math.floor(rnd() * a.length), 1)[0]); return o; };

async function clear() {                                            // a new event with new phones and monitors
  for (const p of phones.values()) if (p.ctx && !p.dead) await p.die(); monitors.forEach(m => m.stop()); phones.clear(); monitors.clear(); coach.length = riders.length = 0; for (const k in owner) delete owner[k];
  hub.cuts = []; hub.weather = {}; main = 0; old = null; await sleep(500);
}
async function setUp() {
  srv = srv || await serve(hub, monitors, owner); browser = browser || await chromium.launch({ args: ["--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--disable-backgrounding-occluded-windows", "--mute-audio"] });
  const clocks = [0, 7 * MIN, -4 * MIN, 95 * MIN, -20000];             // phones whose clocks are wrong
  for (let g = 0; g < GYMS; g++) coach.push(new Phone("coach" + g, { gym: g, name: CITY[g], skew: clocks[g % 5], seed: { erggrind: { name: "", lang: "en", voice: false, beep: false, cd: 5 } } }));
  const c = coach[0]; await c.open(); await c.do(() => chSwitch(true)); await c.click("chSetup"); await c.wait(() => !!document.getElementById("chGoal"));
  await c.do(() => { const e = document.getElementById("chGoal"); e.value = "80000"; e.dispatchEvent(new Event("change")); }); await c.do(() => document.querySelector('#chWiz [data-step="2"].p').click());
  await c.do(async () => { const k = document.createElement("canvas"), g = k.getContext("2d"); k.width = 900; k.height = 400; g.fillStyle = "#0a4da2"; g.font = "bold 200px sans-serif"; g.fillText("Test", 200, 260); const o = await Logo.make(await new Promise(r => k.toBlob(r))); store("eg_logo", o); up({ logo: o.h, link: "https://www.example.org/lahjoita?kampanja=" + "erggrind-".repeat(8) }); });
  await c.do(() => document.querySelector('#chMany [data-v="many"]').click()); await c.answer(CITY[0]); await c.wait(() => !!EM && !!Wod.code); code = await c.do(() => EM.code);
  for (const o of coach.slice(1)) { await o.open("&event=" + code); await o.answer(o.name); await o.wait(() => EM && EM.cfg.run && Wod.code); o.query = ""; }
  for (const o of coach) o.wod = await o.do(() => Wod.code);
  stream = new Phone("stream", { big: true, skew: 33 * MIN }); await stream.open("&stream=" + coach[0].wod + "&bg=dark&sound=off");
  const add = async i => {
    const g = Math.floor(i / ERGS), kind = KIND[i % 3], id = "PM" + (i + 1), m = new Monitor(id, kind, Math.round(within(160, 900))); monitors.set(id, m);
    const r = new Phone("rider" + i, { gym: g, erg: id, name: "Rider " + (i + 1), typed: i % 2 === 1, skew: Math.round(within(-10, 10) * MIN), seed: { erggrind: { name: "Rider " + (i + 1), names: ["Rider " + (i + 1)], teams: { ["Rider " + (i + 1)]: i % 3 ? "Reds" : "Blues" }, lang: "en", voice: false, beep: false } } }); riders[i] = r;
    await r.open(r.typed ? "" : "&wod=" + coach[g].wod);                // every other rider taps the link, the others type the code
    if (r.typed) await r.do(c => { document.getElementById("wCode").value = c; document.getElementById("wJoin").click(); }, coach[g].wod);
    await r.wait(() => !!Wod.coach && !!CV); await r.pair();
  };
  for (let i = 0; i < N; i += 4) await Promise.all([0, 1, 2, 3].filter(k => i + k < N).map(k => add(i + k)));
  for (const o of coach) { await o.do(() => { chGoStep(0); }); await o.wait(() => X.phase === "set" || X.phase === "run"); }
  await sleep(4000); for (const o of coach) { await o.click("chGo"); await sleep(200); if (await o.do(() => document.getElementById("dlg").classList.contains("on"))) await o.answer(); }
  await Promise.all(riders.map(r => r.wait(() => X.phase === "run" && cnow() > X.go)));
}

/* ---- the check: monitor -> rider's phone -> gym's coach -> every screen ---- */
async function look() {
  const get = (p, f) => p.dead ? null : p.do(f).catch(() => null), o = { truth: riders.map(r => mon(r).total) };
  o.rider = await Promise.all(riders.map(r => get(r, () => CS.tc))); o.seen = await Promise.all(riders.map(r => get(r, () => CV && CV.cal)));
  o.gym = await Promise.all(coach.map(c => get(c, () => ({ own: chWhole(), names: chSum(false).reduce((s, z) => s + z.cal, 0) + CE.base, all: chView().cal, goal: chView().goalK, eaten: chView().eaten, text: (document.querySelector("#chStat .tile b") || {}).textContent }))));
  o.stream = await get(stream, () => ({ all: CV && CV.cal, goal: CV && CV.goalK, eaten: CV && CV.eaten, qr: !!CV && giveUrl(CV.link).length === 114 && !!document.querySelector("#stGive > svg"), logo: !!document.querySelector("#stGive img"), text: document.getElementById("stKg").firstChild && document.getElementById("stKg").firstChild.textContent })); return o;
}
const sum = a => a.reduce((s, x) => s + x, 0), dig = t => +String(t).replace(/\D/g, "");
let old = null;                                                       // what was already wrong before this round
function compare(o) {                                                // [where, how many kcal too many (+) or missing (-)] of everything that is off
  const bad = [], was = old || { rider: riders.map(() => 0), gym: coach.map(() => 0), names: coach.map(() => 0) }, now = { rider: [], gym: [], names: [] }, put = (w, d) => { if (Math.abs(d) >= .6) bad.push([w, Math.round(d * 10) / 10]); };
  riders.forEach((r, i) => { now.rider[i] = o.rider[i] == null ? was.rider[i] : o.rider[i] - o.truth[i]; put(r.name + "'s phone", now.rider[i] - was.rider[i]); });
  coach.forEach((c, g) => { const x = o.gym[g]; now.gym[g] = x ? x.own - sum(riders.map((r, i) => r.gym === g ? o.truth[i] : 0)) : was.gym[g]; const d = now.gym[g] - was.gym[g], own = sum(riders.map((r, i) => r.gym === g ? now.rider[i] - was.rider[i] : 0)); put(c.name + " gym total", d - own); now.names[g] = x ? x.names - x.own : was.names[g]; put(c.name + " by athlete against its total", now.names[g] - was.names[g]); });
  const all = sum(o.gym.map((x, g) => x ? x.own : sum(riders.map((r, i) => r.gym === g ? o.truth[i] : 0)) + now.gym[g])), ref = o.gym[main];
  coach.forEach((c, g) => { const x = o.gym[g]; if (!x) return; put(c.name + " screen", x.all - all); if (x.text && Math.abs(dig(x.text) - x.all) > 1) bad.push([c.name + " shows " + x.text, 0]); if (ref && (x.goal !== ref.goal || x.eaten !== ref.eaten)) bad.push([c.name + " has another goal or eaten", 0]); });
  riders.forEach((r, i) => { if (o.seen[i] != null) put(r.name + "'s screen", o.seen[i] - all); else if (!r.dead) bad.push([r.name + " is out of the ride", 0]); });
  if (o.stream) { put("stream", (o.stream.all || 0) - all); if (Math.abs(dig(o.stream.text) - all) > 1) bad.push(["stream picture shows " + o.stream.text, 0]); if (!o.stream.qr) bad.push(["stream picture has no donation code", 0]); if (!o.stream.logo) bad.push(["stream picture has no sponsor logo", 0]); }
  return { bad, now, all, truth: sum(o.truth), counted: all - sum(o.truth) };
}

/* ---- what goes wrong ---- */
const T = require("./troubles.js")({ hub, monitors, owner, phones, coach, riders, inGym, mon, live, some, sleep, within, rnd, Phone, Monitor, stream: () => stream, main: g => g === undefined ? main : (main = g), srv: () => srv, ERGS, GYMS, MIN });

async function round(t) {
  const before = sum(riders.map(r => mon(r).total)); pedal(true); await sleep(4000); let note = "", err = "";
  try { note = await t.run() || ""; } catch (e) { err = String(e.message || e).split("\n")[0]; } await sleep(3000); pedal(false);
  const t0 = Date.now(); let r; await sleep(1500); do { r = compare(await look()); if (!r.bad.length) break; await sleep(1000); } while (Date.now() - t0 < (t.settle || 30000));
  if (t.after) await t.after(); old = r.now; if (err) r.bad.unshift(["test step failed: " + err, 0]); return { id: t.id, what: t.what, ok: !r.bad.length, note, bad: r.bad, settled: Math.round((Date.now() - t0) / 1000), rode: r.truth - before, truth: r.truth, shown: r.all, off: Math.round(r.counted) };
}
(async () => {
  if (process.argv.includes("--list")) return console.log(T.map(t => t.id.padEnd(14) + t.what).join("\n"));
  const only = arg("only", ""), list = only ? T.filter(t => only.split(",").includes(t.id)) : T, res = []; process.on("exit", () => browser && browser.close());
  console.log(`${GYMS} gyms, ${N} ergs, ${GYMS + N + 1} phones, seed ${SEED}`); const t0 = Date.now(); await setUp(); console.log(`event ${code} is on, set up in ${Math.round((Date.now() - t0) / 1000)} s\n`);
  let was = 0, dirty = false; const errs = [], page = () => errs.push(...[...phones.values()].flatMap(p => p.errors.splice(0).map(e => p.id + ": " + e))), all = { truth: 0, shown: 0 };
  for (const t of list) {
    if (dirty) { page(); await clear(); await setUp(); was = 0; }     // one bug must not blur the next round
    const r = await round(t); r.new = r.off - was; was = r.off; dirty = !r.ok; res.push(r); all.truth += r.rode; all.shown += r.rode + r.new; console.log(`${r.ok ? "ok  " : "FAIL"} ${r.id.padEnd(14)} ${r.what}\n     rode ${r.rode} kcal, all screens agreed after ${r.ok ? r.settled + " s" : "– (gave up after " + r.settled + " s)"}${r.note ? " · " + r.note : ""}`);
    if (!r.ok) { console.log(`     total off by ${r.new > 0 ? "+" : ""}${r.new} kcal in this round`); r.bad.slice(0, 8).forEach(([w, d]) => console.log(`       ${w}${d ? ": " + (d > 0 ? "+" : "") + d + " kcal" : ""}`)); if (r.bad.length > 8) console.log(`       and ${r.bad.length - 8} more`); }
    if (arg("shots")) { fs.mkdirSync(arg("shots"), { recursive: true }); await stream.page.screenshot({ path: path.join(arg("shots"), r.id + "-stream.png") }).catch(() => { }); const c = live()[0]; await c.page.screenshot({ path: path.join(arg("shots"), r.id + "-coach.png") }).catch(() => { }); }
  }
  page(); const bad = res.filter(r => !r.ok).length;
  console.log(`\nmonitors ${all.truth} kcal, counted ${all.shown} kcal, off by ${all.shown - all.truth}\nmessages ${JSON.stringify(hub.count)}\nerrors in the pages: ${errs.length}${errs.length ? "\n  " + [...new Set(errs)].slice(0, 10).join("\n  ") : ""}\n${res.length - bad} of ${res.length} rounds right`);
  if (arg("json")) fs.writeFileSync(arg("json"), JSON.stringify({ gyms: GYMS, ergs: N, seed: SEED, rounds: res, messages: hub.count, errors: errs }, null, 1)); await browser.close(); srv.close(); process.exit(bad || errs.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
