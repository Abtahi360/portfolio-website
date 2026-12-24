/**
 * Research volumes + skill blocks: the data behind the 3D views, the page
 * layout (nothing may be lost between pages) and the page-turn geometry.
 */
const fs = require("fs");
const path = require("path");
const read = (p) => fs.readFileSync(path.resolve(__dirname, "..", p), "utf8");
const data = new Function(read("model/portfolio-data.js") + "; return portfolioData;")();
const realWorld = new Function(read("model/real-world-projects.js") + "; return realWorldProjects;")();

beforeAll(() => {
  document.body.innerHTML = '<section id="research"><div id="research-filters"></div><ol id="research-list"></ol></section><section id="skills"><div id="skills-grid"></div></section>';
  ["controller/research.js", "controller/research-books.js", "controller/skill-blocks.js"].forEach((f) => new Function("portfolioData", "realWorldProjects", read(f))(data, realWorld));
});

const textOf = (html) => { const d = document.createElement("div"); d.innerHTML = html; return d.textContent; };
const flat = (s) => s.replace(/\s+/g, " ").trim();

test.each(data.research.map((p) => [p.key, p]))("%s: the pages hold the whole record", (key, pub) => {
  const record = document.getElementById("pub-" + key), apa = window.ResearchRecord.apa(pub);
  const pages = window.ResearchBooks.paginate(pub, record, apa, (html) => textOf(html).length < 520);
  const all = flat(pages.map(textOf).join(" "));
  expect(pages.length).toBeGreaterThan(4);
  [pub.title, pub.tldr, pub.abstract, apa].concat(pub.authors || [], pub.methods || [], pub.contribution || [], pub.facts || [], pub.keywords || []).filter(Boolean).forEach((t) => expect(all).toContain(flat(t)));
  record.querySelectorAll(".pub-actions a").forEach((a) => expect(pages.join("")).toContain(a.getAttribute("href").replace(/&/g, "&amp;")));
});

test("cover numbers agree with the record", () => {
  const by = (k) => data.research.find((p) => p.key === k);
  expect(by("ai-ethics-academic-work").tldr).toContain(String(by("ai-ethics-academic-work").cover.art.count));
  const fl = by("federated-learning-cancer-informatics-2026");
  expect(fl.facts.join()).toContain(String(fl.cover.art.total));
});

test("a turning leaf starts and ends flat and never dips below the book", () => {
  const c = window.ResearchBooks.curve;
  c(0, 350).forEach((p) => { expect(p.a).toBeCloseTo(0); expect(p.z).toBeCloseTo(0); });
  c(1, 350).forEach((p) => { expect(p.a).toBeCloseTo(-Math.PI); expect(p.z).toBeCloseTo(0); });
  for (let t = 0; t <= 1; t += 0.05) c(t, 350).forEach((p) => expect(p.z).toBeGreaterThanOrEqual(-1e-6));
});

test("skills are linked only to work that names them", () => {
  const w = window.SkillBlocks.works(["Java", "JavaScript", "Python", "SPSS", "MATLAB"], data, realWorld);
  const of = (s) => w.filter((x) => x.skills.includes(s)).map((x) => x.title);
  expect(of("Java")).toContain("Electricity Billing System");
  expect(of("Java")).not.toContain("Tic Tac Toe Game");
  expect(of("Python")).toContain("AgriBot");
  expect(of("SPSS")).toEqual(["Artificial Intelligence in Textile Waste Management"]);
  expect(of("MATLAB")).toEqual([]);
});

test("both open pages have their own 3D layer, so their links take mouse clicks", () => {
  const css = read("view/css/research-books.css");
  expect(css).toMatch(/\.rb-left \{[^}]*transform: translateZ\(3px\)/);
  expect(css).toMatch(/^\.rb-right \{ transform: translateZ\(0\.5px\); \}/m);
});

test("without 3D support the original list stays visible", () => {
  expect(document.querySelectorAll("#research-list > .pub")).toHaveLength(3);
  expect(document.querySelector(".is-books, .is-blocks")).toBeNull();
});
