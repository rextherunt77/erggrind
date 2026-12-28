/* ================= the two full-screen views: the live screen and the stream picture =================
   Both have the same bar with Back on top, and the phone's Back button closes them. Open views share one step in the browser's history. */
Object.assign(FI, { "Live stream": "Livelähetys" });
const Back = {
  in: false, skip: 0,                                             // in: our step is in the history; skip: we are taking it out ourselves
  up: () => $("live").classList.contains("on") || !!$("stView"),
  sync() {
    if (STREAM || this.skip) return; const up = this.up(); if (up === this.in) return; this.in = up;
    if (up) history.pushState({ view: 1 }, ""); else { this.skip = 1; history.back(); }
  }
};
addEventListener("popstate", () => { if (Back.skip) { Back.skip = 0; return Back.sync(); } if (!Back.in) return; Back.in = false; $("live").classList.remove("on"); streamClose(true); });
function streamClose(quiet) { const d = $("stView"); if (d) d.remove(); if (!quiet) Back.sync(); }
/* the stream picture over the app: it reads the numbers from this page (egStream), so it needs no connection of its own. what: "app" or "test" */
function streamView(what) {
  streamClose(true); const d = document.createElement("div"); d.id = "stView";
  d.innerHTML = `<div class="vbar"><button data-view="back">← ${T("Back")}</button>${what === "app" && X.phase === "run" ? `<button data-view="live">${T("Live screen")}</button>` : ""}</div><iframe src="${location.pathname}?stream=${what}&bg=dark&lang=${S.lang}" title="${T("Live stream")}" allow="autoplay"></iframe>`;
  document.body.appendChild(d); $("live").classList.remove("on"); awake(); Back.sync();
}
window.egStream = () => { const v = chView(); return JSON.stringify({ ch: v ? { ...v, bd: chBoard() } : null, lanes }); };
function streamFromApp() {                                         // inside that picture
  const f = () => { try { const m = JSON.parse(parent.egStream()); for (const k in lanes) if (!m.lanes[k]) delete lanes[k]; Object.assign(lanes, m.lanes); chHear(m.ch); } catch (e) { CV = null; } }; f(); setInterval(f, 250);
}
document.addEventListener("click", e => { const b = e.target.closest("[data-view]"); if (!b) return; const v = b.dataset.view; if (v === "stream") streamView("app"); else if (v === "live") { streamClose(true); openLive(); } else streamClose(); });
