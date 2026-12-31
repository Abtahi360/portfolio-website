/* ── Contact: the message leaves as a letter ──────────────────
   Called by contact-form.js only when the message was accepted. The
   form card shows what was typed as a sheet, which folds in thirds,
   goes into an envelope, is sealed and leaves; the card then says it was
   sent. The card keeps its size throughout. Screen readers hear the
   result at once, and reduced motion goes straight to it.
   ──────────────────────────────────────────────────────────── */
(function () {
  "use strict";

  var SENT = "Message sent! I'll get back to you soon.";
  var FOLD = "cubic-bezier(0.5, 0.05, 0.2, 1)";
  var EASE = "cubic-bezier(0.16, 1, 0.3, 1)";

  var card = document.querySelector(".contact-form-card");
  if (!card) return;

  var form = card.querySelector("form");
  var live = el("div", "ls-live");                 /* there before it is needed, so it announces */
  live.setAttribute("role", "status");
  card.appendChild(live);
  var done = null, busy = false, layer = null, timers = [], moves = [];

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }
  function anim(node, frames, options) {
    var o = { duration: 600, easing: EASE, fill: "both" }, k;
    for (k in options) o[k] = options[k];
    var a = node.animate(frames, o);
    moves.push(a);
    return a;
  }
  function at(ms, fn) { timers.push(setTimeout(fn, ms)); }
  function stop() {
    timers.forEach(clearTimeout); timers = [];
    moves.forEach(function (a) { a.cancel(); }); moves = [];
    if (layer) { layer.remove(); layer = null; }
  }
  function calm() { return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches); }

  /* what was typed, as text: never as markup */
  function paper(values) {
    var p = el("div", "ls-paper");
    p.appendChild(el("p", "ls-h", "Send a quick message"));
    [["Name", values.name], ["Email", values.email]].forEach(function (pair) {
      var row = el("p");
      row.appendChild(el("b", "", pair[0]));
      row.appendChild(document.createTextNode(" " + pair[1]));
      p.appendChild(row);
    });
    p.appendChild(el("p", "ls-lm", values.message));
    return p;
  }

  function fold(i, third, height, values) {
    var part = el("div", "ls-fold ls-fold" + i);
    part.style.top = i * third + "px";
    part.style.height = third + "px";
    var front = el("div", "ls-face ls-face--front"), back = el("div", "ls-face ls-face--back");
    var sheet = paper(values);
    sheet.style.height = height + "px";
    sheet.style.top = -i * third + "px";
    front.appendChild(sheet);
    front.appendChild(el("i", "ls-shade"));
    back.appendChild(el("i", "ls-shade"));
    part.appendChild(front);
    part.appendChild(back);
    return part;
  }

  function place(node, x, y, w, h) {
    node.style.left = x + "px"; node.style.top = y + "px";
    node.style.width = w + "px"; node.style.height = h + "px";
    return node;
  }

  function send(values, clear) {
    var W = card.clientWidth, H = card.clientHeight;
    var w = Math.min(W - 24, 520), third = Math.max(60, Math.floor(Math.min(H - 24, 440) / 3)), h = third * 3;
    var x = (W - w) / 2, y = (H - h) / 2;
    var envW = Math.min(W - 8, w + 28), envH = Math.round(third + 96);
    /* the envelope stops low, so the letter is seen sliding down into it */
    var envX = (W - envW) / 2, envY = H - envH - 28;

    layer = el("div", "ls-layer");
    layer.setAttribute("aria-hidden", "true");
    var back = place(el("div", "ls-env ls-env--back"), envX, envY, envW, envH);
    var sheet = place(el("div", "ls-sheet"), x, y, w, h);
    [1, 0, 2].forEach(function (i) { sheet.appendChild(fold(i, third, h, values)); });
    var front = place(el("div", "ls-env ls-env--front"), envX, envY, envW, envH);
    front.innerHTML = '<svg viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M0 0 L50 58 L100 0 L100 100 L0 100 Z"/><path class="ls-seam" d="M0 100 L42 50 M100 100 L58 50"/></svg>';
    var flap = place(el("div", "ls-flap"), envX, envY, envW, Math.round(envH * 0.62));
    flap.appendChild(el("i"));
    var seal = el("div", "ls-seal", "A");
    seal.style.left = envX + envW / 2 - 31 + "px";
    seal.style.top = envY + envH * 0.62 - 42 + "px";
    [back, sheet, front, flap, seal].forEach(function (n) { layer.appendChild(n); });
    card.appendChild(layer);

    /* a long message stops at an ellipsis */
    var message = layer.querySelector(".ls-lm");
    var line = parseFloat(window.getComputedStyle(message).lineHeight) || 30;
    var lines = Math.max(1, Math.floor((h - message.offsetTop - 24) / line));
    Array.prototype.forEach.call(layer.querySelectorAll(".ls-lm"), function (m) { m.style.webkitLineClamp = String(lines); });

    Array.prototype.forEach.call(card.querySelectorAll(".contact-form-header, form"), function (n) { anim(n, [{ opacity: 1 }, { opacity: 0 }], { duration: 300 }); });
    anim(sheet, [{ opacity: 0 }, { opacity: 1 }], { duration: 300 });
    at(320, function () { card.classList.add("is-sent"); clear(); });

    [[sheet.querySelector(".ls-fold0"), -180, 1, 360], [sheet.querySelector(".ls-fold2"), 180, 2, 780]].forEach(function (f) {
      var o = { duration: 480, easing: FOLD, delay: f[3] };
      anim(f[0], [{ transform: "translateZ(0px) rotateX(0deg)" }, { transform: "translateZ(" + f[2] + "px) rotateX(" + f[1] + "deg)" }], o);
      Array.prototype.forEach.call(f[0].querySelectorAll(".ls-shade"), function (s) { anim(s, [{ opacity: 0 }, { opacity: 1, offset: 0.55 }, { opacity: 0.25 }], o); });
    });
    var below = "translateY(" + (H - envY) + "px)";
    [back, front].forEach(function (n) { anim(n, [{ opacity: 0, transform: below }, { opacity: 1, offset: 0.25 }, { opacity: 1, transform: "none" }], { duration: 520, delay: 1180 }); });
    /* the open flap rises with the envelope, behind the letter */
    var open = "perspective(900px) rotateX(180deg)";
    var rise = anim(flap, [{ opacity: 0, transform: below + " " + open }, { opacity: 1, offset: 0.25 }, { opacity: 1, transform: "translateY(0px) " + open }], { duration: 520, delay: 1180 });
    anim(sheet, [{ transform: "translateY(0px) scale(1)" }, { transform: "translateY(" + (envY + 40 - (y + third)) + "px) scale(" + Math.min(1, (envW - 28) / w) + ")" }], { duration: 520, delay: 1560, fill: "forwards" });

    at(2040, function () {
      rise.cancel();
      anim(flap, [{ transform: open }, { transform: "perspective(900px) rotateX(0deg)" }], { duration: 420, easing: FOLD });
    });
    at(2240, function () { flap.classList.add("is-over"); });
    at(2480, function () {
      seal.classList.add("is-on");
      anim(seal, [{ opacity: 0, transform: "scale(1.55)" }, { opacity: 1, transform: "scale(0.94)", offset: 0.55 }, { opacity: 1, transform: "scale(1)" }], { duration: 420 });
    });
    at(3000, function () { anim(layer, [{ opacity: 1, transform: "translateY(0px) scale(1)" }, { opacity: 0, transform: "translateY(-110px) scale(0.94)" }], { duration: 480, easing: "cubic-bezier(0.5, 0, 0.75, 0.4)" }); });
    at(3440, function () { stop(); finish(true); });
  }

  /* ── The sent state ────────────────────────────────────────── */
  function finish(move) {
    if (!done) {
      done = el("div", "ls-done");
      var p = el("p");
      p.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M20 6 9 17l-5-5"/></svg>';
      p.appendChild(el("span", "", SENT));
      var again = el("button", "ls-again", "Write another");
      again.type = "button";
      again.addEventListener("click", reset);
      done.appendChild(p);
      done.appendChild(again);
      card.appendChild(done);
    }
    done.hidden = false;
    if (move && done.animate) done.animate([{ opacity: 0, transform: "translateY(12px)" }, { opacity: 1, transform: "none" }], { duration: 500, easing: EASE });
    /* the button that was pressed is gone: carry the focus on, unless the visitor has moved away */
    var active = document.activeElement;
    if (!active || active === document.body || card.contains(active)) done.querySelector("button").focus({ preventScroll: true });
  }

  function reset() {
    stop();
    busy = false;
    done.hidden = true;
    live.textContent = "";
    card.classList.remove("is-sent");
    form.inert = false;
    var name = form.querySelector("[name=name]");
    if (name) name.focus({ preventScroll: true });
  }

  /* values: what was typed; clear: empties the form once it is out of sight.
     Returns false if it could not take over. */
  function start(values, clear) {
    if (busy || !form) return false;
    busy = true;
    live.textContent = SENT;
    form.inert = true;
    if (calm() || typeof card.animate !== "function") {
      card.classList.add("is-sent");
      clear();
      finish(false);
      return true;
    }
    try { send(values, clear); }
    catch (e) { stop(); card.classList.add("is-sent"); clear(); finish(false); }
    return true;
  }

  window.LetterSend = { send: start, text: SENT };
})();
