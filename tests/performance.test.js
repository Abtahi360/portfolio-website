/* Guards for the loading-speed work: nothing here changes how the site looks. */
const fs = require("fs");
const path = require("path");
const root = path.join(__dirname, "..");
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");
const pages = { "index.html": "", "view/pages/project-detail.html": "view/pages" };

test("fonts come from this site and every font file exists", () => {
  Object.keys(pages).forEach((p) => {
    expect(read(p)).not.toMatch(/fonts\.googleapis/);
    expect(read(p)).toMatch(/rel="preload" href="[^"]*inter-latin\.woff2" as="font"/);
  });
  const files = [...read("view/css/design.css").matchAll(/url\("\.\.\/assets\/fonts\/([^"]+)"\)/g)].map((m) => m[1]);
  expect(files.length).toBeGreaterThanOrEqual(4);
  files.forEach((f) => expect(fs.existsSync(path.join(root, "view/assets/fonts", f))).toBe(true));
});

test("local images used by the pages exist and the first ones are light", () => {
  Object.entries(pages).forEach(([p, dir]) => {
    [...read(p).replace(/<!--[\s\S]*?-->/g, "").matchAll(/<img[^>]+src="([^"]+)"/g)].forEach((m) => {
      const file = path.join(root, dir, m[1]);
      expect(fs.existsSync(file)).toBe(true);
      expect(fs.statSync(file).size).toBeLessThan(60 * 1024);
    });
  });
});

test("only the two tiny first-paint scripts block the page", () => {
  const head = read("index.html").split("</head>")[0];
  const src = [...head.matchAll(/<script src="([^"?]+)/g)].map((m) => m[1]);
  expect(src).toEqual(["controller/theme.js", "controller/intro-schedule.js"]);
});

test("the hero entrance needs no script beyond <head>", () => {
  expect(read("controller/intro-schedule.js")).toMatch(/if \(!name\) \{ root\.setAttribute\("data-hero", ""\); return; \}/);
  expect(read("view/css/motion.css")).toMatch(/\.hero-inner\.fade-in \{ opacity: 1; transform: none; \}/);
});
