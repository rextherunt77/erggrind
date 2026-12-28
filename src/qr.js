/* ---- a QR code for a link, made here so that nothing is asked from another site: bytes, error correction M (15 %), versions 1-10 ----
   qrCode(text) gives rows of true (dark) and false, or null if the text is too long. After ISO/IEC 18004. */
const QR = {
  all: [26, 44, 70, 100, 134, 172, 196, 242, 292, 346], ec: [10, 16, 26, 18, 24, 16, 18, 22, 22, 26], blocks: [1, 1, 1, 2, 2, 4, 4, 4, 5, 5],      // codewords in all, for correction in one block, and blocks, by version
  mid: [[], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]],                                       // centres of the small squares
  mask: [(x, y) => (x + y) % 2, (x, y) => y % 2, x => x % 3, (x, y) => (x + y) % 3, (x, y) => ((x / 3 | 0) + (y / 2 | 0)) % 2, (x, y) => x * y % 2 + x * y % 3, (x, y) => (x * y % 2 + x * y % 3) % 2, (x, y) => ((x + y) % 2 + x * y % 3) % 2],   // 0: turn the module over
  mul(a, b) { let z = 0; for (let i = 7; i >= 0; i--) { z = z << 1 ^ (z >>> 7) * 0x11d; z ^= (b >>> i & 1) * a; } return z; },
  gen(n) { const g = Array(n).fill(0); g[n - 1] = 1; let r = 1; for (let i = 0; i < n; i++) { for (let j = 0; j < n; j++) g[j] = this.mul(g[j], r) ^ (g[j + 1] || 0); r = this.mul(r, 2); } return g; },
  rest(data, g) { const r = Array(g.length).fill(0); for (const b of data) { const f = b ^ r.shift(); r.push(0); g.forEach((c, i) => r[i] ^= this.mul(c, f)); } return r; },
  bch(v, poly, n) { let r = v; for (let i = 0; i < n; i++) r = r << 1 ^ (r >>> n - 1) * poly; return v << n | r; },
  bad(m) {                                                        // how hard a pattern is to read: long runs, 2x2 blocks, what looks like a corner, too dark or light
    const n = m.length, t = m[0].map((_, x) => m.map(r => r[x])); let p = 0, dark = 0;
    for (const a of [m, t]) for (const r of a) { const s = r.map(Number).join(""); for (const q of s.match(/0{5,}|1{5,}/g) || []) p += q.length - 2; for (const w of ["10111010000", "00001011101"]) for (let i = s.indexOf(w); i >= 0; i = s.indexOf(w, i + 1)) p += 40; }
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { if (m[y][x]) dark++; if (x && y && m[y][x] === m[y][x - 1] && m[y][x] === m[y - 1][x] && m[y][x] === m[y - 1][x - 1]) p += 3; }
    return p + Math.floor(Math.abs(dark / n / n - .5) * 20) * 10;
  }
};
function qrCode(text) {
  const by = [...new TextEncoder().encode(text)], head = v => v > 9 ? 20 : 12, room = v => QR.all[v - 1] - QR.ec[v - 1] * QR.blocks[v - 1];
  let v = 1; while (v <= 10 && head(v) + by.length * 8 > room(v) * 8) v++; if (v > 10) return null;
  /* the data, padded, cut into blocks with their correction, and mixed */
  const bits = [], put = (x, n) => { for (let i = n - 1; i >= 0; i--) bits.push(x >>> i & 1); }; put(4, 4); put(by.length, head(v) - 4); by.forEach(b => put(b, 8)); put(0, Math.min(4, room(v) * 8 - bits.length)); while (bits.length % 8) bits.push(0);
  const d = []; for (let i = 0; i < bits.length; i += 8) d.push(parseInt(bits.slice(i, i + 8).join(""), 2)); for (let p = 0xec; d.length < room(v); p ^= 0xec ^ 0x11) d.push(p);
  const nb = QR.blocks[v - 1], short = Math.floor(d.length / nb), long = d.length % nb, g = QR.gen(QR.ec[v - 1]), B = [], E = [], out = []; for (let i = 0, k = 0; i < nb; i++) { const l = short + (i >= nb - long ? 1 : 0); B.push(d.slice(k, k + l)); E.push(QR.rest(B[i], g)); k += l; }
  for (const S of [B, E]) for (let i = 0; i < S[nb - 1].length; i++) for (const b of S) if (i < b.length) out.push(b[i]);
  /* what is always there: corners, small squares, dotted lines, version */
  const n = 17 + v * 4, m = Array.from({ length: n }, () => Array(n).fill(false)), fix = Array.from({ length: n }, () => Array(n).fill(false)), set = (x, y, on) => { if (x >= 0 && y >= 0 && x < n && y < n) { m[y][x] = !!on; fix[y][x] = true; } };
  for (let i = 0; i < n; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
  for (const [X, Y] of [[3, 3], [n - 4, 3], [3, n - 4]]) for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) { const r = Math.max(Math.abs(x), Math.abs(y)); set(X + x, Y + y, r !== 2 && r !== 4); }
  const c = QR.mid[v - 1], e = c.length - 1; c.forEach((X, i) => c.forEach((Y, j) => { if (i === 0 && j === 0 || i === 0 && j === e || i === e && j === 0) return; for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) set(X + x, Y + y, Math.max(Math.abs(x), Math.abs(y)) !== 1); }));
  if (v > 6) { const w = QR.bch(v, 0x1f25, 12); for (let i = 0; i < 18; i++) { const a = n - 11 + i % 3, b = i / 3 | 0; set(a, b, w >>> i & 1); set(b, a, w >>> i & 1); } }
  const form = k => { const w = QR.bch(k, 0x537, 10) ^ 0x5412, z = i => w >>> i & 1; for (let i = 0; i < 6; i++) set(8, i, z(i)); set(8, 7, z(6)); set(8, 8, z(7)); set(7, 8, z(8)); for (let i = 9; i < 15; i++) set(14 - i, 8, z(i)); for (let i = 0; i < 8; i++) set(n - 1 - i, 8, z(i)); for (let i = 8; i < 15; i++) set(8, n - 15 + i, z(i)); set(8, n - 8, 1); };   // k: the mask; correction M is 00
  form(0);
  let i = 0; for (let r = n - 1; r > 0; r -= 2) { if (r === 6) r = 5; for (let q = 0; q < n; q++) for (const x of [r, r - 1]) { const y = (r + 1 & 2) === 0 ? n - 1 - q : q; if (!fix[y][x]) { m[y][x] = !!(out[i >> 3] >>> 7 - (i & 7) & 1); i++; } } }
  const turn = k => { for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (!fix[y][x] && !QR.mask[k](x, y)) m[y][x] = !m[y][x]; };
  let best = 0, low = Infinity; for (let k = 0; k < 8; k++) { turn(k); form(k); const p = QR.bad(m); if (p < low) { low = p; best = k; } turn(k); } turn(best); form(best); return m;
}
if (typeof module !== "undefined") module.exports = { qrCode };
