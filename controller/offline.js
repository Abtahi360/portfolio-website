/* ── Offline support, page side ───────────────────────────────
   Registers the service worker (/sw.js), asks it to refresh its saved
   copy and to store the images of this page, and shows one small status
   line. Styles: view/css/offline.css.

     • offline  "Showing the saved copy", hides itself when back online
     • updated  "New updates are ready" with a Show button; the page
                never reloads by itself

   Registration needs https. To try it on a local server add ?sw=1 to
   the address; without it local files are never served stale.
   ──────────────────────────────────────────────────────────── */
(function () {
  "use strict";

  var REFRESH_KEY = "pf-refresh";       /* sessionStorage: last "refresh" sent */
  var SCROLL_KEY = "pf-scroll";         /* sessionStorage: position to return to after "Show" */
  var REFRESH_GAP = 60 * 1000;
  var BUSY = "dialog[open], html[data-intro], html.gal-lock, html.lv-lock, .gal-lb:not([hidden]), " +
    ".detail-lightbox.open, .project-modal-backdrop.open, .modal[style*=\"display: block\"]";

  function shouldRegister(loc) {
    if (/[?&]sw=1(&|$)/.test(loc.search || "")) return true;
    return loc.protocol === "https:" && !/^(localhost|127\.0\.0\.1|\[::1\])$/.test(loc.hostname);
  }

  function slowConnection(c) {
    return !!c && (c.saveData === true || /^(slow-2g|2g)$/.test(c.effectiveType || ""));
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { shouldRegister: shouldRegister, slowConnection: slowConnection };
    return;
  }

  if (!("serviceWorker" in navigator) || !navigator.serviceWorker) return;

  var sw = navigator.serviceWorker;
  var reduced = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };

  function noop() {}
  function read(key) { try { return sessionStorage.getItem(key); } catch (e) { return null; } }
  function write(key, value) { try { sessionStorage.setItem(key, value); } catch (e) { /* storage blocked */ } }
  function forget(key) { try { sessionStorage.removeItem(key); } catch (e) { /* storage blocked */ } }
  function idle(fn) {
    if (window.requestIdleCallback) window.requestIdleCallback(fn, { timeout: 4000 });
    else window.setTimeout(fn, 1500);
  }
  function afterLoad(fn) {
    if (document.readyState === "complete") fn();
    else window.addEventListener("load", fn);
  }

  /* ── Status line ───────────────────────────────────────────── */
  var pill = null, textEl = null, actionEl = null;
  var shown = "";
  var updateReady = false;
  var dismissed = { offline: false, update: false };
  var waitT = 0, hideT = 0;

  function buildPill() {
    var status = document.createElement("div");
    status.className = "pf-status";
    status.setAttribute("role", "status");
    status.innerHTML =
      '<div class="pf-pill" hidden><span class="pf-dot" aria-hidden="true"></span><span class="pf-text"></span>' +
      '<button type="button" class="pf-action" hidden>Show</button>' +
      '<button type="button" class="pf-close" aria-label="Dismiss" title="Dismiss">\u00D7</button></div>';
    document.body.appendChild(status);
    pill = status.firstChild;
    textEl = pill.querySelector(".pf-text");
    actionEl = pill.querySelector(".pf-action");
    actionEl.addEventListener("click", showUpdate);
    pill.querySelector(".pf-close").addEventListener("click", function () {
      dismissed[shown] = true;
      render();
    });
  }

  function hide(now) {
    shown = "";
    window.clearTimeout(hideT);
    if (pill.hidden) return;
    if (now || reduced.matches) { pill.hidden = true; return; }
    pill.classList.add("is-leaving");
    hideT = window.setTimeout(function () { pill.hidden = true; }, 200);
  }

  function render() {
    var kind = navigator.onLine === false && !dismissed.offline ? "offline"
      : updateReady && !dismissed.update ? "update" : "";
    window.clearTimeout(waitT);
    /* Not over the opening intro or an open viewer: try again shortly. */
    if (kind && document.querySelector(BUSY)) {
      hide(true);
      waitT = window.setTimeout(render, 800);
      return;
    }
    if (!kind) { hide(false); return; }
    waitT = window.setTimeout(render, 800);      /* keeps watching while the line is up */
    if (kind === shown) return;
    shown = kind;
    window.clearTimeout(hideT);
    pill.setAttribute("data-kind", kind);
    textEl.textContent = kind === "offline" ? "You're offline. Showing the saved copy." : "New updates are ready.";
    actionEl.hidden = kind !== "update";
    pill.classList.remove("is-leaving");
    pill.hidden = false;
  }

  /* ── "Show": reload, at the same place ─────────────────────── */
  function showUpdate() {
    write(SCROLL_KEY, JSON.stringify({
      page: location.pathname + location.search,
      y: window.pageYOffset,
      t: Date.now()
    }));
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
    location.reload();
  }

  function restoreScroll() {
    var saved = null;
    try { saved = JSON.parse(read(SCROLL_KEY)); } catch (e) { /* not ours */ }
    if (!saved) return;
    forget(SCROLL_KEY);
    if (saved.page !== location.pathname + location.search || Date.now() - saved.t > 30000) return;
    var touched = false;
    function stop() { touched = true; }
    ["wheel", "touchstart", "keydown", "pointerdown"].forEach(function (type) {
      window.addEventListener(type, stop, { once: true, passive: true });
    });
    function go() {
      if (touched) return;
      var root = document.documentElement;
      root.style.scrollBehavior = "auto";
      window.scrollTo(0, saved.y);
      root.style.scrollBehavior = "";
    }
    afterLoad(function () {
      go();
      window.setTimeout(go, 250);
      window.setTimeout(function () {
        go();
        if ("scrollRestoration" in history) history.scrollRestoration = "auto";
      }, 700);
    });
  }

  /* ── Talking to the worker ─────────────────────────────────── */
  var sent = {};

  function pageImages() {
    var urls = [];
    Array.prototype.forEach.call(document.images, function (img) {
      /* a late image not fetched yet may still report its blank placeholder */
      urls.push(/^data:/.test(img.currentSrc || "") ? img.src : img.currentSrc || img.src);
    });
    Array.prototype.forEach.call(document.querySelectorAll("a[data-letter-preview]"), function (a) {
      var src = a.getAttribute("data-letter-preview");
      if (src) urls.push(new URL(src, location.href).href);
    });
    return urls.filter(function (url) {
      if (!/^https?:/i.test(url) || sent[url]) return false;
      sent[url] = true;
      return true;
    });
  }

  function warm(worker) {
    var urls = pageImages();
    for (var i = 0; i < urls.length; i += 80) {
      worker.postMessage({ type: "warm", urls: urls.slice(i, i + 80) });
    }
  }

  /* Gallery thumbnails appear later (and again with "Load more"). */
  function watchGallery(worker) {
    var grid = document.getElementById("gallery-grid");
    if (!grid || !window.MutationObserver) return;
    var timer = 0;
    new window.MutationObserver(function () {
      window.clearTimeout(timer);
      timer = window.setTimeout(function () { warm(worker); }, 1500);
    }).observe(grid, { childList: true, subtree: true });
  }

  function talk(registration) {
    var worker = sw.controller || registration.active;
    if (!worker) return;
    if (Date.now() - (Number(read(REFRESH_KEY)) || 0) > REFRESH_GAP) {
      write(REFRESH_KEY, String(Date.now()));
      worker.postMessage("refresh");
    }
    if (slowConnection(navigator.connection)) return;
    window.setTimeout(function () {
      idle(function () {
        warm(worker);
        watchGallery(worker);
      });
    }, 3000);
  }

  function start() {
    var register = shouldRegister(location);
    if (register) sw.register("/sw.js", { scope: "/", updateViaCache: "none" }).catch(noop);
    if (register || sw.controller) sw.ready.then(talk).catch(noop);
  }

  /* ── Boot ──────────────────────────────────────────────────── */
  restoreScroll();
  buildPill();

  sw.addEventListener("message", function (event) {
    if (!event.data || event.data.type !== "updated") return;
    updateReady = true;
    dismissed.update = false;
    render();
  });
  if (sw.startMessages) sw.startMessages();

  window.addEventListener("offline", function () { dismissed.offline = false; render(); });
  window.addEventListener("online", function () { dismissed.offline = false; render(); });
  render();

  /* The snapshot is no part of opening the page: it waits for the late
     images (controller/late-media.js). */
  afterLoad(function () {
    if (window.LateMedia) window.LateMedia.after(function () { idle(start); });
    else idle(start);
  });
})();
