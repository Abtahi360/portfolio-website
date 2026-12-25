/* ── Achievements: "deck → scatter" certificate wall ──────────────
   Replaces the right-to-left marquee. All certificates start as one
   stacked deck on the centre "archive" tile; when the section comes
   into view they fly out to their places in the grid, nearest first,
   and light up as they land. "Replay" gathers them back and deals
   again.

   • Layout is a normal CSS grid (view/css/cert-scatter.css). The
     animation is FLIP: each card is drawn at the deck position with an
     inline transform, then the Web Animations API flies it home.
   • The hub tile is built from portfolioData.certificates: count,
     issuers, publications, year span. Nothing is hard-coded.
   • Fine pointers get a light tilt on hover.
   • Reduced motion, or no IntersectionObserver / element.animate:
     the grid is simply shown, no deck.
   Markup: #cert-container.scatter-mode > #cert-grid (cards by main.js)
   ──────────────────────────────────────────────────────────── */
(function () {
  "use strict";

  if (typeof window === "undefined" || typeof document === "undefined") return;

  var container = document.getElementById("cert-container");
  var gridEl = document.getElementById("cert-grid");
  if (!container || !gridEl || !container.classList.contains("scatter-mode")) return;

  var reduceMotion = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };
  var finePointer = window.matchMedia ? window.matchMedia("(hover: hover) and (pointer: fine)") : { matches: false };
  var canAnimate = !reduceMotion.matches &&
    "IntersectionObserver" in window &&
    typeof document.documentElement.animate === "function";

  var FLY_MS = 980;
  var STAGGER = 48;
  var GATHER_MS = 560;
  var EASE_OUT = "cubic-bezier(0.16, 1, 0.3, 1)";
  var EASE_IN = "cubic-bezier(0.55, 0, 0.75, 0.2)";

  var data = (typeof portfolioData !== "undefined" && portfolioData.certificates) || [];

  function cards() {
    return Array.prototype.filter.call(gridEl.children, function (c) {
      return c.classList && c.classList.contains("cert-card") && !c.classList.contains("cert-clone");
    });
  }

  /* ── Hub: the archive tile in the middle of the wall ─────── */
  function issuerOf(meta) {
    var s = String(meta || "");
    s = s.split(/\s[-–—]\s/)[0];
    return s.split(/\s·\s/)[0].trim();
  }

  function stats() {
    var issuers = {};
    var years = [];
    var pubs = 0;
    data.forEach(function (c) {
      var who = issuerOf(c.meta);
      if (who) issuers[who.toLowerCase()] = true;
      var y = String(c.meta || "").match(/(19|20)\d{2}/g);
      if (y) years.push(parseInt(y[y.length - 1], 10));
      if (c.category && /publication/i.test(c.category)) pubs++;
    });
    return {
      total: data.length,
      issuers: Object.keys(issuers).length,
      pubs: pubs,
      from: years.length ? Math.min.apply(null, years) : null,
      to: years.length ? Math.max.apply(null, years) : null
    };
  }

  var REPLAY_SVG =
    '<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.7" ' +
    'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 8a5.5 5.5 0 1 0 1.6-3.9"/><path d="M2.5 2.5v2.6h2.6"/></svg>';

  function buildHub() {
    var s = stats();
    var span = s.from && s.to ? (s.from === s.to ? String(s.to) : s.from + "\u2013" + s.to) : "";
    var hub = document.createElement("div");
    hub.className = "cs-hub";
    /* Cards left over in the last row (4 and 3 columns): the stylesheet
       sizes the hub by it, so the wall stays a full rectangle. */
    hub.setAttribute("data-fill4", String(s.total % 4));
    hub.setAttribute("data-fill3", String(s.total % 3));
    hub.innerHTML =
      '<div class="cs-hub-head"><span class="cs-hub-tag">ARCHIVE</span>' +
      (span ? '<span class="cs-hub-span">' + span + "</span>" : "") + "</div>" +
      '<div class="cs-hub-count"><span class="cs-hub-num" data-to="' + s.total + '">' + s.total + "</span>" +
      '<span class="cs-hub-label">Certificates &amp;<br>recognitions</span></div>' +
      '<ul class="cs-hub-stats">' +
      "<li><strong>" + s.issuers + "</strong> issuers</li>" +
      (s.pubs ? "<li><strong>" + s.pubs + "</strong> publication" + (s.pubs > 1 ? "s" : "") + "</li>" : "") +
      "</ul>" +
      (canAnimate
        ? '<button type="button" class="cs-replay" aria-label="Replay the certificate animation">' + REPLAY_SVG + "<span>Replay</span></button>"
        : "") +
      '<span class="cs-hub-bar" aria-hidden="true"></span>';
    gridEl.insertBefore(hub, gridEl.firstChild);
    return hub;
  }

  function buildWord() {
    var word = document.createElement("div");
    word.className = "cs-word";
    word.setAttribute("aria-hidden", "true");
    word.innerHTML = '<span class="cs-word-text">ACHIEVEMENTS</span>';
    container.insertBefore(word, gridEl);
  }

  /* ── Geometry: where each card sits in the deck ──────────── */
  function centreOf(el) {
    return { x: el.offsetLeft + el.offsetWidth / 2, y: el.offsetTop + el.offsetHeight / 2 };
  }

  function deckPlan(list, hub) {
    var hc = centreOf(hub);
    var hubW = hub.offsetWidth || 1;
    return list.map(function (card, i) {
      var cc = centreOf(card);
      var jx = ((i * 7) % 5 - 2) * 3;
      var jy = ((i * 3) % 5 - 2) * 3;
      var rot = ((i * 37) % 13) - 6;
      var scale = Math.min(1, (hubW / (card.offsetWidth || hubW)) * 0.94);
      return {
        card: card,
        dist: Math.hypot(cc.x - hc.x, cc.y - hc.y),
        transform:
          "translate(" + (hc.x - cc.x + jx).toFixed(1) + "px," + (hc.y - cc.y + jy).toFixed(1) + "px) " +
          "rotate(" + rot + "deg) scale(" + scale.toFixed(3) + ")"
      };
    });
  }

  /* ── State ───────────────────────────────────────────────── */
  var hub = null;
  var replayBtn = null;
  var phase = "static";   /* static | deck | flying | done */
  var plan = [];
  var anims = [];

  function cancelAnims() {
    anims.forEach(function (a) {
      try { a.cancel(); } catch (e) { /* gone */ }
    });
    anims = [];
  }

  function toDeck() {
    cancelAnims();
    var list = cards();
    plan = deckPlan(list, hub);
    plan.forEach(function (p, i) {
      p.card.style.transform = p.transform;
      p.card.style.zIndex = String(20 + i);
      p.card.classList.remove("cs-landed");
    });
    container.classList.add("cs-is-deck");
    phase = "deck";
  }

  function countUp(el, to, ms) {
    if (!el) return;
    var start = null;
    function frame(t) {
      if (start === null) start = t;
      var k = Math.min(1, (t - start) / ms);
      var e = 1 - Math.pow(1 - k, 3);
      el.textContent = String(Math.round(to * e));
      if (k < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  function scatter() {
    if (phase !== "deck") return;
    phase = "flying";
    if (replayBtn) replayBtn.disabled = true;
    var order = plan.slice().sort(function (a, b) { return a.dist - b.dist; });
    var last = 0;
    order.forEach(function (p, rank) {
      var delay = rank * STAGGER;
      last = Math.max(last, delay + FLY_MS);
      var a = p.card.animate(
        [
          { transform: p.transform, offset: 0 },
          { transform: "translate(0px,0px) rotate(0deg) scale(1.025)", offset: 0.78 },
          { transform: "none", offset: 1 }
        ],
        { duration: FLY_MS, delay: delay, easing: EASE_OUT, fill: "backwards" }
      );
      anims.push(a);
      p.card.style.transform = "";
      /* Light up on landing. */
      a.finished.then(function () {
        p.card.style.zIndex = "";
        p.card.classList.add("cs-landed");
      }, function () { /* cancelled */ });
    });
    container.classList.remove("cs-is-deck");
    container.classList.add("cs-is-dealt");
    var num = hub.querySelector(".cs-hub-num");
    if (num) countUp(num, parseInt(num.getAttribute("data-to"), 10) || 0, 900);
    setTimeout(function () {
      if (phase !== "flying") return;
      phase = "done";
      anims = [];
      if (replayBtn) replayBtn.disabled = false;
    }, last + 60);
  }

  function replay() {
    if (phase !== "done") return;
    phase = "gathering";
    if (replayBtn) replayBtn.disabled = true;
    var list = cards();
    plan = deckPlan(list, hub);
    var order = plan.slice().sort(function (a, b) { return b.dist - a.dist; });
    var waits = [];
    order.forEach(function (p, rank) {
      p.card.classList.remove("cs-landed");
      p.card.style.zIndex = String(20 + plan.indexOf(p));
      var a = p.card.animate(
        [{ transform: "none" }, { transform: p.transform }],
        { duration: GATHER_MS, delay: rank * 22, easing: EASE_IN, fill: "forwards" }
      );
      anims.push(a);
      waits.push(a.finished);
    });
    Promise.all(waits).then(function () {
      plan.forEach(function (p) { p.card.style.transform = p.transform; });
      cancelAnims();
      container.classList.add("cs-is-deck");
      phase = "deck";
      setTimeout(scatter, 320);
    }, function () {
      cancelAnims();
      phase = "done";
      if (replayBtn) replayBtn.disabled = false;
    });
  }

  /* ── Hover tilt (fine pointers) ──────────────────────────── */
  function bindTilt() {
    if (!finePointer.matches || reduceMotion.matches) return;
    var active = null;
    var raf = 0;
    var pending = null;
    function reset(c) {
      c.style.removeProperty("--cs-rx");
      c.style.removeProperty("--cs-ry");
    }
    gridEl.addEventListener("pointermove", function (e) {
      if (e.pointerType && e.pointerType !== "mouse") return;
      if (phase === "flying" || phase === "gathering" || phase === "deck") return;
      var card = e.target.closest ? e.target.closest(".cert-card") : null;
      if (card !== active) {
        if (active) reset(active);
        active = card;
      }
      if (!active) return;
      pending = { x: e.clientX, y: e.clientY };
      if (!raf) {
        raf = requestAnimationFrame(function () {
          raf = 0;
          if (!active || !pending) return;
          var r = active.getBoundingClientRect();
          var x = Math.min(Math.max((pending.x - r.left) / r.width, 0), 1);
          var y = Math.min(Math.max((pending.y - r.top) / r.height, 0), 1);
          active.style.setProperty("--cs-rx", ((0.5 - y) * 5).toFixed(2) + "deg");
          active.style.setProperty("--cs-ry", ((x - 0.5) * 6).toFixed(2) + "deg");
        });
      }
    });
    gridEl.addEventListener("pointerleave", function () {
      if (active) reset(active);
      active = null;
    });
  }

  /* ── Boot ────────────────────────────────────────────────── */
  function init() {
    if (!cards().length) return;
    buildWord();
    hub = buildHub();
    replayBtn = hub.querySelector(".cs-replay");
    bindTilt();

    if (!canAnimate) {
      container.classList.add("cs-is-static");
      return;
    }

    toDeck();

    if (replayBtn) replayBtn.addEventListener("click", replay);

    var armT = 0;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (phase !== "deck") return;
        if (entry.isIntersecting && entry.intersectionRatio >= 0.5) {
          if (!armT) armT = setTimeout(function () {
            armT = 0;
            io.disconnect();
            scatter();
          }, 260);
        } else if (armT) {
          clearTimeout(armT);
          armT = 0;
        }
      });
    }, { threshold: [0, 0.5, 0.8] });
    /* The deck sits on the hub: deal when the deck itself is on screen
       (a whole-section ratio never triggers on tall one-column phones). */
    io.observe(hub);

    /* The deck follows the layout until it is dealt. */
    var resizeT = 0;
    window.addEventListener("resize", function () {
      clearTimeout(resizeT);
      resizeT = setTimeout(function () {
        if (phase !== "deck") return;
        plan.forEach(function (p) { p.card.style.transform = ""; });
        toDeck();
      }, 120);
    });
    window.addEventListener("load", function () {
      if (phase !== "deck") return;
      plan.forEach(function (p) { p.card.style.transform = ""; });
      toDeck();
    });

    var onMotion = function () {
      if (!reduceMotion.matches) return;
      cancelAnims();
      cards().forEach(function (c) {
        c.style.transform = "";
        c.style.zIndex = "";
      });
      container.classList.remove("cs-is-deck");
      container.classList.add("cs-is-static");
      phase = "static";
      if (replayBtn) replayBtn.hidden = true;
    };
    if (typeof reduceMotion.addEventListener === "function") reduceMotion.addEventListener("change", onMotion);
    else if (typeof reduceMotion.addListener === "function") reduceMotion.addListener(onMotion);
  }

  init();

  window.CertScatter = {
    replay: replay,
    phase: function () { return phase; }
  };
})();
