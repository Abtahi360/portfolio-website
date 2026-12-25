/**
 * Offline support: sw.js (service worker) and controller/offline.js.
 * The pure helpers come through module.exports; the worker itself is run
 * against small stand-ins for self / caches / fetch.
 */
const fs = require("fs");
const path = require("path");
const root = path.resolve(__dirname, "..");
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");
const sw = require("../sw.js");
const offline = require("../controller/offline.js");
const swSrc = read("sw.js");

const SITE = "https://site.example";
const PAGES = {
  "index.html": SITE + "/",
  "view/pages/project-detail.html": SITE + "/view/pages/project-detail.html"
};
const local = (url) => path.join(root, decodeURIComponent(new URL(url).pathname));
const tick = () => new Promise((r) => setTimeout(r, 0));

describe("Finding the files of a page", () => {
  test("stylesheets, icons, manifest, preloads, scripts and images; same origin only; ?v= kept", () => {
    const html = `
      <link rel="canonical" href="${SITE}/">
      <link rel="alternate" href="/llms.txt">
      <link rel="preconnect" href="https://lh3.googleusercontent.com">
      <link rel="icon" href="/favicon.ico">
      <link rel="manifest" href="/site.webmanifest">
      <link rel="preload" href="view/assets/fonts/a.woff2" as="font" crossorigin>
      <link rel="stylesheet" href="view/css/a.css?v=1&amp;x=2" onerror="this.href='/view/css/b.css'">
      <!-- <img src="view/assets/Images/commented.jpg"> -->
      <script src="controller/a.js?v=20261225"></script>
      <script>var s = '<img src="from-a-string.png">';</script>
      <script src="https://cdn.example.org/lib.js"></script>
      <img src="view/assets/Images/logo.webp" data-local-src="view/x.png" alt="">
      <img src="data:image/png;base64,AA==">
      <a href="view/assets/documents/Resume.pdf">CV</a>`;
    expect(sw.extractFromHtml(html, SITE + "/")).toEqual([
      SITE + "/favicon.ico",
      SITE + "/site.webmanifest",
      SITE + "/view/assets/fonts/a.woff2",
      SITE + "/view/css/a.css?v=1&x=2",
      SITE + "/controller/a.js?v=20261225",
      SITE + "/view/assets/Images/logo.webp"
    ]);
  });

  test("paths are resolved against the page they are in", () => {
    expect(sw.extractFromHtml('<script src="../../model/d.js"></script>', PAGES["view/pages/project-detail.html"]))
      .toEqual([SITE + "/model/d.js"]);
  });

  test("font files from url(...) in CSS; other urls ignored", () => {
    const css = `/* url("../assets/fonts/old.woff2") */
      @font-face { src: url("../assets/fonts/a.woff2") format("woff2"), url(../assets/fonts/b.woff) }
      .x { fill: url(#grad); background: url(data:image/svg+xml,<svg/>), url('../assets/Images/bg.png') }
      .y { src: url(https://fonts.example.org/c.woff2) }`;
    expect(sw.extractFromCss(css, SITE + "/view/css/design.css?v=1")).toEqual([
      SITE + "/view/assets/fonts/a.woff2",
      SITE + "/view/assets/fonts/b.woff"
    ]);
  });

  test("every local file named by the real pages and their CSS is on disk", () => {
    Object.entries(PAGES).forEach(([file, url]) => {
      const urls = sw.extractFromHtml(read(file), url);
      expect(urls.length).toBeGreaterThan(3);
      urls.forEach((u) => expect([u, fs.existsSync(local(u))]).toEqual([u, true]));
      urls.filter((u) => /\.css(\?|$)/.test(u)).forEach((u) => {
        sw.extractFromCss(fs.readFileSync(local(u), "utf8"), u)
          .forEach((f) => expect([f, fs.existsSync(local(f))]).toEqual([f, true]));
      });
    });
    const home = sw.extractFromHtml(read("index.html"), SITE + "/");
    expect(home.some((u) => u.includes("controller/offline.js"))).toBe(true);
    expect(home.some((u) => u.includes("view/css/offline.css"))).toBe(true);
  });
});

describe("Routing", () => {
  const route = (url, extra) => sw.routeFor(Object.assign({ method: "GET", url, mode: "no-cors", destination: "" }, extra), SITE);

  test.each([
    [SITE + "/", { mode: "navigate" }, "page"],
    [SITE + "/index.html?intro=code", { mode: "navigate" }, "page"],
    [SITE + "/view/pages/project-detail.html?id=x", { mode: "navigate" }, "page"],
    [SITE + "/view/pages/about.html", { mode: "navigate" }, "navigate"],
    [SITE + "/view/assets/documents/Resume.pdf", { mode: "navigate" }, "pdf"],
    [SITE + "/view/assets/documents/Resume.pdf", {}, "pdf"],
    [SITE + "/view/css/design.css?v=1", { destination: "style" }, "asset"],
    [SITE + "/model/portfolio-data.js", { destination: "script" }, "asset"],
    [SITE + "/view/assets/fonts/a.woff2", { destination: "font" }, "asset"],
    [SITE + "/view/assets/Images/a%20b.png", { destination: "image" }, "asset"],
    ["https://lh3.googleusercontent.com/d/abc=w900", { destination: "image" }, "remote"],
    [SITE + "/.netlify/functions/gallery?recursive=false", {}, "gallery"],
    [SITE + "/.netlify/functions/other", {}, "pass"],
    [SITE + "/sw.js", {}, "pass"],
    [SITE + "/sitemap.xml", {}, "pass"],
    ["https://www.youtube.com/embed/x", { mode: "navigate" }, "pass"],
    ["https://drive.google.com/thumbnail?id=x", { destination: "image" }, "pass"],
    [SITE + "/", { method: "POST", mode: "navigate" }, "pass"],
    [SITE + "/view/assets/Images/a.png", { range: true }, "pass"]
  ])("%s %p -> %s", (url, extra, expected) => {
    expect(route(url, extra)).toBe(expected);
  });
});

describe("Keeping and dropping", () => {
  const DAY = 24 * 60 * 60 * 1000;

  test("the copy lasts 30 days", () => {
    const now = 100 * DAY;
    expect(sw.MAX_AGE).toBe(30 * DAY);
    expect(sw.isExpired(now - 29 * DAY, now, sw.MAX_AGE)).toBe(false);
    expect(sw.isExpired(now - 31 * DAY, now, sw.MAX_AGE)).toBe(true);
    expect(sw.isExpired(0, now, sw.MAX_AGE)).toBe(true);
    expect(sw.isExpired(NaN, now, sw.MAX_AGE)).toBe(true);
  });

  test("pruning removes what is too old, then the oldest over the limit", () => {
    const now = 100 * DAY;
    const entries = [
      { url: "old", time: now - 40 * DAY },
      { url: "c", time: now - 1 * DAY },
      { url: "a", time: now - 9 * DAY },
      { url: "b", time: now - 5 * DAY }
    ];
    expect(sw.pruneSelect(entries, now, 30 * DAY, 200)).toEqual(["old"]);
    expect(sw.pruneSelect(entries, now, 30 * DAY, 2)).toEqual(["old", "a"]);
  });

  test("opaque, partial and failed responses are never stored", () => {
    expect(sw.isStorable({ ok: true, status: 200, type: "cors" })).toBe(true);
    expect(sw.isStorable({ ok: false, status: 0, type: "opaque" })).toBe(false);
    expect(sw.isStorable({ ok: true, status: 206, type: "basic" })).toBe(false);
    expect(sw.isStorable({ ok: false, status: 404, type: "basic" })).toBe(false);
  });

  test("the page can only ask for its own images and Google-hosted ones", () => {
    expect(sw.isWarmable(SITE + "/view/assets/Images/a.webp", SITE)).toBe(true);
    expect(sw.isWarmable("https://lh3.googleusercontent.com/d/x=w900", SITE)).toBe(true);
    expect(sw.isWarmable("https://evil.example/a.png", SITE)).toBe(false);
    expect(sw.isWarmable(SITE + "/model/contact.php", SITE)).toBe(false);
    expect(sw.isWarmable("not a url", SITE)).toBe(false);
  });
});

describe("The worker", () => {
  function run(src, fetchImpl) {
    const listeners = {};
    const puts = [];
    const deleted = [];
    const self = {
      location: { origin: SITE },
      addEventListener: (type, fn) => { listeners[type] = fn; },
      skipWaiting() {},
      clients: { claim() {}, matchAll: async () => [] },
      registration: { unregister: jest.fn() }
    };
    const caches = {
      match: async () => undefined,
      has: async () => false,
      keys: async () => ["pf-shell-1", "pf-media", "pf-meta", "someone-elses"],
      delete: async (name) => { deleted.push(name); return true; },
      open: async (name) => ({ put: async (url) => { puts.push([name, url]); }, keys: async () => [] })
    };
    function FakeResponse(body, init) { Object.assign(this, init, { body, ok: true, type: "default" }); }
    function FakeHeaders() { this.set = () => {}; }
    new Function("self", "caches", "fetch", "Response", "Headers", src)(self, caches, fetchImpl, FakeResponse, FakeHeaders);
    return { listeners, puts, deleted, self };
  }

  const IMG = "https://lh3.googleusercontent.com/d/abc=w900";
  async function requestImage(worker) {
    const waits = [];
    let answer;
    worker.listeners.fetch({
      request: { method: "GET", url: IMG, mode: "no-cors", destination: "image", headers: { has: () => false } },
      respondWith: (p) => { answer = p; },
      waitUntil: (p) => waits.push(p)
    });
    const response = await answer;
    await Promise.all(waits);
    await tick();
    return response;
  }

  test("an opaque image is passed through and not stored", async () => {
    const opaque = { ok: false, status: 0, type: "opaque" };
    const worker = run(swSrc, (input, init) =>
      init && init.mode === "cors" ? Promise.reject(new TypeError("no CORS")) : Promise.resolve(opaque));
    expect(await requestImage(worker)).toBe(opaque);
    expect(worker.puts).toEqual([]);
  });

  test("a readable image is stored once, asked for without credentials or referrer", async () => {
    const good = { ok: true, status: 200, type: "cors", headers: {} };
    good.clone = () => Object.assign({}, good, { blob: async () => "bytes" });
    const calls = [];
    const worker = run(swSrc, (input, init) => { calls.push(init); return Promise.resolve(good); });
    expect(await requestImage(worker)).toBe(good);
    expect(calls).toEqual([{ mode: "cors", credentials: "omit", referrerPolicy: "no-referrer" }]);
    expect(worker.puts).toEqual([["pf-media", IMG]]);
  });

  test("the kill switch is off, and turning it on removes the copies and the worker", async () => {
    expect(swSrc).toMatch(/^var OFF = false;/m);
    const worker = run(swSrc.replace("var OFF = false;", "var OFF = true;"), () => Promise.reject(new Error("unused")));
    expect(worker.listeners.fetch).toBeUndefined();
    let done;
    worker.listeners.activate({ waitUntil: (p) => { done = p; } });
    await done;
    expect(worker.deleted).toEqual(["pf-shell-1", "pf-media", "pf-meta"]);
    expect(worker.self.registration.unregister).toHaveBeenCalled();
  });
});

describe("Page side", () => {
  const at = (href) => new URL(href);

  test("registers on https only, not on a local server unless ?sw=1", () => {
    expect(offline.shouldRegister(at("https://abtahiislam.netlify.app/"))).toBe(true);
    expect(offline.shouldRegister(at("http://abtahiislam.netlify.app/"))).toBe(false);
    expect(offline.shouldRegister(at("https://localhost:5500/"))).toBe(false);
    expect(offline.shouldRegister(at("http://127.0.0.1:5500/index.html"))).toBe(false);
    expect(offline.shouldRegister(at("http://127.0.0.1:5500/?sw=1"))).toBe(true);
    expect(offline.shouldRegister(at("http://localhost/?sw=10"))).toBe(false);
  });

  test("skips image warming on data saver and 2G", () => {
    expect(offline.slowConnection({ saveData: true })).toBe(true);
    expect(offline.slowConnection({ effectiveType: "slow-2g" })).toBe(true);
    expect(offline.slowConnection({ effectiveType: "2g" })).toBe(true);
    expect(offline.slowConnection({ effectiveType: "3g" })).toBe(false);
    expect(offline.slowConnection(undefined)).toBe(false);
  });

  test("on localhost nothing is registered; the offline line shows and hides", () => {
    jest.useFakeTimers();
    const register = jest.fn(() => Promise.resolve());
    const nav = { serviceWorker: { register, controller: null, ready: new Promise(() => {}), addEventListener() {} }, onLine: false };
    document.body.innerHTML = "";
    window.matchMedia = () => ({ matches: false });
    new Function("navigator", read("controller/offline.js"))(nav);
    jest.advanceTimersByTime(10000);
    expect(location.hostname).toBe("localhost");
    expect(register).not.toHaveBeenCalled();
    const pill = document.querySelector('.pf-status[role="status"] .pf-pill');
    expect(pill.hidden).toBe(false);
    expect(pill.textContent).toContain("You're offline. Showing the saved copy.");
    expect(pill.querySelector(".pf-action").hidden).toBe(true);
    /* not over an open viewer */
    const dialog = document.body.appendChild(document.createElement("dialog"));
    dialog.setAttribute("open", "");
    jest.advanceTimersByTime(2000);
    expect(pill.hidden).toBe(true);
    dialog.remove();
    jest.advanceTimersByTime(2000);
    expect(pill.hidden).toBe(false);
    nav.onLine = true;
    window.dispatchEvent(new window.Event("online"));
    jest.advanceTimersByTime(2000);
    expect(pill.hidden).toBe(true);
    jest.useRealTimers();
  });

  test("both pages load it at the end of the body, with its stylesheet", () => {
    Object.keys(PAGES).forEach((file) => {
      const html = read(file);
      const [head, body] = html.split("</head>");
      expect(head).toMatch(/offline\.css\?v=/);
      expect(head).not.toMatch(/offline\.js/);
      const scripts = body.match(/<script\b[^>]*>/g);
      expect(scripts[scripts.length - 1]).toMatch(/offline\.js\?v=/);
    });
  });

  test("both hosts re-check sw.js on every visit", () => {
    expect(read("netlify.toml")).toMatch(/for = "\/sw\.js"\s+\[headers\.values\]\s+Cache-Control = "public, max-age=0, must-revalidate"/);
    const rule = JSON.parse(read("vercel.json")).headers.find((h) => h.source === "/sw.js");
    expect(rule.headers).toEqual([{ key: "Cache-Control", value: "public, max-age=0, must-revalidate" }]);
  });
});
