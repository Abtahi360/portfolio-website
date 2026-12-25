/**
 * Appointment letter: the card button (controller/experience.js), the viewer
 * (controller/letter-viewer.js) and the certificate wall's fill attributes.
 * jsdom has no modal dialog, so showModal/close are polyfilled.
 */
const fs = require("fs");
const path = require("path");
const root = path.resolve(__dirname, "..");
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");
const dataSrc = read("model/portfolio-data.js");
const expSrc = read("controller/experience.js");
const viewerSrc = read("controller/letter-viewer.js");
const scatterSrc = read("controller/cert-scatter.js");

const PDF = "view/assets/documents/IdeaXLab-Appointment-Letter.pdf";
const WEBP = "view/assets/Images/IdeaXLab-Appointment-Letter.webp";

class IO { observe() {} unobserve() {} disconnect() {} }

const freshData = () => new Function(dataSrc + "; return portfolioData;")();
const txt = (el) => el.textContent.replace(/\s+/g, " ").trim();
const q = (sel) => document.querySelector(sel);

function polyfillDialog() {
  const proto = window.HTMLDialogElement.prototype;
  proto.showModal = function () { this.setAttribute("open", ""); };
  proto.close = function () {
    if (!this.hasAttribute("open")) return;
    this.removeAttribute("open");
    this.dispatchEvent(new window.Event("close"));
  };
}
function removeDialogSupport() {
  delete window.HTMLDialogElement.prototype.showModal;
  delete window.HTMLDialogElement.prototype.close;
}

function mountCards(experience) {
  document.body.innerHTML = '<section id="experience"><div id="experience-timeline"></div></section>';
  window.IntersectionObserver = IO;
  window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
  const data = freshData();
  if (experience !== undefined) data.experience = experience;
  new Function("portfolioData", expSrc)(data);
  return data;
}

/* The viewer listens on document, so it is loaded once for the whole file. */
beforeAll(() => {
  window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
  new Function(viewerSrc)();
});

afterEach(() => {
  jest.useRealTimers();
  if (q("dialog.lv[open]")) {
    jest.useFakeTimers();
    window.LetterViewer.close();
    jest.runAllTimers();
    jest.useRealTimers();
  }
  removeDialogSupport();
  document.body.innerHTML = "";
});

function click(el, init) {
  const event = new window.MouseEvent("click", Object.assign({ bubbles: true, cancelable: true, button: 0 }, init));
  /* stop jsdom from trying to navigate, after the viewer has had its say */
  let prevented;
  const guard = (e) => { prevented = e.defaultPrevented; e.preventDefault(); };
  window.addEventListener("click", guard);
  el.dispatchEvent(event);
  window.removeEventListener("click", guard);
  return prevented;
}

describe("Letter button on the experience card", () => {
  test("only entries with a safe pdf get the button; the toggle comes first", () => {
    const data = mountCards();
    const links = document.querySelectorAll(".exp-letter");
    expect(data.experience.filter((e) => e.letter)).toHaveLength(1);
    expect(links).toHaveLength(1);
    const a = links[0];
    expect(a.closest(".exp-item").querySelector(".exp-company").textContent).toContain("IdeaXLab");
    expect(a.getAttribute("href")).toBe(PDF);
    expect(a.getAttribute("target")).toBe("_blank");
    expect(a.getAttribute("rel")).toBe("noopener");
    expect(a.getAttribute("aria-haspopup")).toBe("dialog");
    expect(a.getAttribute("aria-label")).toBe("View appointment letter, IdeaXLab");
    expect(txt(a)).toBe("View appointment letter");
    expect(a.parentElement.className).toBe("exp-actions");
    expect(a.previousElementSibling.className).toBe("exp-toggle");
    expect(a.parentElement.nextElementSibling.classList.contains("exp-details")).toBe(true);
  });

  test("no wrapper when there is neither a toggle nor a letter", () => {
    mountCards([{ role: "r", company: "c", period: "2025" }]);
    expect(q(".exp-actions")).toBeNull();
    mountCards([{ role: "r", company: "c", period: "2025", letter: { pdf: "a.pdf" } }]);
    expect(q(".exp-actions .exp-letter")).not.toBeNull();
    expect(q(".exp-toggle")).toBeNull();
  });

  test.each([
    "javascript:alert(1)",
    "javascript:alert(1)//x.pdf",
    "data:application/pdf;base64,AAAA",
    "view/letter.exe",
    "https://example.com/letter.html",
    ""
  ])("refuses %p", (pdf) => {
    mountCards([{ role: "r", company: "c", period: "2025", letter: { pdf } }]);
    expect(q(".exp-letter")).toBeNull();
  });

  test("escapes every value and refuses an unsafe preview", () => {
    mountCards([{
      role: '"><img src=x onerror=1>', company: "<b>co</b>", period: "2025",
      letter: { pdf: "https://example.com/a.pdf", label: "<i>x</i>", alt: '" onmouseover="1', preview: "javascript:alert(1)" }
    }]);
    const a = q(".exp-letter");
    expect(document.querySelector("#experience-timeline img, #experience-timeline b, #experience-timeline i")).toBeNull();
    expect(a.getAttribute("onmouseover")).toBeNull();
    expect(a.getAttribute("data-letter-alt")).toBe('" onmouseover="1');
    expect(a.getAttribute("data-letter-role")).toBe('"><img src=x onerror=1>');
    expect(a.getAttribute("data-letter-preview")).toBe("");
  });

  test("the letter and its preview are on disk", () => {
    const letter = freshData().experience.find((e) => e.letter).letter;
    expect(letter.pdf).toBe(PDF);
    expect(letter.preview).toBe(WEBP);
    expect(fs.existsSync(path.join(root, PDF))).toBe(true);
    expect(fs.existsSync(path.join(root, WEBP))).toBe(true);
  });

  test("the toggle still expands the contributions, now through .is-open", () => {
    mountCards();
    const btn = q(".exp-toggle");
    const panel = document.getElementById(btn.getAttribute("aria-controls"));
    btn.click();
    expect(btn.getAttribute("aria-expanded")).toBe("true");
    expect(panel.classList.contains("is-open")).toBe(true);
    btn.click();
    expect(btn.getAttribute("aria-expanded")).toBe("false");
    expect(panel.classList.contains("is-open")).toBe(false);
  });
});

describe("Letter viewer", () => {
  test("a plain click opens the dialog with the title, subline, image and links", () => {
    polyfillDialog();
    mountCards();
    expect(click(q(".exp-letter"))).toBe(true);
    const dlg = q("dialog.lv");
    expect(dlg.open).toBe(true);
    expect(dlg.getAttribute("aria-labelledby")).toBe("lv-title");
    expect(txt(q("#lv-title"))).toBe("Appointment letter");
    expect(txt(q(".lv-sub"))).toBe("IdeaXLab \u00B7 Research Assistant \u00B7 3 October 2026");
    expect(q(".lv-img").getAttribute("src")).toBe(WEBP);
    expect(q(".lv-img").getAttribute("width")).toBe("1600");
    expect(q(".lv-img").getAttribute("alt")).toMatch(/Appointment letter on IdeaXLab letterhead/);
    expect(q(".lv-open").getAttribute("href")).toBe(PDF);
    expect(q(".lv-open").getAttribute("target")).toBe("_blank");
    expect(q(".lv-dl").getAttribute("href")).toBe(PDF);
    expect(q(".lv-dl").getAttribute("download")).toBe("IdeaXLab-Appointment-Letter.pdf");
    expect(q(".lv-logo img").getAttribute("src")).toContain("IdeaXLab_Logo");
    expect(document.activeElement).toBe(q(".lv-close"));
    expect(document.documentElement.classList.contains("lv-lock")).toBe(true);
    dlg.querySelectorAll(".lv-btn").forEach((b) => {
      expect(b.getAttribute("aria-label")).toBeTruthy();
      expect(b.getAttribute("title")).toBeTruthy();
    });
  });

  test.each(["ctrlKey", "metaKey", "shiftKey"])("a %s click is left to the browser", (key) => {
    polyfillDialog();
    mountCards();
    expect(click(q(".exp-letter"), { [key]: true })).toBe(false);
    expect(q("dialog.lv[open]")).toBeNull();
  });

  test("without showModal the link opens the PDF as usual", () => {
    mountCards();
    expect(click(q(".exp-letter"))).toBe(false);
    expect(q("dialog.lv[open]")).toBeNull();
  });

  test("zoom toggles and every open starts at fit", () => {
    polyfillDialog();
    mountCards();
    click(q(".exp-letter"));
    q(".lv-zoom").click();
    expect(q("dialog.lv").classList.contains("is-zoomed")).toBe(true);
    expect(q(".lv-zoom").getAttribute("aria-pressed")).toBe("true");
    jest.useFakeTimers();
    q(".lv-close").click();
    jest.runAllTimers();
    click(q(".exp-letter"));
    expect(q("dialog.lv").classList.contains("is-zoomed")).toBe(false);
    expect(q(".lv-zoom").getAttribute("aria-pressed")).toBe("false");
  });

  test("close restores focus and unlocks the page", () => {
    polyfillDialog();
    mountCards();
    const link = q(".exp-letter");
    link.focus();
    click(link);
    jest.useFakeTimers();
    q(".lv-close").click();
    jest.advanceTimersByTime(200);
    expect(q("dialog.lv").open).toBe(false);
    expect(document.documentElement.classList.contains("lv-lock")).toBe(false);
    expect(document.documentElement.style.paddingRight).toBe("");
    expect(document.activeElement).toBe(link);
  });

  test("Esc closes; reopening during the close animation leaves it open", () => {
    polyfillDialog();
    mountCards();
    const link = q(".exp-letter");
    click(link);
    jest.useFakeTimers();
    const esc = () => q("dialog.lv").dispatchEvent(new window.KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    esc();
    window.LetterViewer.open(link);
    jest.advanceTimersByTime(400);
    expect(q("dialog.lv").open).toBe(true);
    expect(document.documentElement.classList.contains("lv-lock")).toBe(true);
    esc();
    jest.advanceTimersByTime(400);
    expect(q("dialog.lv").open).toBe(false);
  });

  test("a click on the backdrop closes, a click inside the panel does not", () => {
    polyfillDialog();
    mountCards();
    click(q(".exp-letter"));
    jest.useFakeTimers();
    const press = (el) => {
      el.dispatchEvent(new window.MouseEvent("pointerdown", { bubbles: true }));
      el.dispatchEvent(new window.MouseEvent("click", { bubbles: true }));
      jest.advanceTimersByTime(400);
    };
    press(q(".lv-head"));
    expect(q("dialog.lv").open).toBe(true);
    press(q("dialog.lv"));
    expect(q("dialog.lv").open).toBe(false);
  });

  test("a preview that fails to load offers the PDF instead", () => {
    polyfillDialog();
    mountCards();
    click(q(".exp-letter"));
    q(".lv-img").dispatchEvent(new window.Event("error"));
    expect(q(".lv-sheet").hidden).toBe(true);
    expect(q(".lv-error").hidden).toBe(false);
    expect(q(".lv-error a").getAttribute("href")).toBe(PDF);
  });
});

describe("Certificate wall hub", () => {
  test.each([13, 14, 15, 16])("marks the leftover cells for %i certificates", (n) => {
    document.body.innerHTML = '<div id="cert-container" class="scatter-mode"><div id="cert-grid">' +
      '<div class="cert-card"></div>'.repeat(n) + "</div></div>";
    window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
    const data = freshData();
    data.certificates = data.certificates.slice(0, n);
    new Function("portfolioData", scatterSrc)(data);
    expect(q(".cs-hub").getAttribute("data-fill4")).toBe(String(n % 4));
    expect(q(".cs-hub").getAttribute("data-fill3")).toBe(String(n % 3));
  });
});
