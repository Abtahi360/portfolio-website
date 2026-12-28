/**
 * Theme switch: controller/theme-transition.js, its styles and its wiring.
 * jsdom has no View Transitions, so a small stand-in records what is asked.
 */
const fs = require("fs");
const path = require("path");
const root = path.resolve(__dirname, "..");
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");

const html = document.documentElement;
const tick = () => new Promise((r) => setTimeout(r, 0));
let saved, transitions, button;

function fakeViewTransition(update) {
  let finish;
  const vt = {
    skipped: false,
    ready: new Promise(() => {}),
    finished: new Promise((r) => { finish = r; }),
    skipTransition() { vt.skipped = true; vt.end(); },
    end() { update(); update = () => {}; finish(); }
  };
  transitions.push(vt);
  return vt;
}

beforeAll(() => { require("../controller/theme-transition.js"); });

beforeEach(async () => {
  transitions.forEach((t) => t.end());
  await tick();
  saved = [];
  transitions = [];
  html.removeAttribute("data-intro");
  html.setAttribute("data-theme", "light");
  html.className = "";
  window.SiteTheme = { save: (t) => saved.push(t) };
  window.matchMedia = () => ({ matches: false });
  document.body.innerHTML = '<button id="theme-toggle"></button>';
  button = document.getElementById("theme-toggle");
  delete document.startViewTransition;
});
transitions = [];

const press = () => window.ThemeTransition.toggle(button);
const theme = () => html.getAttribute("data-theme");

test("without View Transitions the theme still switches and is saved, both ways", () => {
  press();
  expect(theme()).toBe("dark");
  expect(html.classList.contains("tt-fallback")).toBe(true);
  press();
  expect(theme()).toBe("light");
  expect(saved).toEqual(["dark", "light"]);
});

test("during the opening intro the switch is instant", () => {
  document.startViewTransition = fakeViewTransition;
  html.setAttribute("data-intro", "code");
  press();
  expect(theme()).toBe("dark");
  expect(transitions).toHaveLength(0);
  expect(html.className).toBe("");
});

test("a finished transition leaves no classes or overlay behind", async () => {
  document.startViewTransition = fakeViewTransition;
  press();
  expect(html.classList.contains("tt-switching")).toBe(true);
  expect(html.classList.contains("tt-to-dark")).toBe(true);
  expect(document.getElementById("tt-fx")).not.toBeNull();
  transitions[0].end();
  await tick();
  expect(theme()).toBe("dark");
  expect(html.className).toBe("");
  expect(document.getElementById("tt-fx")).toBeNull();
});

test("presses mid-way alternate and end clean", async () => {
  document.startViewTransition = fakeViewTransition;
  for (let i = 0; i < 9; i++) press();
  expect(transitions.filter((t) => t.skipped)).toHaveLength(8);
  expect(document.querySelectorAll("#tt-fx")).toHaveLength(1);
  transitions[8].end();
  await tick();
  expect(theme()).toBe("dark");
  expect(saved[saved.length - 1]).toBe("dark");
  expect(html.className).toBe("");
  expect(document.getElementById("tt-fx")).toBeNull();
});

test("every ::view-transition rule is scoped, so other transitions on the page are untouched", () => {
  const css = read("view/css/theme-transition.css").replace(/\/\*[\s\S]*?\*\//g, "");
  const rules = css.match(/[^{}]*::view-transition[^{}]*(?=\{)/g);
  expect(rules.length).toBeGreaterThan(5);
  rules.join(",").split(",").map((s) => s.trim()).forEach((s) => expect(s).toMatch(/^html\.tt-(switching|to-dark|to-light)::/));
});

test("both pages load it and carry the sun / moon button", () => {
  ["index.html", "view/pages/project-detail.html"].forEach((p) => {
    const page = read(p);
    expect(page).toMatch(/theme-transition\.css\?v=/);
    expect(page).toMatch(/theme-transition\.js\?v=/);
    expect(page).toMatch(/id="theme-toggle" aria-label="Toggle dark mode">\s*<svg class="tt-icon"/);
    expect(page).not.toMatch(/theme-icon/);
  });
});
