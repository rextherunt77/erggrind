/* Mikko's Triangle: the clock, the rounds and the levels. No DOM in this file. */
const TRI_S = 60, TRI_M = ["row", "ski", "bike"];
const triLen = w => w.n * 4 * TRI_S - TRI_S;                       // ends after the last station: the last rest is not waited for
function triPos(w, el) {                                          // el: seconds from GO. i 0-2 station, 3 rest; m: the erg to be on, in a rest the one that comes next
  const D = triLen(w), e = Math.max(0, Math.min(el, D)), k = Math.min(w.n * 4 - 2, Math.floor(e / TRI_S)), i = k % 4, done = el >= D;
  return { done, r: Math.floor(k / 4), i, rest: i === 3, left: (k + 1) * TRI_S - e, m: w.ord[i % 3], next: k >= w.n * 4 - 2 ? "" : i === 2 ? "rest" : w.ord[i === 3 ? 0 : i + 1] };
}
function triGive(w, m, a, b, c) {                                 // c calories came between a and b on erg m: [[round, calories]]
  const i = w.ord.indexOf(m), at = r => (r * 4 + i) * TRI_S, o = []; if (i < 0 || !(c > 0)) return o;
  for (let r = 0; r < w.n; r++) { const s = Math.min(b, at(r) + TRI_S) - Math.max(a, at(r)); if (s > 0) o.push([r, s]); }
  if (!o.length) { let r = Math.max(0, Math.min(w.n - 1, Math.floor((b / TRI_S - i) / 4))); if (r < w.n - 1 && at(r + 1) - b <= 15) r++; return [[r, c]]; }   // just after the minute it still belongs there, just before the next one to that
  const sum = o.reduce((x, y) => x + y[1], 0); let run = 0, given = 0;
  return o.map(([r, s]) => { run += s; const n = Math.round(c * run / sum) - given; given += n; return [r, n]; }).filter(x => x[1]);
}
const triSum = a => a.reduce((x, y) => x + y, 0);
const TIERS = { m: [[20, "V8"], [18, "V6"], [15, "V4"], [12, "V2"]], w: [[17, "V8"], [15, "V6"], [12, "V4"], [9, "V2"]] };
const triTier = (sx, avg) => { const t = (TIERS[sx] || []).find(x => avg >= x[0] - 1e-9); return t ? t[1] : ""; };
if (typeof module === "object" && module.exports) module.exports = { triLen, triPos, triGive, triTier };
