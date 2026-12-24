/* ── Skills as blocks ───────────────────────────────────────────
   Every skill is a block whose height is its level. Choosing a project
   raises the skills it used; choosing a block lists where it was used.

   Data: window.portfolioSkills (controller/main.js). Links between
   skills and work are derived, never typed: a skill is linked only when
   a project's tags, tech stack or title, or a paper's methods, name it.
   The original cards stay as the fallback, hidden by .is-blocks.
   Styles: view/css/skill-blocks.css. No library.
   ──────────────────────────────────────────────────────────── */
(function () {
  "use strict";

  const LEVELS = { "Strong": 84, "Daily use": 60, "Intermediate": 36, "Academic": 14 };
  const ORDER = Object.keys(LEVELS);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  /* "Java" matches "Java 17" but not "JavaScript"; "HTML" matches "HTML5". */
  function names(skill, text) {
    const q = skill.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp("(^|[^A-Za-z0-9+#])" + q + "(?![A-Za-z+#])").test(text);
  }
  const short = (t) => t.split(/\s+[-–—|]\s+|:\s|\s\(/)[0];

  /* [{ title, url, skills: [...] }], case studies first */
  function works(skills, data, realWorld) {
    const used = (texts) => skills.filter((s) => texts.some((t) => names(s, t)));
    return (realWorld || []).map((p) => ({ title: short(p.title), url: "view/pages/project-detail.html?id=" + encodeURIComponent(p.id), own: true,
      skills: used([p.title].concat(p.tags || [], (p.techStack || []).flatMap((s) => s.items || []))) }))
      .concat((data.research || []).map((p) => ({ title: short(p.title), url: "#research", own: true, skills: used(p.methods || []) })))
      .concat((data.projects || []).map((p) => ({ title: short(p.title), url: p.repoUrl, skills: used([p.title].concat(p.tags || [])) })))
      .filter((w) => w.skills.length);
  }

  /* Chips: the works that show most, skipping those with the same skills. */
  function featured(list, max) {
    const seen = new Set();
    return list.filter((w) => w.title.length <= 50).map((w, i) => ({ w: w, i: i })).sort((a, b) => b.w.skills.length - a.w.skills.length || a.i - b.i).map((x) => x.w)
      .filter((w) => { const k = w.skills.join("|"); return !seen.has(k) && seen.add(k); }).slice(0, max);
  }

  window.SkillBlocks = { works: works, featured: featured };

  function init() {
    const section = document.getElementById("skills"), grid = document.getElementById("skills-grid"), groups = window.portfolioSkills;
    if (!section || !grid || !groups || !groups.length || typeof portfolioData === "undefined" || !window.ResizeObserver ||
      !(window.CSS && CSS.supports && CSS.supports("transform-style", "preserve-3d"))) return;
    const lv = (s) => (LEVELS[s.level] ? s.level : "Intermediate");
    const all = groups.flatMap((g) => g.skills.map((s) => s.name));
    const list = works(all, portfolioData, typeof realWorldProjects === "undefined" ? window.realWorldProjects : realWorldProjects);
    const chips = featured(list, 8);

    const root = document.createElement("div");
    root.className = "sb";
    root.innerHTML = '<div class="sb-chips" role="group" aria-label="Show the skills a project used">' + chips.map((w, i) => '<button type="button" class="sb-chip" data-w="' + i + '" aria-pressed="false">' + esc(w.title) + "</button>").join("") + "</div>" +
      '<div class="sb-field"><div class="sb-plane"></div></div><p class="sb-say" aria-live="polite"></p>' +
      '<div class="sb-key">' + ORDER.filter((l) => groups.some((g) => g.skills.some((s) => lv(s) === l))).map((l) => '<div><b style="height:' + (LEVELS[l] / 2.4 + 4) + 'px"></b>' + esc(l) + "</div>").join("") + "</div>";
    grid.parentNode.insertBefore(root, grid);
    section.classList.add("is-blocks");
    const field = root.querySelector(".sb-field"), plane = root.querySelector(".sb-plane"), say = root.querySelector(".sb-say");
    let blocks = [], sel = null, up = false, width = 0;    /* sel: {work} or {skill} */

    function build() {
      const nar = field.clientWidth < 700, T = nar ? 118 : 104, sz = nar ? 112 : 98;
      const cols = (n) => (nar ? 3 : Math.max(2, Math.ceil(n / 3) > 3 ? Math.ceil(n / 3) : 3));
      const focus = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.k : null;
      plane.innerHTML = ""; blocks = [];
      const H0 = nar ? 0 : Math.max.apply(null, groups.map((g) => Math.ceil(g.skills.length / cols(g.skills.length)) * T));
      let ox = 0, oy = 0, w = 0, h = H0;
      groups.forEach((g) => {
        const c = cols(g.skills.length), rows = Math.ceil(g.skills.length / c), top = oy;
        /* tallest at the back, so no label is hidden */
        g.skills.slice().sort((a, b) => ORDER.indexOf(lv(a)) - ORDER.indexOf(lv(b))).forEach((s, i) => {
          const b = document.createElement("button");
          b.type = "button"; b.className = "sb-block"; b.dataset.k = s.name; b.setAttribute("aria-label", s.name + ", " + lv(s));
          b.style.cssText = "left:" + (ox + (i % c) * T) + "px;top:" + (top + Math.floor(i / c) * T) + "px;width:" + sz + "px;height:" + sz + "px";
          b.innerHTML = "<u></u><s></s><i></i><span>" + esc(s.name) + "</span>";
          plane.appendChild(b); blocks.push({ el: b, name: s.name, level: lv(s) });
        });
        plane.insertAdjacentHTML("beforeend", '<div class="sb-group" style="left:' + ox + "px;top:" + (top + rows * T + 5) + 'px">' + esc(g.title) + "</div>");
        if (nar) { oy += rows * T + 118; h = oy - 76; w = 3 * T; } else { ox += c * T + 22; w = ox - 22; }
      });
      const s = Math.min(1, field.clientWidth / (w * (nar ? 1.24 : 1.06)));
      plane.classList.toggle("is-narrow", nar);
      plane.style.width = w + "px"; plane.style.height = h + "px"; plane.style.setProperty("--s", s);
      field.style.height = (h * 0.78 + (nar ? 210 : 165)) * s + "px";
      if (focus) { const f = blocks.find((b) => b.name === focus); if (f) f.el.focus({ preventScroll: true }); }
    }

    function show() {
      const need = !sel ? null : sel.work ? sel.work.skills : [sel.skill];
      blocks.forEach((b) => {
        const on = !!need && need.includes(b.name), h = LEVELS[b.level];
        b.el.classList.toggle("is-on", on); b.el.classList.toggle("is-off", !!need && !on);
        b.el.setAttribute("aria-pressed", String(!!sel && sel.skill === b.name));
        b.el.style.setProperty("--h", (sel && sel.work ? (on ? h + 14 : 8) : h + (on ? 22 : 0)) + "px");
      });
      root.querySelectorAll(".sb-chip").forEach((c, i) => c.setAttribute("aria-pressed", String(!!sel && sel.work === chips[i])));
      const link = (w) => '<a href="' + esc(w.url) + '"' + (w.own ? "" : ' target="_blank" rel="noopener"') + ">" + esc(w.title) + "</a>";
      if (!sel) say.textContent = "Select a project to raise the skills it used, or a block to see where it was used.";
      else if (sel.work) say.innerHTML = "<strong>" + link(sel.work) + "</strong> used " + sel.work.skills.map(esc).join(", ");
      else {
        const u = list.filter((w) => w.skills.includes(sel.skill));
        say.innerHTML = "<strong>" + esc(sel.skill) + "</strong>, " + esc(blocks.find((b) => b.name === sel.skill).level) + (u.length ? ". Used in " + u.map(link).join(", ") : "");
      }
    }

    root.addEventListener("click", (e) => {
      const c = e.target.closest(".sb-chip"), b = e.target.closest(".sb-block");
      if (!c && !b) return;
      if (c) { const w = chips[+c.dataset.w]; sel = sel && sel.work === w ? null : { work: w }; }
      else sel = sel && sel.skill === b.dataset.k ? null : { skill: b.dataset.k };
      blocks.forEach((x) => x.el.style.removeProperty("--w"));
      show();
    });

    new ResizeObserver(() => { const w = field.clientWidth; if (!w || w === width) return; width = w; build(); if (up) show(); }).observe(field);
    /* the blocks rise once, when the section comes into view */
    const io = new IntersectionObserver((es) => {
      if (!es.some((e) => e.isIntersecting) || !blocks.length) return;
      io.disconnect(); up = true;
      blocks.forEach((b, i) => b.el.style.setProperty("--w", i * 0.025 + "s"));
      show();
    }, { threshold: 0.15 });
    io.observe(field);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
