/* ── Featured projects: a big screen and an index ─────────────
   One large 16:9 picture and the list of titles beside it; the chosen
   title opens to its description, tags and links. It moves on by itself
   while it is on screen and nobody is busy with it, and stops for good
   as soon as the visitor picks a project. Data: realWorldProjects, any
   number of entries.
   ──────────────────────────────────────────────────────────── */
(function () {
  "use strict";

  var HOLD = 4500;                                /* ms on one project */
  var EASE = "cubic-bezier(0.16, 1, 0.3, 1)";

  function icon(d, size) {
    return '<svg width="' + (size || 15) + '" height="' + (size || 15) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + d + "</svg>";
  }
  var ICON = {
    code: icon('<path d="M8.5 7 3.5 12l5 5M15.5 7l5 5-5 5"/>'),
    live: icon('<path d="M14 4h6v6M20 4l-9 9M18 14v4.5a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 4 18.5v-11A1.5 1.5 0 0 1 5.5 6H10"/>'),
    details: icon('<path d="M5 12h14M13 6l6 6-6 6"/>'),
    star: icon('<path d="M12 3l2.8 5.700 6.200.9-4.500 4.400 1.100 6.200L12 17.300l-5.600 2.900 1.100-6.200L3 9.600l6.200-.9z"/>', 14),
    fork: icon('<circle cx="12" cy="18" r="2.500"/><circle cx="6" cy="6" r="2.500"/><circle cx="18" cy="6" r="2.500"/><path d="M6 8.500V10a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V8.500M12 12v3.500"/>', 14),
    pause: icon('<path d="M9 6v12M15 6v12"/>', 16),
    play: icon('<path d="M8 5.500v13L19 12z"/>', 16),
    picture: icon('<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="1.800"/><path d="M21 16l-5-5-8 8"/>', 40)
  };

  /* It moves on by itself only while nothing says otherwise. */
  function mayPlay(s) {
    return s.count > 1 && s.visible && !s.hidden && !s.hover && !s.focus && !s.paused && !s.chosen && !s.reduced;
  }

  function shot(project, i) {
    var src = project.coverImage && typeof driveAssets !== "undefined"
      ? driveAssets.image(project.coverImage, 1200)
      : project.coverImage;
    var inside = project.coverImage
      ? "<img " + imageSrc(src) +
        (src !== project.coverImage ? ' referrerpolicy="no-referrer" data-local-src="' + escHtml(project.coverImage) + '"' : "") +
        ' alt="' + escHtml(project.title) + ' preview" loading="lazy">'
      : '<div class="fp-blank">' + ICON.picture + "</div>";
    return '<figure class="fp-shot' + (i ? "" : " is-on") + '">' + inside + "</figure>";
  }

  function link(url, label, svg, solid) {
    return '<a class="fp-btn' + (solid ? " fp-btn--solid" : "") + '" href="' + escHtml(url) + '" target="_blank" rel="noopener">' + svg + label + "</a>";
  }

  function item(project, i) {
    var buttons = "";
    if (project.repoUrl) buttons += link(project.repoUrl, "Code", ICON.code, !buttons);
    if (project.liveUrl) buttons += link(project.liveUrl, "Live Demo", ICON.live, !buttons);
    buttons += '<button type="button" class="fp-btn fp-details' + (buttons ? "" : " fp-btn--solid") + '">' + ICON.details + "Details</button>";

    var stats = "";
    if (project.stars > 0) stats += '<span class="fp-stat">' + ICON.star + escHtml(project.stars) + '<span class="fp-sr"> stars</span></span>';
    if (project.forks > 0) stats += '<span class="fp-stat">' + ICON.fork + escHtml(project.forks) + '<span class="fp-sr"> forks</span></span>';

    var tags = (project.tags || []).map(function (t) { return "<li>" + escHtml(t) + "</li>"; }).join("");

    return '<li class="fp-item' + (i ? "" : " is-on") + '">' +
      '<button type="button" class="fp-title" id="fp-title-' + i + '" aria-expanded="' + (i ? "false" : "true") + '" aria-controls="fp-more-' + i + '">' + escHtml(project.title) + "</button>" +
      '<div class="fp-more" id="fp-more-' + i + '" role="region" aria-labelledby="fp-title-' + i + '">' +
      '<p class="fp-desc">' + escHtml(project.description) + "</p>" +
      (tags ? '<ul class="fp-tags" aria-label="Technologies">' + tags + "</ul>" : "") +
      '<div class="fp-btns">' + buttons + (stats ? '<span class="fp-stats">' + stats + "</span>" : "") + "</div></div>" +
      '<i class="fp-progress" aria-hidden="true"><b></b></i></li>';
  }

  function renderRealWorldProjects() {
    var root = document.getElementById("rw-projects-grid");
    if (!root) return;
    if (typeof realWorldProjects === "undefined" || !realWorldProjects.length) {
      root.closest(".rw-solutions-section") &&
        (root.closest(".rw-solutions-section").style.display = "none");
      return;
    }
    var projects = realWorldProjects, count = projects.length;

    root.innerHTML =
      '<div class="fp-stage"><div class="fp-screen">' + projects.map(shot).join("") + "</div>" +
      '<button type="button" class="fp-pause" hidden></button></div>' +
      '<ol class="fp-index">' + projects.map(item).join("") + "</ol>";

    var stage = root.querySelector(".fp-stage"), screen = root.querySelector(".fp-screen");
    var list = root.querySelector(".fp-index"), pause = root.querySelector(".fp-pause");
    var shots = root.querySelectorAll(".fp-shot"), items = root.querySelectorAll(".fp-item");
    var calm = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
    var state = { count: count, visible: false, hidden: !!document.hidden, hover: false, focus: false, paused: false, chosen: false, reduced: !!(calm && calm.matches) };
    var now = 0, bar = null, moves = [];
    var canMove = typeof root.animate === "function";

    function animate(node, frames, options) {
      var a = node.animate(frames, options);
      moves.push(a);
      return a;
    }

    /* the thin line under the open item is the clock */
    function restart() {
      if (bar) { bar.cancel(); bar = null; }
      if (!canMove || state.chosen || state.reduced || count < 2) return;
      bar = items[now].querySelector(".fp-progress b").animate([{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], { duration: HOLD, easing: "linear", fill: "both" });
      bar.onfinish = function () { show((now + 1) % count); };
      if (!mayPlay(state)) bar.pause();
    }
    function sync() {
      root.classList.toggle("is-still", state.chosen || state.reduced || count < 2);
      pause.hidden = state.chosen || state.reduced || count < 2;
      var word = state.paused ? "Play" : "Pause";
      if (pause.getAttribute("data-word") !== word) {
        pause.setAttribute("data-word", word);
        pause.setAttribute("aria-label", word + " the featured projects");
        pause.innerHTML = state.paused ? ICON.play : ICON.pause;
      }
      if (!bar) return;
      if (state.chosen || state.reduced) { bar.cancel(); bar = null; }
      else if (!mayPlay(state)) bar.pause();
      else if (bar.playState === "paused") bar.play();
    }

    function mark(i) {
      for (var k = 0; k < count; k++) {
        items[k].classList.toggle("is-on", k === i);
        items[k].querySelector(".fp-title").setAttribute("aria-expanded", k === i ? "true" : "false");
      }
    }

    function show(i) {
      if (i === now) return;
      /* the picture wipes the way the list is travelled */
      var dir = i > now || (now === count - 1 && i === 0) ? 1 : -1;
      var old = shots[now], next = shots[i];
      moves.forEach(function (a) { a.cancel(); });
      moves = [];
      Array.prototype.forEach.call(shots, function (s) { s.classList.remove("is-on", "is-out"); });
      old.classList.add("is-out");
      next.classList.add("is-on");
      mark(i);
      now = i;
      if (canMove && !state.reduced) {
        animate(next, [{ clipPath: dir > 0 ? "inset(100% 0 0 0)" : "inset(0 0 100% 0)" }, { clipPath: "inset(0% 0 0% 0)" }], { duration: 900, easing: EASE });
        if (old.firstElementChild) animate(old.firstElementChild, [{ transform: "translateY(0%)" }, { transform: "translateY(" + -4 * dir + "%)" }], { duration: 900, easing: EASE });
        animate(items[i].querySelector(".fp-more"), [{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }], { duration: 700, easing: EASE });
      }
      restart();
      sync();
    }

    /* The list keeps the height of its tallest state, so nothing below
       it moves when another project opens. */
    function reserve() {
      var max = 0, k;
      list.style.minHeight = "";
      for (k = 0; k < count; k++) { mark(k); max = Math.max(max, list.offsetHeight); }
      mark(now);
      if (max) list.style.minHeight = max + "px";
    }

    function openShown() { window.openRWDetail(projects[now].id); }
    screen.addEventListener("click", openShown);

    Array.prototype.forEach.call(items, function (li, i) {
      li.querySelector(".fp-title").addEventListener("click", function () {
        state.chosen = true;
        show(i);
        sync();
      });
      li.querySelector(".fp-details").addEventListener("click", function () { window.openRWDetail(projects[i].id); });
    });

    pause.addEventListener("click", function () { state.paused = !state.paused; sync(); });

    /* The pause button is left out of "hover" and "focus", or pressing
       play would seem to do nothing. */
    [screen, list].forEach(function (area) {
      area.addEventListener("pointerenter", function (e) { if (e.pointerType !== "touch") { state.hover = true; sync(); } });
      area.addEventListener("pointerleave", function () { state.hover = false; sync(); });
      area.addEventListener("focusin", function () { state.focus = true; sync(); });
      area.addEventListener("focusout", function (e) { state.focus = !!e.relatedTarget && (screen.contains(e.relatedTarget) || list.contains(e.relatedTarget)); sync(); });
    });
    document.addEventListener("visibilitychange", function () { state.hidden = document.hidden; sync(); });
    if (calm && calm.addEventListener) calm.addEventListener("change", function () { state.reduced = calm.matches; restart(); sync(); });

    /* on screen for the first time: the first picture wipes in */
    var wipe = canMove && !state.reduced && typeof IntersectionObserver === "function";
    if (wipe) root.classList.add("fp-wait");
    if (typeof IntersectionObserver === "function") {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (wipe && e.isIntersecting && e.intersectionRatio >= 0.15) {
            wipe = false;
            root.classList.remove("fp-wait");
            animate(shots[now], [{ clipPath: "inset(100% 0 0 0)" }, { clipPath: "inset(0% 0 0 0)" }], { duration: 1000, easing: EASE });
          }
          var seen = e.isIntersecting && e.intersectionRatio >= 0.4;
          if (seen !== state.visible) { state.visible = seen; sync(); }
        });
      }, { threshold: [0, 0.15, 0.4] }).observe(root);
    }

    var queued = 0;
    window.addEventListener("resize", function () { clearTimeout(queued); queued = setTimeout(reserve, 150); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(reserve);
    reserve();
    restart();
    sync();
  }

  /**
   * Navigate to the project detail page.
   * Exposed globally: the Details buttons and the big picture use it.
   */
  window.openRWDetail = function (id) {
    try {
      sessionStorage.setItem("rw_projects_cache", JSON.stringify(realWorldProjects));
    } catch (e) { }
    window.location.href = "view/pages/project-detail.html?id=" + encodeURIComponent(id);
  };

  /* Held back until after the page has loaded (controller/late-media.js). */
  function imageSrc(url) {
    return window.LateMedia ? window.LateMedia.attr(url) : 'src="' + escHtml(url) + '"';
  }

  function escHtml(str) {
    if (str === null || str === undefined) return "";
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  window.FeaturedProjects = { mayPlay: mayPlay, HOLD: HOLD };

  // Run after DOM is ready
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", renderRealWorldProjects);
  } else {
    renderRealWorldProjects();
  }
})();
