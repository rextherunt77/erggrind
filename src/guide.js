/* ================= animated guides: how hosting works (WOD Code tab) and how the charity ride works (Charity tab) =================
   Closed until tapped. A picture is one SVG: a part with data-s="3 4" is lit in those steps, one with data-o is there only in them.
   Everything that moves is CSS, so that Pause can stop it. Check the texts here when a button or the order of a setup changes. */
Object.assign(FI, { "How hosting works": "Näin yhteistreeni toimii", "How the charity ride works": "Näin keräys toimii", "Animated guide, {0} steps": "Animoitu opas, {0} vaihetta",
  "Coach": "Valmentaja", "Rider {0}": "Urheilija {0}", "Gym {0}": "Sali {0}", "Event": "Tapahtuma", 
  "The coach makes a code": "Valmentaja luo koodin", "The coach's phone is the host. Making a code is like opening a room with its name on the door.": "Valmentajan puhelin on isäntä. Koodin luominen on kuin avaisi huoneen, jonka nimi lukee ovessa.",
  "Riders join with the code": "Urheilijat liittyvät koodilla", "Type the code on the phone at the erg, or open the link the coach shared. Same code, same room.": "Kirjoita koodi laitteen puhelimeen tai avaa valmentajan jakama linkki. Sama koodi, sama huone.",
  "The phones find each other": "Puhelimet löytävät toisensa", "The internet introduces them. After that the phones talk straight to each other. If they can't connect on the gym's Wi-Fi, try mobile data.": "Internet esittelee ne toisilleen. Sen jälkeen puhelimet juttelevat suoraan keskenään. Jos yhteys ei synny salin Wi-Fissä, kokeile mobiilidataa.",
  "Each phone connects to its erg": "Jokainen puhelin yhdistyy laitteeseensa", "This part is Bluetooth, so keep the phone next to the erg.": "Tämä osa on Bluetoothia, joten pidä puhelin laitteen vieressä.",
  "The coach taps Start": "Valmentaja painaa Aloita", "The workout goes to every phone, and each phone sets it on its own erg. Every phone counts down together.": "Treeni menee joka puhelimeen, ja jokainen puhelin asettaa sen omaan laitteeseensa. Kaikki puhelimet laskevat yhtä aikaa alas.",
  "Everyone sees the leaderboard": "Kaikki näkevät tulostaulun", "Also a TV that joins with the code. Keep the coach's phone open with its screen on the whole time: it runs the room.": "Myös TV, joka liittyy koodilla. Pidä valmentajan puhelin auki ja näyttö päällä koko ajan: se pyörittää huonetta.",
  "Set the goal and the food": "Aseta tavoite ja ruoka", "The coach chooses how much to bike together, in calories or in kilos of food. 80,000 kcal is 25 kg of vihreä kuula.": "Valmentaja valitsee, paljonko yhdessä poljetaan, kaloreina tai ruokakiloina. 80\u00a0000 kcal on 25\u00a0kg vihreitä kuulia.",
  "Riders join": "Urheilijat liittyvät", "Share the code. Each rider opens it on the phone at the erg and connects the phone to the PM5.": "Jaa koodi. Jokainen avaa sen laitteensa puhelimessa ja yhdistää puhelimen PM5:een.",
  "Put the picture on the stream": "Lisää kuva lähetykseen", "Share the stream link and add it in PRISM Live or OBS. No stream? Skip this step.": "Jaa lähetyksen linkki ja lisää se PRISM Liveen tai OBS:ään. Eikö lähetystä ole? Ohita tämä vaihe.",
  "Start the ride and pedal": "Aloita ajo ja polje", "Every calorie from every erg goes to the coach's phone, which adds them up. Riders can swap at any time.": "Jokaisen laitteen jokainen kalori menee valmentajan puhelimeen, joka laskee ne yhteen. Pyöräilijää voi vaihtaa milloin vain.",
  "Calories turn into food": "Kalorit muuttuvat ruoaksi", "About {0} kcal is one vihreä kuula. It drops onto the stream with a boing, and the total moves towards the goal.": "Noin {0} kcal on yksi vihreä kuula. Se putoaa lähetykseen boing-äänen kera, ja yhteistulos etenee kohti tavoitetta.",
  "Eat what you earned": "Syökää, mitä ansaitsitte", "Tap +1 eaten for every piece. The stream shows how many are eaten. You can also eat first and pedal it off after.": "Paina +1 syöty jokaisesta kappaleesta. Lähetys näyttää, montako on syöty. Voitte myös syödä ensin ja polkea sen jälkeen.",
  "Several gyms, one goal": "Monta salia, yksi tavoite", "The coaches share an event code that starts with C. Each gym has its own code for its riders, and all the calories go into one total.": "Valmentajat jakavat tapahtumakoodin, joka alkaa C:llä. Joka salilla on oma koodi urheilijoilleen, ja kaikki kalorit menevät samaan summaan." });
const Guide = {
  X: [60, 170, 280], open: {}, i: {}, run: !matchMedia("(prefers-reduced-motion: reduce)").matches, tm: 0,
  G: {
    host: { t: "How hosting works", alt: "The coach's phone, three riders' phones and their ergs", st: [
      ["The coach makes a code", "The coach's phone is the host. Making a code is like opening a room with its name on the door."],
      ["Riders join with the code", "Type the code on the phone at the erg, or open the link the coach shared. Same code, same room."],
      ["The phones find each other", "The internet introduces them. After that the phones talk straight to each other. If they can't connect on the gym's Wi-Fi, try mobile data."],
      ["Each phone connects to its erg", "This part is Bluetooth, so keep the phone next to the erg."],
      ["The coach taps Start", "The workout goes to every phone, and each phone sets it on its own erg. Every phone counts down together."],
      ["Everyone sees the leaderboard", "Also a TV that joins with the code. Keep the coach's phone open with its screen on the whole time: it runs the room."]] },
    char: { t: "How the charity ride works", alt: "The coach's phone, the stream picture, three riders' phones and their ergs", st: [
      ["Set the goal and the food", "The coach chooses how much to bike together, in calories or in kilos of food. 80,000 kcal is 25 kg of vihreä kuula."],
      ["Riders join", "Share the code. Each rider opens it on the phone at the erg and connects the phone to the PM5."],
      ["Put the picture on the stream", "Share the stream link and add it in PRISM Live or OBS. No stream? Skip this step."],
      ["Start the ride and pedal", "Every calorie from every erg goes to the coach's phone, which adds them up. Riders can swap at any time."],
      ["Calories turn into food", "About {0} kcal is one vihreä kuula. It drops onto the stream with a boing, and the total moves towards the goal.", () => Math.round(FOODS.kuula[1] * FOODS.kuula[2] / 100)],
      ["Eat what you earned", "Tap +1 eaten for every piece. The stream shows how many are eaten. You can also eat first and pedal it off after."],
      ["Several gyms, one goal", "The coaches share an event code that starts with C. Each gym has its own code for its riders, and all the calories go into one total."]] }
  },
  /* pieces of the pictures */
  tx: (x, y, s, z, c, o) => `<text x="${x}" y="${y}" font-size="${z || 12}" class="${c || ""}"${o ? ` data-o="${o}"` : ""}>${s}</text>`,
  phone: (x, y, w, h, c) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" class="ph ${c || ""}"/>`,
  ball: (x, y, r, c, a) => `<g transform="translate(${x} ${y}) scale(${r / 12.5})"><g class="${c || ""}" style="${a || ""}"><circle r="12.2" fill="#2f7d1c"/><circle cx="-.5" cy="-.7" r="10.4" fill="#63bf38"/><circle cx="-4" cy="-4.5" r="3.4" fill="#b9ec8f"/></g></g>`,
  num: (a, b, d = 4, w = .4) => `<tspan data-n="${a} ${b} ${d} ${w}">${nf(Math.floor(b), 0)}</tspan>`,   // counts from a to b in d seconds, after w
  dot: (x, y, dx, dy, o, d, c) => `<circle cx="${x}" cy="${y}" r="5" class="gd ${c || ""}" data-o="${o}" style="--x:${dx}px;--y:${dy}px;animation-delay:${d || 0}s"/>`,
  /* 0 RowErg, 1 SkiErg, 2 BikeErg: traced from a picture of the real machines, in its pixels, then made 43, 62 and 50 high. a light, b shaded part; y is the floor */
  erg(k, x, y) {
    const [cx, fl, z] = [[378, 762, .125], [168, 519, .128], [588, 378, .145]][k], a = d => `<path class="ea" d="${d}"/>`, b = d => `<path class="eb" d="${d}"/>`, l = (d, w = 12, c = "el1") => `<path class="${c}" stroke-width="${w}" d="${d}"/>`;
    const w = (x, y, r) => `<circle cx="${x + r * .16}" cy="${y - 2}" r="${r}" class="eb"/><circle cx="${x}" cy="${y}" r="${r}" class="ew"/><circle cx="${x}" cy="${y}" r="${r * .56}" class="wh"/><circle cx="${x}" cy="${y}" r="${r * .16}" class="eg"/>`;
    return `<g transform="translate(${x} ${y}) scale(${z}) translate(${-cx} ${-fl})">` + [
      l("M618 552L601 728M598 612L590 735", 15, "el2") + l("M547 606L577 745M576 606L584 735") + l("M541 757L642 722", 18) + l("M150 590L124 662M165 590L173 655") + l("M114 668L181 654", 14)   // legs
        + a("M137 566L370 600L358 634L139 594Z") + a("M397 607L505 560L516 597L406 631Z") + b("M330 648L364 604L407 600L398 643Z") + a("M246 572Q286 560 326 572L318 588H254Z") + l("M286 588V594", 26) + l("M506 506L470 452", 15) + a("M456 414H483V456H456Z") + w(551, 553, 62),
      b("M40 497L191 466L291 481L117 517Z") + b("M187 40H199L236 199L228 262H217Z") + a("M257 40H274L257 303V432H216V247L234 199Z") + a("M257 425L286 478H240Z") + l("M197 38H258", 5) + l("M178 47L165 74M267 47L272 74", 13, "el3")   // the V of the frame, the cord and the handles
        + w(204, 420, 47) + a("M199 272H227V304H199Z") + l("M216 312Q206 314 200 324L82 488M257 311Q290 308 279 334L167 503", 9),
      l("M428 340L520 374", 20) + a("M478 312H506L513 368H492Z") + a("M485 137H511L508 230H482Z") + b("M497 102H514L511 138H494Z") + l("M498 95H549", 15) + l("M528 66L545 92H569M552 92Q552 118 583 135", 12) + l("M427 42L456 99", 8) + l("M452 88H500", 12) + b("M482 62L505 54L520 84L497 92Z")   // front foot, post, handlebar, monitor
        + a("M570 249H678L692 246L757 326V340H732L690 302L570 312Z") + l("M690 312L752 334", 14) + a("M686 146H707L685 232L676 249H661Z") + b("M690 102H710L707 146H687Z") + a("M666 94Q698 82 731 90V99Q700 104 668 101Z") + l("M655 236L663 276L655 318", 9, "el2") + l("M640 233H672M640 319H672", 11) + w(525, 278, 63)][k] + "</g>";
  },
  names: ["RowErg", "SkiErg", "BikeErg"],
  host() {
    const { X, tx, phone, dot, erg, names, num } = this, at = f => X.map(f).join(""), tw = "coach", W = a => a.map(([x1, y1, x2, y2]) => `<path d="M${x1} ${y1}L${x2} ${y2}"/>`).join(""), dn = [[150, 116, 66, 166], [170, 116, 170, 166], [190, 116, 274, 166]];
    return `<g class="li" data-s="3 5 6">${W(dn)}</g><g class="li" data-o="3 6">${W([[82, 196, 148, 196], [192, 196, 258, 196]])}</g><g class="li da" data-s="4 5 6">${W(X.map(x => [x, 226, x, 252]))}</g>
      <g class="li da intro" data-o="3">${W([[200, 58, 240, 58], [262, 78, 74, 168], [276, 80, 182, 168], [288, 80, 284, 166]])}</g>
      ${dn.map(([a, b, c, d], k) => dot(a, b, c - a, d - b, "5", k * .1)).join("") + dn.map(([a, b, c, d], k) => dot(c, d, a - c, b - d, "3 6", 0, k ? k > 1 ? "l2" : "l1" : "")).join("")}${at((x, k) => dot(x, 226, 0, 26, "5", .7 + k * .1, "bt") + dot(x, 252, 0, -26, "4 6", k * .2, "bt"))}${dot(88, 196, 54, 0, "3 6", .3) + dot(252, 196, -54, 0, "3 6", .3)}
      <g data-s="1 2 3 5 6">${tx(170, 13, T("Coach"), 13, "b")}${phone(138, 20, 64, 96, tw)}<g data-o="1 2">${tx(170, 58, T("Code"), 11, "mu")}<g class="pop">${tx(170, 80, "E7KQ", 19, "b ac")}</g></g><g data-o="3 4">${tx(170, 64, "E7KQ", 13, "b ac")}<g class="ok3">${tx(170, 88, "3 ✓", 18, "b gr")}</g></g><g data-o="5"><g class="tap"><rect x="144" y="54" width="52" height="28" rx="7" class="bt1"/>${tx(170, 73, T("Start"), T("Start").length > 5 ? 12 : 14, "b ink")}</g></g><g data-o="6">${this.bars(147, 42, 46, 1)}</g></g>
      <g data-o="3" class="intro"><path class="cl" d="M250 78a13 13 0 0 1-2-26a18 18 0 0 1 33-8a15 15 0 0 1 24 10a12 12 0 0 1 1 24z"/>${tx(278, 68, T("Internet"), 11, "b")}</g>
      <g data-o="6"><rect x="14" y="34" width="92" height="56" rx="5" class="ph"/><path class="ln" d="M46 97H74"/>${tx(60, 28, "TV", 12, "b")}${this.bars(23, 44, 74, 1.1)}</g>
      <g data-s="2 3 4 5 6">${at((x, k) => phone(x - 21, 166, 42, 60) + `<g data-o="2"><g class="pop" style="animation-delay:${.3 + k * .5}s">${tx(x, 200, "E7KQ", 13, "b ac")}</g></g>` + tx(x, 202, "✓", 20, "b gr", "3") + `<g data-o="4"><path class="blu" d="M${x - 7} 189l14 14l-7 7v-28l7 7l-14 14"/></g>` + `<g data-o="5">${[3, 2, 1].map((n, i) => `<g class="cd c${i}">${tx(x, 204, n, 24, "b ac")}</g>`).join("")}</g>` + tx(x, 197, num(0, [24, 21, 27][k]), 18, "b", "6") + tx(x, 211, "cal", 10, "mu", "6"))}</g>
      <g data-s="4 5 6">${at((x, k) => erg(k, x, 316) + tx(x, 331, names[k], 11, "mu"))}</g>`;
  },
  bars(x, y, w, k) { return [[1, "#ff8c00"], [.88, "#3fb6ff"], [.77, "#3ccf7a"]].map(([p, c], i) => `<rect x="${x}" y="${y + i * 14 * k}" width="${w * p}" height="${9 * k}" rx="2" fill="${c}" class="gb" style="animation-delay:${i * .15}s"/>`).join(""); },
  char() {
    const { X, tx, phone, ball, dot, erg, num } = this, KC = FOODS.kuula[1] * FOODS.kuula[2] / 100, drop = (p, land) => ball(...p, 9.5, "fall", `--f:${12 - p[1]}px;animation-delay:${(land - .9).toFixed(2)}s`), at = f => X.map(f).join(""), up = (y, o) => at((x, k) => `<circle cx="${x}" cy="${y}" r="5" class="gd el ${k > 1 ? "l2" : k ? "l1" : ""}" data-o="${o}" style="--x:${44 - x}px;--y1:${160 - y}px;--y:${126 - y}px"/>`), pile = [[142, 122], [162, 122], [182, 122], [202, 122], [152, 105], [172, 105]];
    const bar = [["3", 0, 0], ["4", 0, 3], ["5", 3, 5], ["6", 5, 5], ["7", 114, 129, 2.2]].map(([o, a, w, d]) => `<rect x="118" y="55" width="${w}" height="7" rx="3.5" fill="#7ac943" data-o="${o}" data-w="${a} ${w} ${d || 4} .4"/>`).join("");   // share of 80,000
    return `<g class="li" data-o="4 5 6">${at(x => `<path d="M${x} 184V160H44V126"/>`)}</g><g class="li" data-o="7">${at(x => `<path d="M${x} 214V160H44V126"/>`)}</g><g class="li" data-o="3 4 5 6 7"><path d="M76 78H104"/></g>${up(184, "4 5")}${up(210, "7")}${dot(78, 78, 24, 0, "3 4 5 6 7", .4)}
      <g data-s="1 2 3 4 5 6 7">${tx(44, 13, T("Coach"), 13, "b")}${phone(12, 20, 64, 106, "coach")}<g data-o="1">${tx(44, 56, "25 kg", 17, "b")}<g class="pop">${ball(44, 84, 15)}</g></g><g data-o="2">${tx(44, 64, T("Code"), 11, "mu")}<g class="pop">${tx(44, 86, "E7KQ", 18, "b ac")}</g></g>${tx(44, 82, "E7KQ", 17, "b ac", "3")}${["4", "5"].map((o, i) => tx(44, 74, num([0, 180][i], [180, 420][i]), 21, "b", o) + tx(44, 92, "kcal", 12, "mu", o)).join("")}<g data-o="6"><g class="tap"><rect x="19" y="58" width="50" height="32" rx="7" class="bt1"/>${tx(44, 80, "+1", 19, "b ink")}</g></g><g data-o="7">${tx(44, 64, T("Event"), 11, "mu")}${tx(44, 86, "C4MA", 18, "b ac")}</g></g>
      <g data-o="1 2">${tx(217, 56, nf(80000, 0) + " kcal", 22, "b")}${tx(217, 84, "= 25 kg", 22, "b gr")}${[0, 1, 2, 3, 4].map(k => `<g class="pop" style="animation-delay:${.15 * k}s">${ball(173 + k * 22, 112, 10)}</g>`).join("")}</g>
      <g data-o="3 4 5 6 7"><rect x="104" y="20" width="226" height="120" rx="8" class="ph"/><path class="ln" d="M187 147H247"/><g data-o="3 4 5 6 7"><rect x="288" y="27" width="35" height="16" rx="4" fill="#d93025"/>${tx(305.5, 39, T("LIVE"), 11, "b wh1")}</g>${[["3", 0, 0], ["4", 0, 180], ["5", 180, 420], ["6", 420, 420], ["7", 46000, 52000, 2.2]].map(([o, a, b, d]) => `<text x="118" y="46" font-size="17" class="b st" data-o="${o}">${num(a, b, d)}<tspan font-size="11" class="mu"> / ${nf(80000, 0)} kcal</tspan></text>`).join("")}<rect x="118" y="55" width="198" height="7" rx="3.5" fill="#ffffff24"/>${bar}
        <path class="ln jar" d="M128 80V126a6 6 0 0 0 6 6H214a6 6 0 0 0 6-6V80"/><g data-o="4">${pile.slice(0, 2).map((p, k) => drop(p, .4 + 4 * (k + 1) * KC / 180)).join("")}</g><g data-o="5">${pile.map((p, k) => k < 2 ? ball(...p, 9.5) : drop(p, .4 + 4 * ((k + 1) * KC - 180) / 240)).join("")}</g><g data-o="6">${pile.map(p => ball(...p, 9.5)).join("")}</g><g data-o="7"><g transform="translate(172 132) scale(.92) translate(-172 -132)">${[...pile, [192, 105], [162, 88], [182, 88]].map(p => ball(...p, 9.5)).join("") + drop([172, 71], 2.6)}</g></g>
        <g data-o="5">${tx(272, 98, num((180 / KC).toFixed(3), (420 / KC).toFixed(3)), 26, "b") + ball(272, 119, 8)}</g><g data-o="6">${ball(272, 121, 9, "eat")}${tx(272, 90, num(0, 1, .8, 0), 24, "b")}${tx(272, 105, T("eaten"), 11, "mu")}</g></g>
      <g data-o="2 3 4 5 6">${at((x, k) => phone(x - 17, 184, 34, 50) + `<g data-o="2"><g class="pop" style="animation-delay:${.3 + k * .5}s">${tx(x, 213, "E7KQ", 11, "b ac")}</g></g>` + tx(x, 215, "✓", 18, "b gr", "3") + ["4", "5", "6"].map((o, i) => tx(x, 210, num([[0, 0, 0], [70, 50, 60], [160, 120, 140]][i][k], [[70, 50, 60], [160, 120, 140], [160, 120, 140]][i][k]), 14, "b", o) + tx(x, 223, "kcal", 9, "mu", o)).join("") + `<path class="li da" d="M${x} 234V250"/>` + erg(k ? k > 1 ? 1 : 2 : 2, x, 316) + tx(x, 331, T("Rider {0}", k + 1), 11, "mu"))}</g>
      <g data-o="7">${at((x, k) => `<path class="ho" d="M${x - 40} 236L${x} 210L${x + 40} 236V316H${x - 40}Z"/>` + tx(x, 250, ["E7KQ", "E3XM", "EP9T"][k], 14, "b ac") + `${erg(2, x, 311)}` + tx(x, 331, T("Gym {0}", k + 1), 11, "mu"))}</g>`;
  },
  render() { for (const g in this.G) this.draw(g); this.place(); },
  draw(g) {
    const G = this.G[g], e = $("gd_" + g), on = !!this.open[g], n = G.st.length; if (!e) return; if (on) this.key = null;
    e.innerHTML = `<button class="gh" data-gd="${g}" aria-expanded="${on}"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="12" fill="#ff8c00"/><path d="M9.5 7.2v9.6l7.6-4.8z" fill="#14171c"/></svg><span><b>${T(G.t)}</b><small>${T("Animated guide, {0} steps", n)}</small></span><i>${on ? "▴" : "▾"}</i></button>` + (on ? `<svg class="gs" viewBox="0 0 340 336" role="img" aria-label="${T(G.alt)}">${this[g]()}</svg>
      <div class="gp">${G.st.map((s, i) => `<button data-gi="${i}" aria-label="${i + 1}. ${T(s[0])}"></button>`).join("")}</div><div class="gc">${G.st.map((s, i) => `<div><b>${i + 1}. ${T(s[0])}</b>${T(s[1], ...(s[2] ? [s[2]()] : []))}</div>`).join("")}</div><div class="row"><button data-ga="-1">${T("Back")}</button><button data-ga="0"></button><button class="p" data-ga="1">${T("Next")}</button></div>` : ""); if (on) this.show(g);
  },
  show(g) {                                                       // puts the picture on step i and books the next one; one guide is on the screen at a time
    clearTimeout(this.tm); const e = $("gd_" + g), i = this.i[g] || 0, k = String(i + 1), has = v => v.split(" ").includes(k), n = this.G[g].st.length; if (!e || !this.open[g]) return;
    e.querySelectorAll("[data-s]").forEach(x => x.classList.toggle("of", !has(x.dataset.s))); e.querySelectorAll("[data-o]").forEach(x => x.classList.toggle("no", !has(x.dataset.o)));
    this.tick(e.querySelector(".gs"), g + i);
    e.querySelector(".gs").classList.toggle("go", g === "host" ? i > 3 : i > 2); e.classList.toggle("still", !this.run && !this.hand);
    e.querySelectorAll(".gc>div").forEach((x, j) => x.classList.toggle("on", j === i)); e.querySelector(".gc").setAttribute("aria-live", this.run ? "off" : "polite"); e.querySelectorAll("[data-gi]").forEach((x, j) => { x.className = j === i ? "sel" : j < i ? "dn" : ""; j === i ? x.setAttribute("aria-current", "step") : x.removeAttribute("aria-current"); });
    e.querySelector("[data-ga='0']").textContent = T(this.run ? "Pause" : "Play");
    if (this.run) { const l = this.LOOP[g + i], t = 2500 + 40 * e.querySelector(".gc>.on").textContent.length; this.tm = setTimeout(() => { if (e.offsetParent && !document.hidden) this.i[g] = (i + 1) % n; this.show(g); }, l ? Math.max(1, Math.round(t / l / 1000)) * l * 1000 - 80 : t); }   // longer texts stay longer
  },
  /* the numbers and the bar: they follow one clock, which stops with Pause */
  count(e, t) {                                                   // sets everything to t seconds; tells whether something still counts
    let more = false; const at = d => { const [a, b, l, w] = d.split(" ").map(Number), p = Math.min(1, Math.max(0, (t - w) / l)); if (p < 1 && a !== b) more = true; return p < 1 ? a + (b - a) * p : b; };
    e.querySelectorAll("[data-n]").forEach(x => { if (x.closest(".no")) return; const v = nf(Math.floor(at(x.dataset.n) + 1e-6), 0); if (x.textContent !== v) x.textContent = v; });
    e.querySelectorAll("[data-w]").forEach(x => { if (!x.closest(".no")) x.setAttribute("width", at(x.dataset.w).toFixed(2)); }); return more;
  },
  LOOP: { char3: 7, char4: 7, char6: 4.8 },                       // seconds: the steps with falling pieces start over while they are open
  again(e, q) { e.getAnimations({ subtree: true }).forEach(a => { if (!q || a.effect.target.matches(q)) a.currentTime = 0; }); },   // in Chrome what is hidden inside an SVG animates all the same, so a step has to start its own
  tick(e, key) {
    if (this.key === key) return; this.key = key; this.again(e); let t = 0, was = 0; const loop = this.LOOP[key]; if (matchMedia("(prefers-reduced-motion: reduce)").matches) return this.count(e, 99);
    const f = now => { if (this.key !== key || !e.isConnected) return; if (!e.getClientRects().length) { this.key = null; return this.count(e, 99); } if (was && !e.closest(".still")) t += Math.min(.1, (now - was) / 1000); was = now; if (loop && t >= loop) { t = 0; this.again(e, ".fall"); } if (this.count(e, t) || loop) requestAnimationFrame(f); };
    this.count(e, 0); requestAnimationFrame(f);
  },
  /* the charity guide is above the setup until a ride is made, then below it, out of the way */
  place() { const e = $("gd_char"), c = $("charCard"); if (!e || !c) return; const first = !chView(); if (first !== (e.nextElementSibling === c)) first ? c.before(e) : c.after(e); }
};
document.addEventListener("click", ev => {
  const b = ev.target.closest(".guide button"); if (!b) return; const g = b.closest(".guide").id.slice(3), n = Guide.G[g].st.length, d = b.dataset;
  if (d.gd) { const on = !Guide.open[g]; clearTimeout(Guide.tm); Guide.open = { [g]: on }; Guide.i[g] = 0; Guide.hand = false; Guide.render(); $("gd_" + g).querySelector(".gh").focus({ preventScroll: true }); if (on) scrollBy({ top: $("gd_" + g).getBoundingClientRect().top - 8, behavior: Guide.run ? "smooth" : "auto" }); return; }
  if (d.ga === "0") { Guide.run = !Guide.run; Guide.hand = false; } else { Guide.run = false; Guide.hand = true; Guide.i[g] = d.gi ? +d.gi : ((Guide.i[g] || 0) + +d.ga + n) % n; }   // stepping by hand stops the turning of pages, not the picture
  Guide.show(g);
});
