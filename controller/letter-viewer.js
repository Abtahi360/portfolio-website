/* ── Letter viewer ────────────────────────────────────────────
   Shows an appointment letter in a native modal <dialog>. The card
   button (controller/experience.js) is an ordinary link to the PDF;
   this script takes over a plain click and shows a preview of the
   page instead. Styles: view/css/letter-viewer.css.

     • Dialog    built on first use, opened with showModal() (top layer)
     • Zoom      fit <-> full size, around the clicked point
     • Closing   Esc, Close or a click on the backdrop; focus returns
                 to the button and the page does not move

   No showModal, or a modified click: the link opens the PDF.
   ──────────────────────────────────────────────────────────── */
(function () {
  "use strict";

  if (typeof window === "undefined" || typeof document === "undefined") return;

  var TRIGGER = "a[data-letter-pdf]";
  var CLOSE_MS = 180;

  var dlg = null;
  var ui = null;
  var opener = null;
  var closeT = 0;
  var zoomed = false;
  var lock = null;          /* html padding to put back while the page is locked */
  var prefetched = {};
  var mqReduce = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };

  function icon(paths, extra) {
    return (
      '<svg' + (extra ? ' class="' + extra + '"' : "") + ' width="20" height="20" viewBox="0 0 24 24" fill="none" ' +
      'stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' +
      paths + "</svg>"
    );
  }

  var LENS = '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4M8 11h6"/>';

  var MARKUP =
    '<div class="lv-panel">' +
    '<header class="lv-head">' +
    '<span class="lv-logo" aria-hidden="true"><img alt="" width="40" height="40"></span>' +
    '<div class="lv-titles"><h2 class="lv-title" id="lv-title"></h2><p class="lv-sub"></p></div>' +
    '<div class="lv-tools">' +
    '<button type="button" class="lv-btn lv-zoom" aria-pressed="false" aria-label="Zoom" title="Zoom">' +
    icon(LENS + '<path d="M11 8v6"/>', "lv-icon-in") + icon(LENS, "lv-icon-out") + "</button>" +
    '<a class="lv-btn lv-open" target="_blank" rel="noopener" aria-label="Open PDF in a new tab" title="Open PDF">' +
    icon('<path d="M14 4h6v6M20 4l-9 9"/><path d="M18 14v4a2 2 0 01-2 2H6a2 2 0 01-2-2V8a2 2 0 012-2h4"/>') + "</a>" +
    '<a class="lv-btn lv-dl" aria-label="Download PDF" title="Download PDF">' +
    icon('<path d="M12 4v11M7.5 10.5L12 15l4.5-4.5"/><path d="M5 20h14"/>') + "</a>" +
    '<button type="button" class="lv-btn lv-close" aria-label="Close" title="Close">' +
    icon('<path d="M6 6l12 12M18 6L6 18"/>') + "</button>" +
    "</div></header>" +
    '<div class="lv-desk" tabindex="0" role="region" aria-label="Letter preview">' +
    '<div class="lv-sheet"><img class="lv-img" alt="" decoding="async" draggable="false"></div>' +
    '<p class="lv-error" hidden>The preview could not be loaded.<br>' +
    '<a target="_blank" rel="noopener">Open the PDF</a></p>' +
    "</div></div>";

  function supported() {
    var proto = window.HTMLDialogElement && window.HTMLDialogElement.prototype;
    return !!proto && typeof proto.showModal === "function";
  }

  function build() {
    if (dlg && document.body.contains(dlg)) return true;
    if (!supported()) return false;
    dlg = document.createElement("dialog");
    dlg.className = "lv";
    dlg.setAttribute("aria-labelledby", "lv-title");
    dlg.innerHTML = MARKUP;
    document.body.appendChild(dlg);

    function q(sel) { return dlg.querySelector(sel); }
    ui = {
      logo: q(".lv-logo"),
      logoImg: q(".lv-logo img"),
      title: q(".lv-title"),
      sub: q(".lv-sub"),
      zoom: q(".lv-zoom"),
      open: q(".lv-open"),
      download: q(".lv-dl"),
      close: q(".lv-close"),
      desk: q(".lv-desk"),
      sheet: q(".lv-sheet"),
      img: q(".lv-img"),
      error: q(".lv-error"),
      errorLink: q(".lv-error a")
    };

    ui.close.addEventListener("click", close);
    ui.zoom.addEventListener("click", function () { setZoom(!zoomed); });
    ui.sheet.addEventListener("click", function (e) {
      setZoom(!zoomed, e.clientX || e.clientY ? { x: e.clientX, y: e.clientY } : null);
    });
    ui.img.addEventListener("load", loaded);
    ui.img.addEventListener("error", failed);

    /* Backdrop: the press and the release both have to be outside the panel. */
    var downOutside = false;
    dlg.addEventListener("pointerdown", function (e) { downOutside = e.target === dlg; });
    dlg.addEventListener("click", function (e) {
      if (e.target === dlg && downOutside) close();
      downOutside = false;
    });
    dlg.addEventListener("keydown", function (e) {
      if (e.key !== "Escape") return;
      e.preventDefault();
      e.stopPropagation();
      close();
    });
    dlg.addEventListener("cancel", function (e) { e.preventDefault(); close(); });
    /* The browser may close the dialog by itself; "close" arrives late, so
       ignore it if the viewer has been opened again in the meantime. */
    dlg.addEventListener("close", function () { if (!dlg.open) cleanup(); });
    return true;
  }

  /* ── Content ───────────────────────────────────────────────── */
  function loaded() {
    ui.sheet.classList.remove("is-loading");
    ui.sheet.classList.add("is-loaded");
  }

  function failed() {
    ui.sheet.classList.remove("is-loading");
    ui.sheet.hidden = true;
    ui.error.hidden = false;
    ui.zoom.disabled = true;
  }

  function fill(link) {
    function data(name) { return link.getAttribute("data-letter-" + name) || ""; }
    var pdf = data("pdf");
    var preview = data("preview");
    var logo = data("logo");
    var width = parseInt(data("width"), 10) || 0;
    var height = parseInt(data("height"), 10) || 0;

    ui.title.textContent = data("title") || "Appointment letter";
    ui.sub.textContent = [data("company"), data("role"), data("date")].filter(Boolean).join(" \u00B7 ");
    ui.logo.hidden = !logo;
    if (logo) ui.logoImg.setAttribute("src", logo);
    else ui.logoImg.removeAttribute("src");

    ui.open.setAttribute("href", pdf);
    ui.errorLink.setAttribute("href", pdf);
    ui.download.setAttribute("href", pdf);
    ui.download.setAttribute("download", pdf.split("/").pop() || "letter.pdf");

    ui.img.alt = data("alt");
    if (width && height) {
      ui.img.setAttribute("width", width);
      ui.img.setAttribute("height", height);
      ui.sheet.style.aspectRatio = width + " / " + height;
    } else {
      ui.img.removeAttribute("width");
      ui.img.removeAttribute("height");
      ui.sheet.style.aspectRatio = "";
    }

    ui.sheet.hidden = false;
    ui.error.hidden = true;
    ui.zoom.disabled = false;
    if (!preview) { failed(); return; }
    var same = ui.img.getAttribute("src") === preview;
    if (same && ui.img.complete && ui.img.naturalWidth) { loaded(); return; }
    ui.sheet.classList.remove("is-loaded");
    ui.sheet.classList.add("is-loading");
    ui.img.setAttribute("src", preview);
  }

  /* ── Zoom ──────────────────────────────────────────────────── */
  /* point: client coordinates to keep in place; null = the centre of the
     view; false = no anchoring (on open). */
  function setZoom(on, point) {
    if (on === zoomed || (on && ui.sheet.hidden)) return;
    var anchor = null;
    if (point !== false) {
      var box = ui.desk.getBoundingClientRect();
      var x = point ? point.x : box.left + ui.desk.clientWidth / 2;
      var y = point ? point.y : box.top + ui.desk.clientHeight / 2;
      var before = ui.sheet.getBoundingClientRect();
      if (before.width && before.height) {
        anchor = {
          x: x,
          y: y,
          fx: Math.min(Math.max((x - before.left) / before.width, 0), 1),
          fy: Math.min(Math.max((y - before.top) / before.height, 0), 1)
        };
      }
    }
    zoomed = on;
    dlg.classList.toggle("is-zoomed", on);
    ui.zoom.setAttribute("aria-pressed", String(on));
    if (anchor) {
      var after = ui.sheet.getBoundingClientRect();
      ui.desk.scrollLeft += after.left + anchor.fx * after.width - anchor.x;
      ui.desk.scrollTop += after.top + anchor.fy * after.height - anchor.y;
    }
  }

  /* ── Page scroll lock ──────────────────────────────────────── */
  function lockPage() {
    if (lock !== null) return;
    var root = document.documentElement;
    var scrollbar = root.clientWidth ? window.innerWidth - root.clientWidth : 0;
    lock = root.style.paddingRight;
    root.classList.add("lv-lock");
    if (scrollbar > 0) root.style.paddingRight = scrollbar + "px";
  }

  function unlockPage() {
    if (lock === null) return;
    var root = document.documentElement;
    root.classList.remove("lv-lock");
    root.style.paddingRight = lock;
    lock = null;
  }

  /* ── Open / close ──────────────────────────────────────────── */
  function open(link) {
    if (!link || !link.getAttribute("data-letter-pdf") || !build()) return false;
    window.clearTimeout(closeT);
    closeT = 0;
    dlg.classList.remove("is-closing");
    opener = link;
    fill(link);
    setZoom(false, false);
    if (!dlg.open) {
      try { dlg.showModal(); } catch (e) { return false; }
    }
    lockPage();
    ui.desk.scrollTop = 0;
    ui.desk.scrollLeft = 0;
    ui.close.focus({ preventScroll: true });
    return true;
  }

  function close() {
    if (!dlg || !dlg.open || closeT) return;
    if (mqReduce.matches) { finish(); return; }
    dlg.classList.add("is-closing");
    closeT = window.setTimeout(finish, CLOSE_MS);
  }

  function finish() {
    window.clearTimeout(closeT);
    closeT = 0;
    dlg.classList.remove("is-closing");
    if (dlg.open) dlg.close();
    cleanup();
  }

  function cleanup() {
    window.clearTimeout(closeT);
    closeT = 0;
    unlockPage();
    if (opener && document.contains(opener)) opener.focus({ preventScroll: true });
    opener = null;
  }

  /* ── Triggers ──────────────────────────────────────────────── */
  function triggerOf(e) {
    return e.target && e.target.closest ? e.target.closest(TRIGGER) : null;
  }

  document.addEventListener("click", function (e) {
    var link = triggerOf(e);
    if (!link) return;
    if (e.defaultPrevented || e.button > 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (open(link)) e.preventDefault();
  });

  /* Fetch the preview as soon as the button is approached. */
  function prefetch(e) {
    var link = triggerOf(e);
    var src = link && link.getAttribute("data-letter-preview");
    if (!src || prefetched[src]) return;
    prefetched[src] = true;
    new window.Image().src = src;
  }

  document.addEventListener("pointerover", prefetch);
  document.addEventListener("focusin", prefetch);
  document.addEventListener("touchstart", prefetch, { passive: true });

  window.LetterViewer = { open: open, close: close };
})();
