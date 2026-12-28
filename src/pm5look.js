/* ================= the PM5 look =================
   Riders should recognise the monitor in front of them: the connect help and the live screen are drawn as a PM5.
   Screens follow the pictures in Concept2's PM5 manual. What the monitor shows after Connect is not in the manual, so that one is simplified. */
Object.assign(FI, { "On the PM5, press Menu": "Paina PM5:stä Menu", "Press the button next to Connect": "Paina Connect-rivin (Yhdistä) nappia", "On the phone, tap Connect to the erg": "Napauta puhelimesta Yhdistä laitteeseen", "Pick the same number and tap Pair": "Valitse sama numero ja napauta Muodosta laitepari",
  "ERGGrind wants to pair": "ERGGrind haluaa muodostaa laiteparin", "Pair": "Muodosta laitepari", "Connected": "Yhdistetty", "Pause": "Tauko", "Play": "Toista", "How to connect": "Näin yhdistät", "Animation: a PM5 monitor and a phone go through the four steps below": "Animaatio: PM5-monitori ja puhelin käyvät läpi alla olevat neljä vaihetta",
  "Units": "Yksiköt", "Live screen look": "Livenäytön ulkoasu", "PM5 monitor": "PM5-monitori", "left": "jäljellä", "own": "omat" });
const How = {
  f: 0, run: true, LEN: [1700, 1300, 1900, 1900, 1900, 1700, 1500, 2600], FIRST: [0, 2, 4, 5],
  html() {
    const st = ["On the PM5, press Menu", "Press the button next to Connect", "On the phone, tap Connect to the erg", "Pick the same number and tap Pair"], mach = { bike: "Just Ride", row: "Just Row", ski: "Just Ski" }[S.mach] || "Just Row";
    return `<div id="how"><div class="hf" role="img" aria-label="${T("Animation: a PM5 monitor and a phone go through the four steps below")}"><div class="hm"><div class="foot"></div><div class="cs"><div class="pm">PM5</div><div class="lcd"><div data-on="12"><div class="tt">Main Menu</div><div class="fr"></div><div class="mn">${[mach, "Select Workout", "Connect", "Memory", "More Options"].map((m, i) => `<div${i === 2 ? ' data-inv="2"' : ""}>${m}</div>`).join("")}</div></div><div data-on="34567"><div class="tt">Connect</div><div class="fr cn">PM5<div class="no" data-inv="56">430123456</div></div></div></div><div class="sd"><i></i><i></i><i data-hot="2"></i><i></i><i></i></div><div class="ks"><span>Units</span><span>Display</span><span data-hot="0">Menu</span></div></div></div>
      <div class="hp"><div class="wm">ERG<b>GRIND</b></div><div class="go" data-on="4" data-hot="4">${T("Connect to the erg")}</div><div class="sh" data-on="56">${T("ERGGrind wants to pair")}<div class="rw" data-hot="5" data-sel="6">PM5 430123456</div><div class="pr" data-hot="6">${T("Pair")}</div></div><div class="ok" data-on="7"><svg width="56" height="56" viewBox="0 0 56 56"><circle cx="28" cy="28" r="28" fill="#3ccf7a"/><path d="M16 29l8 8 16-17" fill="none" stroke="#0b1a20" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>${T("Connected")}</div></div></div><button id="howP"></button>
      <div class="hs">${st.map((s, i) => `<button data-how="${i}"><i></i><span>${T(s)}</span></button>`).join("")}</div></div>`;
  },
  show() {                                                        // puts the picture on step f and books the next one
    clearTimeout(this.tm); const el = $("how"); if (!el) return; const f = this.f, cur = f < 2 ? 0 : f < 4 ? 1 : f < 5 ? 2 : 3;
    el.querySelectorAll("[data-on]").forEach(e => e.hidden = !e.dataset.on.includes(f));
    for (const [k, c] of [["hot", "hot"], ["inv", "inv"], ["sel", "sel"]]) el.querySelectorAll(`[data-${k}]`).forEach(e => e.classList.toggle(c, e.dataset[k].includes(f)));
    el.querySelector(".lcd").classList.toggle("off", !f); el.querySelector(".hf").classList.toggle("ph", f > 3); const hf = el.querySelector(".hf"), W = hf.clientWidth; if (W) { const k = Math.min(.64, (W - 160) / 274); hf.style.setProperty("--sc", k.toFixed(3)); hf.style.setProperty("--mv", (5 + 137 * k - W / 2).toFixed(1) + "px"); }
    el.querySelectorAll("[data-how]").forEach((b, i) => { const ok = f === 7 || i < cur; b.className = ok ? "dn" : i === cur ? "cur" : ""; b.firstChild.textContent = ok ? "✓" : i + 1; });
    $("howP").textContent = this.run ? T("Pause") : T("Play");
    if (this.run) this.tm = setTimeout(() => { if (el.offsetParent) this.f = (f + 1) % 8; this.show(); }, this.LEN[f]);
  },
  mount() { const el = $("how"); if (!el || el._on) return; el._on = 1; this.f = 0; this.show(); }
};
if (matchMedia("(prefers-reduced-motion: reduce)").matches) How.run = false;
document.addEventListener("click", e => {
  const b = e.target.closest("[data-how],#howP,[data-pk]"); if (!b) return;
  if (b.id === "howP") { How.run = !How.run; How.show(); } else if (b.dataset.how) { How.f = How.FIRST[+b.dataset.how]; How.show(); }
  else if (b.dataset.pk === "u") { const m = erg && erg.m || "bike"; S.unit = { ...S.unit, [m]: UNITS[(UNITS.indexOf(unitOf(m)) + 1) % 3] }; delete S.pu; save(); drawLive(); } else if (b.dataset.pk === "a") $("lvAll").click(); else closeLive();
});
/* the live screen: same places as on the PM5. A BikeErg opens in calories, the others in pace; Units goes round and is remembered per machine. */
const pmLook = () => S.look !== "colour";
const pt = s => ft(s).replace(/^0:/, ":");                        // the PM5 writes :14
const pfit = (v, max, w) => { const s = String(v), n = [...s].reduce((a, c) => a + (/[\d–]/.test(c) ? .56 : .3), 0); return `<span style="font-size:${Math.min(max, w / n).toFixed(1)}cqw">${s}</span>`; };
const UNITS = ["pace", "watts", "cal"], unitOf = m => { const v = S.unit && S.unit[m]; return UNITS.includes(v) ? v : m === "bike" ? "cal" : "pace"; };
const goalSecs = v => String(v).split(":").reduce((a, b) => a * 60 + +b, 0);
const goalRound = (w, l, on) => Math.min(w.n, Math.floor(have(w, l) / (total(w, l.m) / w.n) + 1e-6) + (l.s === 4 || !on ? 1 : 0)) + "/" + w.n;
function pmView(w, l) {
  const el = $("lvMe"), P = per(l.m), u = unitOf(l.m), fin = l.s === 6 || l.s === 7, rest = l.s === 5, free = w.k === "free", ch = w.ch && chView(), g = goalOf(w, l), on = l.t > 0 && l.d > 0;
  const left = !fin && !rest && !free && !ch, pa = on ? P * l.t / l.d : 0, wa = on ? 2.8 / Math.pow(pa / 500, 3) : 0;   // the bike's time for 1000 m stands for the same watts as 500 m on the others
  const now = u === "cal" ? num(l.ch) : u === "pace" ? l.p ? ft(l.p) : "–" : num(l.w), un = u === "cal" ? "Cal/hr" : u === "pace" ? "/" + P + "m" : "watt";
  const time = rest ? pt(l.rest) : pt(left && w.u === "s" ? goalSecs(g.v) : l.t), met = [left && w.u === "m" ? g.v : Math.floor(l.d), "m"], cal = [left && w.u === "c" ? g.v : Math.floor(l.cal), "Cal"];
  const r3 = ch ? [g.v, (ch.tu === "kg" ? "kg" : "kcal") + "\n" + T("left")] : u === "cal" || !free && w.u === "c" ? cal : met;   // what the goal counts is always on the screen
  const r4 = u === "cal" ? met : [!on ? "–" : u === "pace" ? ft(pa, 1) : num(wa), "ave\n" + un];
  const sp = erg && erg.sp || { d: 0, c: 0 }, r5 = w.k === "iv" ? [goalRound(w, l, on), T("round")] : u === "cal" ? [Math.max(0, Math.floor(l.cal - sp.c)), "split\nCal"] : [Math.max(0, Math.floor(l.d - sp.d)), "split\nmeters"];
  const h = free ? l.t < 1800 ? 1800 : Math.ceil((l.t + 1) / 3600) * 3600 : w.u === "s" ? total(w, l.m) : 0, q = byCal(w) ? l.cal : l.d;   // with no goal: metres in 30 minutes, then in full hours
  const r6 = ch ? [Math.floor(l.nc || 0), "kcal\n" + T("own")] : [fin || !on || !h && !(have(w, l) > 0) ? "–" : h ? Math.round(q / l.t * h) : ft(l.t * total(w, l.m) / have(w, l)), "projected\n" + (h ? (byCal(w) ? "Cal " : "m ") + ft(h) : "finish")];
  if (!el.querySelector(".pmm")) el.innerHTML = `<div class="pmm"><div class="bx"><div class="top"></div><div class="md"><div class="lcd"></div><div class="sd" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div></div><div class="ks"><button data-pk="u"></button><button data-pk="a"></button><button data-pk="c"></button></div></div></div>`;
  el.style.backgroundColor = ""; const [k1, k2, k3] = el.querySelectorAll(".ks button"); k1.textContent = T("Units"); k2.textContent = T("Everyone"); k3.textContent = T("Close");
  paint(el.querySelector(".top"), `<span>${MN[l.m]}</span><span>${ST()[l.s] || ""}</span><span>PM5</span>`);
  const low = (v, t) => `<div class="r lo"><span class="c">${pfit(v, 11.5, 43)}</span><small>${t}</small></div>`;
  paint(el.querySelector(".lcd"), `<div class="r r1"><span class="c">${pfit(time, 15, 44)}${rest ? `<small>${T("rest")}</small>` : ""}</span><span class="c">${pfit(num(l.r), 15, 18)}${l.m === "bike" ? '<small class="rpm">r\np\nm</small>' : "<small>s/m</small>"}</span></div><div class="r r2">${pfit(now, 24, 56)}<small>${un}</small></div><div class="r r1 r3"><span class="c">${pfit(r3[0], 15, ch ? 34 : 38)}<small style="white-space:pre">${r3[1]}</small></span><span class="c">${l.h ? pfit(Math.round(l.h), 13, 20) + `<small class="hr">♥</small>` : ""}</span></div>${low(...r4)}${low(...r5)}${low(...r6)}`);
}
