/* ================= a short tour on the first visit, as in REPGrind and WODGrind =================
   Asks first who is looking: someone on an erg and a coach need different things. A rider who opens a coach's link goes straight to the rider's steps.
   A step is [tab, what to show, text, only when, what to show if that is too tall for the screen]; a step whose place is not on the screen is left out. */
Object.assign(FI, { "Welcome to ERGGrind! What will you do here?": "Tervetuloa ERGGrindiin! Mitä teet täällä?", "I'm on an erg": "Olen laitteella", "I'm the coach": "Olen valmentaja", "Skip the tour": "Ohita esittely", "Skip": "Ohita", "Show the tour again": "Näytä esittely uudelleen", "Tour": "Esittely",
  "Tap + Athlete and add your name. It shows on the leaderboard.": "Napauta + Urheilija ja lisää nimesi. Se näkyy tulostaululla.",
  "Connect the phone to the PM5. The moving picture shows which buttons to press on the monitor. Then tap Connect to the erg.": "Yhdistä puhelin PM5:een. Liikkuva kuva näyttää, mitä nappeja monitorista painetaan. Napauta sitten Yhdistä laitteeseen.",
  "This browser can't read the erg: that needs Chrome on Android or a computer. You can still join with a code and follow the leaderboard.": "Tämä selain ei voi lukea laitetta: siihen tarvitaan Chrome Androidilla tai tietokoneella. Voit silti liittyä koodilla ja seurata tulostaulua.",
  "Is a coach running the workout? Type the code here and join. The workout then comes to your monitor by itself.": "Vetääkö valmentaja treenin? Kirjoita koodi tähän ja liity. Treeni tulee silloin monitoriisi itsestään.",
  "You have joined with the coach's code. The workout comes to your monitor by itself, and the live screen opens when it starts.": "Olet liittynyt valmentajan koodilla. Treeni tulee monitoriisi itsestään, ja livenäyttö aukeaa, kun treeni alkaa.",
  "Training on your own? Choose the workout on this page and press Start. The live screen opens by itself.": "Treenaatko yksin? Valitse treeni tältä sivulta ja paina Aloita. Livenäyttö aukeaa itsestään.",
  "Your result shows here after the workout. History keeps the earlier ones and your best results.": "Tuloksesi näkyy tässä treenin jälkeen. Historia säilyttää aiemmat ja parhaat tuloksesi.",
  "Start here: make a code and share it. Riders join with it on the phone at their erg. A TV that joins without an erg shows the leaderboard.": "Aloita tästä: luo koodi ja jaa se. Urheilijat liittyvät sillä laitteensa puhelimella. TV, joka liittyy ilman laitetta, näyttää tulostaulun.",
  "This is your code. Share it: riders join with it on the phone at their erg. A TV that joins without an erg shows the leaderboard.": "Tämä on koodisi. Jaa se: urheilijat liittyvät sillä laitteensa puhelimella. TV, joka liittyy ilman laitetta, näyttää tulostaulun.",
  "Choose the workout: a single piece, intervals or free. Set it by distance, time or calories.": "Valitse treeni: yksi veto, intervallit tai vapaa. Aseta se matkan, ajan tai kaloreiden mukaan.",
  "The charity ride is the workout now: every erg goes towards the shared goal.": "Hyväntekeväisyysajo on nyt treeninä: jokainen laite vie kohti yhteistä tavoitetta.",
  "Send to the ergs puts the workout on every monitor. Start runs the same countdown on every phone.": "Lähetä laitteisiin vie treenin jokaiseen monitoriin. Aloita käynnistää saman lähtölaskennan joka puhelimessa.",
  "Results open here when the workout ends. You can share them or save them as a file.": "Tulokset aukeavat tähän, kun treeni päättyy. Voit jakaa ne tai tallentaa tiedostoksi.",
  "Raising money? Turn this on, and every calorie becomes food on a live stream. The ride gets its own tab.": "Keräätkö rahaa? Kytke tämä päälle, niin jokainen kalori muuttuu ruoaksi livelähetyksessä. Ajo saa oman välilehden.",
  "No erg nearby? Open this and try the app with a demo erg.": "Eikö laitetta ole lähellä? Avaa tämä ja kokeile sovellusta demolaitteella.",
  "You can see this tour again here. Have a good workout!": "Tämän esittelyn voi katsoa uudelleen täältä. Hyvää treeniä!" });
const Tour = {
  first: !load("eg_seenv", "") && !load("eg_tour", 0), el: null, i: 0, st: [], tm: 0,
  demo: ["erg", "#ergCard details:has([data-demo])", "No erg nearby? Open this and try the app with a demo erg.", () => !erg],
  last: ["set", "#tourAgain", "You can see this tour again here. Have a good workout!"],
  steps(coach) {
    return (coach ? [
      ["wod", "#wodCard", "Start here: make a code and share it. Riders join with it on the phone at their erg. A TV that joins without an erg shows the leaderboard.", () => !Wod.role],
      ["wod", "#wodCard .wodbig", "This is your code. Share it: riders join with it on the phone at their erg. A TV that joins without an erg shows the leaderboard.", () => Wod.role === "coach"],
      ["erg", "#wk,#woBox .chips,#wu", "Choose the workout: a single piece, intervals or free. Set it by distance, time or calories.", () => isCoach() && !CE.on],
      ["erg", "#woBox", "The charity ride is the workout now: every erg goes towards the shared goal.", () => isCoach() && CE.on],
      ["erg", "#woBtn", "Send to the ergs puts the workout on every monitor. Start runs the same countdown on every phone.", isCoach],
      ["res", "#tabbar [data-t=res]", "Results open here when the workout ends. You can share them or save them as a file."],
      ["set", "#chSw", "Raising money? Turn this on, and every calorie becomes food on a live stream. The ride gets its own tab.", () => !CE.on], this.demo, this.last
    ] : [
      ["erg", "#ergCard .ath", "Tap + Athlete and add your name. It shows on the leaderboard.", () => !S.name],
      ["erg", "#how,#eConn", "Connect the phone to the PM5. The moving picture shows which buttons to press on the monitor. Then tap Connect to the erg.", () => canBle() && !erg, "#how .hf"],
      ["erg", "#ergCard", "This browser can't read the erg: that needs Chrome on Android or a computer. You can still join with a code and follow the leaderboard.", () => !canBle() && !erg],
      ["wod", "#wodCard", "Is a coach running the workout? Type the code here and join. The workout then comes to your monitor by itself.", () => !Wod.role],
      ["wod", "#wodCard", "You have joined with the coach's code. The workout comes to your monitor by itself, and the live screen opens when it starts.", () => Wod.role === "athlete"],
      ["erg", "#woBtn", "Training on your own? Choose the workout on this page and press Start. The live screen opens by itself.", isCoach],
      ["res", "#tabbar [data-t=res],#tabbar [data-t=hist]", "Your result shows here after the workout. History keeps the earlier ones and your best results."], this.demo, this.last
    ]).filter(s => !s[3] || s[3]());
  },
  open(who) {                                                     // who: "rider", "coach" or nothing = ask
    if (this.el || X.phase === "run") return; closeLive(); $("appMenu").classList.remove("on");
    const o = this.el = document.createElement("div"); o.id = "tour"; o.setAttribute("role", "dialog"); o.setAttribute("aria-modal", "true"); o.setAttribute("aria-label", T("Tour")); o.innerHTML = '<div id="tourHole"></div><div id="tourBox"></div>'; document.body.appendChild(o);
    this.tm = setInterval(() => X.phase === "run" ? this.end() : this.place(), 200);        // cards are redrawn all the time; a workout that starts wins over the tour
    if (who) return this.go(who === "coach"); showTab("erg"); this.st = []; o.className = "ask";
    $("tourBox").innerHTML = `<div id="tourT" aria-live="polite">${T("Welcome to ERGGrind! What will you do here?")}</div><div class="row"><button class="p" data-tour="rider">${T("I'm on an erg")}</button><button class="p" data-tour="coach">${T("I'm the coach")}</button></div><div class="row"><button data-tour="end">${T("Skip the tour")}</button></div>`; $("tourBox").querySelector("button").focus();
  },
  go(coach) {
    this.coach = coach; this.st = this.steps(coach); this.i = 0; this.el.className = "";
    $("tourBox").innerHTML = '<div id="tourT" aria-live="polite"></div><div class="tb2"><small id="tourN"></small><span><button data-tour="end"></button> <button data-tour="back"></button> <button class="p" data-tour="next"></button></span></div>'; this.show(1);
  },
  rect() { const s = this.st[this.i]; if (!s) return null; const r = this.around(s[1]); return s[4] && (!r || r.h + $("tourBox").offsetHeight + 34 > innerHeight) && this.around(s[4]) || r; },
  around(q) {                                                     // the box around everything q names that is on the screen
    const rs = [...document.querySelectorAll(q)].map(e => e.getBoundingClientRect()).filter(r => r.width && r.height); if (!rs.length) return null;
    const l = Math.min(...rs.map(r => r.left)), t = Math.min(...rs.map(r => r.top)); return { l, t, w: Math.max(...rs.map(r => r.right)) - l, h: Math.max(...rs.map(r => r.bottom)) - t };
  },
  show(d) {
    for (; ; this.i += d) { const s = this.st[this.i]; if (!s) { if (d > 0) return this.end(true); this.i = 0; return this.show(1); } showTab(s[0]); if (this.rect()) break; }
    const n = this.st.length, b = q => $("tourBox").querySelector(`[data-tour=${q}]`), z = this.i === n - 1;
    $("tourT").textContent = T(this.st[this.i][2]); $("tourN").textContent = this.i + 1 + " / " + n; b("end").textContent = T("Skip"); b("end").style.display = z ? "none" : ""; b("back").textContent = T("Back"); b("back").style.display = this.i ? "" : "none"; b("next").textContent = T(z ? "Done" : "Next"); b("next").focus({ preventScroll: true });
    const r = this.rect(), free = innerHeight - r.h - $("tourBox").offsetHeight - 40; if (!this.st[this.i][1].startsWith("#tabbar")) scrollBy(0, r.t - Math.max(14, free / 2)); this.place();
  },
  place() {
    const r = this.rect(), h = $("tourHole"), b = $("tourBox"); if (!r) return; const H = b.offsetHeight, put = (e, o) => { for (const k in o) if (e.style[k] !== o[k] + "px") e.style[k] = o[k] + "px"; };
    put(h, { left: r.l - 6, top: r.t - 6, width: r.w + 12, height: r.h + 12 });
    put(b, { top: r.t + r.h + 18 + H < innerHeight ? r.t + r.h + 14 : r.t - 18 - H > 0 ? r.t - 14 - H : innerHeight - H - 8 });
  },
  end(done) { clearInterval(this.tm); if (this.el) this.el.remove(); this.el = null; this.first = false; store("eg_tour", 1); showTab(done && this.coach ? "wod" : "erg"); },
  auto() {                                                        // only for someone new, and never over a workout, a question or another gym's event link
    if (!this.first || STREAM || qp.get("demo") || qp.get("event")) return; const link = !!qp.get("wod");
    setTimeout(() => { if (X.phase !== "run" && !erg && !my.linking && !$("dlg").classList.contains("on") && !$("live").classList.contains("on")) this.open(link ? "rider" : ""); }, 1200);
  }
};
document.addEventListener("click", e => {
  const b = e.target.closest("#tourAgain,[data-tour]"); if (!b) return; const a = b.dataset.tour;
  if (b.id === "tourAgain") Tour.open(); else if (a === "end") Tour.end(); else if (a === "rider" || a === "coach") Tour.go(a === "coach"); else { const d = a === "next" ? 1 : -1; Tour.i += d; Tour.show(d); }
});
document.addEventListener("keydown", e => { if (e.key === "Escape" && Tour.el) Tour.end(); });
