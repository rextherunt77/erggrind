/* ---- the Charity tab: not set up -> setup in three steps (1 goal, 2 riders, 3 stream) -> the ride. CE.step is 1-3 in the setup, 0 at the ride ---- */
const chOpen = {}, STEPS = ["Goal", "Riders", "Stream"];
const chCard = (h, x, id) => `<div class="card"${id ? ` id="${id}"` : ""}><h2>${T(h)}</h2>${x}</div>`;
const chFld = (id, l, v, mode) => `<div class="fld"><span>${l}</span><input type="text" id="${id}" ${mode ? 'inputmode="decimal"' : 'style="width:55%"'} value="${esc(v)}"></div>`;
const chChoice = (id, list, now) => `<div class="seg" id="${id}">${list.map(([k, n]) => `<button data-v="${k}" class="${now === k ? "sel" : ""}">${T(n)}</button>`).join("")}</div>`;
const chTryBtn = () => `<div class="row"><button id="chTry">${T("Try with test data")}</button></div><p class="note">${T("Shows the stream picture with made-up riders for a minute. Nothing is saved.")}</p>`;
const chJoined = () => evIn() && !EM.main;                          // this gym joined an event: the goal comes from the main screen
const chHead = () => `${CE.done ? `<h2>${T("Change the setup")}</h2>` : ""}<div class="steps ${CE.done ? "tabs" : ""}">${STEPS.map((n, i) => `<button data-step="${i + 1}" class="${CE.step === i + 1 ? "sel" : !CE.done && i + 1 < CE.step ? "ok" : ""}">${CE.done ? "" : `<i>${i + 1 < CE.step ? "✓" : i + 1}</i>`}${T(n)}</button>`).join("")}</div>`;   // numbered steps the first time, plain tabs when something is changed
const chFoot = (next, back) => `<div class="row" style="margin-top:16px">${back ? `<button data-step="${back}">${T("Back")}</button>` : `<button id="chOff">${T("Cancel")}</button>`}${next}</div>`;

function chIntro() {
  const old = chWhole();
  return chCard("Charity ride", `<p style="margin:4px 0 10px">${T("Every calorie biked turns into food, and people can follow it on a live stream.")}</p>${old >= 1 ? `<div class="row"><button class="p big" id="chGoOn">${T("Continue the last ride ({0} kcal)", nf(old, 0))}</button></div><div class="row"><button id="chSetup">${T("Set up a new ride")}</button></div>` : `<div class="row"><button class="p big" id="chSetup">${T("Set up a charity ride")}</button></div><p class="note">${T("Three steps: goal, riders, stream.")}</p>`}`)
    + chCard("Is another gym already setting it up?", `<p class="note">${T("Type the event code you got from them. They set the goal, you add your riders.")}</p><div class="row"><input type="text" id="evCode" maxlength="4" placeholder="C___" autocapitalize="characters" autocomplete="off" aria-label="${T("Event code")}" style="width:7em"><button id="evJoin">${T("Join the event")}</button></div>`)
    + chCard("Just looking?", chTryBtn()) + `<details class="card" id="chBk"><summary class="note">${T("Did the coach's phone break? Open its backup file")}</summary><div class="row"><button id="bkLoad">${T("Open a backup file")}</button></div></details><div class="row"><button id="chOff">${T("Turn the charity ride off")}</button></div>`;
}
function chStep1() {
  if (chJoined()) return `<h3>${T("The main screen of the event sets the goal")}</h3><p style="font-size:20px"><b>${chGoalText(chView())} · ${esc(chView().food)}</b></p>`;
  return `<h3>${T("How much do you want to bike together?")}</h3>${chChoice("chTu", [["kcal", "In calories"], ["kg", "In kilos of food"]], CE.tu)}${CE.tu === "kg" ? chFld("chGoal", T("Target (kg)"), CE.goalKg, 1) : chFld("chGoal", T("Target (kcal)"), CE.goalK, 1)}
    <h3>${T("Which food?")}</h3><div class="chips" id="chKind">${Object.keys(FOODS).map(k => `<button data-v="${k}" class="${CE.kind === k ? "sel" : ""}">${T(FOODS[k][0])}</button>`).join("")}</div><p id="chMeans" style="font-weight:700"></p>
    <details id="chMore"><summary class="note">${T("Title, sponsor and food weight (optional)")}</summary>${chFld("chTitle", T("Title"), CE.title)}${chFld("chSponsor", T("Sponsor"), CE.sponsor)}${chFld("chLink", T("Donation link"), CE.link)}${chFld("chFood", T("Food"), CE.food || T(FOODS[CE.kind][0]))}${chFld("chG", T("One piece (g)"), CE.g, 1)}${chFld("chK", T("kcal in 100 g"), CE.k, 1)}<p class="note">${T("Weights and calories are estimates. Weigh a few pieces and check the package.")}</p></details>`;
}
function chStep2() {
  const gyms = evIn() ? `<h3>${EM.main ? T("Code for the other gyms' coaches") : T("Gyms in the event")}</h3><div class="wodbig ev4">${EM.code}</div>${EM.main ? `<p class="note">${T("Each coach opens the link, types the gym's name and gets an own code for the riders. Don't give this code to riders.")}</p>` : ""}<div class="row"><button id="evShare" class="${EM.main ? "p" : ""}">${T("Share the event code")}</button><button id="evName">${T("Gym name")} ✎</button></div><div id="evList"></div>` : "";
  return `${chJoined() ? "" : `<h3>${T("Who is riding?")}</h3>${chChoice("chMany", [["one", "One gym"], ["many", "Several gyms"]], evIn() ? "many" : "one")}`}${gyms}
    <h3>${evIn() ? T("Code for the riders in your gym") : T("Code for the riders")}</h3><div class="wodbig ev4">${esc(Wod.code)}</div><p class="note">${T("Each rider opens the link on the phone at the erg and connects the phone to the PM5.")}</p><div class="row"><button class="p" id="wShare">${T("Share the code")}</button></div><div id="chErgs"></div>`;
}
function chStep3() {
  return `<h3>${T("Put the picture on your live stream")}</h3><div class="row"><button class="p" id="chShare">${T("Share the stream link")}</button><button data-view="stream">${T("Open the stream view")}</button></div><p class="note">${T("Add the link as a web widget in PRISM Live or as a browser source in OBS.")} ${T("No stream? Skip this step.")}</p>${chTryBtn()}
    <details id="chLook"><summary class="note">${T("Towers and sound")}</summary><div class="note">${T("Food towers on the stream")}</div>${chChoice("chTow", [["auto", "Now and then"], ["on", "Always"], ["off", "Off"]], CE.tow)}<div class="note" style="margin-top:12px">${T("Boing when food lands")}</div>${chChoice("chSnd", [["on", "Loud"], ["soft", "Quiet"], ["off", "Off"]], CE.snd)}<p class="note">${T("If the stream view is silent in a browser, tap it once.")}</p></details>`;
}
function chRide() {
  const row = (h, v) => `<div class="csum"><span>${T(h)}</span><b>${v}</b></div>`;
  return chCard("Charity ride", `<div id="chStat"></div><div id="chBtns"></div>`)
    + chCard("Eaten", `<div class="row"><button class="p" data-eat="1">${T("+1 eaten")}</button><button data-eat="5">+5</button><button data-eat="-1">−1</button></div>`)
    + chCard("Who earned the most", `${chChoice("chTb", [...(evIn() ? [["gym", "Gyms"]] : []), ["athlete", "Athletes"], ["team", "Teams"]], CE.tb)}<div id="chTeam"></div><p class="note">${T("Set a team by tapping the athlete's name on the WOD Code tab.")}</p>`)
    + (evIn() ? chCard("Gyms in the event", `<div id="evList"></div>`) : "")
    + chCard("Setup of the ride", row("Goal", `${chGoalText(chView())} · ${esc(chView().food)}`) + row("Code for the riders", esc(Wod.code || "–")) + (evIn() ? row("Event code", EM.code) : "") + `<div class="row"><button data-step="1">${T("Change the setup")}</button></div>`, "chCard2")
    + `<details class="card" id="chFix"><summary class="note">${T("Backup and corrections")}</summary>
      <h3>${T("Backup")}</h3><p class="note">${T("Totals are saved on this phone all the time. In an event every coach's phone also keeps every gym's total. A file is for the case that this phone breaks: open it on another phone, and that phone takes its place.")}</p><div class="row"><button id="bkSave">${T("Save a backup file")}</button><button id="bkLoad">${T("Open a backup file")}</button></div>
      <h3>${T("Set what is already done")}</h3><p class="note">${T("If a phone crashed or its data is gone, type the totals here. Counting goes on from them.")}${evIn() ? " " + T("In an event, type only what your own gym has done.") : ""}</p>${chFld("chDoneV", CE.tu === "kg" ? T("Done (kg)") : T("Done (kcal)"), "", 1)}${chFld("chDoneE", T("Eaten (pieces)"), "", 1)}<div class="row"><button id="chSet">${T("Set")}</button></div>
      <h3>${T("Start again")}</h3><div class="row">${chJoined() ? "" : `<button class="stop" id="chNew">${T("Start from zero")}</button>`}${evIn() ? `<button class="stop" id="evLeave">${T("Leave the event")}</button>` : ""}</div></details>
    <div class="row"><button class="stop" id="chOff">${T("Turn the charity ride off")}</button></div>`;
}
function chErgs() {                                                // step 2: who is connected
  const e = $("chErgs"); if (!e) return; const ls = Object.values(lanes).sort((a, b) => a.ci - b.ci), st = ST();
  paint(e, ls.length ? `<p style="margin:10px 0 4px"><b>${T("{0} ergs connected", ls.length)}</b></p>` + ls.map(l => `<div class="ev"><span class="dot ${l.s === 3 || l.s === 4 ? "on" : "wait"}"></span><span><b>${esc(l.n)}</b><small>${l.tm ? esc(l.tm) + " · " : ""}${MN[l.m]}${st[l.s] ? " · " + st[l.s] : l.s === 4 ? " · " + T("riding") : ""}</small></span></div>`).join("") : `<p class="note">${T("No ergs yet. They show here when they connect, also after the start.")}</p>`);
}
function chZero() { up({ ev: evId(), by: {}, who: {}, base: 0, floor: 0, eaten: 0 }); }
function up(o) { Object.assign(CE, o); chSave(); evPush(); chSend(true); chStat(); chMeans(); if (CE.on && !$("woBox").contains(document.activeElement)) renderSetup(); drawLive(); }
function chMeans(typed) { const e = $("chMeans"), v = chView(); if (typed > 0) chFull(Object.assign(v, { goalK: CE.tu === "kg" ? typed * CE.k * 10 : typed })); if (e && v) e.textContent = T("{0} kcal = {1} kg = {2} pieces of {3}", nf(v.goalK, 0), nf(v.goal, 1), nf(v.goalK / v.k * 100 / v.g, 0), v.food); }
function chTurn(on, step) {                                         // on: the goal is the workout of every erg; off: the totals stay
  if (on) try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (x) { }
  up({ on, step: step || 0, done: !step, ev: CE.ev || evId() }); renderChar(); Guide.place(); renderSetup(); myTick(true);
  if (on ? !busy() && !(X.w.ch && X.phase === "set") : X.w.ch && X.phase === "set") on ? sendWorkout() : endWorkout(); else if (!on && X.w.ch && X.phase === "run") endWorkout();
}
/* the switch in Setup: while it is off, nothing about charity shows. A coach sees the tab when the switch or a ride is on, a rider when the coach has a ride on */
const chShown = () => isCoach() ? CE.on || !!S.char : !!CV;
function chTab() {
  const on = chShown(), c = isCoach(); $("tabbar").querySelector("[data-t=str]").style.display = on ? "" : "none"; if (!on && S.tab === "str") showTab("erg");
  $("chSw").style.display = c ? "" : "none"; paint($("chSw"), `<h2>${T("Charity ride")}</h2><label class="sw">${T("Use the charity ride")}<input type="checkbox" id="chUse"></label><p class="note">${T("Calories become food on a live stream. While this is off, nothing about it shows in the app.")}</p>`);
  const u = $("chUse"); u.checked = on; u.onchange = () => chSwitch(u.checked);
}
async function chSwitch(on) {
  if (!on && CE.on && (chWhole() >= 1 || X.w.ch && X.phase === "run") && !await ask(T("Turn the charity ride off? The totals stay, and you can continue later."), true)) return chTab();
  S.char = on; save(); if (!on && CE.on) { chTurn(false); if (X.w.ch && X.phase === "done") endWorkout(); }
  renderAll(); renderChar(); if (on) showTab("str");
}
function chGoStep(n) { if (n === 2 && Wod.role !== "coach") Wod.host(); up(n ? { step: n } : { step: 0, done: true }); document.activeElement && document.activeElement.blur(); renderChar(); scrollTo(0, 0); }
function renderChar() {
  const c = $("charCard");
  if (!isCoach()) { const on = !!CV; if (c.dataset.a !== String(on)) { c.dataset.a = on; c.innerHTML = on ? chCard("Charity ride", `<div id="chStat"></div><div class="row"><button data-view="stream">${T("Live stream")}</button></div>`) + chCard("Who earned the most", '<div id="chTeam"></div>') : chCard("Charity ride", `<p class="note">${T("The coach turns this on. The total shows here.")}</p>`); } return chStat(); }
  delete c.dataset.a; const s = CE.step, first = !CE.done;            // first: the setup is being made; later a step is opened to change one thing
  const foot = !first ? `<div class="row" style="margin-top:16px"><button class="p" data-step="0">${T("Done")}</button></div>` : s < 3 ? chFoot(`<button class="p" data-step="${s + 1}">${T("Next")}: ${T(STEPS[s])}</button>`, s - 1) : chFoot(`<button class="p" id="chGo">${T("Start the ride")}</button>`, 2) + `<div class="row"><button data-step="0">${T("Ready, start later")}</button></div>`;
  c.innerHTML = !CE.on ? chIntro() : !s ? chRide() : `<div class="card" id="chWiz">${chHead()}${[chStep1, chStep2, chStep3][s - 1]()}${foot}</div>`;
  const num = s => parseFloat(String(s).replace(/\s/g, "").replace(",", ".")), on = (id, ev, f) => { const e = $(id); if (e) e[ev] = f; }, seg = (id, f) => on(id, "onclick", e => { const b = e.target.closest("button"); if (b) f(b.dataset.v); });
  c.querySelectorAll("[data-step]").forEach(b => b.onclick = () => chGoStep(+b.dataset.step));
  c.querySelectorAll("details").forEach(d => { d.open = !!chOpen[d.id]; d.ontoggle = () => { chOpen[d.id] = d.open; }; });
  on("chTry", "onclick", () => streamView("test")); on("bkSave", "onclick", bkSave); on("bkLoad", "onclick", bkPick);
  on("chSetup", "onclick", async () => { if (chWhole() >= 1 && !await ask(T("The last ride's {0} kcal are set to zero. Go on?", nf(chWhole(), 0)), true)) return; if (evIn()) evLeave(); chZero(); chOldKuula(); chTurn(true, 1); scrollTo(0, 0); });
  on("chGoOn", "onclick", () => chTurn(true));
  on("chOff", "onclick", async () => { if (CE.step) chTurn(false); else chSwitch(false); });
  if (!CE.on) return;
  for (const [id, k, n] of [["chTitle", "title", 60], ["chSponsor", "sponsor", 60], ["chLink", "link", 80], ["chFood", "food", 30]]) on(id, "onchange", e => up({ [k]: e.target.value.trim().slice(0, n) }));
  for (const [id, k, a, b] of [CE.tu === "kg" ? ["chGoal", "goalKg", .01, 1e4] : ["chGoal", "goalK", 10, 1e7], ["chG", "g", .1, 1e4], ["chK", "k", 1, 900]]) on(id, "onchange", e => { up({ [k]: chNum(num(e.target.value), a, b, CE[k]) }); e.target.value = CE[k]; });
  on("chGoal", "oninput", e => chMeans(num(e.target.value)));
  on("chSet", "onclick", () => {                                   // the total becomes what was typed; an empty field stays as it is
    const a = num($("chDoneV").value), e = num($("chDoneE").value), o = {}; if (a >= 0) { o.base = (CE.tu === "kg" ? a * CE.k * 10 : a) - (chSumUp() - CE.base); o.floor = 0; } if (e >= 0) o.eaten = Math.round(e);
    if (!("base" in o) && !("eaten" in o)) return; up(o); dlog("already done set by hand: " + chWhole() + " kcal, eaten " + CE.eaten); chOpen.chFix = false; renderChar(); scrollTo(0, 0);
  });
  seg("chTb", v => { up({ tb: v }); renderChar(); }); seg("chSnd", v => { up({ snd: v }); renderChar(); }); seg("chTow", v => { up({ tow: v }); renderChar(); });
  seg("chTu", k => { if (k === CE.tu) return; const v = chView(); up(k === "kg" ? { tu: "kg", goalKg: Math.round(v.goal * 10) / 10 } : { tu: "kcal", goalK: Math.round(v.goalK) }); renderChar(); });
  seg("chKind", k => { up({ kind: k, food: "", g: FOODS[k][1], k: FOODS[k][2] }); renderChar(); });
  seg("chMany", async k => { if (k === "many" && !evIn()) return evStart(); if (k === "one" && evIn() && await ask(T("Leave the event? What your gym has biked stays in its total."), true)) evLeave(); });
  c.querySelectorAll("[data-eat]").forEach(b => b.onclick = () => up({ eaten: Math.max(0, CE.eaten + +b.dataset.eat) }));
  const url = () => location.origin + location.pathname + "?stream=" + Wod.code + "&lang=" + S.lang + (LOCAL ? "&net=local" : "") + (qp.get("relay") ? "&relay=" + encodeURIComponent(qp.get("relay")) : "");
  const room = () => { if (Wod.role !== "coach") Wod.host(); };
  on("chShare", "onclick", e => { room(); share(url(), e.target); });
  on("chNew", "onclick", e => arm(e.target, async () => { if (evIn()) { if (await ask(T("This sets every gym in the event to zero. Go on?"), true)) { evZero(); evBump({ run: evId() }); renderChar(); myTick(true); } return; } chZero(); renderChar(); myTick(true); }));
  chStat(); chMeans();
}
