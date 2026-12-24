/* ── Opening intro: which one plays today ─────────────────────
   Loaded in <head>, before the first paint, so the page never flashes
   before its intro. Days follow Bangladesh time wherever the visitor is.

   To change the timetable, edit PLAN (0 = Sunday … 6 = Saturday).
   To preview any intro on any day, open the site with
     ?intro=code   ?intro=particles   ?intro=ghost
   ──────────────────────────────────────────────────────────── */
(function () {
  "use strict";

  var PLAN = {
    0: "code",        /* Sunday    */
    1: "particles",   /* Monday    */
    2: "code",        /* Tuesday   */
    3: "particles",   /* Wednesday */
    4: "code",        /* Thursday  */
    5: "ghost",       /* Friday    */
    6: "particles"    /* Saturday  */
  };
  var NAMES = ["code", "particles", "ghost"];
  var DHAKA = 6 * 60 * 60 * 1000;      /* UTC+6 all year, no daylight saving */
  var SEEN = "portfolio-intro-seen";   /* sessionStorage: one intro per visit */

  function dhakaDay(ms) { return new Date(ms + DHAKA).getUTCDay(); }
  function introFor(ms) { return PLAN[dhakaDay(ms)]; }

  /* Returns the intro to play, or null for none. */
  function decide(o) {
    if (o.reduced) return null;
    var ask = /[?&]intro=([a-z]+)/.exec(o.search || "");
    if (ask && NAMES.indexOf(ask[1]) >= 0) return ask[1];
    if (o.seen) return null;
    if (o.hash && o.hash !== "#" && o.hash !== "#home") return null;   /* a link to a section goes straight there */
    return introFor(o.now);
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { PLAN: PLAN, NAMES: NAMES, dhakaDay: dhakaDay, introFor: introFor, decide: decide };
    return;
  }

  var root = document.documentElement, seen = false;
  try { seen = !!sessionStorage.getItem(SEEN); } catch (e) { /* storage blocked */ }
  var name = decide({
    now: Date.now(), seen: seen, search: location.search, hash: location.hash,
    reduced: matchMedia("(prefers-reduced-motion: reduce)").matches
  });
  /* No intro: the hero makes its own entrance (view/css/motion.css), from the first paint. */
  if (!name) { root.setAttribute("data-hero", ""); return; }

  root.setAttribute("data-intro", name);
  window.SiteIntroSeen = function () { try { sessionStorage.setItem(SEEN, "1"); } catch (e) { /* storage blocked */ } };

  /* Safety net: if the player never starts, show the page anyway. */
  (function guard() {
    setTimeout(function () {
      if (root.hasAttribute("data-intro-on") || !root.hasAttribute("data-intro")) return;
      if (document.hidden) guard(); else root.removeAttribute("data-intro");
    }, 6000);
  })();
})();
