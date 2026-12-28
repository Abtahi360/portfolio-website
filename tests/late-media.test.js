/**
 * Late media (controller/late-media.js): images wait for the page, the
 * visitor never waits for them, linked PDFs are fetched afterwards.
 */
const fs = require("fs");
const path = require("path");
const root = path.resolve(__dirname, "..");
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");
const src = read("controller/late-media.js");

const html = document.documentElement;
let fetched;

/* A fresh copy with its own window listeners, so tests stay independent. */
function load({ ready = "loading", hash = "", connection, scrollY = 0 } = {}) {
  const handlers = {};
  const win = {
    location: { hash, href: "https://site.example/", origin: "https://site.example" },
    pageYOffset: scrollY,
    navigator: { onLine: true, connection },
    console,
    setTimeout: (fn, ms) => setTimeout(fn, ms),
    addEventListener: (type, fn) => (handlers[type] = handlers[type] || []).push(fn),
    removeEventListener: (type, fn) => { handlers[type] = (handlers[type] || []).filter((f) => f !== fn); },
    fetch: (url) => { fetched.push(url); return Promise.resolve({ arrayBuffer: () => Promise.resolve() }); }
  };
  const doc = {
    documentElement: html,
    readyState: ready,
    head: document.head,
    createElement: (t) => document.createElement(t),
    querySelectorAll: (s) => document.querySelectorAll(s),
    getElementById: (id) => document.getElementById(id)
  };
  new Function("window", "document", src)(win, doc);
  const emit = (type, event = {}) => {
    if (type === "load") doc.readyState = "complete";
    (handlers[type] || []).slice().forEach((fn) => fn(Object.assign({ type }, event)));
  };
  return { win, doc, emit, media: win.LateMedia };
}

beforeEach(() => {
  jest.useFakeTimers();
  fetched = [];
  html.removeAttribute("data-intro");
  document.head.innerHTML = "";
  document.body.innerHTML = "";
});
afterEach(() => jest.useRealTimers());

const add = (media, url) => {
  document.body.insertAdjacentHTML("beforeend", "<img " + media.attr(url) + ' alt="x">');
  return document.body.lastElementChild;
};

test("before release an image holds a blank placeholder and keeps its escaped address", () => {
  const { media } = load();
  const img = add(media, 'a"b&c.png');
  expect(img.getAttribute("src")).toBe(media.placeholder);
  expect(img.getAttribute("data-late-src")).toBe('a"b&c.png');
});

test("released 1.5 s after load: the real address is set, later images get it at once", () => {
  const { media, emit } = load();
  const img = add(media, "one.png");
  const ran = jest.fn();
  media.after(ran);
  emit("load");
  jest.advanceTimersByTime(1400);
  expect(img.getAttribute("src")).toBe(media.placeholder);
  jest.advanceTimersByTime(200);
  expect(img.getAttribute("src")).toBe("one.png");
  expect(img.hasAttribute("data-late-src")).toBe(false);
  expect(add(media, "two.png").getAttribute("src")).toBe("two.png");
  expect(ran).toHaveBeenCalledTimes(1);
  expect(document.head.querySelector('link[rel="preconnect"]')).not.toBeNull();
});

test("it waits for the opening intro, but not longer than 8 s", () => {
  html.setAttribute("data-intro", "code");
  const a = load();
  const first = add(a.media, "one.png");
  a.emit("load");
  jest.advanceTimersByTime(4000);
  expect(first.getAttribute("src")).toBe(a.media.placeholder);
  html.removeAttribute("data-intro");
  jest.advanceTimersByTime(200);
  expect(first.getAttribute("src")).toBe("one.png");

  html.setAttribute("data-intro", "code");
  const b = load();
  const second = add(b.media, "two.png");
  b.emit("load");
  jest.advanceTimersByTime(8300);
  expect(second.getAttribute("src")).toBe("two.png");
});

test("a scroll, a wheel, a key or a press on a control releases at once", () => {
  [
    (m) => m.emit("wheel"),
    (m) => m.emit("keydown"),
    (m) => m.emit("pointerdown", { target: document.body.appendChild(document.createElement("button")) }),
    (m) => { m.win.pageYOffset = 40; m.emit("scroll", { target: m.doc }); }
  ].forEach((act) => {
    const m = load();
    const img = add(m.media, "one.png");
    act(m);
    expect(img.getAttribute("src")).toBe("one.png");
  });
});

test("a scrolling box inside the page and a press on empty space do not release", () => {
  const m = load();
  const img = add(m.media, "one.png");
  m.emit("scroll", { target: document.body });
  m.emit("pointerdown", { target: document.body });
  expect(img.getAttribute("src")).toBe(m.media.placeholder);
});

test("a #section address or an already scrolled page needs no wait; #home does", () => {
  expect(load({ hash: "#projects" }).media.attr("a.png")).toBe('src="a.png"');
  expect(load({ scrollY: 500 }).media.attr("a.png")).toBe('src="a.png"');
  expect(load({ hash: "#home" }).media.attr("a.png")).toContain("data-late-src");
});

test("the browser's own jump to #home is still the start", () => {
  document.body.innerHTML = '<section id="home"></section>';
  let top = 0;
  document.getElementById("home").getBoundingClientRect = () => ({ top });
  const m = load({ hash: "#home", scrollY: 73 });
  const img = add(m.media, "one.png");
  m.emit("scroll", { target: m.doc });
  expect(img.getAttribute("src")).toBe(m.media.placeholder);
  top = -200;
  m.emit("scroll", { target: m.doc });
  expect(img.getAttribute("src")).toBe("one.png");
});

test("the page's own PDFs are fetched afterwards, once each, but not on a slow connection", async () => {
  const links = '<a href="view/a.pdf">A</a><a href="view/a.pdf" download>again</a>' +
    '<a href="view/b.pdf">B</a><a href="https://drive.example/c.pdf">elsewhere</a>';
  const settle = async () => { for (let i = 0; i < 8; i++) { jest.advanceTimersByTime(1000); await Promise.resolve(); } };
  document.body.innerHTML = links;
  const m = load();
  m.emit("load");
  jest.advanceTimersByTime(1500);
  expect(fetched).toEqual([]);
  await settle();
  expect(fetched).toEqual(["https://site.example/view/a.pdf", "https://site.example/view/b.pdf"]);

  fetched = [];
  const slow = load({ connection: { effectiveType: "3g" } });
  slow.emit("load");
  await settle();
  expect(fetched).toEqual([]);
});

test("index.html loads it before the renderers, and the offline copy waits for it", () => {
  const page = read("index.html");
  expect(page.indexOf("controller/late-media.js")).toBeGreaterThan(0);
  expect(page.indexOf("controller/late-media.js")).toBeLessThan(page.indexOf("model/drive-assets.js"));
  expect(page).not.toMatch(/rel="preconnect" href="https:\/\/lh3/);
  expect(read("controller/offline.js")).toMatch(/window\.LateMedia\.after/);
});
