/* ── Theme switch: a circle of light from the button ──────────
   The dark page grows as a circle from the sun / moon button, with a
   soft glow on its edge; the way back is the same animation played
   backwards. Styles (and the icon): view/css/theme-transition.css.

     • prefers-reduced-motion: a short plain fade
     • no View Transitions: the colours cross-fade
     • during the opening intro or in a hidden tab: an instant switch

   Every ::view-transition rule of ours is scoped to html.tt-switching,
   so the project filter's own transitions are left alone.
   Used by controller/main.js and view/pages/project-detail.html.
   ──────────────────────────────────────────────────────────── */
(function () {
  "use strict";

  var DURATION = 850;
  var FADE = 150;              /* reduced motion */
  var CROSSFADE = 350;         /* no View Transitions */
  var SAMPLES = 60;
  var CONTROLS = "a[href], button, input, select, textarea, label, summary, [role='button']";

  var root = document.documentElement;
  var run = null;              /* the transition on screen: { next, vt, anims, overlay } */
  var fadeTimer = 0;

  function currentTheme() { return root.getAttribute("data-theme") === "dark" ? "dark" : "light"; }
  function reducedMotion() { return !!window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches; }
  function ease(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(2 - 2 * t, 3) / 2; }
  function px(v) { return (Math.round(v * 10) / 10) + "px"; }

  function apply(theme) {
    root.setAttribute("data-theme", theme);
    if (window.SiteTheme) window.SiteTheme.save(theme);   /* for this visit only: controller/theme.js */
  }

  /* Centre of the button and the radius that covers the whole screen. */
  function circle(button) {
    var group = null;
    try { group = window.getComputedStyle(root, "::view-transition-group(root)"); } catch (e) { /* older engine */ }
    var w = Math.max(window.innerWidth, (group && parseFloat(group.width)) || 0);
    var h = Math.max(window.innerHeight, (group && parseFloat(group.height)) || 0);
    var above = Math.max(0, h - window.innerHeight);      /* phones: the area behind the address bar */
    var box = button.getBoundingClientRect();
    var x = box.left + box.width / 2;
    var y = box.top + box.height / 2;
    return { x: x, y: y, above: above, r: Math.hypot(Math.max(x, w - x), Math.max(y + above, h - y - above)) + 40 };
  }

  function play(mine, button, reduce) {
    var dark = mine.next === "dark";
    var layer = dark ? "::view-transition-new(root)" : "::view-transition-old(root)";
    var duration = reduce ? FADE : DURATION;
    var c = circle(button);
    var shape = [];
    var glow = [];
    for (var i = 0; i <= SAMPLES; i++) {
      var t = dark ? i / SAMPLES : 1 - i / SAMPLES;       /* back = the same curve, played backwards */
      var p = reduce ? t : ease(t);                       /* share of the page that is dark */
      shape.push(reduce ? { opacity: p }
        : { opacity: 1, clipPath: "circle(" + px(p * c.r) + " at " + px(c.x) + " " + px(c.y + c.above) + ")" });
      glow.push({ "--tt-r": px(p * c.r), opacity: Math.max(0, Math.sin(Math.PI * p)) });
    }
    var options = { duration: duration, easing: "linear", fill: "both" };
    mine.anims.push(root.animate(shape, Object.assign({ pseudoElement: layer }, options)));
    if (mine.overlay) {
      var ring = mine.overlay.firstChild;
      ring.style.setProperty("--tt-x", px(c.x));
      ring.style.setProperty("--tt-y", px(c.y));
      mine.anims.push(ring.animate(glow, options));
    }
    if (typeof window.__ttSeek === "number") {            /* tests freeze a moment */
      mine.anims.forEach(function (a) { a.pause(); a.currentTime = window.__ttSeek * duration; });
    }
  }

  /* Takes one run's animations and glow off the page. */
  function clear(mine) {
    mine.anims.forEach(function (a) { a.cancel(); });     /* "fill" would carry into the next transition */
    mine.anims.length = 0;
    if (mine.overlay) mine.overlay.remove();
  }

  /* Colour transitions and CSS animations come back. */
  function unlock() {
    if (!root.classList.contains("tt-switching")) return;
    void root.offsetWidth;                                /* settle the new colours first */
    root.classList.remove("tt-switching", "tt-to-dark", "tt-to-light");
  }

  function crossFade(next, ms) {
    root.style.setProperty("--tt-fade", ms + "ms");
    root.classList.add("tt-fallback");
    void root.offsetWidth;
    apply(next);
    window.clearTimeout(fadeTimer);
    fadeTimer = window.setTimeout(function () { root.classList.remove("tt-fallback"); }, ms + 60);
  }

  function toggle(button) {
    button = button || document.getElementById("theme-toggle");
    var previous = run ? run.next : currentTheme();
    var next = previous === "dark" ? "light" : "dark";

    if (run) {                    /* pressed mid-way: jump to that theme, then start back from it */
      var old = run;
      run = null;
      old.vt.skipTransition();
      clear(old);
      apply(previous);
    }

    var instant = !button || root.hasAttribute("data-intro") || document.hidden;
    var reduce = reducedMotion();
    if (instant || typeof document.startViewTransition !== "function") {
      unlock();
      if (instant) apply(next);
      else crossFade(next, reduce ? FADE : CROSSFADE);
      return;
    }

    var overlay = null;
    if (!reduce) {
      overlay = document.createElement("div");
      overlay.id = "tt-fx";
      overlay.setAttribute("aria-hidden", "true");
      overlay.innerHTML = '<div class="tt-ring"></div>';
      document.body.appendChild(overlay);
    }
    root.classList.add("tt-switching");
    root.classList.toggle("tt-to-dark", next === "dark");
    root.classList.toggle("tt-to-light", next !== "dark");

    var mine = run = { next: next, anims: [], overlay: overlay, vt: null };
    mine.vt = document.startViewTransition(function () { if (mine === run) apply(next); });
    mine.vt.ready.then(function () {
      if (mine === run) play(mine, button, reduce);
    }).catch(function (error) {
      /* skipped (another transition started, window resized): nothing to draw */
      if (error && !/^(AbortError|InvalidStateError)$/.test(error.name) && window.console) console.warn(error);
    });
    function done() {
      if (mine !== run) return;
      run = null;
      clear(mine);
      unlock();
    }
    mine.vt.finished.then(done, done);
  }

  /* While a transition runs the page cannot be hit-tested: a click lands
     on <html>. If a control is under the pointer, end the transition and
     click that control. */
  document.addEventListener("click", function (e) {
    if (!run || (e.target !== root && e.target !== document.body)) return;
    var near = Array.prototype.some.call(document.querySelectorAll(CONTROLS), function (el) {
      var r = el.getBoundingClientRect();
      return r.width > 0 && e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
    });
    if (!near) return;
    run.vt.skipTransition();
    var hit = document.elementFromPoint(e.clientX, e.clientY);
    hit = hit && hit.closest ? hit.closest(CONTROLS) : null;
    if (!hit) return;
    if (hit.focus) hit.focus({ preventScroll: true });
    hit.click();
  });

  window.ThemeTransition = { toggle: toggle };
})();
