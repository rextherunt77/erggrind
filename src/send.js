/* ================= send one athlete's result to WODconnect, Strava or Garmin =================
   None of them takes a result straight from a page without a server or an approval, so: text to paste, and a workout file to upload. */
/* TCX file: one lap for the whole piece, or one per interval. The trace runs on the monitor's work time, so the rests are put back between the intervals. */
function tcx(e, l, text) {
  const x = s => String(s).replace(/[&<>]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c])), rest = e.w.k === "iv" ? e.w.r || 0 : 0;
  const iv = e.w.k === "iv" && l.ivs && l.ivs.length > 1 ? l.ivs : [[l.t, l.d]], laps = []; let t0 = 0, d0 = 0;
  iv.forEach(([t, d], i) => { const z = i === iv.length - 1; laps.push({ a: t0, b: z ? Math.max(l.t, t0) : t0 + t, d0, d1: z ? l.d : d0 + d, off: i * rest, p: [] }); t0 += t; d0 += d; });
  let k = 0; (l.tr || []).forEach(r => { while (k < laps.length - 1 && r[0] > laps[k].b) k++; if (r[0] < laps[laps.length - 1].b) laps[k].p.push(r); });
  let cal = 0, last = [0, 0, 0, 0, 0, 0, 0];
  const at = s => new Date(e.at + Math.round(s * 1000)).toISOString();
  const point = (s, d, r) => `<Trackpoint><Time>${at(s)}</Time><DistanceMeters>${d}</DistanceMeters>${r[5] ? `<HeartRateBpm><Value>${r[5]}</Value></HeartRateBpm>` : ""}<Cadence>${Math.min(254, r[4] || 0)}</Cadence><Extensions><TPX xmlns="http://www.garmin.com/xmlschemas/ActivityExtension/v2"><Watts>${r[2] || 0}</Watts></TPX></Extensions></Trackpoint>`;
  const body = laps.map((q, i) => {
    const p = q.p.filter(r => r[0] > q.a && r[0] < q.b), first = p[0] || last, end = p[p.length - 1] || last, c = Math.max(cal, i === laps.length - 1 ? l.cal : end[6] || 0), kcal = c - cal; cal = c; last = end; let d = q.d0;
    const pts = [point(q.a + q.off, q.d0, first), ...p.map(r => point(r[0] + q.off, d = Math.max(d, Math.min(q.d1, r[1])), r)), point(q.b + q.off, q.d1, end)];
    return `<Lap StartTime="${at(q.a + q.off)}"><TotalTimeSeconds>${+(q.b - q.a).toFixed(1)}</TotalTimeSeconds><DistanceMeters>${q.d1 - q.d0}</DistanceMeters><Calories>${kcal}</Calories>${laps.length === 1 && l.h ? `<AverageHeartRateBpm><Value>${l.h}</Value></AverageHeartRateBpm>` : ""}<Intensity>Active</Intensity><TriggerMethod>Manual</TriggerMethod><Track>\n${pts.join("\n")}\n</Track></Lap>`;
  }).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<TrainingCenterDatabase xmlns="http://www.garmin.com/xmlschemas/TrainingCenterDatabase/v2"><Activities><Activity Sport="${l.m === "bike" && e.w.k !== "tri" ? "Biking" : "Other"}"><Id>${at(0)}</Id>${body}<Notes>${x(text)}</Notes></Activity></Activities></TrainingCenterDatabase>\n`;
}
if (typeof module === "object" && module.exports) module.exports = { tcx };

let sdTab = typeof load === "function" ? load("eg_send", "wod") : "wod"; const sdWho = {};
const sdLane = (e, key) => e.lanes.find(l => l.id === (sdWho[key] || aid)) || e.lanes[0];
const sdTitle = (e, l) => `${isTri(e.w) ? "" : MN[l.m] + " "}${title(e.w)}: ${resVal(e.w, l)}`;
function sdText(e, l) {
  if (isTri(e.w) && l.tri) return [...triText(e, l), ...e.lanes.length > 1 ? [T("Place {0} of {1}", placeOf(e.w, e.lanes, l), e.lanes.length)] : [], "ERGGrind, " + day(e.at)].join("\n");
  const w = e.w, o = [sdTitle(e, l)], z = [];
  if (!timed(w)) z.push(ft(l.t, 1)); z.push(l.d + " m", l.cal + " cal"); o.push(z.join(" · "));
  const a = [T("Pace") + " " + pace(l)]; if (l.w) a.push(l.w + " W"); if (l.r) a.push(l.r + " " + rateU(l.m)); if (l.h) a.push(T("HR") + " " + l.h); o.push(a.join(" · "));
  if (l.ivs && l.ivs.length > 1) o.push(T("Rounds") + ": " + l.ivs.map(i => w.u === "s" ? i[1] + " m" : ft(i[0], 1)).join(", "));
  if (e.lanes.length > 1) o.push(T("Place {0} of {1}", placeOf(w, e.lanes, l), e.lanes.length));
  o.push("ERGGrind, " + day(e.at)); return o.join("\n");
}
const SD = {
  wod: { n: "WODconnect", url: "https://www.wodconnect.com/journal", b: ["score", "text"], h: "WODconnect can't take a file. Log your result there as usual, and paste the result and the notes." },
  strava: { n: "Strava", url: "https://www.strava.com/upload/select", b: ["file", "title", "text"], h: "Save the file, open Strava's upload page in the browser and pick the file. Then paste the title and the text, and check the sport. If the Strava app opens instead, type strava.com/upload in the browser." },
  garmin: { n: "Garmin", url: "https://connect.garmin.com/", b: ["file", "text"], h: "Save the file, open Garmin Connect in the browser (not the app), choose Import Data and pick the file. Then set the activity type and paste the notes." }
};
function sendBox(e, key) {
  const s = SD[sdTab] || SD.wod, l = sdLane(e, key), B = { score: T("Copy result: {0}", resVal(e.w, l)), text: T("Copy notes"), title: T("Copy title"), file: T("Save the file") };
  return `<div class="send"><h2>${T("Send a result")}</h2>${e.lanes.length > 1 ? `<select data-sw="${key}" aria-label="${T("Athlete")}">${e.lanes.map(q => `<option value="${esc(q.id)}"${q === l ? " selected" : ""}>${esc(q.n)}</option>`).join("")}</select>` : ""}<div class="seg">${Object.keys(SD).map(k => `<button data-sd="${k}" class="${SD[k] === s ? "sel" : ""}">${SD[k].n}</button>`).join("")}</div><p class="note">${T(s.h)}${s.b[0] === "file" ? " " + T("If your watch recorded this workout too, skip the file, or it will be there twice.") : ""}</p><pre>${esc(sdText(e, l))}</pre><div class="row" data-x="${key}">${s.b.map((k, i) => `<button data-a="${k}"${i ? "" : ' class="p"'}>${esc(B[k])}</button>`).join("")}</div><div class="row"><a class="btnlink" href="${s.url}" target="_blank" rel="noopener">${T("Open {0}", s === SD.garmin ? "Garmin Connect" : s.n)}</a></div></div>`;
}
async function copyTo(text, b) { let ok = false; try { await navigator.clipboard.writeText(text); ok = true; } catch (e) { } const o = b.dataset.l || (b.dataset.l = b.textContent); b.textContent = T(ok ? "Copied" : "Copying did not work"); setTimeout(() => { b.textContent = o; }, 1600); }
function sendDo(a, e, key, b) {
  const l = sdLane(e, key);
  if (a === "score") copyTo(resVal(e.w, l), b); else if (a === "title") copyTo(sdTitle(e, l), b); else if (a === "text") copyTo(sdText(e, l), b);
  else if (a === "file") saveFile(fname(e) + "_" + l.n.replace(/[^\p{L}\p{N}]+/gu, "-") + ".tcx", tcx(e, l, sdText(e, l)), "application/vnd.garmin.tcx+xml");
}
if (typeof document === "object") {
  document.addEventListener("click", ev => { const b = ev.target.closest("[data-sd]"); if (!b) return; sdTab = b.dataset.sd; store("eg_send", sdTab); renderRes(); renderHist(); });
  document.addEventListener("change", ev => { const s = ev.target.closest("[data-sw]"); if (!s) return; sdWho[s.dataset.sw] = s.value; renderRes(); renderHist(); });
}
