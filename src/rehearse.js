/* ---- the rehearsal (?stream=test): a whole charity ride in four minutes with made-up riders, over and over. No connection, nothing is saved.
   Slow at first, one piece at a time, so each boing can be heard; then fast to the goal. It follows the clock, not the number of pictures drawn.
   On this phone it uses the coach's own setup. The link for PRISM Live carries that setup along (&set=), because PRISM has its own memory. ---- */
Object.assign(FI, { "Rehearse the stream": "Harjoittele lähetystä", "Share the rehearsal link": "Jaa harjoituslinkki", "REHEARSAL · made-up numbers": "HARJOITUS · keksityt luvut", "A whole charity ride in four minutes with made-up riders. Nothing is saved.": "Koko keräys neljässä minuutissa keksityillä pyöräilijöillä. Mitään ei tallenneta.",
  "To try PRISM Live, add the rehearsal link there as a web widget. Take it away before the event and add the real stream link.": "Kun kokeilet PRISM Livea, lisää harjoituslinkki sinne web-widgetiksi. Poista se ennen tapahtumaa ja lisää oikea lähetyslinkki." });
const Rehearse = {
  RIDE: 240, HOLD: 20,                                            // seconds: the ride, and the full jar before it starts again
  riders: [["Testi 1", "bike", 210, 0, 240], ["Testi 2", "row", 180, 0, 110], ["Testi 3", "ski", 150, 8, 240], ["Testi 4", "bike", 240, 40, 170], ["Testi 5", "row", 200, 75, 240], ["Testi 6", "ski", 165, 115, 240], ["Testi 7", "bike", 190, 175, 240]],   // name, erg, watts, gets on, gets off
  at(t, goal, one) {                                              // kcal at t seconds
    const a = Math.min(goal * .1, one * 12), b = goal - Math.min(goal * .1, one * 8), x = Math.min(1, Math.max(0, (t - 45) / 150));
    return t < 45 ? a * t / 45 : t < 195 ? a + (b - a) * x * x * (3 - 2 * x) : t < 225 ? b + (goal - b) * (t - 195) / 30 : goal;
  },
  pack() {                                                        // the setup for the link: short texts and numbers only
    const o = {}, v = chView(true); for (const k in v) if (!["on", "ev", "goal", "cal", "eaten", "gy"].includes(k) && v[k] !== "" && (typeof v[k] === "number" || typeof v[k] === "string" && v[k].length <= 200)) o[k] = v[k]; o.tb = CE.tb;
    return btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(o)))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  },
  unpack(s) { try { const o = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0)))); return o && typeof o === "object" ? o : null; } catch (e) { return null; } },
  url: () => location.origin + location.pathname + "?stream=test&lang=" + S.lang + "&set=" + Rehearse.pack(),
  html: () => `<div class="row"><button data-reh="see">${T("Rehearse the stream")}</button><button data-reh="link">${T("Share the rehearsal link")}</button></div><p class="note">${T("A whole charity ride in four minutes with made-up riders. Nothing is saved.")} ${T("To try PRISM Live, add the rehearsal link there as a web widget. Take it away before the event and add the real stream link.")}</p>`,
  start() {
    document.body.classList.add("test"); const o = this.unpack(qp.get("set") || "") || {}, tb = ["team", "gym"].includes(o.tb || CE.tb) ? o.tb || CE.tb : "athlete";
    chHear({ ...chView(true), ...o, on: 1, ev: "test", cal: 0, eaten: 0, gy: null, bd: { by: tb, rows: [] } });   // the same checks as for a coach's message
    const v = CV, R = this.riders, one = v.g * v.k / 100, step = one * Math.max(1, v.goalK / one / 4000), gym = i => T("Test gym") + " " + "ABC"[i % 3]; if (!v.title) v.title = T("Charity ride");
    let sum, last, t0, run = 0; const again = n => { sum = R.map(() => 0); last = 0; t0 = n; v.ev = "test" + run++; for (const k in lanes) delete lanes[k]; };   // step: kcal in one piece of the picture, which shows at most 4000
    const tick = () => {
      const n = Date.now(); if (!t0 || n - t0 >= (this.RIDE + this.HOLD) * 1000) again(n); const t = (n - t0) / 1000, on = R.map(r => t < this.RIDE && t >= r[3] && t < r[4]), all = R.reduce((s, r, i) => s + (on[i] ? r[2] : 0), 0) || 1;
      v.cal = this.at(t, v.goalK, step); const add = v.cal - last; last = v.cal; if (add) (t < this.RIDE ? on : R.map(() => true)).forEach((x, i, l) => { if (x) sum[i] += add * R[i][2] / (t < this.RIDE ? all : R.reduce((s, r, j) => s + (l[j] ? r[2] : 0), 0)); });
      v.eaten = Math.floor(this.at(Math.max(0, t - 25), v.goalK, step) / one * .8);
      const W = R.map((r, i) => on[i] ? r[2] + 14 * Math.sin(n / 1700 + i * 2) : 0), H = w => w ? w * 3.4416 + 300 : 0, by = new Map(); R.forEach((r, i) => { const k = tb === "athlete" ? r[0] : gym(i); by.set(k, (by.get(k) || 0) + sum[i]); });
      v.bd = { by: tb, rows: [...by].map(([n, cal]) => ({ n, cal })).filter(z => z.cal >= 1).sort((a, b) => b.cal - a.cal) };
      v.gy = tb === "gym" ? [0, 1, 2].map(g => { const of = R.map((_, i) => i).filter(i => i % 3 === g); return { n: gym(g), cal: by.get(gym(g)), r: of.filter(i => on[i]).length, w: of.reduce((s, i) => s + W[i], 0), ch: of.reduce((s, i) => s + H(W[i]), 0) }; }).sort((a, b) => b.cal - a.cal) : null;
      R.forEach((r, i) => { const id = "test" + i; if (on[i]) onLane({ aid: id, n: r[0], m: r[1], s: 4, sid: X.sid, t: 1, w: W[i], ch: H(W[i]), nc: sum[i] }, id); else delete lanes[id]; });
      const m = s => Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0"); $("stTest").textContent = `${T("REHEARSAL · made-up numbers")} · ${m(Math.min(t, this.RIDE))} / ${m(this.RIDE)}`;
    }; tick(); setInterval(tick, 250);
  }
};
document.addEventListener("click", e => { const b = e.target.closest("[data-reh]"); if (!b) return; if (b.dataset.reh === "see") streamView("test"); else share(Rehearse.url(), b); });
