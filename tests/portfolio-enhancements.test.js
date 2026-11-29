/**
 * 2026-11-30 enhancements: navigation structure, project data integrity,
 * project detail links, and the data-driven contact block.
 */
const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");
const dataSrc = read("model/portfolio-data.js");
const detailsSrc = read("model/project-details.js");
const mainSrc = read("controller/main.js");
const rwSrc = read("model/real-world-projects.js");
const indexHtml = read("index.html");

const freshData = () => new Function(dataSrc + "; return portfolioData;")();
const rw = () => new Function(rwSrc + "; return realWorldProjects;")();
const text = (el) => el.textContent.replace(/\s+/g, " ").trim();
class IO { observe() {} unobserve() {} disconnect() {} }

function parseIndex() {
  return new DOMParser().parseFromString(indexHtml, "text/html");
}

describe("Navigation", () => {
  const doc = parseIndex();
  const EXPECTED = ["Home", "Experience", "Education", "Research", "Skills", "Certificates", "Photo Gallery", "Contact"];

  test("desktop nav lists exactly the eight sections, without Projects", () => {
    expect(Array.from(doc.querySelectorAll(".nav-links .nav-link")).map(text)).toEqual(EXPECTED);
  });

  test("mobile menu lists the same eight sections", () => {
    expect(Array.from(doc.querySelectorAll(".nav-links-mobile .nav-link-chip")).map(text)).toEqual(EXPECTED);
  });

  test("the Projects shortcut beside the theme switch is kept and targets #projects", () => {
    const cta = doc.querySelector(".nav-cta .nav-cta-btn");
    expect(cta).not.toBeNull();
    expect(text(cta)).toContain("Projects");
    expect(cta.getAttribute("data-scroll")).toBe("projects");
    expect(cta.getAttribute("type")).toBe("button");
    expect(cta.previousElementSibling.id).toBe("theme-toggle");
    expect(doc.getElementById("projects")).not.toBeNull();
  });

  test("nav links are keyboard reachable (real href to an existing section)", () => {
    doc.querySelectorAll(".nav-links .nav-link, .footer-nav-link").forEach((a) => {
      const href = a.getAttribute("href");
      expect(href).toMatch(/^#[a-z-]+$/);
      expect(doc.getElementById(href.slice(1))).not.toBeNull();
    });
  });

  test("the Projects shortcut shows the active state while Projects is current", () => {
    document.body.innerHTML =
      '<nav class="nav-links"><a class="nav-link" href="#home" data-target="home">Home</a></nav>' +
      '<div class="nav-cta"><button class="nav-cta-btn" data-scroll="projects">Projects</button></div>' +
      '<section id="home"></section><section id="projects"><div id="projects-grid"></div></section>';
    window.IntersectionObserver = IO;
    window.scrollTo = () => {};
    new Function("portfolioData", "realWorldProjects", mainSrc)(freshData(), rw());
    const cta = document.querySelector(".nav-cta-btn");
    expect(cta.classList.contains("active")).toBe(false);
    cta.click();
    expect(cta.classList.contains("active")).toBe(true);
    expect(cta.getAttribute("aria-current")).toBe("location");
    document.querySelector(".nav-link").click();
    expect(cta.classList.contains("active")).toBe(false);
  });
});

describe("Project data integrity", () => {
  const data = freshData();
  const all = rw().map((p) => ({ id: p.id, repo: p.repoUrl })).concat(data.projects.map((p) => ({ id: p.key, repo: p.repoUrl })));
  const norm = (u) => u.toLowerCase().replace(/^https?:\/\/(www\.)?/, "").replace(/\.git$/, "").replace(/\/+$/, "");

  test("ids and repository URLs are unique across both collections", () => {
    expect(new Set(all.map((p) => p.id)).size).toBe(all.length);
    const repos = all.filter((p) => p.repo).map((p) => norm(p.repo));
    expect(new Set(repos).size).toBe(repos.length);
  });

  test("every repository link points at a specific Abtahi360 repository, never the profile root", () => {
    data.projects.forEach((p) => {
      expect(p.repoUrl).toMatch(/^https:\/\/github\.com\/Abtahi360\/[A-Za-z0-9._-]+$/);
      (p.relatedRepos || []).forEach((r) => expect(r.url).toMatch(/^https:\/\/github\.com\/Abtahi360\/[A-Za-z0-9._-]+$/));
    });
  });

  test("related repositories are not also separate cards", () => {
    const cardRepos = new Set(all.filter((p) => p.repo).map((p) => norm(p.repo)));
    data.projects.forEach((p) => (p.relatedRepos || []).forEach((r) => expect(cardRepos.has(norm(r.url))).toBe(false)));
  });

  test("every project has detail content", () => {
    const details = new Function(detailsSrc + "; return projectDetails;")();
    data.projects.forEach((p) => {
      expect(details[p.key]).toBeDefined();
      expect(details[p.key].body.length).toBeGreaterThan(100);
    });
  });

  test("concept-illustration thumbnails say so in their alt text", () => {
    const concept = ["ftp-media-content-portal", "amusement-park-management", "python-mini-projects", "cpp-dsa-labs", "meal-expense-tracker"];
    concept.forEach((key) => {
      const p = data.projects.find((x) => x.key === key);
      expect(p.media[0].alt).toMatch(/^Concept illustration/);
    });
  });
});

describe("Project detail links", () => {
  test("the dialog lists the repository, the live demo and related repositories from the record", () => {
    document.body.innerHTML =
      '<section id="projects"><div class="cards-grid" id="projects-grid">' +
      '<article class="card" data-project-key="python-mini-projects"><h3 class="card-title">Python</h3></article>' +
      '<article class="card" data-project-key="news-presenter-portfolio"><h3 class="card-title">News</h3></article>' +
      "</div></section>" +
      '<div class="project-modal-backdrop" id="project-modal-backdrop" aria-hidden="true"><div class="project-modal">' +
      '<h3 id="project-modal-title"></h3><button class="project-modal-close">Close</button>' +
      '<div id="project-modal-body"></div><button id="project-modal-close-btn">Close</button></div></div>';
    const data = freshData();
    new Function("portfolioData", detailsSrc)(data);
    window.ProjectDetailsModal.open("python-mini-projects");
    const body = document.getElementById("project-modal-body");
    const links = Array.from(body.querySelectorAll(".pd-links a"));
    expect(links[0].getAttribute("href")).toBe("https://github.com/Abtahi360/python-mini-projects");
    expect(links.slice(1).map((a) => a.getAttribute("href"))).toEqual(
      data.projects.find((p) => p.key === "python-mini-projects").relatedRepos.map((r) => r.url)
    );
    links.forEach((a) => {
      expect(a.target).toBe("_blank");
      expect(a.rel).toBe("noopener noreferrer");
    });
    window.ProjectDetailsModal.close();
    window.ProjectDetailsModal.open("news-presenter-portfolio");
    const live = Array.from(body.querySelectorAll(".pd-links a")).find((a) => text(a).startsWith("Live demo"));
    expect(live.getAttribute("href")).toBe("https://portfolio-for-kamran.vercel.app");
  });
});

describe("Contact", () => {
  function loadContact(data) {
    document.body.innerHTML =
      '<div class="contact-value" data-contact="address">old</div>' +
      '<div class="contact-social-row"><a class="social-icon-btn social-github" href="https://github.com/Abtahi360">G</a></div>' +
      '<div class="footer-social-links"></div>';
    window.IntersectionObserver = IO;
    new Function("portfolioData", "realWorldProjects", mainSrc)(data, rw());
  }

  test("address comes from the data and index.html's fallback matches it", () => {
    const data = freshData();
    loadContact(data);
    expect(text(document.querySelector('[data-contact="address"]'))).toBe("Bashundhara R/A, Dhaka, Bangladesh");
    expect(indexHtml).toContain('data-contact="address">Bashundhara R/A, Dhaka, Bangladesh<');
    expect(indexHtml).not.toContain("Sahapur");
  });

  test("ORCID is rendered with the verified URL, safely, in the card and the footer", () => {
    loadContact(freshData());
    const card = document.querySelector(".contact-social-row .social-orcid");
    const foot = document.querySelector(".footer-social-links .social-orcid");
    [card, foot].forEach((a) => {
      expect(a.getAttribute("href")).toBe("https://orcid.org/0009-0000-0788-9090");
      expect(a.target).toBe("_blank");
      expect(a.rel).toBe("noopener noreferrer");
      expect(a.getAttribute("aria-label")).toContain("ORCID");
    });
  });

  test("ResearchGate stays unrendered until a verified URL is configured", () => {
    const data = freshData();
    expect(data.contact.profiles.researchgate).toBe("");
    loadContact(data);
    expect(document.querySelector(".social-researchgate")).toBeNull();
    data.contact.profiles.researchgate = "https://www.researchgate.net/profile/Example";
    loadContact(data);
    expect(document.querySelectorAll(".social-researchgate")).toHaveLength(2);
  });

  test("non-https profile values are ignored", () => {
    const data = freshData();
    data.contact.profiles.orcid = "javascript:alert(1)";
    loadContact(data);
    expect(document.querySelector(".social-orcid")).toBeNull();
  });
});
