/* ---- the donation link as a QR code, and the sponsor's logo, on the stream picture ----
   The QR code holds the charity's own address, nothing in between. The logo is a small picture: the event tells only its name (a hash of it),
   and a phone that lacks it asks for it once, so the messages that go out all the time stay small. Every coach's phone in an event keeps a copy. */
/*{{qr.js}}*/
Object.assign(FI, { "Donate": "Lahjoita", "Donation QR code and sponsor logo (optional)": "Lahjoituksen QR-koodi ja sponsorin logo (valinnainen)", "Title and food weight (optional)": "Otsikko ja ruoan paino (valinnainen)", "Paste the address of the charity's own donation page. Viewers scan the code and donate straight to the charity.": "Liitä tähän järjestön oman lahjoitussivun osoite. Katsojat skannaavat koodin ja lahjoittavat suoraan järjestölle.", "Scan the code or tap it, and check that the charity's own page opens.": "Skannaa koodi tai napauta sitä ja tarkista, että järjestön oma sivu aukeaa.", "This is not a web address, so it shows as text without a QR code.": "Tämä ei ole verkko-osoite, joten se näkyy tekstinä ilman QR-koodia.", "This address is too long for the QR code. Use a shorter one.": "Osoite on liian pitkä QR-koodiin. Käytä lyhyempää.", "Sponsor's name": "Sponsorin nimi", "Pick the sponsor's logo": "Valitse sponsorin logo", "Change the logo": "Vaihda logo", "Remove the logo": "Poista logo", "The logo shows instead of the name. The rehearsal link for PRISM Live shows only the name.": "Logo näkyy nimen sijasta. PRISM Liven harjoituslinkissä näkyy vain nimi.", "This picture could not be opened. Try a PNG or JPG file.": "Kuvaa ei voitu avata. Kokeile PNG- tai JPG-tiedostoa.", "Donations and sponsor": "Lahjoitukset ja sponsori", "QR code": "QR-koodi", "sponsor's logo": "sponsorin logo" });
const LINKMAX = 200;
function giveUrl(s) {                                             // "www.charity.fi/give" -> the whole address, or "" if it is something else, such as a MobilePay number
  s = String(s || "").trim(); if (!s || /\s/.test(s) || s.length === 80) return "";   // up to 0.17.0 a phone cut the link at 80 characters: no code for half an address (giveClean keeps whole ones off that length)
  try { const u = new URL(/^https?:\/\//i.test(s) ? s : "https://" + s); return /^https?:$/.test(u.protocol) && /^([^.]+\.)+[a-z][a-z0-9-]+$/i.test(u.hostname) && !u.username ? u.href : ""; } catch (e) { return ""; }
}
const giveClean = s => { s = s.trim().slice(0, LINKMAX); return s.length === 80 && giveUrl(s + "#") && !s.includes("#") ? s + "#" : s; };
const giveText = s => { if (!giveUrl(s)) return s; const t = s.replace(/^https?:\/\//i, "").replace(/^www\./i, "").replace(/[/#?]+$/, ""); return t.length > 40 ? t.split(/[/?#]/)[0] : t; };   // short enough to read and type
const giveQr = { u: null, svg: "" };
function giveSvg(link) {                                          // black on white with its empty edge, "" when there is no code
  const u = giveUrl(link); if (giveQr.u === u) return giveQr.svg; giveQr.u = u; const m = u && qrCode(u); if (!m) return giveQr.svg = "";
  let d = ""; m.forEach((r, y) => { for (let x = 0; x < r.length; x++) if (r[x]) { let w = 1; while (r[x + w]) w++; d += `M${x} ${y}h${w}v1h-${w}z`; x += w; } });
  return giveQr.svg = `<svg viewBox="-4 -4 ${m.length + 8} ${m.length + 8}" shape-rendering="crispEdges" role="img" aria-label="${T("QR code")}"><path fill="#fff" d="M-4 -4h${m.length + 8}v${m.length + 8}h-${m.length + 8}z"/><path d="${d}"/></svg>`;
}

const Logo = {
  got: null, asked: {}, MAX: 90000,
  name(d) { let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < d.length; i++) { const c = d.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } return "l" + (a >>> 0).toString(36) + (b >>> 0).toString(36); },
  id: x => typeof x === "string" && /^l[a-z0-9]{2,14}$/.test(x) ? x : "",
  ok(o) { return !!o && typeof o.d === "string" && o.d.length <= this.MAX && /^data:image\/(png|webp|jpeg);base64,[A-Za-z0-9+/]+=*$/.test(o.d) && this.name(o.d) === o.h; },
  get(h) {                                                        // the picture, or "" if this phone does not have it
    if (!h) return ""; if (this.got && this.got.h === h) return this.got.d; let o = load("eg_logo", null); if (!o || o.h !== h) { o = null; try { if (STREAM && parent !== window) o = { h, d: parent.egLogo(h) }; } catch (e) { } }
    if (!this.ok(o)) return ""; this.got = o; return o.d;
  },
  need(h, net, p) { if (!h || !net || !p || this.get(h)) return; const t = Date.now(); if (t - (this.asked[p] || 0) < 8000) return; this.asked[p] = t; net.send("lg", { ask: h }, p); },   // only from those who named it, so older versions never see this message
  hear(m, net, p, want) {
    if (!m) return; if (m.ask) { const h = this.id(m.ask), d = this.get(h); if (d) net.send("lg", { h, d }, p); return; }
    if (!want || m.h !== want || !this.ok(m)) return; this.got = { h: m.h, d: m.d }; if (evIn() && CE.logo === m.h) { store("eg_logo", this.got); if (CE.step === 3) renderChar(); }
  },
  async make(file) {                                              // any picture -> its empty edges cut off, on a white or dark plate, at most 480 x 240 and small enough to send
    const url = URL.createObjectURL(file), i = new Image(); try { i.src = url; await i.decode(); } catch (e) { URL.revokeObjectURL(url); return null; }
    const W0 = i.naturalWidth || 600, H0 = i.naturalHeight || 300, s = Math.min(1, 1200 / Math.max(W0, H0)), vec = /svg/.test(file.type), z = vec ? 1200 / Math.max(W0, H0) : s, c = document.createElement("canvas"), w = c.width = Math.max(1, Math.round(W0 * z)), h = c.height = Math.max(1, Math.round(H0 * z)), g = c.getContext("2d", { willReadFrequently: true });
    g.drawImage(i, 0, 0, w, h); URL.revokeObjectURL(url); const p = g.getImageData(0, 0, w, h).data, clear = p[3] < 20; let x0 = w, y0 = h, x1 = -1, y1 = -1, lum = 0, n = 0;
    for (let y = 0, k = 0; y < h; y++) for (let x = 0; x < w; x++, k += 4) { if (clear ? p[k + 3] < 20 : Math.abs(p[k] - p[0]) + Math.abs(p[k + 1] - p[1]) + Math.abs(p[k + 2] - p[2]) + Math.abs(p[k + 3] - p[3]) < 40) continue; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (p[k + 3] > 128) { n++; lum += (p[k] * .3 + p[k + 1] * .59 + p[k + 2] * .11) / 255; } }
    if (x1 < 0) { if (clear) return null; x0 = y0 = 0; x1 = w - 1; y1 = h - 1; } const cw = x1 - x0 + 1, ch = y1 - y0 + 1, plate = clear ? (n && lum / n > .8 ? "#14171c" : "#fff") : `rgb(${p[0]},${p[1]},${p[2]})`;   // a white logo without a background needs a dark plate
    for (let big = 1; big > .2; big *= .75) {
      const pad = 16 * big, k = Math.min((480 * big - 2 * pad) / cw, (240 * big - 2 * pad) / ch), o = document.createElement("canvas"), q = o.getContext("2d"); o.width = Math.round(cw * k + 2 * pad); o.height = Math.round(ch * k + 2 * pad); q.fillStyle = plate; q.fillRect(0, 0, o.width, o.height); q.imageSmoothingQuality = "high"; q.drawImage(c, x0, y0, cw, ch, pad, pad, cw * k, ch * k);
      for (const [t, v] of [["image/webp", .92], ["image/png"], ["image/jpeg", .85]]) { const d = o.toDataURL(t, v); if (d.startsWith("data:" + t) && d.length <= this.MAX) return { h: this.name(d), d }; }
    }
    return null;
  },
  pick() {
    const i = document.createElement("input"); i.type = "file"; i.accept = "image/*"; i.onchange = async () => {
      if (!i.files[0]) return; const o = await this.make(i.files[0]); if (!o) return ask(T("This picture could not be opened. Try a PNG or JPG file.")); if (!store("eg_logo", o)) return ask(T("Could not save on this phone."));
      this.got = o; up({ logo: o.h }); renderChar();
    }; i.click();
  }
};
window.egLogo = h => Logo.get(h);

/* the settings, in the Stream step */
function giveForm() {
  const h = T("Donation QR code and sponsor logo (optional)"); if (chJoined()) return "";   // the main screen sets these
  const d = Logo.get(CE.logo);
  return `<details id="chGive"><summary class="note">${h}</summary>${chFld("chLink", T("Donation link"), CE.link)}<p class="note">${T("Paste the address of the charity's own donation page. Viewers scan the code and donate straight to the charity.")}</p><div id="giveQr"></div>
    ${chFld("chSponsor", T("Sponsor's name"), CE.sponsor)}${d ? `<img id="giveLogo" src="${d}" alt="${esc(CE.sponsor || T("Sponsor"))}">` : ""}<div class="row"><button id="lgPick">${T(d ? "Change the logo" : "Pick the sponsor's logo")}</button>${d ? `<button id="lgOff">${T("Remove the logo")}</button>` : ""}</div><p class="note">${T("The logo shows instead of the name. The rehearsal link for PRISM Live shows only the name.")}</p></details>`;
}
function giveShow() {                                              // the code as the viewers get it, to be tried before the event
  const e = $("giveQr"); if (!e) return; const u = giveUrl(CE.link), q = giveSvg(CE.link);
  paint(e, !CE.link ? "" : q ? `<a href="${esc(u)}" target="_blank" rel="noopener">${q}<span>${esc(giveText(CE.link))}</span></a><p class="note">${T("Scan the code or tap it, and check that the charity's own page opens.")}</p>` : `<p class="note">${T(u ? "This address is too long for the QR code. Use a shorter one." : "This is not a web address, so it shows as text without a QR code.")}</p>`);
}
function giveBind(on) {
  on("chLink", "onchange", e => { up({ link: giveClean(e.target.value) }); e.target.value = CE.link; giveShow(); }); on("chSponsor", "onchange", e => up({ sponsor: e.target.value.trim().slice(0, 60) }));
  on("lgPick", "onclick", () => Logo.pick()); on("lgOff", "onclick", () => { up({ logo: "" }); store("eg_logo", null); renderChar(); }); giveShow();
}
const giveRow = v => [giveSvg(v.link) ? T("QR code") + " · " + giveText(v.link) : v.link, v.logo ? (v.sponsor ? v.sponsor + " · " : "") + T("sponsor's logo") : v.sponsor].filter(Boolean).map(esc).join("<br>");

/* the bottom of the stream picture: the code with the address next to it, and the sponsor */
function giveDraw(v) {
  const q = giveSvg(v.link), d = Logo.get(v.logo), by = d ? `<div class="gvs"><small>${T("Sponsor")}</small><img src="${d}" alt="${esc(v.sponsor)}"></div>` : v.sponsor ? `<div class="gvs">${T("Sponsor")}: <b>${esc(v.sponsor)}</b></div>` : "";
  const l = v.link ? `<div class="gl">${q ? `<b>${T("Donate")}</b>` : ""}<span>${esc(giveText(v.link))}</span></div>` : ""; $("stGive").className = q ? "qr" : ""; paint($("stGive"), l || by ? `${q}<div class="gt">${l}${by}</div>` : "");
}
