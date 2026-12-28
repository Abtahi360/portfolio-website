/* ── Late media: the page first, pictures and files after it ──
   Only the hero portrait and the nav logo load with the page. Every
   other image a renderer builds gets a blank 16:10 placeholder and keeps
   its address in data-late-src. The images are released 1.5 s after
   "load" (not before the opening intro has ended), or at once when the
   visitor scrolls, presses a key or a control, or arrived on a #section
   link. The linked PDFs are then fetched quietly, so a click opens them
   at once. Loaded before the renderers; they also work without it.
   ──────────────────────────────────────────────────────────── */
(function () {
  "use strict";

  var AFTER_LOAD = 1500;       /* ms after "load" */
  var INTRO_CAP = 8000;        /* ms after "load": the longest wait for the intro */
  var LAST_RESORT = 20000;     /* ms after start: even if "load" never comes */
  var PDF_WAIT = 2000;
  var PLACEHOLDER = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 10'/%3E";
  var IMAGE_HOST = "https://lh3.googleusercontent.com";
  var CONTROLS = "a, button, input, select, textarea, label, summary, [role='button'], [tabindex]";
  var EVENTS = ["wheel", "touchmove", "keydown", "pointerdown", "scroll", "hashchange"];

  var root = document.documentElement;
  var released = false;
  var waiting = [];

  function esc(value) {
    return String(value)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  /* The src attributes of an <img>, for a renderer's HTML string. */
  function attr(url) {
    return released ? 'src="' + esc(url) + '"' : 'src="' + PLACEHOLDER + '" data-late-src="' + esc(url) + '"';
  }

  function run(fn) {
    try { fn(); } catch (e) { if (window.console) console.warn(e); }
  }

  /* Runs fn once the images are released (at once if they already are). */
  function after(fn) {
    if (released) run(fn);
    else waiting.push(fn);
  }

  function release() {
    if (released) return;
    released = true;
    EVENTS.forEach(function (type) { window.removeEventListener(type, onVisitor, true); });
    Array.prototype.forEach.call(document.querySelectorAll("img[data-late-src]"), function (img) {
      var url = img.getAttribute("data-late-src");
      img.removeAttribute("data-late-src");
      img.setAttribute("src", url);
    });
    run(function () {
      var link = document.createElement("link");           /* the Drive images are next */
      link.rel = "preconnect";
      link.href = IMAGE_HOST;
      document.head.appendChild(link);
    });
    waiting.splice(0).forEach(run);
  }

  function sectionAsked() {
    var hash = window.location.hash;
    return !!hash && hash !== "#" && hash !== "#home";
  }

  /* Scrolled away from the start. A "#home" address itself scrolls the
     page down to the hero, which is still the start. */
  function movedOn() {
    if (!(window.pageYOffset > 0)) return false;
    var home = window.location.hash === "#home" && document.getElementById("home");
    return !home || home.getBoundingClientRect().top < -2;
  }

  /* The visitor is already looking further: nothing waits. */
  function onVisitor(e) {
    if (e.type === "scroll") {
      /* page scrolls only (also offline.js or the browser restoring a position) */
      if ((e.target === document || e.target === window) && movedOn()) release();
    } else if (e.type === "hashchange") {
      if (sectionAsked()) release();
    } else if (e.type === "pointerdown") {
      if (e.target && e.target.closest && e.target.closest(CONTROLS)) release();
    } else {
      release();
    }
  }

  function whenLoaded(fn) {
    if (document.readyState === "complete") fn();
    else window.addEventListener("load", fn);
  }

  /* ── PDFs: into the browser's cache, one after the other ───── */
  function slowConnection() {
    var c = window.navigator.connection;
    return !!c && (c.saveData === true || /^(slow-2g|2g|3g)$/.test(c.effectiveType || ""));
  }

  function pdfLinks() {
    var urls = [];
    Array.prototype.forEach.call(document.querySelectorAll('a[href$=".pdf"]'), function (a) {
      var url = new URL(a.getAttribute("href"), window.location.href);
      if (url.origin === window.location.origin && urls.indexOf(url.href) < 0) urls.push(url.href);
    });
    return urls;
  }

  function fetchPdfs() {
    if (window.navigator.onLine === false || slowConnection() || !window.fetch) return;
    pdfLinks().reduce(function (chain, url) {
      return chain.then(function () {
        return window.fetch(url, { priority: "low" })
          .then(function (response) { return response.arrayBuffer(); })
          .catch(function () { /* a click will fetch it */ });
      });
    }, Promise.resolve());
  }

  function idle(fn) {
    if (window.requestIdleCallback) window.requestIdleCallback(fn, { timeout: 4000 });
    else window.setTimeout(fn, 500);
  }

  window.LateMedia = { attr: attr, after: after, release: release, placeholder: PLACEHOLDER };

  after(function () {
    whenLoaded(function () {
      window.setTimeout(function () { idle(fetchPdfs); }, PDF_WAIT);
    });
  });

  /* ── When ──────────────────────────────────────────────────── */
  window.setTimeout(release, LAST_RESORT);
  EVENTS.forEach(function (type) {
    window.addEventListener(type, onVisitor, { capture: true, passive: true });
  });
  if (sectionAsked() || movedOn()) release();

  whenLoaded(function () {
    var loadedAt = Date.now();
    if (movedOn()) release();
    window.setTimeout(function check() {
      if (released) return;
      if (!root.hasAttribute("data-intro") || Date.now() - loadedAt >= INTRO_CAP) release();
      else window.setTimeout(check, 200);
    }, AFTER_LOAD);
  });
})();
