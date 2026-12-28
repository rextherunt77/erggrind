/* ================= the live screen's looks =================
   Colour: the rider's whole screen fills up on the way to the goal, in the colour of the effort. Race lanes: everyone on the way to the finish.
   Effort is watts against the rider's own hard limit (S.pw by name, sent along as pw): easy under 60 %, steady under 100 %, hard under 150 %, then max. */
Object.assign(FI, { "Earned by team": "Joukkueiden ansaitsemat", "Earned by athlete": "Urheilijoiden ansaitsemat", "piece": "kpl", "Food towers on the stream": "Ruokatornit lähetyksessä", "Now and then": "Välillä", "Always": "Aina", "Off": "Pois",  "Easy": "Kevyt", "Steady": "Tasainen", "Hard": "Kova", "Max": "Täysillä", "Rest": "Lepo", "Ready": "Valmis", "Not moving": "Paikallaan", "Everyone": "Kaikki", "My numbers": "Omat luvut", "cal/hour": "cal/h", "heart rate": "syke", "Finish": "Maali", "Effort colours": "Tehon värit",
  "Hard starts at": "Kova alkaa", "for {0}": "urheilijalle {0}", "Each athlete can have their own limit. It colours the live screen and their lane on the leaderboard.": "Jokaisella urheilijalla voi olla oma raja. Se värittää livenäytön ja oman radan tulostaululla.", "Less": "Vähemmän", "More": "Enemmän" });
const PW0 = 200, ZONES = [["Easy", "#3fb6ff", "#0e3450", 0], ["Steady", "#3ccf7a", "#0f3d26", .6], ["Hard", "#ffb020", "#4a3206", 1], ["Max", "#ff5a4f", "#4d1512", 1.5]];
const pwOf = n => { const v = S.pw && +S.pw[n]; return v >= 40 && v <= 1500 ? v : PW0; };
const effort = {};                                                // by phone id: watts smoothed over a few seconds, and a zone that does not flicker at a limit
function zoneOf(l) {
  const n = Date.now(), e = effort[l.id] || (effort[l.id] = { w: l.w, z: -1, at: n, sid: X.sid }); if (n - e.at > 6000 || e.sid !== X.sid) Object.assign(e, { w: l.w, z: -1, sid: X.sid });
  e.w += (l.w - e.w) * (1 - Math.exp(-(n - e.at) / 2500)); e.at = n; if (!(l.w > 0) && e.w < 15) { e.z = -1; return null; }
  const q = e.w / (l.pw || PW0), at = k => ZONES.reduce((z, x, i) => q >= x[3] * k ? i : z, 0);
  if (e.z < 0) e.z = at(1); else { const up = at(1.03), dn = at(.97); if (up > e.z) e.z = up; else if (dn < e.z) e.z = dn; } return ZONES[e.z];
}
const num = v => v ? nf(Math.round(v), 0) : "–";
const zoneKey = () => `<span class="zl">${ZONES.map(z => `<span><i style="background:${z[1]}"></i>${T(z[0])}</span>`).join("")}</span>`;
/* what: the big number, its label, and how full the screen is */
function goalOf(w, l) {
  const c = w.ch && chView(); if (c) { const kg = c.tu === "kg", left = Math.max(0, kg ? c.goal - chKg(c, c.cal) : c.goalK - c.cal), n = left || (kg ? chKg(c, c.cal) : c.cal); return { v: nf(n, kg ? 2 : 0), lab: T(!left ? "Goal reached!" : kg ? "kg left together" : "kcal left together"), f: Math.min(1, c.cal / c.goalK) }; }
  if (l.s === 6 || l.s === 7) return { v: timed(w) ? (byCal(w) ? Math.floor(calOf(w, l)) : Math.floor(l.d)) : l.s === 6 ? ft(ftime(w, l), 1) : Math.floor(have(w, l)), lab: (l.s === 6 ? T("finished") : T("stopped")) + (l.s === 6 && !timed(w) ? "" : byCal(w) || !timed(w) && w.u === "c" ? " · cal" : " · m"), f: l.s === 6 ? 1 : prog(w, l) };
  if (w.k === "free") return { v: ft(l.t), lab: T("time"), f: 1 };
  const one = total(w, l.m) / (w.k === "iv" ? w.n : 1), x = have(w, l), rnd = w.k === "iv" ? ` · ${T("round")} ${Math.min(w.n, Math.floor(x / one + 1e-6) + 1)}/${w.n}` : "";
  if (l.s === 5) return { v: ft(l.rest), lab: rnd.slice(3) || T("rest"), f: w.r ? 1 - Math.min(1, l.rest / w.r) : 1 };
  const done = w.k === "iv" ? x % one : x, rem = Math.max(0, one - done);
  return { v: w.u === "s" ? ft(Math.ceil(rem)) : Math.ceil(rem), lab: (w.u === "m" ? T("metres left") : w.u === "s" ? T("time left") : T("calories left")) + rnd, f: Math.min(1, done / one) };
}
function colourView(w, l, clk) {
  const z = l.s === 4 ? zoneOf(l) : null, g = goalOf(w, l), all = Object.values(lanes), el = $("lvMe");
  const [name, c, dark] = l.s === 5 ? [T("Rest"), "#a9b8ca", "#28323e"] : l.s === 6 ? [T("Finished"), "#e9edf2", "#28323e"] : z ? [T(z[0]), z[1], z[2]] : [l.s === 4 ? T("Not moving") : ST()[l.s] || "", "#8a95a3", "#1b2027"];
  const lab = g.lab + (all.length > 1 && l.t > 0 ? ` · ${T("place")} ${placeOf(w, all, l)}/${all.length}` : ""), wide = innerWidth >= 760;
  const size = Math.min(64, 152 / String(g.v).length), n = (v, t) => `<div><b>${v}</b><span>${t}</span></div>`;
  const h = `<div class="hd"><span>${esc(title(w))}${Wod.code ? " · " + esc(Wod.code) : ""}</span><b>${clk}</b></div><div class="zn">${name || "&nbsp;"}</div><div class="main" style="font-size:min(${wide ? size / 2 : size}cqw,${wide ? 36 : 30}cqh)">${g.v}</div><div class="ml">${lab}</div><div class="nums">${n(num(l.w), "watts")}${n(num(l.ch), T("cal/hour"))}${n(num(l.r), rateU(l.m))}${l.h ? n(num(l.h), T("heart rate")) : n(l.p ? ft(l.p, 1) : "–", "/" + per(l.m) + " m")}</div>`;
  if (!el.firstChild) el.innerHTML = '<div class="ly"></div><div class="ly fill" aria-hidden="true"></div>';
  const [a, b] = el.children; paint(a, h); paint(b, h); el.style.backgroundColor = dark; b.style.backgroundColor = c; b.style.clipPath = `inset(${((1 - g.f) * 100).toFixed(1)}% 0 0 0)`;
}
/* Race lanes. With a goal the bar is how much is done. In a timed piece the leader's bar follows the clock and the others show how far behind they are. */
function raceLanes(w) {
  const el = $("lvBd"), ran = X.phase === "run" || X.phase === "done", all = Object.values(lanes), ls = ran ? rank(w, all) : all.sort((a, b) => a.ci - b.ci), n = ls.length;
  if (!n) { el._k = ""; paint(el, `<p class="note">${T("No ergs yet.")}</p>`); return; }
  const wide = innerWidth >= 760, tv = wide && !lanes[aid], H = $("lvBody").clientHeight, rh = Math.max(tv ? 14 : 34, Math.min(tv ? 64 : 44, (H - 6) / (n * 1.12 + .95))), fs = tv ? Math.max(10, Math.min(34, rh * .66, innerWidth / 42)) : 15;
  const flag = ran && w.k !== "free", top = Math.max(1e-6, ...ls.map(l => score(w, l))), calS = byCal(w);
  const key = [n, flag].join() + tv + S.lang + JSON.stringify(w);
  if (el._k !== key) {                                            // rows stay in place between updates, so the bars glide
    el._k = key; el._h = null;
    el.innerHTML = `<div class="lanes ${flag ? "flag" : ""}"><div class="lh"><span></span><span></span><span class="fi"><span></span><span>${flag ? T("Finish") + ", " + esc(w.k === "iv" ? title(w) : w.x2 && w.u === "m" ? title(w) : amount(w.u, w.v)) : ""}</span></span><span class="nu wd">watts</span><span class="nu">cal/h</span></div>${ls.map(() => `<div class="ln"><span class="rk"></span><span class="nm"></span><div class="tr"><i></i><b></b><em></em></div><span class="nu wd"></span><span class="nu"></span></div>`).join("")}</div>`;
  }
  const box = el.firstChild; box.style.fontSize = fs.toFixed(1) + "px"; box.style.setProperty("--bh", rh.toFixed(1) + "px");
  ls.forEach((l, i) => {
    const r = box.children[i + 1], [rk, nm, tr, wt, ch] = r.children, [bar, val, inf] = tr.children, z = l.s === 4 ? zoneOf(l) : null, on = ran && l.t > 0, old = l.id !== aid && Date.now() - l.at > 5000;
    const f = !on ? 0 : w.k === "free" ? score(w, l) / top * .9 : timed(w) ? score(w, l) / top * (l.s === 6 ? 1 : Math.max(...ls.map(q => prog(w, q)))) : prog(w, l);
    const v = !on ? "" : timed(w) ? Math.floor(calS ? calOf(w, l) : l.d) + (calS ? " cal" : " m") : l.s === 6 ? ft(ftime(w, l), 1) : Math.floor(have(w, l)) + (w.u === "m" ? " m" : " cal");
    r.className = "ln" + (l.id === aid ? " me" : "") + (old ? " old" : ""); paint(rk, on ? String(placeOf(w, ls, l)) : ""); paint(nm, esc(l.n)); nm.title = l.n;
    bar.style.width = (f * 100).toFixed(1) + "%"; bar.style.backgroundColor = l.s === 6 ? "#e9edf2" : z ? z[1] : "#8a95a3";
    const inside = f * tr.clientWidth > (v.length + 1) * fs * .62; val.className = inside ? "in" : ""; val.style.width = inside ? (f * 100).toFixed(1) + "%" : ""; val.style.marginLeft = inside || !f ? "" : (f * 100).toFixed(1) + "%"; paint(val, v);
    const st = old ? T("no signal") : l.s === 5 ? T("rest") + " " + ft(l.rest) : l.s === 4 || on && l.s === 6 ? "" : (l.s === 3 ? "✓ " : "") + (ST()[l.s] || ""), note = (l.early ? `<span class="warn">${T("early start")}</span> ` : "") + (l.s >= 8 || old ? `<span class="warn">${st}</span>` : st);
    paint(inf, f > .7 && note ? "" : note); paint(wt, num(l.w)); paint(ch, num(l.ch));
  });
}
let lvAll = false;
function drawViews(w, l, clk) {
  $("live").classList.toggle("all", !!l && lvAll); $("lvMe").style.display = l ? "" : "none"; $("lvAll").textContent = lvAll ? T("My numbers") : T("Everyone");
  const tri = !!l && isTri(w) && !!l.tri, pm = !!l && !lvAll && !tri && pmLook(), was = $("live").classList.contains("pm"); $("live").classList.toggle("pm", pm);
  if (pm !== was) { $("lvMe").innerHTML = ""; $("lvMe").style.backgroundColor = ""; }
  if (tri !== !!$("lvMe")._tri) { $("lvMe")._tri = tri; $("lvMe")._h = null; $("lvMe").innerHTML = ""; $("lvMe").style.backgroundColor = ""; }
  if (tri) triView(w, l); else if (pm) pmView(w, l); else if (l) colourView(w, l, clk); if (!l || lvAll || pm || innerWidth >= 760) raceLanes(w);
}
$("lvAll").onclick = () => { lvAll = !lvAll; drawLive(); };
function renderEff() {
  const p = pwOf(S.name), b = ZONES.map((z, i) => `<span><i style="background:${z[1]}"></i>${T(z[0])} ${i < 3 ? (i ? Math.round(p * z[3]) + "–" : "<") + Math.round(p * ZONES[i + 1][3]) : ">" + Math.round(p * z[3])} W</span>`).join("");
  $("effCard").innerHTML = `<h2>${T("Live screen look")}</h2><div class="seg" id="pLook" style="margin-bottom:16px"><button data-v="pm" class="${pmLook() ? "sel" : ""}">${T("PM5 monitor")}</button><button data-v="colour" class="${pmLook() ? "" : "sel"}">${T("Effort colours")}</button></div><h2>${T("Effort colours")}</h2><div class="crow"><span class="cl">${T("Hard starts at")}${S.name ? `<br><span class="note">${T("for {0}", esc(S.name))}</span>` : ""}</span><button data-e="-10" aria-label="${T("Less")}">−</button><input id="effW" inputmode="numeric" value="${p}" aria-label="${T("Hard starts at")}"><button data-e="10" aria-label="${T("More")}">+</button><span>W</span></div><div class="zl">${b}</div><p class="note">${T("Each athlete can have their own limit. It colours the live screen and their lane on the leaderboard.")}</p>`;
  $("pLook").onclick = e => { const b = e.target.closest("button"); if (b) { S.look = b.dataset.v; save(); renderEff(); } };
  const set = v => { v = Math.round(v); if (v >= 40 && v <= 1500) { S.pw = Object.assign({}, S.pw, { [S.name]: v }); save(); myTick(true); } renderEff(); };
  $("effCard").querySelectorAll("[data-e]").forEach(x => x.onclick = () => set(pwOf(S.name) + +x.dataset.e)); $("effW").onchange = e => set(+e.target.value);
}
