/* ERGGrind diagnostics (from WODGrind). Keeps the last 300 log lines on the phone;
   nothing leaves the phone until the user taps Report on GitHub / Copy report.
   Logs: errors, unhandled promise errors, console warnings/errors, relay WebSocket open/close/error,
   and the WebRTC connection state between phones (connected / failed) with the candidate types found
   (host = same Wi-Fi, srflx = via the internet; no relay = no TURN). */
(function(){
  var APP = window.GRIND_APP || "app", KEY = APP + "_log", LOG = [], saveT = 0;
  try { LOG = JSON.parse(localStorage.getItem(KEY) || "[]"); } catch (e) {}
  function log(msg){
    var ts = new Date().toTimeString().slice(0, 8);
    LOG.push(ts + " " + String(msg).slice(0, 300)); if (LOG.length > 300) LOG = LOG.slice(-300);
    clearTimeout(saveT); saveT = setTimeout(function(){ try { localStorage.setItem(KEY, JSON.stringify(LOG)); } catch (e) {} }, 500);
  }
  addEventListener("error", function(e){ log("ERROR " + (e.message || e) + " @" + String(e.filename || "").split("/").pop() + ":" + e.lineno + ":" + e.colno); });
  addEventListener("unhandledrejection", function(e){ var r = e.reason; log("REJECTION " + ((r && (r.stack || r.message)) || r)); });
  ["warn", "error"].forEach(function(k){ var o = console[k]; var n = 0;
    console[k] = function(){ if (n++ < 100) try { log("console." + k + " " + [].map.call(arguments, function(a){ return a && a.message ? a.message : typeof a === "object" ? JSON.stringify(a) : String(a); }).join(" ")); } catch (e) {} return o.apply(console, arguments); }; });
  var WS = window.WebSocket;
  if (WS) {
    var W = function(u, p){ var w = p !== undefined ? new WS(u, p) : new WS(u);
      try { var h = new URL(u).host;
        w.addEventListener("open", function(){ log("relay open " + h); });
        w.addEventListener("close", function(e){ log("relay closed " + h + " (" + e.code + ")"); });
        w.addEventListener("error", function(){ log("relay error " + h); }); } catch (e) {}
      return w; };
    W.prototype = WS.prototype; W.CONNECTING = 0; W.OPEN = 1; W.CLOSING = 2; W.CLOSED = 3;
    window.WebSocket = W;
  }
  var PC = window.RTCPeerConnection;
  if (PC) {
    var n = 0;
    var P = function(cfg){ var pc = new PC(cfg), id = ++n, types = {};
      pc.addEventListener("icecandidate", function(e){
        if (e.candidate && e.candidate.type) types[e.candidate.type] = (types[e.candidate.type] || 0) + 1;
        else if (!e.candidate) log("rtc#" + id + " own candidates " + JSON.stringify(types)); });
      pc.addEventListener("connectionstatechange", function(){ log("rtc#" + id + " " + pc.connectionState); });
      pc.addEventListener("iceconnectionstatechange", function(){ var s = pc.iceConnectionState; if (s === "failed" || s === "disconnected") log("rtc#" + id + " ice " + s); });
      return pc; };
    P.prototype = PC.prototype; Object.setPrototypeOf(P, PC);
    window.RTCPeerConnection = P;
  }
  window.GrindDiag = {
    log: log,
    lines: function(){ return LOG.slice(); },
    clear: function(){ LOG = []; try { localStorage.removeItem(KEY); } catch (e) {} },
    // text report; extra = lines about the app's state; maxChars trims the oldest log lines
    report: function(title, extra, maxChars){
      var head = [title + " · " + new Date().toISOString(), navigator.userAgent].concat(extra || []).join("\n");
      var lines = LOG.slice(), body = head + "\n\nLog:\n" + lines.join("\n");
      while (maxChars && body.length > maxChars && lines.length > 10) { lines = lines.slice(10); body = head + "\n\nLog (latest):\n" + lines.join("\n"); }
      return body; },
    githubUrl: function(repo, title, what, rep){
      var body = "**" + what + "**\n\n\n\n<details><summary>Diagnostics</summary>\n\n```\n" + rep + "\n```\n</details>";
      return "https://github.com/" + repo + "/issues/new?labels=bug&title=" + encodeURIComponent(title) + "&body=" + encodeURIComponent(body); }
  };
  log("start " + APP + " " + String(navigator.userAgent || "").slice(0, 160) + ((navigator.standalone || (window.matchMedia && matchMedia("(display-mode: standalone)").matches)) ? " (installed)" : ""));
})();

