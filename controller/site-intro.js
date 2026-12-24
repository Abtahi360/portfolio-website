/* ── Opening intro: the player ────────────────────────────────
   Plays the intro named in html[data-intro] (chosen by
   controller/intro-schedule.js) and then gets out of the way.

     code       the page's own code is typed, then each line flies to
                the element it describes and turns into it
     particles  code symbols gather into the logo, burst, and the page
                comes together while the logo flies to the nav bar
     ghost      the reading ghost finds the page with a torch, switches
                the light on and hands over to the real one

   Every intro is a function of time: make(stage) measures the real page
   and returns draw(t). The page's own elements move; nothing is a
   picture of them, so any screen size and both themes work.
   A click, tap, scroll or key press ends it at once.
   ──────────────────────────────────────────────────────────── */
(function () {
  "use strict";

  const root = document.documentElement, name = root.getAttribute("data-intro");
  if (!name) return;

  const { sin, cos, PI, min, max, hypot, atan2, floor } = Math;
  const clamp = (v, a = 0, b = 1) => min(b, max(a, v));
  const mix = (a, b, p) => a + (b - a) * p;
  const EASE = {
    linear: (x) => x, in: (x) => x ** 3, out: (x) => 1 - (1 - x) ** 3, soft: (x) => x * x * (3 - 2 * x),
    io: (x) => (x < 0.5 ? 4 * x ** 3 : 1 - (2 - 2 * x) ** 3 / 2), back: (x) => 1 + 2.6 * (x - 1) ** 3 + 1.6 * (x - 1) ** 2
  };
  const k = (t, a, b, e = "io") => EASE[e](clamp((t - a) / (b - a)));
  const $ = (s) => document.querySelector(s);
  const LOGO_ART = [0.1158, 0.4167, 0.7214, 0.2902];   /* the visible logo inside its square <img>: x, y, w, h */

  /* ═══ Stage ══════════════════════════════════════════════════ */
  const layer = document.createElement("div");
  layer.className = "si si--" + name;
  const touched = new Set(), undo = [];
  const stage = {
    W: innerWidth, H: innerHeight, layer,
    add(cls, html = "", tag = "div") { const e = document.createElement(tag); e.className = cls; e.setAttribute("aria-hidden", "true"); e.innerHTML = html; layer.append(e); return e; },
    /* move a page element; every style set here is removed when the intro ends */
    put(e, x, y, s, o) {
      if (!e) return; touched.add(e);
      e.style.transform = x || y || s !== 1 ? `translate(${x.toFixed(2)}px,${y.toFixed(2)}px) scale(${s.toFixed(4)})` : "";
      e.style.opacity = o >= 1 ? "" : max(0, o).toFixed(3);
    },
    origin(e, v) { touched.add(e); e.style.transformOrigin = v; },
    undo
  };
  const move = (e, x, y, s = 1, o = 1) => { e.style.transform = `translate(${x}px,${y}px) scale(${s})`; e.style.opacity = o; };
  const boxOf = (e) => { const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; };
  const textBox = (e) => { const r = document.createRange(); r.selectNodeContents(e); const b = r.getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height }; };
  /* page sections under the hero that are already in view */
  const below = () => [...document.querySelectorAll("main > section:not(.hero)")].filter((n) => n.getBoundingClientRect().top < innerHeight);
  const logoBox = () => { const b = boxOf($(".nav-logo-img")); return { box: b, art: { x: b.x + b.w * LOGO_ART[0], y: b.y + b.h * LOGO_ART[1], w: b.w * LOGO_ART[2], h: b.h * LOGO_ART[3] } }; };
  function logoCopy(b) {
    const img = stage.add("si-logo", "", "img"); img.src = $(".nav-logo-img").src; img.alt = "";
    img.style.cssText = `left:${b.x}px;top:${b.y}px;width:${b.w}px;height:${b.h}px`;
    return img;
  }
  const canvas = () => {
    const c = stage.add("", "", "canvas"), d = min(stage.W * stage.H > 2.2e6 ? 1.25 : 2, devicePixelRatio || 1), g = c.getContext("2d");
    c.width = stage.W * d; c.height = stage.H * d;
    return [g, () => { g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, stage.W, stage.H); }];
  };

  const INTROS = {};

  /* ═══ 1. Code becomes the page ═══════════════════════════════ */
  const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  /* | separates tokens; t: tag, a: attribute, q: string, x: the words that fly. Second version: narrow screens. */
  const LINES = {
    logo: ['<|t:img| |a:src|=|q:"|x:Abtahi|q:"| />'],
    meta: ['<|t:p| |a:class|=|q:"status"|>|x:Open to roles in Software Development|</|t:p|>', "<|t:p|>|x:Open to roles|</|t:p|>"],
    name: ["<|t:h1|>|x:Abtahi Islam|</|t:h1|>"],
    tagline: ["<|t:p|>|x:Aspiring Software Developer|</|t:p|>", "<|t:p|>|x:Software Developer|</|t:p|>"],
    badges: ["<|t:ul|>|x:Spring Boot, ML/DL, Research|</|t:ul|>", "<|t:ul|>|x:Spring Boot, ML/DL|</|t:ul|>"],
    actions: ['<|t:a| |a:href|=|q:"/resume"|>|x:View Resume|</|t:a|>', "<|t:a|>|x:View Resume|</|t:a|>"],
    photo: ['<|t:img| |a:src|=|q:"|x:profile.png|q:"| />'],
    stats: ["<|t:Stats| |a:data|={|x:projects, research|} />", "<|t:Stats|>|x:projects|</|t:Stats|>"],
    rest: ['<|t:Timeline| |a:of|=|q:"|x:experience|q:"| />', "<|t:Timeline|>|x:career|</|t:Timeline|>"]
  };
  const INDENT = { tagline: 1, badges: 1, actions: 1 };

  INTROS.code = { dur: 3.9, make() {
    const { W, H, add, put, origin } = stage, card = $(".hero-card"), narrow = W < 760;
    const stacked = $(".hero-right").getBoundingClientRect().bottom <= $(".hero-left").getBoundingClientRect().top + 1;
    const el = {
      meta: $(".hero-meta"), name: $(".hero-name"), tagline: $(".hero-tagline"), badges: $(".hero-badges"), actions: $(".hero-actions"),
      photo: $(".hero-profile"), stats: $(".hero-highlight-stat-row"), rest: null
    };
    const rest = below(), order = stacked
      ? ["logo", "photo", "stats", "meta", "name", "tagline", "badges", "actions", "rest"]
      : ["logo", "meta", "name", "tagline", "badges", "actions", "photo", "stats", "rest"];

    /* the card's surface becomes its own element, so the contents can arrive separately */
    const right = $(".hero-right"), plate = document.createElement("div"), rb = boxOf(right), cb = boxOf(card);
    plate.className = "hero-card si-plate"; plate.setAttribute("aria-hidden", "true");
    plate.style.cssText = `left:${cb.x - rb.x}px;top:${cb.y - rb.y}px;width:${cb.w}px;height:${cb.h}px`;
    right.prepend(plate); card.classList.add("si-bare");
    undo.push(() => { plate.remove(); card.classList.remove("si-bare"); });

    const L = logoBox(), logo = logoCopy(L.box), nav = $(".nav-shell"), realLogo = $(".nav-logo-img");
    const inside = (n) => (n.tagName === "H1" || n.tagName === "P" || n.classList.contains("hero-badges") || n.classList.contains("hero-actions") ? textBox(n) : boxOf(n));
    const title = rest[0] && (rest[0].querySelector(".section-title") || rest[0]);

    /* editor */
    const left = narrow ? 48 : W * 0.164, longest = max(...order.map((n) => (LINES[n][narrow ? 1 : 0] || LINES[n][0]).replace(/(^|\|)[taqx]:/g, "").replace(/\|/g, "").length)) + 2;
    const font = min(31 * clamp(W / 1440, 0.62, 1.25), (W - left - 20) / (longest * 0.612)), pitch = min(font * 2.2, (H - 150) / order.length), top0 = max(64, min(H * 0.14, (H - pitch * order.length) / 2));
    const tab = add("si-tab", "index.html<b></b>"), dot = tab.lastChild;
    tab.style.cssText = `left:${narrow ? 16 : left - font * 2.6}px;top:${top0 - font * 2}px;font-size:${max(13, font * 0.65)}px`;
    let total = 0;
    const rows = order.map((n, i) => {
      const src = LINES[n][narrow ? 1 : 0] || LINES[n][0], no = add("si-no", i + 1);
      const ln = add("si-ln", src.split("|").map((s) => { const m = /^([taqx]):(.*)$/.exec(s); return m ? `<span class="${m[1]}">${esc(m[2])}</span>` : `<span>${esc(s)}</span>`; }).join(""));
      const y = top0 + i * pitch, x = ln.querySelector(".x"), size = `font-size:${font}px;line-height:${pitch}px`;
      no.style.cssText = `left:${left - font * 1.9}px;top:${y}px;font-size:${font * 0.66}px;line-height:${pitch}px`;
      ln.style.cssText = `left:${left + (INDENT[n] && !stacked ? font * 1.6 : 0)}px;top:${y}px;${size}`;
      const r = { n, no, ln, x, i, y, chars: ln.textContent.length, at: total, others: [...ln.children].filter((c) => c !== x) };
      total += r.chars; return r;
    });
    const caret = add("si-caret"); caret.style.width = font * 0.5 + "px"; caret.style.height = font * 1.22 + "px";
    rows.forEach((r) => {
      r.f = textBox(r.x); r.w = r.ln.offsetWidth; r.left = r.ln.offsetLeft;
      if (r.n === "logo") { r.e = logo; r.g = L.art; r.box = L.box; }
      else if (r.n === "rest") { r.g = title ? textBox(title) : { x: r.f.x, y: H + 60, w: r.f.w, h: r.f.h }; }
      else { r.e = el[r.n]; r.g = inside(r.e); r.box = boxOf(r.e); }
      if (r.e) { const v = `${r.g.x - r.box.x}px ${r.g.y - r.box.y}px`; if (r.e === logo) logo.style.transformOrigin = v; else origin(r.e, v); }
    });
    const late = [$(".hero-status-chip"), $(".hero-profile-ring"), ...document.querySelectorAll(".hero-highlight-label, .hero-highlight-pill-row")], orb = $(".hero-blur-orb");
    origin(plate, stacked ? "50% 20%" : "22% 50%");

    return (t) => {
      const go = 1.72, typed = total * k(t, 0.1, 1.45, "linear");
      tab.style.opacity = k(t, 0, 0.2) * (1 - k(t, go, go + 0.3));
      dot.style.background = t > 1.55 ? "#22c55e" : ""; dot.style.transform = `scale(${1 + 0.8 * sin(PI * k(t, 1.5, 1.8, "linear"))})`;
      let cur = rows[0];
      rows.forEach((r) => {
        const n = floor(clamp(typed - r.at, 0, r.chars)), s = go + (stacked ? rows.length - 1 - r.i : r.i) * 0.05,   /* on phones the lines travel down: the lowest leaves first */
          p = k(t, s, s + 1), words = 1 - k(t, s - 0.12, s + 0.18), f = r.f, g = r.g;
        if (typed >= r.at) cur = r;
        r.ln.style.clipPath = n >= r.chars ? "none" : `inset(0 ${100 - 100 * n / r.chars}% 0 0)`;
        r.no.style.opacity = n > 0 ? 0.6 * words : 0; r.others.forEach((c) => { c.style.opacity = words; });
        const arc = !stacked && r.i > 5 ? -60 * sin(PI * p) : 0;
        move(r.x, (g.x - f.x) * p, (g.y - f.y) * p + arc, mix(1, min(g.w / f.w, g.h / f.h * 1.2), p), 1 - k(p, 0.35, 0.7, "soft"));
        if (r.e === logo) move(logo, (f.x - g.x) * (1 - p), (f.y - g.y) * (1 - p), mix(f.w / g.w, 1, p), k(p, 0.3, 0.68, "soft"));
        else if (r.e) put(r.e, (f.x - g.x) * (1 - p), (f.y - g.y) * (1 - p) + arc, mix(clamp(f.w / g.w, 0.12, 1.6), 1, p), k(p, 0.3, 0.68, "soft"));
      });
      const a = k(t, go + 0.15, go + 0.8, "out"); put(nav, 0, -nav.offsetHeight * (1 - a), 1, a); put(realLogo, 0, 0, 1, 0);
      const c = k(t, go + 0.7, go + 1.35, "back"); put(plate, 0, 0, mix(0.5, 1, c), c * 1.4);
      late.forEach((e, i) => { const p = k(t, go + 1.1 + i * 0.06, go + 1.65 + i * 0.06, "out"); touched.add(e); e.style.opacity = p >= 1 ? "" : p; });
      rest.forEach((e) => { const p = k(t, go + 0.75, go + 1.6, "out"); put(e, 0, 70 * (1 - p), 1, p); });
      if (orb) { touched.add(orb); orb.style.opacity = 0.9 * k(t, go + 0.6, go + 1.7); }
      const n = floor(clamp(typed - cur.at, 0, cur.chars));
      move(caret, cur.left + cur.w * n / cur.chars + 2, cur.y + (pitch - font * 1.22) / 2, 1, t < go - 0.1 && (t < 1.45 || sin(t * 26) > -0.2) ? 1 : 0);
    };
  } };

  /* ═══ 2. Particles build the logo ════════════════════════════ */
  /* The logo at 148 x 54, inlined so its pixels can be read even when the site is opened from disk. */
  const LOGO_DOTS = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAJQAAAA2CAYAAAAh6LAxAAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAAAJcEhZcwAADsMAAA7DAcdvqGQAABn4SURBVHhe7ZwHWJRntsfZ7N7s3k02cc1qEvfGrL3Qh16kl6HXofcivRfpowiIIiJFVFQERVRsMVYwir1EY4w1EmMEQaRP/b5vGv/7fLgQnJjc7L25zxOz83seHpjv/b/nG4Yz73vec86gpKRAgQIFChQoUKBAgQIFChT8qmix+vbdUzrd86+o9RifUXuqJz+uQMFPssXm8tQjjBG3toW8yjOLeJfOL+T1XZnLlz2eC1ycM3hOXq9AwSupXnKfsV+bX3dYg+g7qwpcXgRcWQBcmwN8/g8JOmYD5+cN1sjPU6DgB9Rp9qfu16JkrVrAMVXgyGIRTiyg0DaPxGdzCJydI8Td2cDpecMJ8nMVKHiJasNvPVp0gX2awB51CvtUKRxUJnFkEYUT80m0ziVwZi6J67OBowt7HeTnK1AwQanVd4u2GxL8PdpAoyaJZnUKLWovnOqQCoWjtFMtIHFmnghn55KjxxhdqvI2FCgYI9a0/e0NJsIHzUuARi0KjeoEdqqR2KMmwT41MQ6qivDJYgrHFglxZqEMrfP4I42W196Tt6NAwRhrlwzsbTQDNhlQqNelsJ1BYLc60KRGSnZpEKP71Oitj8KniwmcWQwcXjjygM1mvyFvR4ECpRUWPcmbrYGqJSJsMiSwWY9Ekw6wRX3k2xqDnhW7dSWyZk0RWuitT5lE+2Lg4ALOaXk7ChQopVk/1ltlTUjLrcSoNCVQs0SErUZSbNMhRWXGHYs3GQ8m7DcGdmpR2KNGYp8KidMqwL7FA43ythT8m0PHTTl23Eer7IASSwrrLISoNhVhmxlQatQdTGuqzTgtu02BBl0KTZp0gE7glBrQrNJXPNkWm3X3zQ3Mr9WqDfpsaw1GwhpM+IVbzbsXTNb8Gmlhtfz+E427iy/NH7G4NGcg8NZCXkG7+lMzed3PpUufM1X+2r8Nmc5DO0rcAbYtgWJrAqusKdRZA8WmfZXjmkoz/hf1JsBWPQqNDArNGiSOawJ71QZiJtuqdnhq1mAuQZMR0GIMHDADNph3G07W/BppVXs0/ez8Yd7tecC9WcDzOcD5hX3L5HX/Exfmf2f37cfCLzo/JAa/+zv/0udzvvnV/+6/KIluvaGFPkC+sxhsBxKF9gQq7YFiM95lpX8G28tYp95dazoyWGsCbKaDdW0RdmlSOKhFO1in82R7FZad3jusgC3GYtQbi1FnzJOsMb8zZ7Lm10irQe/0swv4gmvzR3Fx9ouE7ZkF/Unyup/i3Pwns+79nSvqnwE8mS4Bbzpwf/pQ/wXVzr/Ka3+TxLg/nJ3qRfBzWaPIcRMi34XEKlegyI4cTLS6MXNcl2f7jfJqC2J0vZkUGwxJbNERYYeWCLsYIlTpP9SdbLPcejCxwRaoMSOxxUyGjaaC4RLX+//ntEKJ67X32I43/ix//ZfigMGj6acW87gXFkrRPleIL+cBrYsGE+V1P8X1uT1+z2cC9z8Q4v77fHwznUDPdODyzCdG8trfIr+L9+ZeyA4C0lgkMj1I5LuJUOg+inSnxy6ThXkO3c7r7IC15hQqjEnU6omwXVuKBnWedBOjc2L1aWlp+f1aJnflNgdgvSWBOkugyoL/yJTN/sNkez+HVQ4X/rrZsq9uu7GwtdFw5M5uQ9HQBoNH/28ZedqhTqjwuO2LpTi1gMD1BcCJf9GhLizs1Pp6phSPZsjw4EMSPTOAe++PSM7N+OYjee1vjsjA/tz0pUCinwgpXhTSPQnQW1+K49B6eW2u00BmhTOw2kKEMhMSVYYUtusB9QxiqFz/7ljwuYp5T7M84OTc1Q6CylpnYK0NiY229PehK/L2fg5VTk9mNVsChyyB/SbAJ0ZAnWHnS47+S7LDoHf6J+oCbpuqFCcWEWNF8MMqff9yjfLsnM6cux+RZOdMoONjknN9Zm+4vOY3h3/IE0Z4FCWJCpchJkCEBB8SuQFAkjv3JovV8qa8Pt+FX7/WBSiyorDajELFEjHqDYFNOvzv6HG24YMZpSadTQlzO/5Y6DC0v8IFWG1LoMYBKLUb+VTe3s9hveO3MzebCah6cym2m4iw2wTYZNLtJK/7paAdar+WkHtUU4bDKiTOqQIHNPr/pRVqnKPat2d/vZi02Lnk+ofyY7852Oz2P/glCm9FJAGh4SSWBouQGCRDii9BxXp0KsvrabJdBi+UugKFthSKLUUoNRFgkyFQuPDh6QTm+WlltsMdpVb9XrR2uYvgIu18JXYEKp2BIianfsIQlH631pv4qMKTWrDe59v3J99DHrb9tQ+qLQTUJksZNptS2GEOVFg8tZPXvYqa2Pa3G1w75zTaUfN3+d3+WQHxer1v39+jI+B9qiPDQQ0SpzWAQ9rc5AkBlN446v7s42uW1PxTv0BM+JvBJZ2/MpAN+MeTCI6kEBEqRmIUEO7T88p3Y7Dp9j9luvG6VtJpBTsBCsz6scKwD+lqX51N1r8dXekm6lnjxNlHa+kSTL477+EqN2ClkxAVHkCBPTcjzbr1rSJXbvFqJ8G9tXYEUWFHjpbbCTnrHASX1jpwYpTYShOlm7WsB1obPaTnKpjktXVWQlmlFYVqSwq1FmJUWxL3aizJsw1M2flq+5GmyfNo1jv022+1FBzYZkZ0NywhJU0mlGynuXBgpxlxbLNxl2kl8+o7DSaCszuMqPNNBqLze01F52vMXnSb1lr3Tm/WF3IP6smwT4sE3bLTrDsYxjZt/8NB7aHCYwzh/ZMaBPWZOiH7TI0abFcXnmzVfvYDBz+tPFB+e5H0wuX5nPN35kgvnJ/TWyGv+c3gmNPDcMoXy9yzpPBKpuAfSyEqAQgJHm6V146T7P58drobR5Jlx0WmeRfidW6KwtTOVmc6fpe73lPKL3MW3E1IOP5HWpvgf/WdPE9eX6GnFMtdCZS4i5Hr0retwGHkq0pPoNwVKHeSYp2jFOX2o6i2BzY7AWvtue1sxxt/o20UeXXZbvEHqp2BNTYk1tgIUc4kUWFDYSMT2GIHNDsBtbb8TvpgQc9hm7b/qcJmZMc2O6DJBqg3B7aZydBoMopmU+CgBdBoTI5uNh2saVxCYv8S4KARcGIJsMVoeGwbpR2q0UDA3Wswit26FA7rjqLRcGBliy731Fk94JQqcFxVjJPKIrSpSHFVBbiiRm+LfemTX6/2uSMXO+cDd+YCT2cB52b1Xpg8/lrj09w5I3RX52z6Zygp/c48n3fDvhiwX0bBLZWEb9oo/OIIjn/EV/8lP3ecGOYdm1RmLyL1b4GlfPS6v0F7Vq4nf1+lP7DSTdCZYdU5Y0Lr/flHy7xGyHzWKPLdKbBdhSh0l2K1J7CGBZSxgHIvoJwFlLhIUOxIoNSewCY3oMSec5G2ke/ZYV0T/EJb5ECgxF6IUnsSq+1JrHcGNjgBO9yACjse7VBK9Cq1ijlyssEJqLaWgl7RNltL0GAH7GACTbbAbhtglzmwywyoN6ZGtxuKsENfjL10HGjcxaTN1Fo/mr7dSMDdbTiKXfokmvUo7NYnZCcMgZO6QBsD+EwLOKpBB+t8HFEh0KYiwenFIuxT69Acfw3a5ve13ZwPXJjLf9F8uLD75PjYa43hHr65ZfNgsP/OwXfox/p5AxkmZYBlngg22SI4LJOAVQA4JfaNlVZ+DCftQys9tM722CrvWBtp31WR5yt5VhECFLgTX0XbXnyppBLj81wt3YdCtjeFZSwCOR4kCr1GkefOF+W5Dm3Nc+8MyXUdDM52Hdi+3FUwWuQmRqGTEMVOBKpcgeXWw8EZYV/MYHsR63PcOA0FLgJZoasIhc4Uip3EWO4wcrTAbqRytQNRU+TUO5bFXuH0PId2yDJ7EcqYJGqYQIUtISqzHd5W5tgXuo75LHi91eDmWnNCSMdhdUtIbDWmUG8kxi5joNbkRVxWyXw2rd6U4OwyARqNCOwwIHHIENhtQBI79EY21ut3xe8wGCjarcPpP6YhxQF1IT5VJnCBrmcu6q8afw2OL+hvu7oIaJ/Px615wKnF3T+6+r826B3hJ+nt51Z9vB1/oh+rrXwyS3MVIdQtksIwn4BJLgG7QsA2Y/C4/Fx59FXqvHxtb65L9ZdczfUHigOAbE/icLBye3no7NOhk7XxASMWGcFAug+BdG8h8vwkyPEWPk/2eaQ9WUeT4dbpvNyDlKxwE2O5C4E1bsByR+6d8fEsv6N/zfPgiwtZUqxwo1DkDqS5PHiptpblev+9Qmc+d60TUOwgQLmDCKV2woEcZof+ZB1NIbNDc4MVv3eLpRSbTElsMZGAbtOpMX02tkJVMjum1ZkJOQ1mwNYlJBqXSNBoSAi2mnQbTLazweKK2l4dvuAwQ4qDGkK0qgH7lYcnOi6OLOpvu6QCnFokwOcLgOPKT9smz3/tUGsTrtE+RlxjHu8Yi2toFhQNHVFfDzBWENAtEMKYLYNJjoBvnnbv45dnf09wMPtPscH9kYmh5LW0QBlyg4AsfyCJNVTlo9danKHfM5qkdfelWlds0HPf9DAg2YdEmi+FrGApEnw6x05/ryLTra+5xAcocCVQ6CZCgQtHmuz+cGyLTvZ7ODubxRUXeIlR4CnCShaQ4frEcfL8PI8+99VeeLGCOZNY6wpkOX73kpNPpoTZHbyFCdRYUthkIUK9JVBp0zfmUMXMjmk1ZgLOVvNR1JmS2G1Bt/H0bZa3QbNTf6jtqB7QwiBxnHYo1eGr42OHFve3nVcBTiwW4tJC4Mjr7FBaZ4Ql6mdFMp2jgg/Gry0s7HNfWAWolFDQWE6AwSZhVAIYLHsS9/LsF7gG3n/PP6I/NTxU8DAxGkgMB9JCgFR/0WCU++NMH5PL9YnW3VhuD6RbPf3+WK2kpBQV9DwlNQKI9yORGjSK+IDhZ0xm5YRjy5PKGgkr9Ady3Anke1Bge4qQ6nrXmB5L8O6Yk+7FFWf7iJHjRYHtDSS7PX0pU57lNbBitR+w3J1EsYcM+U48bozDj9fNSh2/nbnWmieuspaiylKMOhugzPrFSY12qApzPmejxShqzUjsHMvyD8bL26BpMuI2H6WL31okPtUEmtWGJ5K3+1T7287QH+hQFuLcYuCQctfr6VBabcJ4rceATpsgYvyaWtmttz5eM/JkfoUMi1YSUGbzoVoMKGd0XX55tpKSTerXCz2TuKt844jeiEQgMgpYGk4hOQpIDCGv+Lt9keBnf/98ghsfac5CsF2AVNvO1Mk2IoM4a5IigegAEinhQFwQ5yez5GnegkB2AJDFEiLHS4w8bwpJHg/HjvG0QyX7cMUZfmJkelPI8QYS3Z/aT56f4d1fVeQP5HmQWOkJ5DgPdrHYrB8kZsdJZx39oMR2UFhhK8M6axE22AKlEw71bFq5FZ9TZQVUmlMvVi+L4Ve+6RqMeXs+WUKnFUgc0gaaNEYmfs896v1tbXQOS0WAMyrAQfXXcIXSbeXYaH8JqF6guibXzWYVda+eXQPMKuJizvIhzGcPYd6yLuncoONj9TdmQuUf7fOfu9jn8A+5ZVIi/1wgMBkIiiYQGQPERAGRYdzNLNZXOYHePc/jAkRIZAmR6iZEgTuQat/Nnvw8wsI4jbHRwNJgIRIigMhg3rXJ4/Ik+Q1V54cAGd4kcnwlyGBxyTjnB2OnxljPu3Pj/TiSlAAxUnxFyPQDkjxeTmymeA8sLwgEsjwJFLCkdIGbiHP+/tQpD9v1/vxSe6GsjClBuQ2FKiZQYvMihqIdqsxWwKm0kWGdFYEt1rRjcV5Zetlqytt7gA7e9Sns16V7779/4zRpDrSd0AAOqArG+sVaNF+zoNzgEn8644qon9EBLD4lPjh+XYV9e+FHK5+MflQyjP9a0Y8ZWQ/xYfK9pzNDTqY77OLOM6nil1iUizrsywCXYsA1VwKPdBI+SWKEpQKh0UR3WNiAs5PP3aLgSBGiwiSICqSQQNf+PCnks4Bk+5Hqyc/FL3LgZHgsnYEnEBEpRliYUBjsfeUfkzXjhPk8mJEQLBxKDxYh1V+I7BAgxZd7fXw8yvfevJhAniQ+WIyEAAqpQUCsd7flZBux3j0umXRx24tEhhcBth+Q5jpYMFkzmVzngcJ1dDeFvQCrmCKscwBW/tOhspnPppXYCTjldjKssSVQy6Rrl8OvbF/ZbMZt2UOnIAwp7NEHtmp9v0I1MAbaPmUAe9UJnFQH9jBeM4diXCV3az0CNG8AGhfED5feuPEf9PW/hp1ofC/1dt+M2LPXP0i+vHsO+8v1qhu6KvUaRa0GdeSo6XbAsgqwLqVgv4KAcy4Jr3zALxPwieE1+fjcHiuN+EUO3qDLNGGRIkSEkogJIJHoTSHXG0h1Gjk2+bmwYnk3/JMB32gS/lEkwuKBgGj+xZCQl6vtISFP54VG8K7H06tgCIHYEBIZMUBs0LOocU2Y/4MFkSE8WXSYaGw8bSkQG/DspWY+f/+r70T5DvenBgApPgQy/OiVTCJJ9h2Z2PbHyfAeCFzuKRYXuYixwoFEkQOF1Y4Ae5JDFToKOKsdZVhlT6DaASi2erVD1VoK9jaN9XxR2GUI1OnyJkKI7TpDbQd1gWZNYixn1fQ6OZTZ5R4j7a8BzZsA44oMOjcArbPUFe2TwuQFm76pVdnWWad2gLtX5zB5ibFfMqh1ENBrAfTqJTCqpWC2noDlGiHsSyRgrQI8cohvPOIH3SffwyeOfyM0ld4GRQiNoLA0mEScH4UMXyDFhduTwHyRJWex777pkiJ84rkMYCWR8E6k4J0kRWAq4JlIDLnHCZs9E/rWsRL4+/3ihPywRCAoSoSwpQTiEoDwUN7ndJ1x4r7ht98PXiogIqNliIwkELNUiqgIYiQyTFAbFUnUB4b0j8VTEX6d0SlLgYQgEkmBAqQFSbAsFEjzJ26k+Q/VpPkNrU/35l0t8AeW+wK5rmLkOxNY7kyhxAXIcnrhUAmez6YVOAs4xS4yrHQkQXdXLGe++hPR1daClh22GEs/7DAGNup/71Db9Ida9+sBTVoEPtUCdmo/e30Sm9o3iUM6nYDWdRkYVyVgXJRA+zqgdx3QOg8wzr740moFGIdGwdgrhs4uEfS2i2BcJ4JZtQg2tQBzlUjmyOastVp66l35e3gkcL8MyAD84sQIiiYRHk4hiv7j+YqR5Q1Euz4ai2vcoh9Nt88mOM55gEumCM4Z5KhjGsl3ygHclwHeOYB3LuCVC3injcIrSQjfJDHCM4GgWOFDv7DHP0hh+MVxTkcuo8cphMQQiIgbRVwykJwBBEXwfcd1IUHPtybGA/GRMsQFC5AYRCEjDMgNB/LDgLwQgB0KpHuNDKazhMIsFolcDzEKPYF0txcOlerY87dcd+HICnfZWF6sjK5dOgy/8pRXYSPYS5d5NlhQ2E7nsoz4Ew61yWCgdbch0KhH4JAesF3/NVmh3K4/+VD7jpjUvg9ofSEF45oE2hclYJyTQPOMGJqfSaDeKoH6cTE0DkugeUgCxn4xtJvF0N8hhmkTYN4AWFQIT1uX9P7ov+NxSeAdD8oD/JOAwHgZQqMlWBomQXyAGNmBQKon906K/uX/tMrrn+e4EnAqAZxWAs4rAbvUvjibLF67YwngQI+xAdcCwHUFwFoBeGRJ4ZHC2+MWfWu6/H1pfBK/VvNNI3qC84CQZUBIBhCRAURnA4FxPbaTtUFh3XkR0QQ/PhGIi6adC0iJBDKXAtlLgZQAzoWYwJumyUE85IcDBcFAMZ0O8ewea2GOdns0PcuTRDGdvPUF1gcCOa7cjMn3GKfMjn+syQPYag/sYgLrjDn3x8eqlwxc/cQK2GMKnDCle7i6J3JUv2qMbvHctXoArdsyMMYcSgrtizJonZdA46wEGmek0GgTQ+OEBBpHJNA4JAXjgBT0tqd/FDDaSTw22TgcJG9XHmZk3xy3ON5OjwTBY684ShgQI0JkhAjRIeKxrS/VSyyLtOtco8++O9Umm5dlnTWcbbVsOMc2m5fjGnf/PTZb6Q3rgqEoi1zhEctcwW1mAecuM4847ZjFXW2fNvijjjyOfex3H3imC3I904Qn3VM4Nz1TiNM+8cPlwbHtE7m2cQICbs0KWTqcExTGPxEczrkTHsG9FRVGHIgP5oaMFZLZ7DdignszEwMFWcl+Q5kpfoPZdAKVnrvU8cafk1nPU1JZvKw0j6Flud68nDRWp5b8PWiKXHqd1rOorFJHTla5HZFdbPE0YHys1LrLZ7M1kV27ZCBrpymVVWF2z/vl2b9S9G4TWbq9gNYdKTRvjkLzcyk0L8ugeUEKjXNSqLdLofGZGBr0KnVMCsYxQKcd0Dok5ujsIVdYlf5we/spWOyWN71juj/yi3yuGhLZpRMW9kw7LKBXJcSl+6NQz45p8noFrxl6dzn5un2A+j0ZNL6UQv1zCdSvSqF+SQr181Ko/XOVGoujrgCaJ8UE4wixUW937yuP8Qr+zdG/I3TS6QM07kuhfksK9RsSqF2TQvWyBKr0KnUN0PwCUL82+pjRxtlpsq97osVCgYIfMLej44+ad0RX9AYBjUeAxgNA7QGgeg9Qvi4jND6XXlQ+NlD1fllX3V+Sr2+Qn69AwQ+wudw1VeceWaHzQHKBcUdyTe2WuG3ROV79PxqerJ1WeL9pav43j6ev4WJ6/n1r+bkKFPwoH6/60m1aLefoO6Wd594tevJoSsnT0ak1AkxtBKaW9ZbL6xUo+FHYSuw33q3se/BWE/DWVhH+UifElM1CvN0MvF09vFder0DBT/Lxll6zKbtkeGcrgbe38vGXRgne3gP8ZdPQVrqPXF6vQMFP8l49t27KQWBKPYV39wDvNlDklLpXt10oUPDTtNx9891GQfeUY8CU3cCU7fyTUzY+VZeXKVDws1i48/6HU5uFT97bQx75oP5F9V2Bgv81rJaW31u33npL/roCBQoUKFCgQMFvkP8G9wPMhIKtrSgAAAAASUVORK5CYII=";

  INTROS.particles = { dur: 3.8, async prepare() { const im = new Image(); im.src = LOGO_DOTS; await im.decode(); this.dots = im; }, make() {
    const { W, H, put } = stage, [g, clear] = canvas(), im = this.dots, cw = im.naturalWidth, ch = im.naturalHeight;
    const lw = min(W * 1.14, W < 760 ? 1e4 : W * 0.67, 1250), st = lw / cw, lh = ch * st, ox = (W - lw) / 2 + lw * 0.0235, oy = (H - lh) / 2;
    const c = document.createElement("canvas"); c.width = cw; c.height = ch;
    const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(im, 0, 0);
    const D = x.getImageData(0, 0, cw, ch).data, SYMBOLS = ["{", "}", "<", ">", "/", ";", "0", "1", "(", ")", "=", "#"], P = [], R = hypot(W, H) * 0.57;
    let seed = 77; const r = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) {
      const o = (j * cw + i) * 4; if (D[o + 3] < 121) continue;
      P.push({ x: ox + i * st, y: oy + j * st, a: r() * 2 * PI, r: R * (0.19 + r() ** 0.6 * 0.81), d: r() * 0.55, s: 0.6 + r() * 0.9, z: r(), v: 0.2 + r() * 0.95, c: `rgb(${D[o]},${D[o + 1]},${D[o + 2]})`, g: P.length % 7 ? 0 : SYMBOLS[floor(r() * 12)] });
    }
    const L = logoBox(), size = lw / L.box.w, logo = logoCopy(L.box), realLogo = $(".nav-logo-img");
    const lx = ox - L.box.x, ly = oy - (L.box.y + (L.box.h - L.box.w * ch / cw) / 2);
    /* the square <img> holds the logo at mid height: scale from its art's top left corner */
    logo.style.transformOrigin = `0 ${(L.box.h - L.box.w * ch / cw) / 2}px`;
    const parts = [".nav-shell", ".hero-meta", ".hero-name", ".hero-tagline", ".hero-badges", ".hero-actions", ".hero-card"].map($).concat(below()).map((e, i) => {
      const b = boxOf(e), sec = e.matches("section"); return { e, i, dx: sec || i === 0 ? 0 : (b.x + b.w / 2 - W / 2) * 0.35, dy: sec ? -70 : i === 0 ? 40 : (min(b.y + b.h / 2, H) - H / 2) * 0.35 };
    }), orb = $(".hero-blur-orb"), glyph = max(13, min(19, W / 40));

    return (t) => {
      clear(); const q = k(t, 2.35, 3.35, "out"), cx = W / 2, cy = H / 2, flat = W > H ? 0.58 : 1;
      if (t < 3.4) for (const p of P) {
        const m = k(t, 0.35 + p.d, 1.35 + p.d), an = p.a + t * p.s * 1.5 + m * 1.2, rr = p.r * (1.05 - 0.12 * t);
        let X = mix(cx + cos(an) * rr * (W > H ? 1 : 0.62), p.x, m), Y = mix(cy + sin(an) * rr * flat, p.y, m), al = min(1, t * 3) * (m < 1 ? 0.55 + 0.45 * m : 1);
        if (q) { const dx = p.x - cx, dy = p.y - cy, l = hypot(dx, dy) || 1; X += (dx / l * p.v * R + sin(p.a) * R * 0.17) * q; Y += (dy / l * p.v * R * 0.9 + cos(p.a) * R * 0.17) * q; al = 1 - q; }
        g.globalAlpha = al; g.fillStyle = p.c;
        if (p.g && m < 0.92 && !q) { g.font = `600 ${glyph * (1 - 0.4 * m)}px ui-monospace,Consolas,monospace`; g.fillText(p.g, X, Y); }
        else { const s = mix(2.2 + p.z * 2, st * 0.78, m); g.fillRect(X, Y, s, s); }
      }
      const f = k(t, 2.3, 3.05); move(logo, lx * (1 - f), ly * (1 - f), mix(size, 1, f), k(t, 1.75, 2.15)); put(realLogo, 0, 0, 1, 0);
      parts.forEach((o) => { const a = 2.62 + o.i * 0.05, p = k(t, a, a + 0.6, "out"); put(o.e, -o.dx * (1 - p), -o.dy * (1 - p), o.dx ? mix(0.78, 1, p) : 1, p); });
      if (orb) { touched.add(orb); orb.style.opacity = 0.9 * k(t, 2.7, 3.5); }
    };
  } };

  /* ═══ 3. The ghost switches the light on ═════════════════════ */
  const BODY = "M22 58C22 34 34 20 50 20C66 20 78 34 78 58C78 66 78.5 72 79.75 77.25C81 82.5 83 87 86 92C78 96 73 92 69 88C65 96 57 96 50 88C44 96 36 96 31 88C27 93 21 95 14 91C17 86 19 81.5 20.25 76.4C21.5 71.25 22 65.5 22 58Z";
  const GHOST = (dark) => `<svg viewBox="0 0 100 120"><path d="${BODY}" fill="${dark ? "#dde4fb" : "#eef2ff"}" stroke="${dark ? "#818cf8" : "#6366f1"}" stroke-width="2.6"/><ellipse cx="30" cy="60" rx="4.5" ry="2.8" fill="#fbb6ce"/><ellipse cx="70" cy="60" rx="4.5" ry="2.8" fill="#fbb6ce"/><g data-n="eyes"><circle cx="39" cy="47" r="4.4" fill="#1e1b4b"/><circle cx="61" cy="47" r="4.4" fill="#1e1b4b"/><circle cx="40.4" cy="45.4" r="1.5" fill="#fff"/><circle cx="62.4" cy="45.4" r="1.5" fill="#fff"/></g><g fill="none" stroke="#1e1b4b" stroke-width="2.6"><circle cx="39" cy="47" r="10"/><circle cx="61" cy="47" r="10"/><path d="M49 46q1-1.5 2 0"/></g><path d="M45 61q5 4 10 0" fill="none" stroke="#1e1b4b" stroke-width="2.4" stroke-linecap="round"/><g data-n="torch"><path d="M74 70L88 66" stroke="#6366f1" stroke-width="9" stroke-linecap="round"/><path d="M74 70L88 66" stroke="#eef2ff" stroke-width="4.5" stroke-linecap="round"/><path d="M84 61l16-5 3 9-16 5z" fill="#2563eb"/><path d="M99 53l7-2 5 15-7 2z" fill="#22d3ee"/></g></svg>`;
  /* a smooth path through [time, x, y] stops */
  const along = (P, t) => { let i = 0; while (i < P.length - 2 && t > P[i + 1][0]) i++; const [a, x, y] = P[i], [b, X, Y] = P[i + 1], p = k(t, a, b, "soft"); return [mix(x, X, p), mix(y, Y, p)]; };

  INTROS.ghost = { dur: 3.7, make() {
    const { W, H, add } = stage, G = clamp(min(W, H * 1.5) * 0.15, 118, 210), u = G / 100, R = clamp(hypot(W, H) * 0.105, 105, 210);
    const room = add("si-room");
    layer.insertAdjacentHTML("beforeend", '<svg class="si-art" aria-hidden="true"><path fill="#fde68a"/><path stroke="#94a3b8" stroke-width="3.5" fill="none"/><circle r="10" fill="#fbbf24"/></svg>');
    const [beam, cord, knob] = layer.lastChild.children, gh = add("si-ghost", GHOST(root.getAttribute("data-theme") === "dark")), eyes = gh.querySelector("[data-n=eyes]"), torch = gh.querySelector("[data-n=torch]");
    gh.style.width = G + "px";

    /* what the torch finds: the name and the portrait, in reading order, if they are on the screen */
    const mid = (e, w) => { const b = e === $(".hero-name") ? textBox(e) : boxOf(e); return [b.x + b.w * w, b.y + b.h / 2]; };
    const photo = mid($(".hero-profile"), 0.5); let first = mid($(".hero-name"), 0.5), second = photo;
    if (first[1] > H * 0.92) first = mid($(".nav-logo-img"), 0.5);
    /* the ghost hovers under the light, inside the screen */
    const under = ([x, y], way) => [clamp(x + way * G * 0.75 - G / 2, 6, W - G * 1.15), clamp(y + R * 0.75, H * 0.12, H - G * 1.02)];
    const A = under(first, first[0] < W / 2 ? 1 : -1), B = under(second, -0.35), kx = W < 760 ? W - 34 : min(W - 60, boxOf($(".hero-card")).x + boxOf($(".hero-card")).w - 10), ky = clamp(H * 0.42, 190, 400);
    const C = [kx - G * 1.12, ky - G * 0.7];
    /* where the page's own ghost will read: this one flies there and the two change places */
    const mine = window.ReadingGhost, cardBox = boxOf($(".hero-card")), seat = mine && mine.seatNear ? mine.seatNear({ x: cardBox.x + cardBox.w * 0.88, y: cardBox.y }) : null;
    const end = seat ? { s: seat.size / G, x: seat.x - seat.size / 2, y: seat.y + 1 - 0.92 * seat.size } : { s: 0.6, x: W * 0.7, y: -G };
    const path = [[0, -G * 1.1, H * 0.72], [0.55, W * 0.16, H * 0.6], [1.05, ...A], [1.65, ...B], [2.3, ...C], [2.55, C[0], C[1] + G * 0.13], [2.8, C[0], C[1] - G * 0.06], [3.5, end.x, end.y]];
    const light = [[0, -R * 0.5, H * 0.62], [0.55, W * 0.3, H * 0.55], [1.05, ...first], [1.7, ...second], [2.3, kx - G * 0.35, ky - 20], [9, kx - G * 0.35, ky - 20]];
    const left1 = first[0] < A[0] + G / 2 ? -1 : 1, left2 = second[0] < B[0] + G / 2 ? -1 : 1, full = hypot(W, H) * 1.35;
    stage.handOver = () => { if (seat && mine.takeSeat) mine.takeSeat(seat); };

    return (t) => {
      const [gx, gy] = along(path, t), [lx, ly] = along(light, t), sit = k(t, 2.8, 3.5), s = mix(1, end.s, sit), bob = sin(t * 7) * G * 0.045 * (1 - sit), on = t > 2.5;
      const f = mix(mix(mix(1, left1, k(t, 0.6, 0.8)), left2, k(t, 1.2, 1.4)), 1, k(t, 1.85, 2.05));     /* it turns to face the light */
      const r = max(1, on ? mix(R, full, k(t, 2.52, 3.15, "in")) : R * k(t, 0.1, 0.5, "back"));
      room.style.background = `radial-gradient(circle ${r * 1.35}px at ${lx}px ${ly}px,rgba(253,230,138,${on ? 0.12 * (1 - k(t, 2.5, 3)) : 0.16}) 0,rgba(253,230,138,0) 55%,rgba(3,7,20,.975) 100%)`;
      room.style.opacity = t >= 3.2 ? 0 : 1;
      const px = gx + G * (0.5 + 0.24 * f), py = gy + G * 0.7 + bob, turn = clamp(atan2(ly - py, max(30, (lx - px) * (f < 0 ? -1 : 1))), -1.25, 0.5) * (t > 2.1 ? 1 - k(t, 2.1, 2.3) : 1);
      const tx = px + 33 * u * f * cos(turn), ty = py + 33 * u * sin(turn), an = atan2(ly - ty, lx - tx), w = R * 0.88;
      beam.setAttribute("d", `M${tx} ${ty}L${lx - sin(an) * w} ${ly + cos(an) * w}L${lx + sin(an) * w} ${ly - cos(an) * w}Z`);
      beam.style.opacity = on || hypot(lx - tx, ly - ty) < w ? 0 : 0.07 * k(t, 0.2, 0.5);
      const kY = mix(-60, ky, k(t, 1.5, 2.1, "back")) + G * 0.13 * sin(PI * k(t, 2.3, 2.75, "linear")) - (ky + 80) * k(t, 2.8, 3.3, "in");
      cord.setAttribute("d", `M${kx} ${min(-20, kY - H)}V${kY}`); knob.setAttribute("cx", kx); knob.setAttribute("cy", kY + 6);
      torch.style.transformOrigin = "74px 70px"; torch.style.transform = `rotate(${turn * 180 / PI + 15}deg)`; torch.style.opacity = 1 - k(t, 2.75, 3);
      eyes.style.transform = `translate(${clamp((lx - gx - G / 2) * f / 160, -1, 1) * 1.6}px,${clamp((ly - gy - G / 2) / 200, -1, 1) * 1.5}px)`;
      gh.style.transform = `translate(${gx + G / 2 * (1 - f) * s}px,${gy + bob}px) scale(${s * f},${s}) rotate(${sin(t * 5) * 4 * (1 - sit)}deg)`;
    };
  } };

  /* ═══ Player ═════════════════════════════════════════════════ */
  let raf = 0, over = false, handOver = false;
  const STOP = ["pointerdown", "wheel", "touchmove", "keydown"], intro = INTROS[name];

  function finish() {
    if (over) return; over = true;
    cancelAnimationFrame(raf); STOP.forEach((n) => removeEventListener(n, skip, true)); removeEventListener("resize", skip);
    undo.forEach((f) => f());
    touched.forEach((e) => { e.style.transform = e.style.opacity = e.style.transformOrigin = ""; if (!e.getAttribute("style")) e.removeAttribute("style"); });
    const inner = $(".hero-inner"); if (inner) inner.classList.add("visible");
    root.removeAttribute("data-intro"); root.removeAttribute("data-intro-on");
    if (handOver && stage.handOver) stage.handOver();
    layer.classList.add("is-out"); setTimeout(() => layer.remove(), 220);
  }
  function skip(e) {
    if (e && e.type === "keydown" && (e.ctrlKey || e.metaKey || e.altKey || e.key === "Shift")) return;
    finish();
  }

  async function start() {
    const wait = (p, ms) => Promise.race([Promise.resolve(p).catch(() => {}), new Promise((r) => setTimeout(r, ms))]);
    const ready = [document.fonts && document.fonts.ready, ...[".nav-logo-img", ".hero-profile img"].map((s) => { const i = $(s); return i && i.decode ? i.decode().catch(() => {}) : 0; })];
    await wait(Promise.all(ready), 1800);
    if (intro.prepare) await intro.prepare();
    while (document.hidden) await new Promise((r) => document.addEventListener("visibilitychange", r, { once: true }));
    if (over || !root.hasAttribute("data-intro")) return;
    if (scrollY > 10) { finish(); return; }              /* the browser restored an earlier position */

    stage.W = innerWidth; stage.H = innerHeight;
    document.body.append(layer);
    root.setAttribute("data-intro-on", "");              /* visible from here on, so the page can be measured as it will look */
    const draw = intro.make(), btn = document.createElement("button");
    btn.type = "button"; btn.className = "si-skip"; btn.textContent = "Skip intro"; layer.append(btn);
    draw(0); if (window.SiteIntroSeen) window.SiteIntroSeen();
    STOP.forEach((n) => addEventListener(n, skip, { capture: true, passive: true })); addEventListener("resize", skip);

    let t = 0, last = 0;
    const seek = window.__introSeek;                     /* tests freeze a moment */
    const frame = (n) => {
      if (over) return;
      t += last ? min(0.05, (n - last) / 1000) : 0; last = n;
      try { if (t >= intro.dur) { draw(intro.dur); handOver = true; finish(); return; } draw(t); }
      catch (e) { finish(); throw e; }
      raf = requestAnimationFrame(frame);
    };
    if (seek) seek({ draw, finish: () => { handOver = true; finish(); }, dur: intro.dur }); else raf = requestAnimationFrame(frame);
  }
  if (!intro) finish(); else start().catch((e) => { finish(); if (window.console) console.warn("Intro skipped:", e); });
})();
