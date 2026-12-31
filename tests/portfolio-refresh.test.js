/* Hero dots, inked headings, featured projects, the letter, the footer
   and the gallery packing. */
const fs = require("fs");
const path = require("path");
const root = path.join(__dirname, "..");
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");
const page = () => new DOMParser().parseFromString(read("index.html"), "text/html");

/* run a page script afresh against the current document */
function load(...files) {
  jest.isolateModules(() => files.forEach((f) => require(path.join(root, f))));
  if (document.readyState === "loading") document.dispatchEvent(new Event("DOMContentLoaded"));
}
const flush = async () => { for (let i = 0; i < 12; i++) await Promise.resolve(); };

describe("hero", () => {
  test("keeps the class hooks other scripts rely on, with one status line", () => {
    const doc = page();
    [".hero-left", ".hero-right", ".hero-name", ".hero-tagline", ".hero-badges", ".hero-actions",
      ".hero-card", ".hero-orbit", ".hero-profile", ".hero-highlight-stat-row"]
      .forEach((s) => expect(doc.querySelectorAll(s)).toHaveLength(1));
    expect(doc.querySelectorAll(".hero-meta")).toHaveLength(1);
    expect(doc.querySelector(".hero-meta").textContent.trim()).toBe("Open to roles in Software Development & Machine Learning");
    expect(doc.querySelectorAll(".hero-badges li")).toHaveLength(3);
    expect(doc.querySelectorAll(".hero-actions a")).toHaveLength(2);
    expect(doc.querySelector(".hero-profile img").getAttribute("fetchpriority")).toBe("high");
    expect([...doc.querySelectorAll(".clickable-stat")].map((a) => a.getAttribute("data-stat")).sort())
      .toEqual(["certificates", "projects", "research"]);
  });

  const dots = () => { document.body.innerHTML = ""; let api; jest.isolateModules(() => { api = require("../controller/hero-dots.js"); }); return api; };

  test("draws one dot for every piece of work and says so", () => {
    const api = dots();
    document.body.innerHTML = '<div class="hero-orbit"></div>';
    const box = api.render(document.querySelector(".hero-orbit"), { projects: 23, research: 3, certificates: 16 });
    const count = (k) => box.querySelectorAll(".hero-ring--" + k + " circle").length;
    expect([count("projects"), count("research"), count("certificates")]).toEqual([23, 3, 16]);
    expect(box.getAttribute("aria-label")).toBe("42 dots: 23 projects, 3 research works, 16 certifications");
  });

  test.each([
    [23, 3, 16], [40, 12, 30], [40, 30, 12], [120, 60, 90]
  ])("dots never touch at %i projects, %i research, %i certificates", (projects, research, certificates) => {
    const rings = dots().layout({ projects, research, certificates });
    rings.forEach((ring) => {
      const big = ring.size * 1.5;                      /* a picked-out ring grows */
      ring.dots.forEach((a, i) => ring.dots.slice(i + 1).forEach((b) => {
        expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(big);
      }));
      rings.filter((o) => o !== ring).forEach((o) => {
        expect(Math.abs(ring.r - o.r)).toBeGreaterThan((big + o.size) / 2);
      });
    });
  });
});

test("every section heading inks exactly one word", () => {
  const titles = [...page().querySelectorAll("h2.section-title")];
  titles.forEach((h) => expect(h.querySelectorAll(".ink")).toHaveLength(1));
  expect(titles.map((h) => h.querySelector(".ink").textContent))
    .toEqual(["Journey", "History", "Projects", "Publications", "strengths", "recognition", "Archive", "build"]);
});

describe("featured projects", () => {
  const project = (i, extra) => Object.assign({ id: "p" + i, title: "Project " + i, description: "About it", tags: ["A"] }, extra);
  function show(list) {
    document.body.innerHTML = '<div class="rw-solutions-section"><div class="fp" id="rw-projects-grid"></div></div>';
    window.realWorldProjects = list;
    load("controller/real-world-projects.js");
  }
  const all = (s) => [...document.querySelectorAll(s)];

  test.each([1, 2, 3, 6])("lays out %i project(s), the first one open", (n) => {
    show(Array.from({ length: n }, (_, i) => project(i)));
    expect(all(".fp-shot")).toHaveLength(n);
    expect(all(".fp-item")).toHaveLength(n);
    expect(all(".fp-item.is-on")).toHaveLength(1);
    expect(all('.fp-title[aria-expanded="true"]')).toHaveLength(1);
    expect(document.querySelector(".fp-pause").hidden).toBe(n < 2);
  });

  test("offers only the links a project has, and stars only above zero", () => {
    show([
      project(0, { repoUrl: "https://example.com/r" }),
      project(1, { liveUrl: "https://example.com/l", stars: 2 }),
      project(2, { stars: 0, forks: 0 })
    ]);
    const items = all(".fp-item");
    const labels = (li) => [...li.querySelectorAll(".fp-btn")].map((b) => b.textContent.trim());
    expect(labels(items[0])).toEqual(["Code", "Details"]);
    expect(labels(items[1])).toEqual(["Live Demo", "Details"]);
    expect(labels(items[2])).toEqual(["Details"]);
    expect(items[1].querySelector(".fp-stats")).not.toBeNull();
    expect(items[0].querySelector(".fp-stats")).toBeNull();
    expect(items[2].querySelector(".fp-stats")).toBeNull();
  });

  test("moves on by itself only while nothing says otherwise", () => {
    show([project(0), project(1)]);
    const { mayPlay } = window.FeaturedProjects;
    const idle = { count: 3, visible: true, hidden: false, hover: false, focus: false, paused: false, chosen: false, reduced: false };
    expect(mayPlay(idle)).toBe(true);
    ["hidden", "hover", "focus", "paused", "chosen", "reduced"].forEach((k) => {
      expect(mayPlay(Object.assign({}, idle, { [k]: true }))).toBe(false);
    });
    expect(mayPlay(Object.assign({}, idle, { visible: false }))).toBe(false);
    expect(mayPlay(Object.assign({}, idle, { count: 1 }))).toBe(false);
  });

  test("stops for good once the visitor picks a project", () => {
    show([project(0), project(1), project(2)]);
    all(".fp-title")[2].click();
    expect(all(".fp-item")[2].classList.contains("is-on")).toBe(true);
    expect(document.querySelector(".fp").classList.contains("is-still")).toBe(true);
    expect(document.querySelector(".fp-pause").hidden).toBe(true);
  });
});

describe("contact letter", () => {
  const CARD = '<div class="contact-form-card"><div class="contact-form-header"></div>' +
    '<div id="form-success" hidden></div><div id="form-error" hidden><span id="form-error-text"></span></div>' +
    '<form id="contact-form"><input id="contact-name" name="name"><input id="contact-email" name="email">' +
    '<textarea id="contact-message" name="message"></textarea><span id="char-count">0</span>' +
    '<button id="contact-submit" type="submit"><span class="contact-submit-label"></span></button></form></div>';
  const $ = (s) => document.querySelector(s);

  async function submit(reply, name = "Test Visitor") {
    document.body.innerHTML = CARD;
    window.fetch = jest.fn(reply);             /* nothing leaves the test */
    load("controller/letter-send.js", "controller/contact-form.js");
    $("#contact-name").value = name;
    $("#contact-email").value = "visitor@example.com";
    $("#contact-message").value = "A message long enough to send.";
    $("#contact-form").dispatchEvent(new Event("submit", { cancelable: true }));
    await flush();
  }
  const answer = (status) => () => Promise.resolve({ ok: status < 300, status });

  afterEach(() => { delete HTMLElement.prototype.animate; jest.useRealTimers(); delete window.LetterSend; });

  test("an accepted message is announced, cleared and can be followed by another", async () => {
    await submit(answer(200));
    expect($(".contact-form-card").classList.contains("is-sent")).toBe(true);
    expect($(".ls-live").textContent).toBe("Message sent! I'll get back to you soon.");
    expect($("#contact-name").value).toBe("");
    $(".ls-again").click();
    expect($(".contact-form-card").classList.contains("is-sent")).toBe(false);
    expect(document.activeElement).toBe($("#contact-name"));
  });

  test.each([404, 500, 503])("a %i answer is an error that keeps what was typed", async (status) => {
    await submit(answer(status));
    expect($("#form-error").hidden).toBe(false);
    expect($("#form-error-text").textContent).toContain("abtahibinislam2018@gmail.com");
    expect($("#form-success").hidden).toBe(true);
    expect($(".contact-form-card").classList.contains("is-sent")).toBe(false);
    expect($("#contact-name").value).toBe("Test Visitor");
  });

  test("so is a network failure", async () => {
    await submit(() => Promise.reject(new Error("offline")));
    expect($("#form-error").hidden).toBe(false);
    expect($(".contact-form-card").classList.contains("is-sent")).toBe(false);
  });

  test("the sheet shows what was typed as text, never as markup", async () => {
    jest.useFakeTimers();
    HTMLElement.prototype.animate = () => ({ cancel() {} });
    await submit(answer(200), '<img src=x onerror="alert(1)">');
    expect($(".ls-paper")).not.toBeNull();
    expect($(".ls-paper img")).toBeNull();
    expect($(".ls-paper").textContent).toContain("<img src=x");
    jest.advanceTimersByTime(4000);
    expect($(".ls-layer")).toBeNull();
    expect($(".ls-done").hidden).toBe(false);
  });
});

describe("footer", () => {
  test("stays put under the page only when it fits below the navigation", () => {
    document.body.innerHTML = "";
    load("controller/footer-lift.js");
    const { fits } = window.FooterLift;
    expect(fits(382, 900, 72)).toBe(true);
    expect(fits(828, 900, 72)).toBe(true);
    expect(fits(368, 420, 72)).toBe(false);
    expect(fits(0, 900, 72)).toBe(false);
  });

  test("links to the sections, the address and the profiles", () => {
    const footer = page().querySelector(".footer");
    expect([...footer.querySelectorAll(".footer-nav-link.nav-link")].map((a) => a.getAttribute("href")))
      .toEqual(["#home", "#projects", "#research", "#skills", "#contact"]);
    expect(footer.querySelector(".footer-mail").getAttribute("href")).toMatch(/^mailto:/);
    expect(footer.querySelectorAll(".footer-social-links .footer-social-btn")).toHaveLength(3);
  });

  test("its faded text still reads on the lightest part of the navy", () => {
    const css = read("view/css/footer.css");
    const alphas = [...css.matchAll(/(?:^|[\s{;])color:\s*rgba\(255,\s*255,\s*255,\s*([\d.]+)\)/g)].map((m) => +m[1]);
    const navy = [0x1e, 0x3a, 0x8a];
    const lum = (c) => c.map((v) => v / 255)
      .map((v) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)))
      .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
    expect(alphas.length).toBeGreaterThan(0);
    alphas.forEach((a) => {
      const text = navy.map((v) => 255 * a + v * (1 - a));
      expect((lum(text) + 0.05) / (lum(navy) + 0.05)).toBeGreaterThanOrEqual(4.5);
    });
    /* the shared social-* classes would otherwise paint brand tiles here */
    expect(css).toMatch(/\.footer \.footer-social-btn \{\s*background: none;/);
  });
});

test("the reading ghost has seats on the new parts and keeps off the numbers", () => {
  const js = read("controller/reading-ghost.js");
  const rule = (name) => new RegExp(name + ': "([^"]+)"').exec(js)[1];
  expect(rule("perches")).toContain(".fp-screen");
  expect(rule("perches")).toContain("footer.is-uncovered");
  expect(rule("perches")).not.toMatch(/\.rw-card|\.hero-card/);
  expect(rule("avoid")).toContain(".hero-highlight-stat-row");
  expect(rule("scope")).toContain("footer:not(.is-covered)");
});

test("the gallery packing leaves no hole for one to twelve photos", () => {
  const js = read("controller/gallery.js");
  const pack = new Function("return " + js.slice(js.indexOf("function pack("), js.indexOf('if ("ResizeObserver" in window)')))();
  const shapes = [1.78, 0.75, 1.33, 0.66, 2.2, 1, 1.5, 0.8];
  [3, 4].forEach((cols) => {
    for (let n = 1; n <= 12; n++) {
      for (let shift = 0; shift < shapes.length; shift++) {
        const items = Array.from({ length: n }, (_, i) => { const asp = shapes[(i * 3 + shift) % shapes.length]; return { asp, wide: asp >= 1.8 }; });
        const plan = pack(items, cols, 260, 16, 8);
        const ends = Array(cols).fill(0);
        plan.forEach((p) => {                      /* always into the lowest column */
          expect(p.row).toBe(Math.min(...ends));
          for (let c = p.col; c < p.col + p.span; c++) ends[c] = p.row + p.rows;
        });
        for (let c = 0; c < cols; c++) {
          let end = 0;
          plan.filter((p) => c >= p.col && c < p.col + p.span).sort((a, b) => a.row - b.row)
            .forEach((p) => { expect(p.row).toBe(end); end = p.row + p.rows; });
        }
      }
    }
  });
});

test("the gallery takes three columns when the owner's six photos would leave four half empty", () => {
  const js = read("controller/gallery.js");
  const cut = js.slice(js.indexOf("function pack("), js.indexOf('if ("ResizeObserver" in window)'));
  const { pack, blank } = new Function(cut + "; return { pack: pack, blank: blank };")();
  const shapes = [1.33, 1.34, 0.75, 1.29, 0.75, 1.29].map((asp, i) => ({ asp, wide: i === 0 }));
  const four = blank(pack(shapes, 4, 268, 16, 8), 4), three = blank(pack(shapes, 3, 362.7, 16, 8), 3);
  expect(four).toBeGreaterThan(0.2);
  expect(three).toBeLessThan(0.1);
  expect(js).toMatch(/blank\(plan, cols\) - blank\(fewer, cols - 1\) > 0\.08/);
});
