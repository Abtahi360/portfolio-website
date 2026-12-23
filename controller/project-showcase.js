/* ── Other Projects: 3D "Showcase" carousel ──────────────────────
   Turns #projects-grid into a 3D coverflow stage. One card faces the
   visitor; its neighbours turn away and recede into the background
   fog. The cards themselves are the same .xp-card elements that the
   grid view uses, so the filter, the detail modal, card-tilt.js and the
   discovery demo all keep working on the real nodes.

     view switch  Showcase | Grid   (stored in localStorage)
     navigation   arrows · dots · ← → keys · drag / swipe ·
                  horizontal wheel or Shift+wheel · click a side card
     autoplay     slow, only while the stage is on screen and idle
     filter       cards fold into the centre, the set swaps, they fan out
     backdrop     giant outlined word that follows the active category

   Position is fed to CSS through custom properties only
   (--xps-x/z/ry/o/fog/blur), never inline transform, so card-tilt.js
   still recognises a settled card.
   Reduced motion: the showcase is off and the normal grid is shown.
   Styles: view/css/project-showcase.css
   ──────────────────────────────────────────────────────────── */
(function () {
  "use strict";

  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;

  var grid = document.getElementById("projects-grid");
  if (!grid || !grid.parentNode) return;

  var STORE_KEY = "portfolio:projects-view";
  var AUTO_MS = 5200;          /* autoplay step                        */
  var IDLE_AFTER_USER = 9000;  /* autoplay waits this long after input */
  var FOLD_MS = 300;           /* filter swap: converge before swap    */

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  var WORDS = { all: "PROJECTS", ml: "AI \u00B7 ML", software: "SOFTWARE", systems: "SYSTEMS" };

  /* Geometry per distance from the active card (index = |offset|).
     x is in card widths, z in px, ry in degrees.                    */
  var WIDE = {
    x: [0, 0.74, 1.3, 1.74, 2.1],
    z: [0, -170, -340, -500, -640],
    ry: [0, 38, 50, 58, 62],
    o: [1, 0.9, 0.66, 0.34, 0],
    fog: [0, 0.2, 0.4, 0.6, 0.85],
    blur: [0, 0, 1.1, 2.2, 3],
    reach: 3
  };
  var NARROW = {
    x: [0, 0.82, 1.42, 1.9, 2.2],
    z: [0, -140, -280, -420, -520],
    ry: [0, 30, 42, 50, 55],
    o: [1, 0.88, 0.45, 0, 0],
    fog: [0, 0.26, 0.55, 0.85, 0.9],
    blur: [0, 0, 1, 2, 2],
    reach: 2
  };

  var state = {
    on: false,
    active: 0,
    float: null,      /* fractional position while dragging */
    entered: false,   /* entrance fan-out has played         */
    filter: "all",
    cardW: 360,
    narrow: false,
    swapping: false
  };
  var els = {};
  var lastOffsets = typeof WeakMap === "function" ? new WeakMap() : null;

  /* ── Helpers ─────────────────────────────────────────────── */
  function cards() {
    return Array.prototype.filter.call(grid.children, function (c) {
      return c.classList && c.classList.contains("card") && c.hasAttribute("data-project-key");
    });
  }

  function visible() {
    return cards().filter(function (c) { return !c.hidden; });
  }

  function profile() {
    return state.narrow ? NARROW : WIDE;
  }

  /* Wrap around only when the set is large enough that a card crossing
     from one end to the other is always invisible while it crosses. */
  function circular(n) {
    return n >= profile().reach * 2 + 2;
  }

  function relOffset(i, act, n) {
    var o = i - act;
    if (circular(n)) {
      o = ((o % n) + n) % n;
      if (o > n / 2) o -= n;
    }
    return o;
  }

  /* Where a fresh set starts: the first card when the set wraps around,
     the middle card otherwise, so a short set is balanced on both sides. */
  function startIndex() {
    var n = visible().length;
    return circular(n) ? 0 : Math.max(0, Math.floor((n - 1) / 2));
  }

  function pick(arr, a) {
    var i = Math.floor(a);
    if (i >= arr.length - 1) return arr[arr.length - 1];
    var t = a - i;
    return arr[i] + (arr[i + 1] - arr[i]) * t;
  }

  function pad2(n) {
    return (n < 10 ? "0" : "") + n;
  }

  function now() {
    return Date.now();
  }

  function titleOf(card) {
    var t = card.querySelector(".card-title");
    return t ? t.textContent.trim() : "";
  }

  /* ── DOM ─────────────────────────────────────────────────── */
  var ARROW_L = '<svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12.5 4.5 7 10l5.5 5.5"/></svg>';
  var ARROW_R = '<svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7.5 4.5 13 10l-5.5 5.5"/></svg>';
  var ICON_SHOW = '<svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><rect x="6.5" y="4" width="7" height="12" rx="1.5"/><path d="M4.2 6.2 2 7v6l2.2.8M15.8 6.2 18 7v6l-2.2.8"/></svg>';
  var ICON_GRID = '<svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="6" height="6" rx="1.2"/><rect x="11" y="3" width="6" height="6" rx="1.2"/><rect x="3" y="11" width="6" height="6" rx="1.2"/><rect x="11" y="11" width="6" height="6" rx="1.2"/></svg>';

  function build() {
    var stage = document.createElement("div");
    stage.className = "xps";
    stage.id = "project-showcase";

    var word = document.createElement("div");
    word.className = "xps-word";
    word.setAttribute("aria-hidden", "true");
    var wordText = document.createElement("span");
    wordText.className = "xps-word-text";
    wordText.textContent = WORDS.all;
    word.appendChild(wordText);

    var floor = document.createElement("div");
    floor.className = "xps-floor";
    floor.setAttribute("aria-hidden", "true");

    grid.parentNode.insertBefore(stage, grid);
    stage.appendChild(word);
    stage.appendChild(floor);
    stage.appendChild(grid);

    var controls = document.createElement("div");
    controls.className = "xps-controls";
    controls.innerHTML =
      '<button type="button" class="xps-arrow xps-prev" aria-label="Previous project">' + ARROW_L + "</button>" +
      '<div class="xps-dots" role="group" aria-label="Choose a project"></div>' +
      '<span class="xps-counter" aria-hidden="true"><span class="xps-counter-now">01</span><span class="xps-counter-sep">/</span><span class="xps-counter-total">20</span></span>' +
      '<button type="button" class="xps-arrow xps-next" aria-label="Next project">' + ARROW_R + "</button>";
    stage.appendChild(controls);

    var live = document.createElement("p");
    live.className = "xps-sr";
    live.setAttribute("aria-live", "polite");
    stage.appendChild(live);

    /* View switch lives with the category chips. */
    var sw = document.createElement("div");
    sw.className = "xps-switch";
    sw.setAttribute("role", "group");
    sw.setAttribute("aria-label", "Project view");
    sw.innerHTML =
      '<button type="button" class="xps-switch-btn" data-view="showcase" aria-pressed="false">' + ICON_SHOW + "<span>Showcase</span></button>" +
      '<button type="button" class="xps-switch-btn" data-view="grid" aria-pressed="false">' + ICON_GRID + "<span>Grid</span></button>";
    var filters = document.getElementById("project-filters");
    if (filters && !filters.hidden) filters.appendChild(sw);
    else stage.parentNode.insertBefore(sw, stage);

    els = {
      stage: stage,
      word: word,
      wordText: wordText,
      controls: controls,
      dots: controls.querySelector(".xps-dots"),
      prev: controls.querySelector(".xps-prev"),
      next: controls.querySelector(".xps-next"),
      counterNow: controls.querySelector(".xps-counter-now"),
      counterTotal: controls.querySelector(".xps-counter-total"),
      live: live,
      sw: sw
    };
  }

  /* ── Measure + layout ────────────────────────────────────── */
  function measure() {
    if (!state.on) return;
    var sw = els.stage.clientWidth || 1000;
    state.narrow = sw < 640;
    state.cardW = state.narrow
      ? Math.round(Math.min(sw * 0.8, 340))
      : Math.round(Math.max(280, Math.min(sw * 0.35, 390)));
    grid.style.setProperty("--xps-w", state.cardW + "px");

    grid.classList.add("is-xps-measuring");
    var h = 0;
    visible().forEach(function (c) { h = Math.max(h, c.offsetHeight); });
    grid.classList.remove("is-xps-measuring");
    if (h) grid.style.setProperty("--xps-h", h + "px");
  }

  function setVars(card, v) {
    var s = card.style;
    s.setProperty("--xps-x", v.x.toFixed(1) + "px");
    s.setProperty("--xps-z", v.z.toFixed(1) + "px");
    s.setProperty("--xps-ry", v.ry.toFixed(2) + "deg");
    s.setProperty("--xps-o", v.o.toFixed(3));
    s.setProperty("--xps-fog", v.fog.toFixed(3));
    s.setProperty("--xps-blur", v.blur.toFixed(2) + "px");
    s.zIndex = String(v.zi);
  }

  function clearVars(card) {
    ["--xps-x", "--xps-z", "--xps-ry", "--xps-o", "--xps-fog", "--xps-blur", "--xps-delay"].forEach(function (p) {
      card.style.removeProperty(p);
    });
    card.style.zIndex = "";
    card.classList.remove("is-xps-active", "is-xps-far", "is-xps-jump", "is-xps-side");
    card.removeAttribute("data-xps-offset");
    if (!card.getAttribute("style")) card.removeAttribute("style");
  }

  /* opts.folded   every card gathers behind the active one
     opts.stagger  outer cards start a little later (fan-out) */
  function layout(opts) {
    if (!state.on) return;
    opts = opts || {};
    var list = visible();
    var n = list.length;
    if (!n) return;
    var P = profile();
    var W = state.cardW;
    var act = state.float !== null ? state.float : state.active;
    var jumpers = [];

    list.forEach(function (card, i) {
      var o = relOffset(i, act, n);
      var a = Math.abs(o);
      var side = o < 0 ? -1 : 1;
      var far = a > P.reach + 0.5;
      var v;
      if (opts.folded) {
        var front = a < 0.5;
        v = { x: 0, z: front ? 0 : -300, ry: 0, o: front ? 1 : 0, fog: 0, blur: 0 };
        far = !front;
      } else {
        v = {
          x: side * pick(P.x, a) * W,
          z: pick(P.z, a),
          ry: -side * pick(P.ry, a),
          o: far ? 0 : pick(P.o, a),
          fog: pick(P.fog, a),
          blur: pick(P.blur, a)
        };
      }
      v.zi = 100 - Math.round(a * 10);

      /* A card wrapping from one end to the other must not sweep
         across the stage: it jumps (invisibly) instead. */
      if (lastOffsets) {
        var prev = lastOffsets.get(card);
        if (prev !== undefined && Math.abs(prev - o) > n / 2) jumpers.push(card);
        lastOffsets.set(card, o);
      }

      if (opts.stagger) card.style.setProperty("--xps-delay", Math.round(Math.min(a, 4) * 70) + "ms");
      else card.style.removeProperty("--xps-delay");

      setVars(card, v);
      card.setAttribute("data-xps-offset", String(Math.round(o)));
      card.classList.toggle("is-xps-active", a < 0.5);
      card.classList.toggle("is-xps-side", a >= 0.5 && !far);
      card.classList.toggle("is-xps-far", far);
    });

    if (jumpers.length) {
      jumpers.forEach(function (c) { c.classList.add("is-xps-jump"); });
      void grid.offsetWidth;
      requestAnimationFrame(function () {
        jumpers.forEach(function (c) { c.classList.remove("is-xps-jump"); });
      });
    }
    updateUI();
  }

  function pulseMoving() {
    els.stage.classList.add("is-moving");
    clearTimeout(pulseMoving.t);
    pulseMoving.t = setTimeout(function () { els.stage.classList.remove("is-moving"); }, 520);
  }

  /* ── Controls ────────────────────────────────────────────── */
  function rebuildDots() {
    var list = visible();
    var html = "";
    list.forEach(function (card, i) {
      html += '<button type="button" class="xps-dot" data-index="' + i + '" aria-label="Project ' + (i + 1) + ": " +
        titleOf(card).replace(/"/g, "&quot;") + '"></button>';
    });
    els.dots.innerHTML = html;
    els.counterTotal.textContent = pad2(list.length);
    els.dots.hidden = list.length < 2;
  }

  function updateUI() {
    var list = visible();
    var n = list.length;
    var idx = Math.max(0, Math.min(n - 1, state.active));
    els.counterNow.textContent = pad2(n ? idx + 1 : 0);
    Array.prototype.forEach.call(els.dots.children, function (d, i) {
      if (i === idx) d.setAttribute("aria-current", "true");
      else d.removeAttribute("aria-current");
    });
    var wrap = circular(n);
    els.prev.disabled = n < 2 || (!wrap && idx === 0);
    els.next.disabled = n < 2 || (!wrap && idx === n - 1);
  }

  function announce() {
    var list = visible();
    var card = list[state.active];
    if (!card) return;
    els.live.textContent = "Project " + (state.active + 1) + " of " + list.length + ": " + titleOf(card);
  }

  function setWord(id) {
    var text = WORDS[id] || String(id || "").toUpperCase();
    if (els.wordText.textContent === text) return;
    els.word.classList.add("is-swapping");
    setTimeout(function () {
      els.wordText.textContent = text;
      els.word.classList.remove("is-swapping");
    }, 260);
  }

  /* ── Navigation ──────────────────────────────────────────── */
  function goTo(i, opts) {
    opts = opts || {};
    var n = visible().length;
    if (!n) return;
    if (circular(n)) i = ((i % n) + n) % n;
    else i = Math.max(0, Math.min(n - 1, i));
    var changed = i !== state.active || state.float !== null;
    state.active = i;
    state.float = null;
    if (changed) pulseMoving();
    layout();
    if (opts.announce) announce();
    if (opts.focus) {
      var card = visible()[i];
      if (card && typeof card.focus === "function") {
        try { card.focus({ preventScroll: true }); } catch (e) { card.focus(); }
      }
    }
  }

  function step(d, opts) {
    goTo(state.active + d, opts);
  }

  var lastUser = 0;
  function userTouched() {
    lastUser = now();
  }

  /* ── Mode switch ─────────────────────────────────────────── */
  function storeMode(mode) {
    try { window.localStorage.setItem(STORE_KEY, mode); } catch (e) { /* private mode */ }
  }

  function storedMode() {
    try { return window.localStorage.getItem(STORE_KEY); } catch (e) { return null; }
  }

  function enable() {
    state.on = true;
    els.stage.classList.add("is-on");
    grid.classList.add("is-showcase");
    els.controls.hidden = false;
    var list = visible();
    if (state.active >= list.length) state.active = 0;
    rebuildDots();
    measure();
    if (!state.entered) {
      grid.classList.add("is-xps-instant");
      layout({ folded: true });
      void grid.offsetWidth;
      grid.classList.remove("is-xps-instant");
      if (inView) enter();
    } else {
      layout();
    }
  }

  function disable() {
    state.on = false;
    state.float = null;
    els.stage.classList.remove("is-on", "is-moving");
    grid.classList.remove("is-showcase", "is-xps-dragging", "is-xps-instant", "is-xps-folding");
    grid.style.removeProperty("--xps-w");
    grid.style.removeProperty("--xps-h");
    if (!grid.getAttribute("style")) grid.removeAttribute("style");
    cards().forEach(clearVars);
    els.controls.hidden = true;
  }

  function paintSwitch() {
    Array.prototype.forEach.call(els.sw.querySelectorAll(".xps-switch-btn"), function (b) {
      var isShow = b.getAttribute("data-view") === "showcase";
      b.setAttribute("aria-pressed", String(isShow === state.on));
    });
    els.sw.hidden = reduceMotion.matches;
  }

  function setMode(on, opts) {
    opts = opts || {};
    if (reduceMotion.matches) on = false;
    if (on === state.on) {
      paintSwitch();
      return;
    }
    var apply = function () {
      if (on) enable();
      else disable();
      paintSwitch();
    };
    var vtOK = opts.animate && typeof document.startViewTransition === "function" && !reduceMotion.matches;
    if (!vtOK) {
      apply();
      return;
    }
    var list = visible();
    list.forEach(function (c, i) { c.style.viewTransitionName = "xp-card-" + i; });
    var clear = function () {
      list.forEach(function (c) {
        c.style.viewTransitionName = "";
        if (!c.getAttribute("style")) c.removeAttribute("style");
      });
    };
    try {
      document.startViewTransition(apply).finished.then(clear, clear);
    } catch (e) {
      clear();
      apply();
    }
  }

  /* ── Entrance: the deck fans out once, when first seen ───── */
  var inView = false;
  var viewSince = 0;

  function enter() {
    if (state.entered || !state.on) return;
    state.entered = true;
    requestAnimationFrame(function () {
      layout({ stagger: true });
      setTimeout(function () {
        if (state.on) layout();
      }, 1100);
    });
  }

  /* ── Filter swap (called by project-filter.js) ───────────── */
  function swap(applyFilter, id) {
    if (!state.on || reduceMotion.matches) {
      applyFilter();
      return;
    }
    state.swapping = true;
    grid.classList.add("is-xps-folding");
    layout({ folded: true });
    setWord(id);
    setTimeout(function () {
      applyFilter();
      state.active = startIndex();
      state.float = null;
      rebuildDots();
      measure();
      grid.classList.add("is-xps-instant");
      layout({ folded: true });
      void grid.offsetWidth;
      grid.classList.remove("is-xps-instant", "is-xps-folding");
      requestAnimationFrame(function () {
        layout({ stagger: true });
        state.swapping = false;
      });
    }, FOLD_MS);
  }

  /* ── Pointer: drag / swipe, click a side card ────────────── */
  var drag = null;
  var suppressClick = false;
  var pointerFocus = 0;

  function onPointerDown(e) {
    pointerFocus = now();
    if (!state.on || state.swapping || (e.button !== undefined && e.button > 0)) return;
    if (e.target.closest && e.target.closest("a, button")) return;
    drag = {
      id: e.pointerId,
      x0: e.clientX,
      y0: e.clientY,
      start: state.active,
      moved: false,
      lastX: e.clientX,
      lastT: now(),
      v: 0
    };
  }

  function onPointerMove(e) {
    if (!drag || e.pointerId !== drag.id) return;
    var dx = e.clientX - drag.x0;
    var dy = e.clientY - drag.y0;
    if (!drag.moved) {
      if (Math.abs(dx) < 8) return;
      if (Math.abs(dy) > Math.abs(dx)) { drag = null; return; }   /* a vertical scroll */
      drag.moved = true;
      grid.classList.add("is-xps-dragging");
      try { grid.setPointerCapture(e.pointerId); } catch (err) { /* optional */ }
      userTouched();
    }
    var t = now();
    var dt = Math.max(1, t - drag.lastT);
    drag.v = 0.7 * drag.v + 0.3 * ((e.clientX - drag.lastX) / dt);
    drag.lastX = e.clientX;
    drag.lastT = t;

    var n = visible().length;
    var f = drag.start - dx / (state.cardW * 0.8);
    if (!circular(n)) f = Math.max(-0.35, Math.min(n - 1 + 0.35, f));
    state.float = f;
    layout();
  }

  function onPointerUp(e) {
    if (!drag || e.pointerId !== drag.id) return;
    var d = drag;
    drag = null;
    if (!d.moved) return;
    grid.classList.remove("is-xps-dragging");
    try { grid.releasePointerCapture(e.pointerId); } catch (err) { /* optional */ }
    suppressClick = true;
    setTimeout(function () { suppressClick = false; }, 80);
    var f = state.float !== null ? state.float : state.active;
    var projected = f - (d.v * 160) / (state.cardW * 0.8);
    var target = Math.round(projected);
    if (target === d.start && Math.abs(f - d.start) > 0.18) target = d.start + (f > d.start ? 1 : -1);
    goTo(target, { announce: true });
  }

  function onClickCapture(e) {
    if (!state.on) return;
    if (suppressClick) {
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    var card = e.target.closest ? e.target.closest(".card[data-project-key]") : null;
    if (!card || card.hidden || !grid.contains(card)) return;
    if (!card.classList.contains("is-xps-active")) {
      /* A side card comes forward; only the front card opens details. */
      e.preventDefault();
      e.stopPropagation();
      userTouched();
      goTo(visible().indexOf(card), { announce: true });
    }
  }

  /* ── Keyboard + focus ────────────────────────────────────── */
  function onKey(e) {
    if (!state.on) return;
    var t = e.target;
    var onCard = t && t.closest && t.closest(".card[data-project-key]");
    var onCtl = t && t.closest && t.closest(".xps-controls");
    if (!onCard && !onCtl) return;
    var n = visible().length;
    var map = { ArrowLeft: -1, ArrowRight: 1 };
    if (map[e.key]) {
      e.preventDefault();
      userTouched();
      step(map[e.key], { announce: true, focus: !!onCard });
    } else if (e.key === "Home" && onCard) {
      e.preventDefault();
      goTo(0, { announce: true, focus: true });
    } else if (e.key === "End" && onCard) {
      e.preventDefault();
      goTo(n - 1, { announce: true, focus: true });
    }
  }

  function onFocusIn(e) {
    if (!state.on) return;
    if (now() - pointerFocus < 400) return;   /* the click handler decides */
    var card = e.target.closest ? e.target.closest(".card[data-project-key]") : null;
    if (!card || card.classList.contains("is-xps-active")) return;
    var i = visible().indexOf(card);
    if (i < 0) return;
    userTouched();
    goTo(i, { announce: true });
  }

  /* ── Wheel: horizontal swipe or Shift + wheel ────────────── */
  var wheelAcc = 0;
  var wheelAt = 0;
  function onWheel(e) {
    if (!state.on) return;
    var horiz = Math.abs(e.deltaX) > Math.abs(e.deltaY);
    var d = horiz ? e.deltaX : (e.shiftKey ? e.deltaY : 0);
    if (!d) return;
    e.preventDefault();
    userTouched();
    var t = now();
    if (t - wheelAt > 450) wheelAcc = 0;
    wheelAcc += d;
    if (Math.abs(wheelAcc) > 40 && t - wheelAt > 380) {
      step(wheelAcc > 0 ? 1 : -1, { announce: true });
      wheelAt = t;
      wheelAcc = 0;
    }
  }

  /* ── Autoplay ────────────────────────────────────────────── */
  var hovering = false;

  function canAuto() {
    if (!state.on || !state.entered || !inView || hovering || drag || state.swapping) return false;
    if (document.hidden) return false;
    if (els.stage.contains(document.activeElement)) return false;
    if (now() - lastUser < IDLE_AFTER_USER) return false;
    if (grid.classList.contains("is-pdemo-stage")) return false;
    var m = window.ProjectDetailsModal;
    if (m && typeof m.isOpen === "function" && m.isOpen()) return false;
    var demo = window.ProjectDiscoveryDemo;
    if (demo) {
      if (demo.isRunning && demo.isRunning()) return false;
      /* The one-time demo may still be about to start on the front card. */
      if (demo.state && demo.state() === "idle" && now() - viewSince < 11000) return false;
    }
    return visible().length > 1;
  }

  function autoTick() {
    setTimeout(autoTick, AUTO_MS);
    if (!canAuto()) return;
    var n = visible().length;
    if (!circular(n) && state.active >= n - 1) goTo(0);
    else step(1);
  }

  /* ── Wiring ──────────────────────────────────────────────── */
  function bind() {
    els.prev.addEventListener("click", function () { userTouched(); step(-1, { announce: true }); });
    els.next.addEventListener("click", function () { userTouched(); step(1, { announce: true }); });
    els.dots.addEventListener("click", function (e) {
      var b = e.target.closest ? e.target.closest(".xps-dot") : null;
      if (!b) return;
      userTouched();
      goTo(parseInt(b.getAttribute("data-index"), 10) || 0, { announce: true });
    });

    els.sw.addEventListener("click", function (e) {
      var b = e.target.closest ? e.target.closest(".xps-switch-btn") : null;
      if (!b) return;
      var on = b.getAttribute("data-view") === "showcase";
      storeMode(on ? "showcase" : "grid");
      setMode(on, { animate: true });
    });

    grid.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);
    grid.addEventListener("click", onClickCapture, true);
    grid.addEventListener("dragstart", function (e) {
      if (state.on) e.preventDefault();
    });
    els.stage.addEventListener("keydown", onKey);
    grid.addEventListener("focusin", onFocusIn);
    els.stage.addEventListener("wheel", onWheel, { passive: false });
    els.stage.addEventListener("pointerenter", function (e) {
      if (e.pointerType === "mouse") hovering = true;
    });
    els.stage.addEventListener("pointerleave", function () { hovering = false; });

    document.addEventListener("projectfilter:change", function (e) {
      var id = e.detail && e.detail.filter ? e.detail.filter : "all";
      state.filter = id;
      if (!state.swapping) {
        setWord(id);
        if (state.on) {
          state.active = startIndex();
          rebuildDots();
          measure();
          layout();
        }
      }
    });

    var resizeT = 0;
    window.addEventListener("resize", function () {
      clearTimeout(resizeT);
      resizeT = setTimeout(function () {
        if (!state.on) return;
        measure();
        layout();
      }, 140);
    });

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () {
        if (state.on) { measure(); layout(); }
      });
    }
    window.addEventListener("load", function () {
      if (state.on) { measure(); layout(); }
    });

    var onMotionPref = function () {
      if (reduceMotion.matches) setMode(false);
      else setMode(storedMode() !== "grid");
      paintSwitch();
    };
    if (typeof reduceMotion.addEventListener === "function") reduceMotion.addEventListener("change", onMotionPref);
    else if (typeof reduceMotion.addListener === "function") reduceMotion.addListener(onMotionPref);

    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          var was = inView;
          inView = entry.isIntersecting && entry.intersectionRatio >= 0.3;
          if (inView && !was) viewSince = now();
          if (inView) enter();
        });
      }, { threshold: [0, 0.3, 0.6] }).observe(els.stage);
    } else {
      inView = true;
      viewSince = now();
    }

    setTimeout(autoTick, AUTO_MS);
  }

  /* ── Boot ────────────────────────────────────────────────── */
  if (!cards().length) return;
  build();
  bind();
  setMode(!reduceMotion.matches && storedMode() !== "grid");
  paintSwitch();

  window.ProjectShowcase = {
    isOn: function () { return state.on; },
    activeCard: function () { return state.on ? visible()[state.active] || null : null; },
    swap: swap,
    goTo: function (i) { goTo(i, { announce: true }); },
    next: function () { step(1, { announce: true }); },
    prev: function () { step(-1, { announce: true }); },
    setView: function (v) { storeMode(v); setMode(v === "showcase", { animate: true }); }
  };
})();
