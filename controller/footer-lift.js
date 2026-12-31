/* ── Footer: the page lifts to show it ────────────────────────
   The effect is CSS (view/css/footer.css): a sticky footer under <main>.
   This only decides whether the footer fits, and keeps two marks on it,
   because a covered footer is still "on screen" to the browser:
     is-covered     nothing of it shows yet
     is-uncovered   all of it shows (the reading ghost may sit on it)
   ──────────────────────────────────────────────────────────── */
(function () {
  "use strict";

  /* A footer taller than the room under the nav bar could never be seen
     whole while it stays put. */
  function fits(footer, viewport, nav) {
    return footer > 0 && footer <= viewport - nav;
  }
  window.FooterLift = { fits: fits };

  var page = document.querySelector(".page"), main = document.querySelector("main");
  var footer = document.querySelector(".footer"), end = document.querySelector(".main-end");
  if (!page || !main || !footer) return;

  var lifting = false, watched = [], used = "", queued = 0;

  function mark(name, on) { footer.classList.toggle(name, on); }
  function watch(margin, seen) {
    var io = new IntersectionObserver(function (entries) {
      seen(entries[entries.length - 1]);
    }, { rootMargin: margin });
    io.observe(end);
    watched.push(io);
  }

  function check() {
    var nav = document.querySelector(".nav-shell"), height = footer.offsetHeight;
    var next = typeof IntersectionObserver === "function" && !!end && fits(height, window.innerHeight, nav ? nav.offsetHeight : 0);
    var key = next ? String(height) : "still";
    if (key === used) return;
    used = key;
    lifting = next;
    page.classList.toggle("is-lifting", lifting);
    watched.splice(0).forEach(function (io) { io.disconnect(); });
    if (!lifting) { mark("is-covered", false); mark("is-uncovered", true); return; }
    /* the end of <main> below the screen: covered */
    watch("0px", function (e) { mark("is-covered", !e.isIntersecting && e.boundingClientRect.top > 0); });
    /* the end of <main> above where the footer starts: uncovered */
    watch("0px 0px -" + Math.max(0, height - 4) + "px 0px", function (e) { mark("is-uncovered", e.isIntersecting); });
  }
  function later() { cancelAnimationFrame(queued); queued = requestAnimationFrame(check); }

  /* Tab can reach a link that is still under the page: bring the page up. */
  footer.addEventListener("focusin", function (e) {
    if (!lifting || e.target.getBoundingClientRect().top >= main.getBoundingClientRect().bottom) return;
    window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" });
  });

  window.addEventListener("resize", later);
  if (typeof ResizeObserver === "function") new ResizeObserver(later).observe(footer);
  check();
})();
