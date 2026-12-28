/* ================= Mikko's Triangle, and several ergs on one phone =================
   A round is a minute on each erg and a minute of rest. The shared clock alone says where the athlete is, so a reload or a lost connection changes nothing.
   Each monitor runs one long timed piece, as in the official rules. The app follows every monitor's own calorie count and gives what it adds to the right round;
   after a Bluetooth break the monitor's count has gone on, so the missed calories come back with the next message. */
/*{{tricore.js}}*/
Object.assign(FI, { "Ready-made workout": "Valmis treeni", "{0} rounds": "{0} kierrosta", "1 round": "1 kierros", "A minute on each erg for calories, then a minute of rest. Every athlete needs all three ergs, connected to one phone.": "Minuutti kullakin laitteella kaloreita, sitten minuutti lepoa. Jokainen urheilija tarvitsee kaikki kolme laitetta, yhdistettynä yhteen puhelimeen.",
  "Order": "Järjestys", "(official)": "(virallinen)", "Row": "Soutu", "Ski": "Hiihto", "Bike": "Pyörä", "Next": "Seuraavaksi", "Rest!": "Lepo!", "not connected": "ei yhdistetty", "Connect another erg": "Yhdistä toinen laite", "Use this": "Käytä tätä", "in use": "käytössä", "{0} of 3 ergs": "{0}/3 laitetta",
  "Not connected: {0}. Those minutes count as 0. Start anyway?": "Ei yhdistetty: {0}. Ne minuutit lasketaan nollaksi. Aloitetaanko silti?", "Levels": "Tasot", "Men": "Miehet", "Women": "Naiset", "Level": "Taso", "Total": "Yhteensä", "average": "keskiarvo", "this minute": "tällä minuutilla", "lowest": "matalin",
  "Bluetooth lost. Keep going: the monitor counts, and the calories come back when it reconnects.": "Bluetooth katkesi. Jatka vain: monitori laskee, ja kalorit palaavat, kun yhteys palaa.", "This erg is not connected: its calories are not counted.": "Tätä laitetta ei ole yhdistetty: sen kaloreita ei lasketa.",
  "The lowest of the three averages sets the level: {0}. The official bike is an Echo Bike, so with a BikeErg the level is a guide.": "Matalin kolmesta keskiarvosta määrää tason: {0}. Virallinen pyörä on Echo Bike, joten BikeErgillä taso on suuntaa antava.",
  "Bring the phone to each erg in turn, press Connect on its PM5 and pick it here. Then keep the phone close to all three.": "Vie puhelin vuorollaan kunkin laitteen viereen, paina sen PM5:stä Yhdistä ja valitse se täällä. Pidä puhelin sitten lähellä kaikkia kolmea.",
  "Try with three demo ergs": "Kokeile kolmella demolaitteella", "Machine": "Laite", "Workout goes on. Connect the ergs again: their calories are not lost.": "Treeni jatkuu. Yhdistä laitteet uudelleen: kalorit eivät katoa.", "Connect one more erg?": "Yhdistetäänkö vielä yksi laite?" });
const isTri = w => w.k === "tri", triName = m => T({ row: "Row", ski: "Ski", bike: "Bike" }[m]);
const triForm = () => { const w = isCoach() && X.phase !== "run" ? CE.on ? null : S.w : X.w; return w && isTri(w) ? w : null; };   // the triangle this phone gets ready for
const mnOf = (w, m) => isTri(w) ? w.ord.map(triName).join(", ") : MN[m];

/* ---- the ergs of this phone; `erg` is the one in use ---- */
const pool = [];
const triErg = m => pool.find(g => g.m === m && g.on) || pool.find(g => g.m === m);
const triMiss = w => w.ord.filter(m => !triErg(m));
function useErg(g) { if (!g || g === erg || erg && erg.riding && X.phase === "run") return; erg = g; my.sid = 0; my.fin = null; my.bad = ""; if ((X.phase === "set" || X.phase === "run") && !isTri(X.w)) programMine(); myTick(true); renderAll(); }

/* ---- calories by round, kept on the phone ---- */
let TR = { sid: 0 }, trAt = 0;
const triEl = () => (cnow() - X.go) / 1000;
const triKeep = now => { if (now || Date.now() - trAt > 2000) { trAt = Date.now(); store("eg_tri", TR); } };
function triState() {
  if (TR.sid !== X.sid) { const o = load("eg_tri", null); TR = o && o.sid === X.sid && o.c && o.b ? o : { sid: X.sid, c: Object.fromEntries(TRI_M.map(m => [m, Array(X.w.n).fill(0)])), b: {}, d: 0 }; }
  return TR;
}
function triRaw(g, c) {                                           // the monitor's calorie count, from every message that carries it
  if (!isTri(X.w) || X.phase !== "run" && X.phase !== "done" || !g.m || g !== triErg(g.m)) return;
  const s = triState(), el = triEl(), z = s.b[g.m]; if (s.end != null && el > s.end + 4) return;
  s.b[g.m] = { c, d: g.d, at: el }; if (!z || el <= 0) return;
  const q = triPos(X.w, el); if (g === erg && !q.rest && !q.done && q.m === g.m && Date.now() - g.wAt < 4000 && g.speed > .1) { const v = s.av || (s.av = [0, 0, 0, 0]); v[0] += g.watts; v[1]++; if (g.hr) { v[2] += g.hr; v[3]++; } }
  const gap = Math.max(0, el - z.at), add = c < z.c ? c : c - z.c, dd = g.d < z.d ? g.d : g.d - z.d;
  if (dd > 0 && dd < 20 + gap * 25) s.d += dd;
  const ok = add > 0 && add <= 4 + (gap + 2) * g.maxRate; if (ok) for (const [r, n] of triGive(X.w, g.m, Math.max(0, z.at), el, add)) s.c[g.m][r] += n; else if (add > 0) dlog(`tri: ${add} cal in ${gap.toFixed(1)} s on ${g.m} left out`);
  if (gap > 5) dlog(`tri: ${g.m} back after ${gap.toFixed(0)} s, +${add} cal`); triKeep(ok);
}
/* ---- setting up the monitors: one timed piece on each, put back if someone leaves it by accident ---- */
let trBusy = false;
async function triArm() {
  if (trBusy || !isTri(X.w) || X.phase !== "set" && X.phase !== "run") return; trBusy = true;
  try {
    for (const m of X.w.ord) {
      const g = triErg(m), x = X; if (!g || !g.on || g.lost) continue; const run = x.phase === "run", el = run ? triEl() : 0, idle = g.ws >= 10 || g.ws === 0 && g.type !== 5;
      if (!idle) g.idleAt = 0; else if (!g.idleAt) g.idleAt = Date.now();
      if (g.tsid === x.sid && !g.tbad && !(run && idle && el < triLen(x.w) - 20 && Date.now() - g.idleAt > 5000) || g.tsid === x.sid && Date.now() - g.tat < 10000) continue;
      if (run && el > 0 && g.riding && g.type === 5) { g.tsid = x.sid; g.tbad = ""; dlog("tri: " + m + " joined a piece in progress"); continue; }
      g.tsid = x.sid; g.tat = Date.now(); g.idleAt = 0; g.tset = true; g.tbad = ""; myTick(true);
      try { await g.program({ k: "one", u: "s", v: Math.max(60, Math.ceil(x.w.n * 4 * TRI_S - Math.max(0, el))) }); } catch (e) { dlog("tri program " + m + " " + e); g.tbad = String(e.message || e); }
      g.tset = false; myTick(true); renderErg(); if (X.sid !== x.sid) break;
    }
  } finally { trBusy = false; }
}
function triStop() {                                              // the last calories arrive a moment after the end
  const s = triState(), x = X.sid; s.end = Math.max(0, Math.min(triEl(), triLen(X.w))); triKeep(true); pool.forEach(simPush);
  setTimeout(() => { if (X.sid === x) pool.forEach(g => { if (g.on && g.ws !== 0) g.terminate().catch(e => dlog("terminate " + e)); }); }, 4200);
}
function simPush(g) { const t = g.tr; if (!t.go) return; const tri = isTri(X.w), p = tri && X.phase === "run" && triPos(X.w, triEl()), on = !tri || !!p && triEl() >= 0 && !p.done && !p.rest && p.m === g.m && triErg(g.m) === g; if (tri && on && t.ws === 0) t.run = true; t.push = on ? 1 : 0; }   // demo ergs: the made-up athlete changes machine too
setInterval(() => {
  pool.forEach(simPush); if (!isTri(X.w)) return; if (X.phase === "run") { const g = triErg(triPos(X.w, triEl()).m); if (g && g !== erg) { erg = g; myTick(true); } }
}, 200);
setInterval(triArm, 1000);
function triLane() {
  const w = X.w, live = X.phase === "run" || X.phase === "done"; if (!erg && !(live && TR.sid === X.sid && Object.keys(TR.b).length)) return null;
  const s = triState(), el = s.end != null ? s.end : triEl(), t = live ? Math.max(0, Math.min(el, triLen(w))) : 0, p = triPos(w, t), g = triErg(p.m), have3 = w.ord.map(triErg), n = have3.filter(Boolean).length;
  const ready = have3.some(g => g && g.lost) ? 9 : have3.some(g => g && g.tbad) ? 8 : have3.some(g => g && g.tset) ? 2 : n < 3 ? 1 : X.phase === "set" || X.phase === "run" ? have3.every(g => g.tsid === X.sid) ? 3 : 2 : 1;
  const st = X.phase === "done" ? (t >= triLen(w) ? 6 : 7) : X.phase !== "run" || el < 0 ? ready : p.done && t >= triLen(w) ? 6 : p.rest ? 5 : !g || g.lost || !g.on ? 9 : 4;
  if (X.phase === "run" && el < -.3 && have3.some(g => g && g.riding && g.cal > 0)) my.early = 1;
  const on = st === 4 && Date.now() - g.wAt < 4000 && g.speed > .1, c = w.ord.map(m => s.c[m]), fin = st === 6 || st === 7, v = s.av || [0, 0, 0, 0];
  return { tm: teamOf(S.name), aid, n: S.name || T("Athlete"), m: p.m, s: st, sid: X.sid, t, d: Math.round(s.d), cal: live ? triSum(c.map(triSum)) : 0, w: fin ? Math.round(v[0] / (v[1] || 1)) : on ? g.watts : 0, ch: on ? g.calh : 0, p: on ? (g.m === "bike" || !g.pace500 ? per(g.m) / g.speed : g.pace500) : 0, r: on ? g.rate : 0, h: fin ? Math.round(v[2] / (v[3] || 1)) : g && g.on ? g.hr : 0, df: g ? g.df : 0, pw: pwOf(S.name), iv: 0, rest: st === 5 ? p.left : 0, ti: 0, early: my.early, ivs: 0, tri: { c, k: n, sx: S.sx && S.sx[S.name] || "" } };
}
const triClean = (o, n) => o && Array.isArray(o.c) ? { c: [0, 1, 2].map(i => (Array.isArray(o.c[i]) ? o.c[i] : []).slice(0, 20).map(x => n(x, 999))), k: n(o.k, 3), sx: o.sx === "m" || o.sx === "w" ? o.sx : "" } : null;
/* ---- averages and level. Stations that were not finished don't count towards the average ---- */
function triAvg(w, l) { return w.ord.map((m, i) => { const n = Math.max(0, Math.min(w.n, Math.floor((l.t - (i + 1) * TRI_S) / (4 * TRI_S) + 1e-6) + 1)), a = l.tri.c[i].slice(0, n); return { m, i, n, sum: triSum(l.tri.c[i]), avg: n ? (n === w.n ? triSum(l.tri.c[i]) : triSum(a)) / n : null }; }); }
const triLow = a => a.some(x => x.avg == null) ? null : a.reduce((x, y) => y.avg < x.avg ? y : x);
const d1 = v => v == null ? "–" : nf(Math.floor(v * 10 + 1e-6) / 10, 1);   // cut, not rounded: 14.96 is not yet 15
const triLevel = (l, low) => !low ? "–" : l.tri.sx ? triTier(l.tri.sx, low.avg) || "–" : `${triTier("m", low.avg) || "–"} (${T("Men")}) · ${triTier("w", low.avg) || "–"} (${T("Women")})`;
const triTiers = sx => (sx ? [sx] : ["m", "w"]).map(k => T(k === "m" ? "Men" : "Women") + " " + TIERS[k].slice().reverse().map(x => x[1] + " " + x[0]).join(", ")).join(" · ");
function triTable(e) {
  const w = e.w, th = a => `<thead><tr>${a.map(x => `<th>${x}</th>`).join("")}</tr></thead>`, ls = e.lanes.filter(l => l.tri), full = w.n === 10;
  let h = `<div class="tw"><table>${th(["", T("Name"), T("Total"), ...w.ord.map(triName), ...full ? [T("Level")] : []])}<tbody>` + ls.map(l => { const a = triAvg(w, l), low = triLow(a); return `<tr><td>${placeOf(w, e.lanes, l)}</td><td><i style="background:${col(l.ci)}"></i><b>${esc(l.n)}</b>${l.early ? ` <span class="warn">${T("early start")}</span>` : ""}${l.s === 6 ? "" : ` <span class="note">${T("stopped at {0}", ft(l.t))}</span>`}</td><td><b>${l.cal} cal</b></td>${a.map(x => `<td>${x === low ? `<b class="triL">${d1(x.avg)}</b>` : d1(x.avg)}</td>`).join("")}${full ? `<td>${l.s === 6 ? `<b>${triLevel(l, low)}</b>` : "–"}</td>` : ""}</tr>`; }).join("") + `</tbody></table></div><p class="note">${T("Row")}, ${T("Ski")}, ${T("Bike")}: cal, ${T("average")}. ${full ? T("The lowest of the three averages sets the level: {0}. The official bike is an Echo Bike, so with a BikeErg the level is a guide.", triTiers(ls.length === 1 && ls[0].tri.sx)) : ""}</p>`;
  h += `<h2 style="margin-top:14px">${T("Rounds")}</h2>` + ls.map(l => `<div class="tw triR"><table>${th(["", esc(l.n), ...Array.from({ length: w.n }, (_, i) => i + 1), T("Total")])}<tbody>${w.ord.map((m, i) => `<tr><td></td><td>${triName(m)}</td>${Array.from({ length: w.n }, (_, r) => `<td>${(r * 4 + i) * TRI_S < l.t ? l.tri.c[i][r] || 0 : ""}</td>`).join("")}<td><b>${triSum(l.tri.c[i])}</b></td></tr>`).join("")}</tbody></table></div>`).join("");
  return h;
}
function triText(e, l) {
  const w = e.w, a = triAvg(w, l), low = triLow(a), o = [sdTitle(e, l), a.map(x => `${triName(x.m)} ${x.sum} cal (${T("average")} ${d1(x.avg)})`).join(" · ")];
  if (w.n === 10 && l.s === 6 && low) o.push(`${T("Level")} ${triLevel(l, low)}`); w.ord.forEach((m, i) => o.push(triName(m) + ": " + l.tri.c[i].join(", "))); return o;
}
const triCsv = e => "\n\nname,machine," + Array.from({ length: e.w.n }, (_, i) => "round_" + (i + 1)).join(",") + ",total\n" + e.lanes.filter(l => l.tri).flatMap(l => e.w.ord.map((m, i) => [csvS(l.n), MN[m], ...l.tri.c[i], triSum(l.tri.c[i])].join(","))).join("\n") + "\n";
/* ---- screens ---- */
const TRI_O = ["row,ski,bike", "bike,row,ski", "row,bike,ski", "ski,row,bike", "ski,bike,row", "bike,ski,row"], TRI_C = { row: "#3fb6ff", ski: "#3ccf7a", bike: "#ffb020", rest: "#a9b8ca" };
const triSetup = w => `<p class="note">${T("A minute on each erg for calories, then a minute of rest. Every athlete needs all three ergs, connected to one phone.")}</p><div class="fld"><span>${T("Order")}</span><select id="wo">${TRI_O.map(o => `<option value="${o}"${w.ord.join() === o ? " selected" : ""}>${o.split(",").map(triName).join(" – ")}${o === TRI_O[1] ? " " + T("(official)") : ""}</option>`).join("")}</select></div><div class="fld"><span>${T("Rounds")}</span><input type="text" id="wn" inputmode="numeric" value="${w.n}"></div>`;
function ergList() {                                              // the ergs on this phone, and in the triangle the ones still missing
  const tri = triForm(), w = tri, live = X.phase === "run", ls = tri ? [...w.ord.map(m => [m, triErg(m)]), ...pool.filter(g => triErg(g.m) !== g).map(g => [g.m, g])] : pool.map(g => [g.m, g]);
  return `<div class="ergs">${ls.map(([m, g]) => { if (!g) return `<div class="er no"><span class="dot"></span><b>${MN[m]}</b><span class="note">${T("not connected")}</span></div>`; const st = g.lost ? T("Bluetooth lost, reconnecting…") : !g.on && g.m ? T("Bluetooth lost") : !g.on || !g.m ? T("connecting…") : g.tset ? T("setting up…") : tri && g.tbad ? T("set-up failed") : esc(g.tr.name) + (g.df ? " · " + T("drag") + " " + g.df : "");
    return `<div class="er"><span class="dot ${g.on ? "on" : "wait"}"></span><b>${MN[g.m] || "PM5"}</b><span class="note">${st}</span>${!tri && pool.length > 1 ? g === erg ? `<span class="use">${T("in use")}</span>` : `<button data-use="${pool.indexOf(g)}"${live && erg && erg.riding ? " disabled" : ""}>${T("Use this")}</button>` : ""}<button data-drop="${pool.indexOf(g)}">${T("Disconnect")}</button></div>`; }).join("")}</div>`;
}
const triSex = () => { const v = S.sx && S.sx[S.name] || ""; return `<div class="seg" id="triSx"><span class="note">${T("Levels")}</span>${[["m", "Men"], ["w", "Women"]].map(([k, n]) => `<button data-sx="${k}" class="${v === k ? "sel" : ""}">${T(n)}</button>`).join("")}</div>`; };
document.addEventListener("click", ev => {
  const b = ev.target.closest("[data-sx],[data-use],[data-drop],[data-demo3]"); if (!b) return;
  if (b.dataset.sx) { S.sx = Object.assign({}, S.sx, { [S.name]: b.dataset.sx }); save(); myTick(true); renderErg(); }
  else if (b.dataset.use) useErg(pool[+b.dataset.use]); else if (b.dataset.drop) dropErg(pool[+b.dataset.drop]);
  else (async () => { for (const m of TRI_M) if (!triErg(m)) await connectErg(m); })();
});
function triView(w, l) {
  const el = $("lvMe"), run = X.phase === "run", p = triPos(w, l.t), fin = l.s === 6 || l.s === 7, wait = !fin && !(l.t > 0), a = triAvg(w, l), low = triLow(a), g = triErg(p.m), c = fin || wait ? "" : TRI_C[p.rest ? "rest" : p.m];
  const rnd = `${T("round")} ${p.r + 1}/${w.n}`, now = p.rest ? 0 : l.tri.c[p.i][p.r] || 0, n = (v, t) => `<div><b>${v}</b><span>${t}</span></div>`, nx = p.next === "rest" ? T("Rest") : p.next && triName(p.next);
  const bad = run && !fin && !wait && !p.rest ? !g ? T("This erg is not connected: its calories are not counted.") : l.s === 9 ? T("Bluetooth lost. Keep going: the monitor counts, and the calories come back when it reconnects.") : "" : "";
  const top = fin ? `<div class="big">${l.s === 6 ? T("Finished") : T("stopped")}</div><div class="cal"><b>${l.cal}</b> cal</div>${l.s === 6 && low && w.n === 10 ? `<div class="nx">${T("Level")} ${triLevel(l, low)}</div>` : ""}` : wait ? `<div class="big">${triName(w.ord[0])}</div><div class="nx">${ST()[l.s] || ""}${l.tri.k < 3 ? " · " + T("{0} of 3 ergs", l.tri.k) : ""}</div>`
    : `<div class="big">${p.rest ? T("Rest") : triName(p.m)}</div><div class="tm">${ft(Math.ceil(p.left))}</div>${p.rest ? "" : `<div class="cal"><b>${now}</b> cal <small>${T("this minute")}</small></div>`}<div class="nx">${nx ? T("Next") + ": " + nx : "&nbsp;"}</div>`;
  const st = m => { const g = triErg(m); return `<span class="dot ${!g ? "" : g.on ? "on" : "wait"}"></span>`; };
  paint(el, `<div class="tri" style="${c ? "--c:" + c : ""}"><div class="hd"><span>${esc(title(w))}${fin || wait || w.n === 1 ? "" : " · " + rnd}</span><b>${run && !wait ? ft(l.t) : ""}</b></div><div class="up">${top}</div>${bad ? `<div class="bw">${bad}</div>` : `<div class="nums">${fin ? n(num(l.w), T("average") + " W") + n(num(l.h), T("heart rate")) + n(num(l.d), "m") : n(num(l.w), "watts") + n(num(l.ch), T("cal/hour")) + n(num(l.r), rateU(l.m))}</div>`}<div class="av">${a.map(x => `<div class="${!fin && !wait && !p.rest && x.m === p.m ? "on" : ""}" style="--k:${TRI_C[x.m]}"><span>${st(x.m)} ${triName(x.m)}</span><b>${d1(x.avg)}</b><small>${T("average")}${x === low ? " · " + T("lowest") : ""}</small></div>`).join("")}</div><div class="rd">${Array.from({ length: w.n }, (_, i) => `<i class="${!wait && (fin && l.s === 6 || i < p.r) ? "dn" : !wait && !fin && i === p.r ? "on" : ""}"></i>`).join("")}</div></div>`);
}
function triCues() {
  const w = X.w, el = triEl(); if (el < 1) return; const j = Math.round(el / TRI_S), b = j * TRI_S, D = triLen(w), left = b - el, p = triPos(w, b + .01); if (el > D + 2) return;
  const q = triPos(w, el); if (q.left <= 10 && q.left > 8.5 && q.next) once("n" + q.r + "." + q.i, () => say(T("Next") + ": " + (q.next === "rest" ? T("Rest") : triName(q.next))));
  if (j < 1 || b > D) return; for (const n of [3, 2, 1]) if (left <= n && left > n - .6) once(j + "/" + n, () => beep("short"));
  if (left <= 0 && left > -1.5) once(j + "/0", () => { if (b >= D) { beep("finish"); say(T("Finished")); } else { beep("long"); say(p.rest ? T("Rest!") : triName(p.m) + "!"); } });
}
