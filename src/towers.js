/* ---- the charity leaderboard as towers of food: side views, drawn in a 100-wide box; h is how much one adds to the tower ---- */
const bun = (y, h, a, b, more) => `<rect x="0" y="${y}" width="100" height="${h}" rx="${h / 2}" fill="${b}"/><path d="M0 ${y + h * .55}Q0 ${y} ${h * .6} ${y}H${100 - h * .6}Q100 ${y} 100 ${y + h * .55}Q50 ${y + h * .8} 0 ${y + h * .55}z" fill="${a}"/>${more || ""}`;
const specks = (n, y, h, c) => Array.from({ length: n }, (_, i) => `<circle cx="${(10 + i * 37 % 82).toFixed(0)}" cy="${(y + i * 23 % h).toFixed(0)}" r="1.3" fill="${c}"/>`).join("");
const TOWER = {
  kuula: { h: 24, per: 4, s: '<circle cx="12.5" cy="12.5" r="12.2" fill="#2f7d1c"/><circle cx="12" cy="11.8" r="10.4" fill="#63bf38"/><circle cx="8.5" cy="8" r="3.4" fill="#b9ec8f"/>' },
  munkki: { h: 38, per: 1, s: `<rect y="0" width="100" height="43" rx="21" fill="#a5601f"/><rect x="1" y="17" width="98" height="9" fill="#f0c98a"/><path d="M1 17Q4 0 24 0H76Q96 0 99 17z" fill="#c67a2c"/>${specks(22, 3, 13, "#fff8e8")}${specks(9, 29, 8, "#f6dfbd")}` },
  rinkeli: { h: 22, per: 1, s: bun(0, 26, "#cf8433", "#a5601f", specks(20, 3, 11, "#fff8e8")) },
  viineri: { h: 20, per: 1, s: '<rect y="7" width="100" height="17" rx="7" fill="#b5702a"/><path d="M2 12H98M3 17H97" stroke="#e3ad62" stroke-width="2.4"/><path d="M4 9Q8 2 22 3H78Q92 2 96 9z" fill="#dc9a48"/><ellipse cx="50" cy="4.5" rx="19" ry="4.5" fill="#c3263a"/><path d="M12 6l9-3 6 5 8-5M65 4l8 4 6-5 10 4" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>' },
  pulla: { h: 24, per: 1, s: bun(0, 29, "#c9812f", "#8f4f1a", '<path d="M14 20Q32 4 50 14T88 16" fill="none" stroke="#5b2a0c" stroke-width="3" stroke-linecap="round"/><g fill="#fffdf6"><rect x="24" y="3" width="4" height="3"/><rect x="44" y="5" width="4" height="3"/><rect x="60" y="2" width="4" height="3"/><rect x="78" y="6" width="4" height="3"/></g>') },
  piirakka: { h: 22, per: 1, s: bun(0, 27, "#d99a45", "#a8662a", '<path d="M8 17l5 5 5-5 5 5 5-5 5 5 5-5 5 5 5-5 5 5 5-5 5 5 5-5 5 5 5-5 5 5 5-5 4 4" fill="none" stroke="#6b3a12" stroke-width="1.6"/>') }
};
function towRiders() {                                            // what this page has heard from each rider since it opened
  for (const l of Object.values(lanes)) if (l.nc > 0) { const k = l.id + l.n; Tow.seen[k] = { n: l.n, cal: Math.max(l.nc, (Tow.seen[k] || { cal: 0 }).cal) }; }
  const by = {}; for (const r of Object.values(Tow.seen)) by[r.n] = (by[r.n] || 0) + r.cal; return { by: "athlete", rows: Object.entries(by).map(([n, cal]) => ({ n, cal })).sort((a, b) => b.cal - a.cal) };
}
/* each picture stands for a round number of pieces, so that the highest tower fits */
const Tow = { key: "", unit: 1, n: {}, seen: {} };
function towers(v) {
  const bd = typeof chBoard === "function" ? chBoard() : towRiders(), rows = bd ? bd.rows.filter(r => r.cal > 0).slice(0, 7) : [], k = TOWER[v.kind] || TOWER.pulla, row = $("towRow"), one = v.g * v.k / 100;   // kcal in one piece
  if (!rows.length) return false; const pcs = rows.map(r => Math.floor(r.cal / one + 1e-9)), H = row.clientHeight, em = row.clientWidth / Math.max(1, rows.length);
  const wide = Math.min(em - 10, parseFloat(getComputedStyle(row).fontSize) * 10, H * 80 / (30 + 10 * k.h)) || 100, fit = Math.max(1, Math.floor((H * .8 / wide * 100 - 30) / k.h)) * k.per, top = Math.max(...pcs);
  const key = [v.ev, v.kind, v.g].join(); if (key !== Tow.key) { Tow.key = key; Tow.unit = 1; Tow.n = {}; }
  if (H) while (top / Tow.unit > fit) Tow.unit *= String(Tow.unit)[0] === "2" ? 2.5 : 2;                 // 1, 2, 5, 10, 20, 50 …
  const u = Tow.unit; paint($("towT"), T(bd.by === "team" ? "Earned by team" : "Earned by athlete")); paint($("towU"), `<svg viewBox="0 0 ${100 / k.per} ${k.h + 5}">${k.s}</svg>= ${nf(u, 0)} ${T(u === 1 ? "piece" : "pieces")}`);
  paint(row, rows.map((r, i) => {
    const m = Math.floor(pcs[i] / u), lv = Math.ceil(m / k.per), h = Math.max(1, lv * k.h + 6), t = Tow.n[r.n] || (Tow.n[r.n] = { m, from: m, at: 0 }); let s = "";
    if (m !== t.m) { t.from = Math.min(t.m, m); t.m = m; t.at = Date.now(); } const fresh = Date.now() - t.at < 700 ? t.from : 1e9;
    for (let j = 0; j < m; j++) { const a = Math.floor(j / k.per), x = k.per > 1 ? (j % k.per) * 25 : [0, 3, -2, 1][a % 4]; s += `<g transform="translate(${x} ${h - 6 - (a + 1) * k.h})"><g class="${j >= fresh ? "new" : ""}">${k.s}</g></g>`; }
    return `<div><b>${nf(pcs[i], 0)}</b><svg style="width:${wide.toFixed(0)}px" viewBox="0 0 100 ${h}">${s}</svg></div>`;
  }).join("")); paint($("towNm"), rows.map(r => `<span>${esc(r.n)}</span>`).join("")); return true;
}
