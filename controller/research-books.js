/* ── Research as bound volumes ──────────────────────────────────
   Every published entry of portfolioData.research is a 3D book. The
   cover opens, then the pages turn one at a time and carry everything
   the publication record holds: title, authors, venue, facts, finding,
   methods, contribution, full abstract, keywords, links and citation.

   Source of the text: the record that controller/research.js renders
   into #research-list. It stays in the document as the fallback and is
   hidden only while the books are active (#research.is-books).

   Page turn: during a turn the leaf is cut into vertical strips laid
   along a curve, so the paper bends; each strip is shaded by its angle
   and the leaf casts a shadow on the pages below. The same function
   drives the buttons, the arrow keys and dragging a page by hand.
   Text is flowed into pages by measuring, so nothing is cut off.

   Optional per entry, `cover`: { art, caption, color }, see artFor().
   Styles: view/css/research-books.css. No library.
   ──────────────────────────────────────────────────────────── */
(function () {
  "use strict";

  const section = document.getElementById("research");
  const listEl = document.getElementById("research-list");
  const reduce = () => !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const el = (cls, html, tag) => { const d = document.createElement(tag || "div"); d.className = cls; if (html) d.innerHTML = html; return d; };
  const many = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join("");
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const COLORS = [["#2563EB", "#fff"], ["#E8EDF5", "#0F172A"], ["#0F2A4A", "#fff"], ["#0E7490", "#fff"], ["#CFE8F5", "#0F172A"]];

  /* ── Covers ──────────────────────────────────────────────── */
  /* rings: `core` filled + the rest of `total` hollow · dots: `count` dots ·
     waves: folded cloth · default: a dot pattern sized by the title */
  function artFor(pub) {
    const a = (pub.cover && pub.cover.art) || {};
    const at = (i, n, r) => { const t = (i / n) * Math.PI * 2 - Math.PI / 2; return [(Math.cos(t) * r).toFixed(1), (Math.sin(t) * r).toFixed(1)]; };
    if (a.type === "rings") {
      const rest = a.total - a.core;
      return many(a.core, (i) => { const p = at(i, a.core, 44); return '<path d="M0 0L' + p.join(" ") + '" stroke="currentColor" opacity=".45"/>'; }) + '<circle r="10" fill="currentColor"/>' +
        many(a.core, (i) => { const p = at(i, a.core, 44); return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="6" fill="currentColor"/>'; }) +
        many(rest, (i) => { const p = at(i, rest, 78); return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="4" fill="none" stroke="currentColor" stroke-width="1.5"/>'; });
    }
    if (a.type === "waves") {
      return many(15, (k) => {
        let d = "";
        for (let x = -104; x <= 104; x += 8) d += (d ? "L" : "M") + x + " " + ((k - 7) * 10 + Math.sin(x / 27 + k * 0.33) * 13 * Math.cos(k / 5)).toFixed(1);
        return '<path d="' + d + '" fill="none" stroke="currentColor" stroke-width="2"/>';
      });
    }
    const n = a.type === "dots" ? a.count : 60 + (pub.title.length % 60), step = 83 / Math.sqrt(n);
    return many(n, (i) => {
      const r = step * Math.sqrt(i + 0.5), t = i * 2.39996;
      return '<circle cx="' + (Math.cos(t) * r).toFixed(1) + '" cy="' + (Math.sin(t) * r).toFixed(1) + '" r="' + (step * 0.36).toFixed(2) + '" fill="currentColor"/>';
    });
  }

  function shortVenue(p) {
    const m = /\(([A-Z][A-Z0-9-]+)\)/.exec(p.venue || "");
    if (m) return m[1];
    return [p.venue, p.venueDetail].find((v) => v && v.length <= 18) || p.publisher || p.type || "";
  }
  const shortTitle = (t) => (t.indexOf(":") > 20 ? t.slice(0, t.indexOf(":")) : t);
  function when(p) {
    const d = /^(\d{4})-(\d{2})/.exec(p.date || "");
    return d ? MONTHS[d[2] - 1] + " " + d[1] : p.year ? String(p.year) : p.type || "";
  }

  /* ── Content → pages ─────────────────────────────────────── */
  /* `fits(html)` says whether html fits one page. */
  function paginate(pub, record, citation, fits) {
    const q = (s) => { const n = record && record.querySelector(s); return n ? n.outerHTML : ""; };
    const items = (label, list) => (list && list.length ? "<h4>" + label + "</h4><ul>" + list.map((x) => "<li>" + esc(x) + "</li>").join("") + "</ul>" : "");
    const pages = [];
    const put = (blocks) => {           /* keep blocks together while they fit */
      let cur = "";
      blocks.filter(Boolean).forEach((b) => { if (cur && !fits(cur + b)) { pages.push(cur); cur = b; } else cur += b; });
      if (cur) pages.push(cur);
    };
    const flow = (first, text) => {     /* running text, broken between words */
      let words = text.split(/\s+/), head = first;
      while (words.length) {
        let lo = 1, hi = words.length;
        while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (fits(head + "<p>" + esc(words.slice(0, mid).join(" ")) + "</p>")) lo = mid; else hi = mid - 1; }
        pages.push(head + "<p>" + esc(words.slice(0, lo).join(" ")) + "</p>");
        words = words.slice(lo); head = "";
      }
    };

    put(['<p class="rb-type">' + esc(pub.type || "Publication") + '</p><h3 class="rb-title">' + esc(pub.title) + "</h3>", q(".pub-authors"), q(".pub-venue"), q(".pub-facts")]);
    if (pub.tldr) put(['<h4>Key finding</h4><p class="rb-finding">' + esc(pub.tldr) + "</p>"]);
    put([items("Methods", pub.methods), items("My contribution", pub.contribution)]);
    const keys = pub.keywords && pub.keywords.length ? "<h4>Keywords</h4><p>" + pub.keywords.map(esc).join(", ") + "</p>" : "";
    if (pub.abstract) {
      flow("<h4>Abstract</h4>", pub.abstract);
      if (keys && fits(pages[pages.length - 1] + keys)) pages[pages.length - 1] += keys; else if (keys) pages.push(keys);
    } else if (keys) pages.push(keys);
    const links = record ? Array.from(record.querySelectorAll(".pub-actions a")).map((a) => a.outerHTML).join("") : "";
    put([links ? '<h4>Read the paper</h4><div class="rb-links">' + links + "</div>" : "",
      citation ? '<h4>Cite (APA)</h4><p class="rb-apa">' + esc(citation) + '</p><button type="button" class="pub-btn rb-copy">Copy citation</button><span class="rb-copied" role="status"></span>' : ""]);
    return pages;
  }

  window.ResearchBooks = { paginate: paginate, shortTitle: shortTitle, shortVenue: shortVenue };

  /* ── Page-turn geometry ──────────────────────────────────── */
  const STRIPS = 18;
  /* t: 0 = flat on the right, 1 = flat on the left. The outer edge leads
     while the page is lifted and trails while it settles. */
  function curve(t, w) {
    const base = -Math.PI * t, bend = Math.sin(2 * Math.PI * t) * 0.62 + Math.sin(Math.PI * t) * 0.16, sw = w / STRIPS, out = [];
    let x = 0, z = 0;
    for (let k = 0; k < STRIPS; k++) {
      const a = clamp(base - bend * ((k + 0.5) / STRIPS - 0.32) * 1.5, -Math.PI, 0);
      out.push({ x: x, z: z, a: a });
      x += Math.cos(a) * sw; z += -Math.sin(a) * sw;
    }
    return out;
  }
  window.ResearchBooks.curve = curve;

  function init() {
    const RR = window.ResearchRecord;
    if (!section || !listEl || !RR || typeof portfolioData === "undefined" || !window.ResizeObserver ||
      !(window.CSS && CSS.supports && CSS.supports("transform-style", "preserve-3d"))) return;
    const pubs = RR.sort((portfolioData.research || []).filter((p) => p && p.title && String(p.status || "").toLowerCase() !== "ongoing"));
    if (!pubs.length) return;

    const root = el("rb");
    const desk = el("rb-desk");
    const nav = el("rb-nav");
    nav.innerHTML = '<button type="button" class="rb-btn" data-go="-1">Previous</button><span class="rb-count" aria-live="polite"></span>' +
      '<button type="button" class="rb-btn" data-go="1">Next</button><button type="button" class="rb-btn" data-close>Close</button>';
    root.append(desk, nav);
    listEl.parentNode.insertBefore(root, listEl);
    section.classList.add("is-books");
    const prevB = nav.querySelector('[data-go="-1"]'), nextB = nav.querySelector('[data-go="1"]'), closeB = nav.querySelector("[data-close]"), count = nav.querySelector(".rb-count");

    const books = pubs.map((pub, i) => {
      const col = (pub.cover && pub.cover.color) || COLORS[i % COLORS.length];
      const node = el("rb-book", "", "article");
      node.style.setProperty("--c", col[0]); node.style.setProperty("--t", col[1]);
      const title = esc(shortTitle(pub.title)), art = artFor(pub);
      node.innerHTML =
        '<div class="rb-floor"></div><div class="rb-back"></div><div class="rb-spine"></div><div class="rb-edge"></div>' +
        '<div class="rb-page rb-right" inert></div><div class="rb-page rb-left" inert hidden></div>' +
        '<button type="button" class="rb-cover" aria-expanded="false" aria-label="Open: ' + esc(pub.title) + '">' +
        '<span class="rb-out"><span class="rb-top"><span>' + esc(shortVenue(pub)) + "</span><span>" + esc(when(pub)) + '</span></span><svg viewBox="-105 -89 210 178" aria-hidden="true">' + art + "</svg>" +
        '<span class="rb-name">' + title + "</span>" + (pub.cover && pub.cover.caption ? '<span class="rb-cap">' + esc(pub.cover.caption) + "</span>" : "") + "</span>" +
        '<span class="rb-in"><svg viewBox="-105 -89 210 178" aria-hidden="true">' + art + "</svg></span></button>";
      desk.appendChild(node);
      return { pub: pub, node: node, cover: node.querySelector(".rb-cover"), L: node.querySelector(".rb-left"), R: node.querySelector(".rb-right"), pages: null, key: "", at: 0 };
    });

    let W = 0, bw = 350, bh = 482, single = false, cur = 0, open = -1, px = 0, py = 0, turning = null, busy = false, queued = 0;
    const filterHost = document.getElementById("research-filters");
    const shown = () => { const f = (filterHost && filterHost._researchFilter) || "all"; return books.filter((b) => f === "all" || RR.categoryOf(b.pub) === f); };

    /* Two-page spreads on wide screens; on phones only the right page is
       used, so the backs of the leaves stay blank. */
    const last = (b) => (single ? b.pages.length - 1 : b.pages.length >> 1);
    const faceR = (b, s) => (single ? s : 2 * s);
    const faceL = (b, s) => (single ? -1 : 2 * s - 1);
    const face = (b, i) => (i >= 0 && b.pages[i] ? '<div class="rb-body">' + b.pages[i] + '</div><span class="rb-no">' + (i + 1) + "</span>" : "");

    function build(b) {
      const key = bw + "x" + bh + single;
      if (b.key === key) return;
      const probe = el("rb-page rb-probe", '<div class="rb-body"></div><span class="rb-no">1</span>');
      root.appendChild(probe);
      const body = probe.firstChild;
      b.pages = paginate(b.pub, document.getElementById("pub-" + b.pub.key), RR.apa(b.pub), (html) => { body.innerHTML = html; return body.scrollHeight <= body.clientHeight + 1; });
      probe.remove();
      b.key = key; b.at = Math.min(b.at, last(b));
      paint(b);
    }
    function paint(b) {
      const L = face(b, faceL(b, b.at)), R = face(b, faceR(b, b.at));
      b.L.innerHTML = L; b.R.innerHTML = R;
      b.L.hidden = !L; b.R.classList.toggle("is-blank", !R);
      stack(b, b.at);
    }
    /* Sheets piled on each side */
    function stack(b, s) {
      const pile = (n, dir) => many(Math.min(n, 4), (i) => (i ? "," : "") + dir * (2 * i + 1) + "px " + (i + 1) + "px 0 #fff," + dir * (2 * i + 2) + "px " + (i + 1) + "px 0 #cbd3df") || "none";
      b.L.style.boxShadow = pile(s, -1); b.R.style.boxShadow = pile(last(b) - s, 1);
    }

    function place() {
      const vis = shown();
      if (!vis.includes(books[cur])) cur = books.indexOf(vis[0]);
      const carousel = W < 700 || vis.length > 4, a = open >= 0 ? open : cur, ia = vis.indexOf(books[a]);
      books.forEach((b) => {
        const k0 = vis.indexOf(b), hit = k0 >= 0, o = books[open] === b, k = k0 - ia;
        let x = 0, s = 0.76, ry = -24, z = 0, op = 1;
        if (!hit) { op = 0; s = 0.5; }
        else if (o) { s = single ? 1 : Math.min(1, (W - 24) / (2 * bw + 20)); x = single ? 0 : (bw / 2) * s; ry = 0; z = 1; }
        else if (open >= 0) { const room = W - 2 * bw > 200 && Math.abs(k) < 3; x = (k < 0 ? -1 : 1) * (W / 2 - 62) - (Math.abs(k) > 1 ? Math.sign(k) * 34 : 0); s = 0.35; z = -60 - Math.abs(k) * 40; op = room ? 1 : 0; }
        else if (carousel) { x = k * bw * 0.68; s = k ? 0.6 : 0.84; op = Math.abs(k) > 2 ? 0 : k ? 0.6 : 1; }
        else { x = (k0 - (vis.length - 1) / 2) * Math.min(350, W / (vis.length + 0.1)); s = Math.min(0.78, W / (vis.length * bw * 1.12)); }
        b.node.style.transform = "translate3d(" + x + "px,0," + z + "px) scale(" + s + ") rotateX(" + (o ? 0 : 4 - py * 3) + "deg) rotateY(" + (o ? 0 : ry + px * 8) + "deg)";
        b.node.style.opacity = op; b.node.style.visibility = op ? "" : "hidden"; b.node.style.zIndex = o ? 20 : 10 - Math.abs(k);
        b.node.classList.toggle("is-open", o);
        b.L.inert = b.R.inert = !o;
        b.cover.setAttribute("aria-expanded", String(o));
        b.cover.setAttribute("aria-label", (o ? "Close: " : "Open: ") + b.pub.title);
        b.cover.inert = o && b.at > 0;
      });
      root.hidden = !vis.length;
      const b = books[open], n = b && b.pages.length;
      prevB.hidden = nextB.hidden = !b && !(carousel && vis.length > 1);
      closeB.hidden = !b;
      prevB.disabled = b ? b.at === 0 : ia <= 0; nextB.disabled = b ? b.at >= last(b) : ia >= vis.length - 1;
      const l = b && faceL(b, b.at) + 1, r = b && Math.min(faceR(b, b.at) + 1, n);
      count.textContent = b ? (l > 0 && r > l ? "Pages " + l + "–" + r : "Page " + r) + " of " + n : "Select a volume to open it";
    }

    /* ── Turning a leaf ────────────────────────────────────── */
    function beginTurn(b, to) {
      const fwd = to > b.at, lo = fwd ? b.at : to, hi = fwd ? to : b.at;
      const front = face(b, faceR(b, lo)), back = face(b, faceL(b, hi));
      const leaf = el("rb-leaf"); leaf.setAttribute("aria-hidden", "true"); leaf.inert = true;
      const sw = bw / STRIPS, strips = [];
      for (let k = 0; k < STRIPS; k++) {
        const s = el("rb-strip"); s.style.width = sw + 1 + "px";
        const f = el("rb-face", '<div class="rb-page">' + front + "</div><i></i>"), r = el("rb-face rb-face--back", '<div class="rb-page">' + back + "</div><i></i>");
        f.firstChild.style.left = -k * sw + "px"; r.firstChild.style.left = -(bw - (k + 1) * sw) + 1 + "px";
        s.append(f, r); leaf.appendChild(s);
        strips.push({ s: s, f: f.lastChild, r: r.lastChild });
      }
      /* the pages the leaf uncovers */
      const under = face(b, faceR(b, hi)), left = face(b, faceL(b, lo));
      b.R.innerHTML = under; b.R.classList.toggle("is-blank", !under);
      b.L.innerHTML = left; b.L.hidden = !left;
      const shR = el("rb-shade rb-shade--r"), shL = el("rb-shade rb-shade--l");
      b.node.append(shR, shL, leaf);
      turning = { b: b, from: b.at, to: to, fwd: fwd, t: fwd ? 0 : 1, leaf: leaf, strips: strips, shR: shR, shL: shL };
      setTurn(turning.t);
    }
    function setTurn(t) {
      const T = turning; T.t = t;
      const path = curve(t, bw);
      /* shade runs smoothly from strip to strip: blend at each joint */
      const dark = (a, amt, sign) => (amt * Math.pow(1 - Math.max(sign * Math.cos(a), 0), 1.2)).toFixed(3);
      const joint = (k) => (path[Math.max(0, k - 1)].a + path[Math.min(STRIPS - 1, k)].a) / 2;
      const ramp = (dir, a, b) => "linear-gradient(" + dir + ", rgba(15,23,42," + a + "), rgba(15,23,42," + b + "))";
      path.forEach((p, k) => {
        const st = T.strips[k], a0 = joint(k), a1 = joint(k + 1);
        st.s.style.transform = "translate3d(" + p.x.toFixed(2) + "px,0," + (p.z + 4).toFixed(2) + "px) rotateY(" + ((p.a * 180) / Math.PI).toFixed(2) + "deg)";
        st.f.style.background = ramp("90deg", dark(a0, 0.38, 1), dark(a1, 0.38, 1));
        st.r.style.background = ramp("270deg", dark(a0, 0.28, -1), dark(a1, 0.28, -1));
      });
      const up = Math.sin(Math.PI * t);
      T.shR.style.opacity = up * (1 - t * 0.6); T.shR.style.transform = "translateZ(3.5px) scaleX(" + clamp(1.1 - t * 0.9, 0.15, 1) + ")";
      T.shL.style.opacity = single ? 0 : up * (0.35 + t * 0.65); T.shL.style.transform = "translateZ(3.5px) scaleX(" + clamp(0.2 + t * 0.9, 0.15, 1) + ")";
      if (single) T.leaf.style.opacity = clamp((1 - t) * 3.2, 0, 1);
    }
    function endTurn(done) {
      const T = turning; if (!T) return;
      turning = null; T.b.at = done ? T.to : T.from;
      paint(T.b); T.leaf.remove(); T.shR.remove(); T.shL.remove(); place();
    }
    function run(target, ms) {
      const T = turning, t0 = T.t, start = performance.now();
      const dur = ms * Math.max(0.35, Math.abs(target - t0));
      busy = true;
      return new Promise((ok) => {
        const step = (now) => {
          if (turning !== T) return ok();
          const u = clamp((now - start) / dur, 0, 1), e = t0 === 0 || t0 === 1 ? u * u * (3 - 2 * u) : 1 - Math.pow(1 - u, 2);
          setTurn(t0 + (target - t0) * e);
          if (u < 1) return requestAnimationFrame(step);
          busy = false; endTurn(target === (T.fwd ? 1 : 0)); ok();
        };
        requestAnimationFrame(step);
      });
    }
    function turn(dir, ms) {
      const b = books[open]; if (!b) return Promise.resolve();
      if (busy) { queued = dir; return Promise.resolve(); }
      const to = b.at + dir;
      if (turning || to < 0 || to > last(b)) return Promise.resolve();
      if (reduce()) { b.at = to; paint(b); place(); return Promise.resolve(); }
      beginTurn(b, to); stack(b, to);
      return run(dir > 0 ? 1 : 0, ms || 1000).then(() => { if (queued) { const d = queued; queued = 0; return turn(d, 650); } });
    }

    /* ── Open / close ──────────────────────────────────────── */
    function openBook(i) {
      const go = () => { open = cur = i; build(books[i]); place(); };
      if (open >= 0 && open !== i) closeBook(false).then(go); else go();
    }
    function closeBook(focus) {
      const b = books[open]; if (!b) return Promise.resolve();
      if (turning) { endTurn(busy); busy = false; }     /* a turn under way is finished at once */
      queued = 0;
      let back = Promise.resolve();
      if (b.at > 0 && !reduce()) { beginTurn(b, 0); back = run(0, 480); }     /* the read pages fall back as one */
      return back.then(() => {
        b.at = 0; paint(b); open = -1; place();
        if (focus) b.cover.focus({ preventScroll: true });
      });
    }

    desk.addEventListener("click", (e) => {
      const copy = e.target.closest(".rb-copy");
      if (copy) {
        const text = RR.apa(books[open].pub), status = copy.nextElementSibling;
        const say = (m) => { status.textContent = m; };
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(() => say("Citation copied"), () => say("Copy is blocked. Select the text above."));
        else say("Copy is blocked. Select the text above.");
        return;
      }
      const c = e.target.closest(".rb-cover");
      if (!c || drag.moved) return;
      const i = books.findIndex((b) => b.cover === c);
      if (i === open) closeBook(true);
      else if (open < 0 && i !== cur && (W < 700 || shown().length > 4)) { cur = i; place(); }
      else openBook(i);
    });
    const step = (d) => {
      if (open >= 0) return turn(d);
      const vis = shown(), n = vis.indexOf(books[cur]) + d;
      if (vis[n]) { cur = books.indexOf(vis[n]); place(); }
    };
    nav.addEventListener("click", (e) => {
      const g = e.target.closest("[data-go]");
      if (g) step(+g.dataset.go); else if (e.target.closest("[data-close]")) closeBook(true);
    });
    root.addEventListener("keydown", (e) => {
      if (open < 0) return;
      if (e.key === "ArrowRight") turn(1); else if (e.key === "ArrowLeft") turn(-1); else if (e.key === "Escape") closeBook(true); else return;
      e.preventDefault();
    });

    /* ── Drag a page by hand (outer edge with a mouse, anywhere by touch) ─ */
    const drag = { on: false, x: 0, y: 0, dir: 0, moved: false, id: 0, v: 0, lx: 0 };
    desk.addEventListener("pointerdown", (e) => {
      drag.moved = false;
      if (busy || (e.pointerType === "mouse" && e.button)) return;
      if (open >= 0) {
        const page = e.target.closest(".rb-page");
        if (!page || e.target.closest("a, button")) return;
        const r = page.getBoundingClientRect(), left = page.classList.contains("rb-left");
        const edge = left ? e.clientX - r.left : r.right - e.clientX;
        if (e.pointerType === "mouse" && edge > 64) return;
        drag.side = single ? 0 : left ? -1 : 1;
        if (e.pointerType === "mouse") e.preventDefault();
      } else if (W >= 700 || e.pointerType === "mouse") return;
      drag.on = true; drag.dir = 0; drag.x = drag.lx = e.clientX; drag.y = e.clientY; drag.v = 0; drag.id = e.pointerId;
    });
    window.addEventListener("pointermove", (e) => {
      if (!drag.on || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x;
      drag.v = drag.v * 0.6 + (e.clientX - drag.lx) * 0.4; drag.lx = e.clientX;
      if (!drag.dir) {
        if (Math.abs(dx) < 7) return;
        drag.moved = true;
        if (open < 0) { drag.on = false; step(dx < 0 ? 1 : -1); return; }
        const b = books[open], d = dx < 0 ? 1 : -1;
        if ((drag.side && d !== drag.side) || b.at + d < 0 || b.at + d > last(b)) { drag.on = false; return; }
        drag.dir = d;
        if (!reduce()) beginTurn(b, b.at + d);
      }
      if (turning) { const p = clamp(Math.abs(Math.min(0, dx * drag.dir)) / (bw * (single ? 0.9 : 1.7)), 0, 1); setTurn(drag.dir > 0 ? p : 1 - p); }
    });
    ["pointerup", "pointercancel"].forEach((t) => window.addEventListener(t, (e) => {
      if (!drag.on || e.pointerId !== drag.id) return;
      drag.on = false;
      const d = drag.dir;
      if (!d) {                                       /* a tap on the outer edge turns the page */
        if (t === "pointerup" && open >= 0 && drag.side) turn(drag.side);
        return;
      }
      if (!turning) { if (t === "pointerup") turn(d); return; }
      const p = d > 0 ? turning.t : 1 - turning.t, done = t === "pointerup" && (p > 0.38 || drag.v * -d > 4);
      run(done === d > 0 ? 1 : 0, 700);
    }));
    desk.addEventListener("pointermove", (e) => {
      if (open >= 0 || e.pointerType !== "mouse" || reduce()) return;
      const r = desk.getBoundingClientRect();
      px = (e.clientX - r.left) / r.width - 0.5; py = (e.clientY - r.top) / r.height - 0.5; place();
    });

    if (filterHost) filterHost.addEventListener("click", (e) => {
      if (!e.target.closest(".pub-filter")) return;
      if (open >= 0 && !shown().includes(books[open])) { if (turning) { busy = false; endTurn(false); } books[open].at = 0; paint(books[open]); open = -1; }
      place();
    });

    function size() {
      const w = desk.clientWidth; if (!w || w === W) return;
      W = w; single = W < 700; bw = single ? Math.min(340, W - 44) : 350; bh = single ? 500 : 482;
      root.style.setProperty("--bw", bw + "px"); root.style.setProperty("--bh", bh + "px");
      if (turning) { busy = false; endTurn(false); }
      if (open >= 0) build(books[open]);
      place();
    }
    new ResizeObserver(size).observe(desk);
    size();
    /* web fonts change line breaks: lay the open book out again */
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { books.forEach((b) => { b.key = ""; }); if (open >= 0 && !turning) build(books[open]); });
    requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add("is-live")));
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
