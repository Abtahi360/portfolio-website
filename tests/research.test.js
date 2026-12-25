/**
 * Research & Publications ("Publication Record") + hero counts.
 *
 * Loads the real model/portfolio-data.js and controller/research.js into
 * jsdom. Guards:
 *   1. every publication field shown comes from the data, unchanged;
 *   2. nothing unverified is invented (no placeholder year / authors /
 *      citation / contribution for entries that lack them);
 *   3. the type filter is driven by explicit `type` values;
 *   4. the abstract disclosure is an accessible, animated button + region;
 *   5. the hero snapshot counts unique records from the data.
 */
const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");
const dataSrc = read("model/portfolio-data.js");
const researchSrc = read("controller/research.js");
const mainSrc = read("controller/main.js");
const rwSrc = read("model/real-world-projects.js");
const indexHtml = read("index.html");

const freshData = () => new Function(dataSrc + "; return portfolioData;")();
const text = (el) => el.textContent.replace(/\s+/g, " ").trim();
const flush = () => new Promise((r) => setTimeout(r, 0));

/* Unicode "Mathematical Alphanumeric Symbols" block (U+1D400–U+1D7FF) */
const MATH_ALNUM = /[\u{1D400}-\u{1D7FF}]/u;

const INFORMATICS_DOI = "10.3390/informatics13120204";

function loadResearch(data) {
  document.head.innerHTML = "";
  document.body.innerHTML =
    '<section id="research"><p id="research-summary"></p><div id="research-filters"></div>' +
    '<ol id="research-list"></ol><p id="research-empty" hidden></p><div id="research-ongoing" hidden></div></section>';
  new Function("portfolioData", researchSrc)(data);
  return Array.from(document.querySelectorAll("#research-list > .pub"));
}

const byKey = (data, key) => data.research.find((p) => p.key === key);

describe("Research data", () => {
  const data = freshData();

  test("has three publications: two journal articles and one conference paper", () => {
    expect(data.research).toHaveLength(3);
    expect(data.research.map((p) => p.type).sort()).toEqual(["Conference", "Journal", "Journal"]);
  });

  test("no duplicate DOI or key", () => {
    const dois = data.research.filter((p) => p.doi).map((p) => p.doi.toLowerCase());
    expect(new Set(dois).size).toBe(dois.length);
    const keys = data.research.map((p) => p.key);
    expect(new Set(keys).size).toBe(keys.length);
  });

  test("the Informatics article carries the verified metadata", () => {
    const p = data.research.find((x) => x.doi === INFORMATICS_DOI);
    expect(p.title).toBe("Federated Learning for Cancer Diagnosis in Low-Resource Settings: Evidence, Barriers and Clinical Translation");
    expect(p.venue).toBe("Informatics");
    expect(p.publisher).toBe("MDPI");
    expect([p.volume, p.issue, p.articleNumber, p.date]).toEqual([13, 12, "204", "2026-11-26"]);
    expect(p.authors).toEqual([
      "Abtahi Islam", "Sowhanur Rahman Nirob", "Md. Owafeeuzzaman Patwary", "Priya Rani Das", "Dipta Gomes",
      "Md. Reazul Islam", "Nibras Ahmed", "Firoz Ahmed", "Mohd Nizam Husen",
    ]);
    expect(p.keywords).toEqual(["Federated learning", "Cancer diagnosis", "Oncology AI", "Privacy-preserving learning", "Low-resource healthcare"]);
    expect(p.links.article).toBe("https://www.mdpi.com/2227-9709/13/12/204");
    /* the official Author Contributions statement was not available: none is invented */
    expect(p.contribution).toBeUndefined();
  });

  test("the Informatics article's certificate exists and is the matching PDF on disk", () => {
    const p = data.research.find((x) => x.doi === INFORMATICS_DOI);
    const cert = data.certificates.find((c) => c.id === p.certificateId);
    expect(cert).toBeDefined();
    expect(cert.image).toBe("view/assets/Images/Acceptance-Certificate-informatics-4632825.pdf");
    expect(fs.existsSync(path.join(root, cert.image))).toBe(true);
    /* only this paper links to it */
    expect(data.research.filter((x) => x.certificateId === cert.id)).toHaveLength(1);
  });

  test("the Aspire Leaders Program certificate is listed second and its PDF is on disk", () => {
    const cert = data.certificates.find((c) => c.id === "cert-aspire-leaders-program-2026");
    expect(cert).toBeDefined();
    expect(data.certificates.indexOf(cert)).toBe(1);
    expect(cert.title).toBe("Aspire Leaders Program 2026");
    expect(cert.image).toBe("view/assets/Images/Aspire-Leaders-Program-2026-Certificate.pdf");
    expect(fs.existsSync(path.join(root, cert.image))).toBe(true);
  });

  test("contains no Unicode mathematical bold/italic characters", () => {
    expect(MATH_ALNUM.test(JSON.stringify(data.research))).toBe(false);
  });

  test("index.html no longer carries the styled-Unicode venue name", () => {
    expect(MATH_ALNUM.test(indexHtml)).toBe(false);
  });

  test("contains no placeholder metadata", () => {
    const json = JSON.stringify(data.research);
    expect(json).not.toMatch(/YYYY|\bTBD\b|co-author names|"\.\.\."|…"/i);
  });

  test("the unverified conference entry carries no invented year or authors", () => {
    const conf = data.research.find((p) => p.type === "Conference");
    expect(conf.year).toBeUndefined();
    expect(conf.authors).toBeUndefined();
    expect(conf.citationAuthors).toBeUndefined();
  });
});

describe("Publication Record markup", () => {
  let data;
  let entries;
  let sorted;

  beforeEach(() => {
    data = freshData();
    entries = loadResearch(data);
    sorted = window.ResearchRecord.sort(data.research);
  });

  test("renders one entry per publication, newest first, undated last", () => {
    expect(entries).toHaveLength(data.research.length);
    expect(sorted.map((p) => p.date || null)).toEqual(["2026-11-26", "2026-04-01", null]);
    entries.forEach((li, i) => {
      expect(text(li.querySelector(".pub-title"))).toBe(sorted[i].title);
      expect(text(li.querySelector(".pub-no"))).toBe("[0" + (i + 1) + "]");
    });
  });

  test("journal entry shows verified year, authors, venue, volume/issue/pages", () => {
    const pub = byKey(data, "ai-ethics-academic-work");
    const li = document.getElementById("pub-" + pub.key);
    expect(text(li.querySelector(".pub-year"))).toBe(String(pub.year));
    expect(text(li.querySelector(".pub-type"))).toBe("Journal");
    expect(text(li.querySelector(".pub-authors"))).toBe(pub.authors.join(", "));
    expect(text(li.querySelector(".pub-self"))).toBe(data.selfName);
    expect(text(li.querySelector(".pub-venue cite"))).toBe(pub.venue);
    expect(text(li.querySelector(".pub-venue"))).toContain("Vol. 16, No. 2, pp. 924–944");
  });

  test("Informatics entry shows article number, publisher and publication date", () => {
    const li = entries[0];
    expect(text(li.querySelector(".pub-venue"))).toContain("Informatics, Vol. 13, No. 12, Article 204, MDPI");
    expect(li.querySelector(".pub-date time").getAttribute("datetime")).toBe("2026-11-26");
    expect(text(li.querySelector(".pub-date"))).toBe("Published 26 November 2026");
    expect(text(li.querySelector(".pub-self"))).toBe("Abtahi Islam");
    /* no contribution column without a verified statement */
    expect(Array.from(li.querySelectorAll(".pub-col h4")).map(text)).toEqual(["Methods"]);
  });

  test("conference entry omits year, authors and the Cite button", () => {
    const li = document.getElementById("pub-ai-textile-waste-management");
    expect(li.querySelector(".pub-year")).toBeNull();
    expect(li.querySelector(".pub-authors")).toBeNull();
    expect(li.querySelector(".pub-cite")).toBeNull();
    expect(text(li.querySelector(".pub-type"))).toBe("Conference");
  });

  test("facts, finding, methods, contribution and keywords come from the data", () => {
    entries.forEach((li, i) => {
      const pub = sorted[i];
      expect(Array.from(li.querySelectorAll(".pub-facts li")).map(text)).toEqual(pub.facts);
      expect(text(li.querySelector(".pub-tldr"))).toBe("Key finding: " + pub.tldr);
      const cols = li.querySelectorAll(".pub-col");
      expect(Array.from(cols[0].querySelectorAll("li")).map(text)).toEqual(pub.methods);
      if (pub.contribution) expect(Array.from(cols[1].querySelectorAll("li")).map(text)).toEqual(pub.contribution);
      expect(text(li.querySelector(".pub-keywords"))).toBe("Keywords " + pub.keywords.join(", "));
    });
  });

  test("external links open safely in a new tab and are announced as such", () => {
    const informatics = entries[0];
    const doi = informatics.querySelector('a[href^="https://doi.org/"]');
    expect(doi.getAttribute("href")).toBe("https://doi.org/" + INFORMATICS_DOI);
    const article = Array.from(informatics.querySelectorAll("a")).find((a) => text(a).startsWith("View article"));
    expect(article.getAttribute("href")).toBe("https://www.mdpi.com/2227-9709/13/12/204");
    const rg = document.querySelector('#pub-ai-textile-waste-management a[href*="researchgate.net"]');
    expect(rg.getAttribute("href")).toBe(byKey(data, "ai-textile-waste-management").links.researchgate);
    [doi, article, rg].forEach((a) => {
      expect(a.target).toBe("_blank");
      expect(a.rel).toContain("noopener");
      expect(text(a)).toContain("opens in a new tab");
    });
    expect(document.querySelector("#research-list").textContent).not.toContain("⬇");
  });

  test("View certificate appears only on the matching paper and opens the PDF", () => {
    const certLinks = Array.from(document.querySelectorAll("#research-list .pub-btn--cert"));
    expect(certLinks).toHaveLength(1);
    expect(certLinks[0].closest(".pub").id).toBe("pub-federated-learning-cancer-informatics-2026");
    expect(certLinks[0].getAttribute("href")).toBe("view/assets/Images/Acceptance-Certificate-informatics-4632825.pdf");
    expect(certLinks[0].target).toBe("_blank");
    expect(certLinks[0].rel).toContain("noopener");
  });

  test("summary line counts publications by type", () => {
    expect(text(document.getElementById("research-summary"))).toBe("2 journal articles and 1 conference paper");
  });
});

describe("Abstract disclosure", () => {
  let entries;
  beforeEach(() => { entries = loadResearch(freshData()); });

  test("starts collapsed with a preview, an accessible toggle and a labelled region", () => {
    entries.forEach((li) => {
      const wrap = li.querySelector(".pub-abstract");
      const btn = wrap.querySelector("button.pub-abs-toggle");
      const region = wrap.querySelector(".pub-abs-region");
      expect(wrap.getAttribute("data-open")).toBe("false");
      expect(btn.getAttribute("type")).toBe("button");
      expect(btn.getAttribute("aria-expanded")).toBe("false");
      expect(btn.getAttribute("aria-controls")).toBe(region.id);
      expect(region.getAttribute("role")).toBe("region");
      expect(text(btn)).toBe("Read abstract");
      expect(wrap.querySelector(".pub-abs-preview").getAttribute("aria-hidden")).toBe("true");
    });
  });

  test("the region holds the full abstract and the keywords", () => {
    const data = freshData();
    const sorted = window.ResearchRecord.sort(data.research);
    entries.forEach((li, i) => {
      const region = li.querySelector(".pub-abs-region");
      expect(text(region.querySelector(".pub-abs-text"))).toBe(sorted[i].abstract);
      expect(region.querySelector(".pub-keywords")).not.toBeNull();
    });
  });

  test("toggles open and closed, updating aria-expanded and the label", () => {
    const wrap = entries[0].querySelector(".pub-abstract");
    const btn = wrap.querySelector(".pub-abs-toggle");
    btn.click();
    expect(wrap.getAttribute("data-open")).toBe("true");
    expect(btn.getAttribute("aria-expanded")).toBe("true");
    expect(text(btn)).toBe("Show less");
    btn.click();
    expect(wrap.getAttribute("data-open")).toBe("false");
    expect(btn.getAttribute("aria-expanded")).toBe("false");
    expect(text(btn)).toBe("Read abstract");
  });

  test("re-rendering keeps one listener (a click toggles exactly once)", () => {
    window.ResearchRecord.render();
    const btn = document.querySelector(".pub-abs-toggle");
    btn.click();
    expect(btn.getAttribute("aria-expanded")).toBe("true");
  });

  test("CSS animates the folds and honours reduced motion", () => {
    const css = read("view/css/research.css");
    expect(css).toMatch(/\.pub-abs-fold\s*{[^}]*grid-template-rows:\s*0fr/);
    expect(css).toMatch(/transition:[^;]*grid-template-rows/);
    expect(css).toMatch(/prefers-reduced-motion: reduce[\s\S]*\.pub-abs-fold/);
  });
});

describe("Research type filter", () => {
  let data;
  const chips = () => Array.from(document.querySelectorAll("#research-filters .pub-filter"));
  const visible = () => Array.from(document.querySelectorAll("#research-list > .pub")).filter((li) => !li.hidden);
  beforeEach(() => { data = freshData(); loadResearch(data); });

  test("All / Journals / Conferences / Books with counts from the data", () => {
    expect(chips().map((b) => [text(b.querySelector(".pub-filter-label")), Number(text(b.querySelector(".pub-filter-count")))]))
      .toEqual([["All", 3], ["Journals", 2], ["Conferences", 1], ["Books", 0]]);
    const group = document.querySelector('#research-filters [role="group"]');
    expect(group.getAttribute("aria-label")).toBe("Filter publications by type");
    chips().forEach((b, i) => {
      expect(b.tagName).toBe("BUTTON");
      expect(b.getAttribute("aria-pressed")).toBe(i === 0 ? "true" : "false");
    });
  });

  test("Journals shows only journal entries; Conferences only conference entries", () => {
    chips()[1].click();
    expect(visible().map((li) => li.getAttribute("data-category"))).toEqual(["journal", "journal"]);
    expect(chips()[1].getAttribute("aria-pressed")).toBe("true");
    chips()[2].click();
    expect(visible().map((li) => li.id)).toEqual(["pub-ai-textile-waste-management"]);
    chips()[0].click();
    expect(visible()).toHaveLength(3);
  });

  test("Books shows a polished empty state instead of an empty list", () => {
    chips()[3].click();
    expect(visible()).toHaveLength(0);
    expect(document.getElementById("research-list").hidden).toBe(true);
    const empty = document.getElementById("research-empty");
    expect(empty.hidden).toBe(false);
    expect(text(empty)).toContain("No books published yet");
    chips()[0].click();
    expect(empty.hidden).toBe(true);
  });

  test("filtering closes abstracts in entries it hides and never duplicates entries", () => {
    const conf = document.getElementById("pub-ai-textile-waste-management");
    conf.querySelector(".pub-abs-toggle").click();
    expect(conf.querySelector(".pub-abstract").getAttribute("data-open")).toBe("true");
    chips()[1].click();
    expect(conf.querySelector(".pub-abstract").getAttribute("data-open")).toBe("false");
    chips()[0].click();
    expect(document.querySelectorAll("#research-list > .pub")).toHaveLength(3);
  });

  test("a Book or Book Chapter type lands under Books; ongoing work is listed separately", () => {
    const d = freshData();
    d.research.push({ key: "b1", type: "Book Chapter", title: "A chapter", date: "2025-01-01" });
    d.research.push({ key: "o1", type: "Journal", status: "ongoing", title: "Work in progress" });
    loadResearch(d);
    expect(Number(text(chips()[3].querySelector(".pub-filter-count")))).toBe(1);
    expect(document.getElementById("pub-o1")).toBeNull();
    const ongoing = document.getElementById("research-ongoing");
    expect(ongoing.hidden).toBe(false);
    expect(text(ongoing)).toContain("Ongoing Research");
    expect(text(ongoing)).toContain("Work in progress");
  });

  test("with no ongoing entries the Ongoing Research block stays hidden", () => {
    expect(document.getElementById("research-ongoing").hidden).toBe(true);
  });
});

describe("Cite (APA)", () => {
  afterEach(() => {
    delete navigator.clipboard;
  });

  test("builds an APA 7 reference only from complete metadata", () => {
    const data = freshData();
    loadResearch(data);
    const { apa } = window.ResearchRecord;
    expect(apa(byKey(data, "ai-ethics-academic-work"))).toBe(
      "Patwary, M. O., Islam, M. R., Islam, A., Khan, N.-e. S., Al-Jubair, M. A., Hossen, M. J., & Mridha, M. F. (2026). " +
        "The ethics of AI technology in academic work: Assessing the line between assistance and plagiarism. " +
        "International Journal of Electrical and Computer Engineering (IJECE), 16(2), 924–944. " +
        "https://doi.org/10.11591/ijece.v16i2.pp924-944"
    );
    expect(apa(byKey(data, "federated-learning-cancer-informatics-2026"))).toBe(
      "Islam, A., Nirob, S. R., Patwary, M. O., Das, P. R., Gomes, D., Islam, M. R., Ahmed, N., Ahmed, F., & Husen, M. N. (2026). " +
        "Federated learning for cancer diagnosis in low-resource settings: Evidence, barriers and clinical translation. " +
        "Informatics, 13(12), 204. https://doi.org/10.3390/informatics13120204"
    );
    expect(apa(byKey(data, "ai-textile-waste-management"))).toBe("");
  });

  test("copies the citation and confirms in a live region", async () => {
    const writeText = jest.fn(() => Promise.resolve());
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    const data = freshData();
    const [first] = loadResearch(data);
    first.querySelector(".pub-cite").click();
    await flush();
    expect(writeText).toHaveBeenCalledWith(window.ResearchRecord.apa(byKey(data, "federated-learning-cancer-informatics-2026")));
    const status = first.querySelector(".pub-cite-status");
    expect(status.getAttribute("aria-live")).toBe("polite");
    expect(text(status)).toBe("APA citation copied");
    expect(first.querySelector(".pub-cite").classList.contains("is-copied")).toBe(true);
  });

  test("when copying is blocked, shows the citation for manual selection", async () => {
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: () => Promise.reject(new Error("denied")) },
      configurable: true,
    });
    const data = freshData();
    const [first] = loadResearch(data);
    const fallback = first.querySelector(".pub-cite-text");
    expect(fallback.hidden).toBe(true);
    first.querySelector(".pub-cite").click();
    await flush();
    expect(fallback.hidden).toBe(false);
    expect(text(fallback)).toBe(window.ResearchRecord.apa(byKey(data, "federated-learning-cancer-informatics-2026")));
  });

  test("re-rendering does not bind the click handler twice", async () => {
    const writeText = jest.fn(() => Promise.resolve());
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    const data = freshData();
    loadResearch(data);
    window.ResearchRecord.render();
    document.querySelector(".pub-cite").click();
    await flush();
    expect(writeText).toHaveBeenCalledTimes(1);
  });
});

describe("ScholarlyArticle JSON-LD", () => {
  test("is injected once, valid JSON, verified fields only", () => {
    const data = freshData();
    loadResearch(data);
    window.ResearchRecord.render();
    const scripts = document.querySelectorAll('script[type="application/ld+json"]#research-jsonld');
    expect(scripts).toHaveLength(1);
    const ld = JSON.parse(scripts[0].textContent);
    expect(ld).toHaveLength(3);

    const [informatics, journal, conf] = ld;
    expect(informatics.identifier.value).toBe(INFORMATICS_DOI);
    expect(informatics.datePublished).toBe("2026-11-26");
    expect(informatics.pagination).toBe("Article 204");
    expect(informatics.isPartOf.isPartOf.isPartOf.publisher.name).toBe("MDPI");

    const ijece = byKey(data, "ai-ethics-academic-work");
    expect(journal["@type"]).toBe("ScholarlyArticle");
    expect(journal.name).toBe(ijece.title);
    expect(journal.author.map((a) => a.name)).toEqual(ijece.authors);
    expect(journal.datePublished).toBe("2026-04-01");
    expect(journal.identifier).toEqual({ "@type": "PropertyValue", propertyID: "DOI", value: ijece.doi });
    expect(journal.pageStart).toBe("924");
    expect(journal.pageEnd).toBe("944");
    expect(journal.isPartOf.issueNumber).toBe("2");
    expect(journal.isPartOf.isPartOf.volumeNumber).toBe("16");
    expect(journal.isPartOf.isPartOf.isPartOf.name).toBe(ijece.venue);

    expect(conf.author).toBeUndefined();
    expect(conf.datePublished).toBeUndefined();
    expect(conf.url).toBe(byKey(data, "ai-textile-waste-management").links.researchgate);
  });
});

describe("Hero snapshot counts", () => {
  class IO { observe() {} unobserve() {} disconnect() {} }

  function loadHero(data, rw) {
    document.body.innerHTML =
      '<a data-stat="projects">0</a><a data-stat="research">0</a><a data-stat="certificates">0</a>' +
      '<section id="projects"><div class="cards-grid" id="projects-grid"></div></section>';
    window.IntersectionObserver = IO;
    window.scrollTo = () => {};
    new Function("portfolioData", "realWorldProjects", mainSrc)(data, rw);
  }

  const rw = () => new Function(rwSrc + "; return realWorldProjects;")();
  const val = (k) => Number(text(document.querySelector('[data-stat="' + k + '"]')));

  test("current values: 23 projects, 3 research works, 16 certificates", () => {
    const data = freshData();
    loadHero(data, rw());
    expect(val("projects")).toBe(rw().length + data.projects.length);
    expect(val("projects")).toBe(23);
    expect(val("research")).toBe(3);
    expect(val("certificates")).toBe(16);
  });

  test("follow the data when it changes", () => {
    const data = freshData();
    data.research = data.research.slice(0, 1);
    data.certificates = data.certificates.slice(0, 3);
    data.projects = data.projects.slice(0, 5);
    loadHero(data, rw());
    expect(text(document.querySelector('[data-stat="research"]'))).toBe("1");
    expect(text(document.querySelector('[data-stat="certificates"]'))).toBe("3");
    expect(val("projects")).toBe(rw().length + 5);
  });

  test("duplicates are counted once (same key, same repository URL, same DOI, same certificate)", () => {
    const data = freshData();
    const p = data.projects[0];
    data.projects.push(Object.assign({}, p)); /* same key */
    data.projects.push(Object.assign({}, p, { key: "copy", repoUrl: p.repoUrl.toUpperCase() + "/" })); /* same repo */
    data.projects.push(Object.assign({}, p, { key: "copy-2", repoUrl: p.repoUrl.replace("https://", "http://www.") + ".git" }));
    const pub = data.research[0];
    data.research.push(Object.assign({}, pub, { key: "dup", doi: "https://doi.org/" + pub.doi.toUpperCase() }));
    data.certificates.push(Object.assign({}, data.certificates[0]));
    loadHero(data, rw());
    expect(val("projects")).toBe(23);
    expect(val("research")).toBe(3);
    expect(val("certificates")).toBe(16);
  });

  test("ongoing work and non-published types do not inflate Research Works", () => {
    const data = freshData();
    data.research.push({ key: "o", type: "Journal", status: "ongoing", title: "In progress" });
    data.research.push({ key: "pp", type: "Preprint", title: "A preprint" });
    data.research.push({ key: "bk", type: "Book", title: "A book" });
    loadHero(data, rw());
    expect(val("research")).toBe(4);
  });

  test("index.html carries no hard-coded snapshot numbers", () => {
    ["projects", "research", "certificates"].forEach((k) => {
      const m = indexHtml.match(new RegExp('data-stat="' + k + '">([^<]*)<'));
      expect(m).not.toBeNull();
      expect(m[1]).not.toMatch(/\d/);
    });
  });

  test("certificate cards render once per record and the new PDF is listed", () => {
    const data = freshData();
    document.body.innerHTML = '<div id="cert-container" class="marquee-mode"><div id="cert-grid"></div></div>';
    window.IntersectionObserver = IO;
    new Function("portfolioData", "realWorldProjects", mainSrc)(data, rw());
    const real = document.querySelectorAll("#cert-grid > .cert-card[data-cert-id]");
    expect(real).toHaveLength(16);
    const ids = Array.from(real).map((c) => c.getAttribute("data-cert-id"));
    expect(new Set(ids).size).toBe(16);
    const pdf = document.querySelector('[data-cert-id="cert-informatics-4632825-acceptance"] a');
    expect(pdf.getAttribute("href")).toBe("view/assets/Images/Acceptance-Certificate-informatics-4632825.pdf");
    expect(pdf.rel).toContain("noopener");
    /* marquee copies are hidden from assistive tech and the tab order */
    document.querySelectorAll(".cert-clone a").forEach((a) => expect(a.getAttribute("tabindex")).toBe("-1"));
  });
});
