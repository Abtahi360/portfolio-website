/* ── Hero: one dot for every piece of work ────────────────────
   Projects on the outer ring, certificates in the middle, research next
   to the portrait. The counts are window.PortfolioStats (main.js), so
   the picture grows with the data. Each ring is its own <svg>, turned by
   CSS (view/css/hero.css). When no opening intro plays, the dots glide
   in from a loose scatter and the numbers count up with them.
   ──────────────────────────────────────────────────────────── */
(function () {
  "use strict";

  /* radius and dot size in a 480 x 480 box; off: angle of the first dot */
  var RINGS = [
    { key: "projects", r: 222, d: 9, off: -90, word: "projects" },
    { key: "research", r: 161, d: 14, off: -30, word: "research works" },
    { key: "certificates", r: 191, d: 8, off: -79, word: "certifications" }
  ];
  var GLIDE = 1400, STEP = 12, COUNTED = 620;
  var EASE = "cubic-bezier(0.16, 1, 0.3, 1)";

  /* The dot size shrinks when a ring fills up, so dots never touch,
     not even at the 1.5x of a picked-out ring. */
  function layout(counts) {
    return RINGS.map(function (ring) {
      var n = Math.max(0, Math.floor(counts[ring.key] || 0)), dots = [], i, a;
      var size = n ? Math.min(ring.d, 0.55 * 2 * Math.PI * ring.r / n) : ring.d;
      for (i = 0; i < n; i++) {
        a = (ring.off + i * 360 / n) * Math.PI / 180;
        dots.push({ x: Math.cos(a) * ring.r, y: Math.sin(a) * ring.r });
      }
      return { key: ring.key, r: ring.r, size: size, dots: dots };
    });
  }

  function label(counts) {
    var total = 0, parts = RINGS.map(function (ring) {
      total += counts[ring.key] || 0;
      return (counts[ring.key] || 0) + " " + ring.word;
    });
    return total + " dots: " + parts.join(", ");
  }

  function markup(rings) {
    return rings.map(function (ring) {
      return '<svg class="hero-ring hero-ring--' + ring.key + '" viewBox="-240 -240 480 480" aria-hidden="true" focusable="false">' +
        ring.dots.map(function (p) {
          return '<g><circle cx="' + p.x.toFixed(2) + '" cy="' + p.y.toFixed(2) + '" r="' + (ring.size / 2).toFixed(2) + '"/></g>';
        }).join("") + "</svg>";
    }).join("");
  }

  /* draws into .hero-orbit, behind the portrait */
  function render(orbit, counts) {
    var old = orbit.querySelector(".hero-dots");
    if (old) old.remove();
    var box = document.createElement("div");
    box.className = "hero-dots";
    box.setAttribute("role", "img");
    box.setAttribute("aria-label", label(counts));
    box.innerHTML = markup(layout(counts));
    orbit.insertBefore(box, orbit.firstChild);
    return box;
  }

  /* the same scatter every visit */
  function seeded(seed) {
    return function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  }

  function glide(box, counts) {
    var groups = box.querySelectorAll("g"), rand = seeded(4242), order = [], i, j, t;
    for (i = 0; i < groups.length; i++) order.push(i);
    for (i = order.length - 1; i > 0; i--) { j = Math.floor(rand() * (i + 1)); t = order[i]; order[i] = order[j]; order[j] = t; }
    var step = Math.min(STEP, 500 / Math.max(1, groups.length));   /* many dots: the same span of time */

    var flights = Array.prototype.map.call(groups, function (g, n) {
      var dot = g.firstChild, x = +dot.getAttribute("cx"), y = +dot.getAttribute("cy");
      var dx = (rand() * 560 - 270) - x, dy = (rand() * 500 - 250) - y, delay = order[n] * step;
      g.animate([{ transform: "translate(" + dx.toFixed(1) + "px," + dy.toFixed(1) + "px)", opacity: 0.35 }, { transform: "translate(0px,0px)", opacity: 1 }],
        { duration: GLIDE, delay: delay, easing: EASE, fill: "backwards" });
      return { ring: g.parentNode.getAttribute("class").split("--")[1], delay: delay };
    });

    var numbers = RINGS.map(function (ring) {
      return { key: ring.key, el: document.querySelector('.hero-highlight-stat [data-stat="' + ring.key + '"]') };
    }).filter(function (n) { return n.el; });
    var done = false, start = null;
    function finish() {
      if (done) return;
      done = true;
      numbers.forEach(function (n) { n.el.textContent = String(counts[n.key]); });
    }
    numbers.forEach(function (n) { n.el.textContent = "0"; });
    requestAnimationFrame(function step2(now) {
      if (done) return;
      if (start === null) start = now;
      var seen = {};
      flights.forEach(function (f) { if (now - start >= f.delay + COUNTED) seen[f.ring] = (seen[f.ring] || 0) + 1; });
      numbers.forEach(function (n) { n.el.textContent = String(seen[n.key] || 0); });
      if (now - start < COUNTED + 560) requestAnimationFrame(step2);
      else finish();
    });
    setTimeout(finish, 2200);   /* a hidden tab gets no frames */
  }

  function init() {
    var orbit = document.querySelector(".hero-orbit");
    if (!orbit || !window.PortfolioStats) return;
    var counts = window.PortfolioStats.counts();
    var box = render(orbit, counts);

    RINGS.forEach(function (ring) {
      var link = document.querySelector('.hero-highlight-stat [data-stat="' + ring.key + '"]');
      var tile = link && link.closest(".hero-highlight-stat");
      if (!tile) return;
      function on() { box.setAttribute("data-focus", ring.key); }
      function off() { box.removeAttribute("data-focus"); }
      tile.addEventListener("pointerenter", on);
      tile.addEventListener("pointerleave", off);
      tile.addEventListener("focusin", on);
      tile.addEventListener("focusout", off);
    });

    var calm = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    /* html[data-hero]: no intro today, so the hero makes its own entrance */
    if (document.documentElement.hasAttribute("data-hero") && !calm && !document.hidden && box.querySelector("g") && box.querySelector("g").animate) {
      glide(box, counts);
    }
  }

  var api = { RINGS: RINGS, layout: layout, label: label, render: render };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  window.HeroDots = api;
  init();
})();
