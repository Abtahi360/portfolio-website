/* ── Research & Publications: "Publication Record" ─────────────
   Renders portfolioData.research into #research-list (an <ol>), a
   one-line summary into #research-summary, the type filter into
   #research-filters and, only when such entries exist, an
   "Ongoing Research" list into #research-ongoing.
   Styles: view/css/research.css.

   Each entry = a rail (year · type · [index]) + the record:
     title (serif) → authors (you emphasised) → venue in citation form →
     fact chips → one-line finding → methods / contribution →
     abstract disclosure (preview → full abstract + keywords) →
     DOI / View article / View certificate / ResearchGate / Cite (APA).

   Ordering: newest first by `date` (or `year`); undated entries follow
   in data order. Filtering: portfolioData.researchCategories maps each
   tab to explicit `type` values. Nothing is inferred from title text.

   Only fields present in the data are shown. "Cite (APA)" appears only
   when authors, year and venue are all known, so no citation is ever
   built from partial metadata. ScholarlyArticle JSON-LD is generated
   from the same data and contains only the fields that exist.

   Exposed for tests: window.ResearchRecord.{apa, render, jsonLd, sort, categoryOf}
   ──────────────────────────────────────────────────────────── */
(function () {
  "use strict";

  var EXT_ICON =
    '<svg class="pub-ext" viewBox="0 0 16 16" width="11" height="11" fill="none" stroke="currentColor" ' +
    'stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M4 4h8v8"/><path d="M12 4 4 12"/></svg>';

  var CHEVRON =
    '<svg class="pub-abs-icon" viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" ' +
    'stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' +
    '<path d="M4 6l4 4 4-4"/></svg>';

  var NEW_TAB = '<span class="visually-hidden"> (opens in a new tab)</span>';

  var DEFAULT_CATEGORIES = [
    { id: "journal", label: "Journals", types: ["Journal"] },
    { id: "conference", label: "Conferences", types: ["Conference"] },
    { id: "book", label: "Books", types: ["Book", "Book Chapter"] }
  ];

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function pad2(n) {
    return (n < 10 ? "0" : "") + n;
  }

  function list(arr) {
    return Array.isArray(arr) ? arr.filter(function (x) { return x != null && String(x).trim() !== ""; }) : [];
  }

  function doiUrl(doi) {
    return doi ? "https://doi.org/" + doi : "";
  }

  function categories() {
    var c = typeof portfolioData !== "undefined" && Array.isArray(portfolioData.researchCategories)
      ? portfolioData.researchCategories : null;
    return c && c.length ? c : DEFAULT_CATEGORIES;
  }

  /* Filter id for a publication, from its explicit `type` only ("" when none). */
  function categoryOf(pub) {
    var t = String((pub && pub.type) || "").toLowerCase();
    var cats = categories();
    for (var i = 0; i < cats.length; i++) {
      if ((cats[i].types || []).some(function (x) { return String(x).toLowerCase() === t; })) return cats[i].id;
    }
    return "";
  }

  function isOngoing(pub) {
    return String((pub && pub.status) || "").toLowerCase() === "ongoing";
  }

  /* Newest first; undated entries keep their data order after the dated ones. */
  function sortTime(pub) {
    if (pub.date) {
      var t = Date.parse(pub.date);
      if (!isNaN(t)) return t;
    }
    if (pub.year) return Date.UTC(Number(pub.year), 0, 1);
    return null;
  }

  function sort(items) {
    return items
      .map(function (p, i) { return { p: p, i: i, t: sortTime(p) }; })
      .sort(function (a, b) {
        if (a.t === null && b.t === null) return a.i - b.i;
        if (a.t === null) return 1;
        if (b.t === null) return -1;
        return b.t - a.t || a.i - b.i;
      })
      .map(function (r) { return r.p; });
  }

  /* APA 7 reference, or "" when any required part is unknown. */
  function apa(pub) {
    if (!pub || !pub.citationAuthors || !pub.year || !pub.title || !pub.venue) return "";
    var title = pub.citationTitle || pub.title;
    var parts = [pub.citationAuthors + " (" + pub.year + ").", title.replace(/\.$/, "") + "."];
    if (pub.type === "Journal") {
      var vol = pub.volume ? ", " + pub.volume + (pub.issue ? "(" + pub.issue + ")" : "") : "";
      var loc = pub.pages || pub.articleNumber;
      parts.push(pub.venue + vol + (loc ? ", " + loc : "") + ".");
    } else {
      parts.push("In " + pub.venue + (pub.venueDetail ? ", " + pub.venueDetail : "") + ".");
    }
    if (pub.doi) parts.push(doiUrl(pub.doi));
    return parts.join(" ");
  }

  function venueLine(pub) {
    var html = "<cite>" + esc(pub.venue) + "</cite>";
    var bits = [];
    if (pub.volume) bits.push("Vol. " + esc(pub.volume) + (pub.issue ? ", No. " + esc(pub.issue) : ""));
    if (pub.articleNumber) bits.push("Article " + esc(pub.articleNumber));
    if (pub.pages) bits.push("pp. " + esc(pub.pages));
    if (pub.venueDetail) bits.push(esc(pub.venueDetail));
    if (pub.publisher) bits.push(esc(pub.publisher));
    return html + (bits.length ? ", " + bits.join(", ") : "");
  }

  function dateLine(pub) {
    if (!pub.date) return "";
    var d = new Date(pub.date + "T00:00:00Z");
    if (isNaN(d.getTime())) return "";
    var months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    return '<span class="pub-date">Published <time datetime="' + esc(pub.date) + '">' +
      d.getUTCDate() + " " + months[d.getUTCMonth()] + " " + d.getUTCFullYear() + "</time></span>";
  }

  function authorsLine(pub, selfName) {
    var authors = list(pub.authors);
    if (!authors.length) return "";
    return (
      '<p class="pub-authors">' +
      authors.map(function (a) {
        return a === selfName ? '<strong class="pub-self">' + esc(a) + "</strong>" : esc(a);
      }).join(", ") +
      "</p>"
    );
  }

  function chips(items, cls) {
    items = list(items);
    if (!items.length) return "";
    return '<ul class="' + cls + '">' + items.map(function (i) { return "<li>" + esc(i) + "</li>"; }).join("") + "</ul>";
  }

  function column(label, items) {
    var c = chips(items, "pub-chips");
    return c ? '<div class="pub-col"><h4 class="pub-label">' + label + "</h4>" + c + "</div>" : "";
  }

  /* The certificate a publication points to, resolved from the one
     certificates list so the PDF path exists in a single place. */
  function certificateFor(pub) {
    if (!pub || !pub.certificateId || typeof portfolioData === "undefined") return null;
    var certs = Array.isArray(portfolioData.certificates) ? portfolioData.certificates : [];
    for (var i = 0; i < certs.length; i++) {
      if (certs[i] && certs[i].id === pub.certificateId && certs[i].image) return certs[i];
    }
    return null;
  }

  function extLink(href, inner, cls) {
    return '<a class="' + cls + '" href="' + esc(href) + '" target="_blank" rel="noopener noreferrer">' +
      inner + EXT_ICON + NEW_TAB + "</a>";
  }

  function actions(pub, citation) {
    var out = [];
    if (pub.doi) {
      out.push(extLink(doiUrl(pub.doi),
        '<span>DOI <span class="pub-doi">' + esc(pub.doi) + "</span></span>", "pub-btn pub-btn--primary"));
    }
    var article = pub.links && pub.links.article;
    if (article) out.push(extLink(article, "<span>View article</span>", "pub-btn" + (pub.doi ? "" : " pub-btn--primary")));
    var cert = certificateFor(pub);
    if (cert) {
      out.push(
        '<a class="pub-btn pub-btn--cert" href="' + esc(typeof driveAssets !== "undefined" ? driveAssets.link(cert.image) : cert.image) + '" target="_blank" rel="noopener noreferrer">' +
        "<span>View certificate</span>" + EXT_ICON +
        '<span class="visually-hidden"> (' + esc(cert.title) + ", opens in a new tab)</span></a>"
      );
    }
    var rg = pub.links && pub.links.researchgate;
    if (rg) out.push(extLink(rg, "<span>ResearchGate</span>", "pub-btn" + (pub.doi || article ? "" : " pub-btn--primary")));
    var pdf = pub.links && pub.links.pdf;
    if (pdf) out.push(extLink(pdf, "<span>PDF</span>", "pub-btn"));
    if (citation) {
      out.push('<button type="button" class="pub-btn pub-cite" data-cite-key="' + esc(pub.key) + '">Cite (APA)</button>');
      out.push('<span class="pub-cite-status" role="status" aria-live="polite"></span>');
    }
    if (!out.length) return "";
    return (
      '<div class="pub-actions">' + out.join("") + "</div>" +
      (citation ? '<p class="pub-cite-text" hidden>' + esc(citation) + "</p>" : "")
    );
  }

  function keywordsLine(keywords) {
    return keywords.length
      ? '<p class="pub-keywords"><span class="pub-label">Keywords</span> ' + keywords.map(esc).join(", ") + "</p>"
      : "";
  }

  /* First sentence (capped) as the collapsed preview. */
  function previewText(abstract) {
    var s = String(abstract || "").trim();
    var m = s.match(/^.{40,}?[.!?](?=\s+[A-Z(])/);
    var first = m ? m[0] : s;
    if (first.length > 240) first = first.slice(0, 237).replace(/\s+\S*$/, "") + "…";
    return first;
  }

  /* Collapsed: a one-sentence preview + "Read abstract".
     Expanded:  full abstract + keywords, toggle reads "Show less".
     Both folds animate grid-template-rows 0fr ↔ 1fr (dynamic height,
     no measuring); collapsed content is visibility:hidden so it leaves
     the tab order and the accessibility tree.                         */
  function abstractBlock(pub, id) {
    var keywords = list(pub.keywords);
    if (!pub.abstract) return keywordsLine(keywords);
    var rid = id + "-abstract";
    return (
      '<div class="pub-abstract" data-open="false">' +
      '<button type="button" class="pub-abs-toggle" id="' + esc(rid) + '-toggle" aria-expanded="false" aria-controls="' + esc(rid) + '">' +
      '<span class="pub-abs-label">Read abstract</span>' + CHEVRON + "</button>" +
      '<div class="pub-abs-fold pub-abs-preview" aria-hidden="true"><div class="pub-abs-inner">' +
      "<p>" + esc(previewText(pub.abstract)) + "</p></div></div>" +
      '<div class="pub-abs-fold pub-abs-region" id="' + esc(rid) + '" role="region" aria-label="Abstract and keywords">' +
      '<div class="pub-abs-inner"><p class="pub-abs-text">' + esc(pub.abstract) + "</p>" + keywordsLine(keywords) + "</div></div>" +
      "</div>"
    );
  }

  function renderEntry(pub, index, selfName) {
    var id = "pub-" + pub.key;
    var citation = apa(pub);
    var cat = categoryOf(pub);
    return (
      '<li class="pub" id="' + esc(id) + '"' + (cat ? ' data-category="' + esc(cat) + '"' : "") + ">" +
      '<div class="pub-rail">' +
      (pub.year ? '<span class="pub-year">' + esc(pub.year) + "</span>" : "") +
      '<span class="pub-type">' + esc(pub.type || "Publication") + "</span>" +
      '<span class="pub-no" aria-hidden="true">[' + pad2(index + 1) + "]</span>" +
      "</div>" +
      '<article class="pub-main" aria-labelledby="' + esc(id) + '-title">' +
      '<h3 class="pub-title" id="' + esc(id) + '-title">' + esc(pub.title) + "</h3>" +
      authorsLine(pub, selfName) +
      (pub.venue ? '<p class="pub-venue">' + venueLine(pub) + (pub.date ? " " + dateLine(pub) : "") + "</p>" : "") +
      chips(pub.facts, "pub-facts") +
      (pub.tldr ? '<p class="pub-tldr"><span class="visually-hidden">Key finding: </span>' + esc(pub.tldr) + "</p>" : "") +
      (function () {
        var cols = column("Methods", pub.methods) + column("My contribution", pub.contribution);
        return cols ? '<div class="pub-cols">' + cols + "</div>" : "";
      })() +
      abstractBlock(pub, id) +
      actions(pub, citation) +
      "</article></li>"
    );
  }

  function joinAnd(parts) {
    if (parts.length < 2) return parts.join("");
    return parts.slice(0, -1).join(", ") + " and " + parts[parts.length - 1];
  }

  function summaryText(items) {
    var byType = {};
    var order = [];
    items.forEach(function (p) {
      var t = p.type || "Publication";
      if (!byType[t]) { byType[t] = 0; order.push(t); }
      byType[t]++;
    });
    return joinAnd(order.map(function (t) {
      var n = byType[t];
      var label = t === "Conference" ? "conference paper" : t === "Journal" ? "journal article" : t.toLowerCase();
      return n + " " + label + (n === 1 ? "" : "s");
    }));
  }

  /* schema.org ScholarlyArticle, verified fields only */
  function jsonLd(items) {
    return items.map(function (pub) {
      var o = { "@context": "https://schema.org", "@type": "ScholarlyArticle", name: pub.title, headline: pub.title.slice(0, 110) };
      var authors = list(pub.authors);
      if (authors.length) o.author = authors.map(function (a) { return { "@type": "Person", name: a }; });
      if (pub.date || pub.year) o.datePublished = pub.date || String(pub.year);
      if (pub.abstract) o.abstract = pub.abstract;
      if (list(pub.keywords).length) o.keywords = list(pub.keywords).join(", ");
      if (pub.type === "Journal" && pub.venue) {
        var periodical = { "@type": "Periodical", name: pub.venue };
        if (pub.issn) periodical.issn = pub.issn;
        if (pub.publisher) periodical.publisher = { "@type": "Organization", name: pub.publisher };
        var container = periodical;
        if (pub.volume) container = { "@type": "PublicationVolume", volumeNumber: String(pub.volume), isPartOf: container };
        if (pub.issue) container = { "@type": "PublicationIssue", issueNumber: String(pub.issue), isPartOf: container };
        o.isPartOf = container;
      } else if (pub.venue) {
        o.isPartOf = { "@type": "Event", name: pub.venue + (pub.venueDetail ? ", " + pub.venueDetail : "") };
      }
      if (pub.pages) {
        var pg = String(pub.pages).split(/[–-]/);
        o.pagination = pub.pages;
        if (pg.length === 2) { o.pageStart = pg[0].trim(); o.pageEnd = pg[1].trim(); }
      } else if (pub.articleNumber) {
        o.pagination = "Article " + pub.articleNumber;
      }
      if (pub.doi) {
        o.identifier = { "@type": "PropertyValue", propertyID: "DOI", value: pub.doi };
        o.url = doiUrl(pub.doi);
        o.sameAs = doiUrl(pub.doi);
      } else if (pub.links && pub.links.article) {
        o.url = pub.links.article;
      } else if (pub.links && pub.links.researchgate) {
        o.url = pub.links.researchgate;
      }
      return o;
    });
  }

  function injectJsonLd(items) {
    var data = jsonLd(items);
    if (!data.length || !document.head) return;
    var old = document.getElementById("research-jsonld");
    if (old) old.remove();
    var s = document.createElement("script");
    s.type = "application/ld+json";
    s.id = "research-jsonld";
    s.textContent = JSON.stringify(data.length === 1 ? data[0] : data);
    document.head.appendChild(s);
  }

  /* Clipboard with a fallback for older browsers / non-secure contexts. */
  function copyText(text) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function" && window.isSecureContext !== false) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve, reject) {
      try {
        var ta = document.createElement("textarea");
        ta.value = text;
        ta.setAttribute("readonly", "");
        ta.style.position = "fixed";
        ta.style.top = "-1000px";
        document.body.appendChild(ta);
        ta.select();
        var ok = document.execCommand && document.execCommand("copy");
        ta.remove();
        ok ? resolve() : reject(new Error("copy failed"));
      } catch (e) {
        reject(e);
      }
    });
  }

  function setAbstractOpen(wrap, open) {
    if (!wrap) return;
    var btn = wrap.querySelector(".pub-abs-toggle");
    var label = wrap.querySelector(".pub-abs-label");
    wrap.setAttribute("data-open", open ? "true" : "false");
    if (btn) btn.setAttribute("aria-expanded", open ? "true" : "false");
    if (label) label.textContent = open ? "Show less" : "Read abstract";
  }

  /* One delegated listener per list (re-renders reuse it). */
  function bindList(listEl, items) {
    listEl._researchItems = items;
    if (listEl._citeBound) return;
    listEl._citeBound = true;
    listEl.addEventListener("click", function (event) {
      var target = event.target;
      var toggle = target.closest ? target.closest(".pub-abs-toggle") : null;
      if (toggle && listEl.contains(toggle)) {
        var wrap = toggle.closest(".pub-abstract");
        setAbstractOpen(wrap, wrap.getAttribute("data-open") !== "true");
        return;
      }
      var btn = target.closest ? target.closest(".pub-cite") : null;
      if (!btn || !listEl.contains(btn)) return;
      var byKey = {};
      (listEl._researchItems || []).forEach(function (p) { byKey[p.key] = p; });
      var pub = byKey[btn.getAttribute("data-cite-key")];
      var text = apa(pub);
      if (!text) return;
      var article = btn.closest(".pub-main");
      var statusEl = article.querySelector(".pub-cite-status");
      var textEl = article.querySelector(".pub-cite-text");
      clearTimeout(btn._citeTimer);
      copyText(text).then(function () {
        btn.classList.add("is-copied");
        statusEl.textContent = "APA citation copied";
        btn._citeTimer = setTimeout(function () {
          btn.classList.remove("is-copied");
          statusEl.textContent = "";
        }, 2600);
      }, function () {
        /* Copy blocked: show the reference so it can be selected by hand. */
        statusEl.textContent = "Copy is blocked in this browser. Select the citation below.";
        if (textEl) textEl.hidden = false;
      });
    });
  }

  /* ── Type filter: All · Journals · Conferences · Books ─────── */
  function renderFilters(host, listEl, items, emptyEl) {
    if (!host) return;
    var cats = categories();
    var counts = { all: items.length };
    cats.forEach(function (c) {
      counts[c.id] = items.filter(function (p) { return categoryOf(p) === c.id; }).length;
    });
    var tabs = [{ id: "all", label: "All" }].concat(cats);
    var current = host._researchFilter && counts.hasOwnProperty(host._researchFilter) ? host._researchFilter : "all";

    host.innerHTML =
      '<div class="pub-filter-row" role="group" aria-label="Filter publications by type">' +
      tabs.map(function (t) {
        var n = counts[t.id] || 0;
        return '<button type="button" class="pub-filter" data-filter="' + esc(t.id) + '" data-count="' + n + '"' +
          ' aria-pressed="' + (t.id === current ? "true" : "false") + '"' +
          ' aria-label="' + esc(t.label) + ", " + n + (n === 1 ? " publication" : " publications") + '">' +
          '<span class="pub-filter-label" aria-hidden="true">' + esc(t.label) + "</span>" +
          '<span class="pub-filter-count" aria-hidden="true">' + n + "</span></button>";
      }).join("") +
      "</div>" +
      '<p class="visually-hidden" role="status" aria-live="polite" data-pub-filter-status></p>';

    var statusEl = host.querySelector("[data-pub-filter-status]");

    function apply(id, announce) {
      host._researchFilter = id;
      var shown = 0;
      Array.prototype.forEach.call(listEl.children, function (li) {
        var match = id === "all" || li.getAttribute("data-category") === id;
        li.hidden = !match;
        if (match) shown++;
        /* a hidden entry never keeps an open abstract */
        if (!match) setAbstractOpen(li.querySelector(".pub-abstract"), false);
      });
      Array.prototype.forEach.call(host.querySelectorAll(".pub-filter"), function (b) {
        b.setAttribute("aria-pressed", b.getAttribute("data-filter") === id ? "true" : "false");
      });
      listEl.setAttribute("data-filter", id);
      listEl.hidden = shown === 0;
      if (emptyEl) {
        var tab = tabs.filter(function (t) { return t.id === id; })[0];
        emptyEl.hidden = shown !== 0;
        emptyEl.textContent = shown === 0 && tab
          ? "No " + tab.label.toLowerCase() + " published yet. New entries will appear here automatically."
          : "";
      }
      if (announce && statusEl) {
        statusEl.textContent = "Showing " + shown + " of " + items.length + " publications";
      }
    }

    if (!host._filterBound) {
      host._filterBound = true;
      host.addEventListener("click", function (event) {
        var b = event.target.closest ? event.target.closest(".pub-filter") : null;
        if (!b || !host.contains(b)) return;
        var id = b.getAttribute("data-filter");
        if (id === host._researchFilter) return;
        host._apply(id, true);
      });
    }
    host._apply = apply;
    apply(current, false);
  }

  /* ── Ongoing research: only rendered when such entries exist ── */
  function renderOngoing(el, items) {
    if (!el) return;
    if (!items.length) {
      el.hidden = true;
      el.innerHTML = "";
      return;
    }
    el.hidden = false;
    el.innerHTML =
      '<h3 class="pub-ongoing-title">Ongoing Research</h3>' +
      '<ul class="pub-ongoing-list">' +
      items.map(function (p) {
        return '<li class="pub-ongoing-item"><span class="pub-ongoing-title-text">' + esc(p.title) + "</span>" +
          (p.tldr ? '<span class="pub-ongoing-note">' + esc(p.tldr) + "</span>" : "") + "</li>";
      }).join("") +
      "</ul>";
  }

  function render(root) {
    root = root || document;
    var byId = function (id) { return root.getElementById ? root.getElementById(id) : document.getElementById(id); };
    var listEl = byId("research-list");
    if (!listEl || typeof portfolioData === "undefined" || !Array.isArray(portfolioData.research)) return null;
    var all = portfolioData.research.filter(function (p) { return p && p.title; });
    var items = sort(all.filter(function (p) { return !isOngoing(p); }));
    var ongoing = all.filter(isOngoing);
    var selfName = portfolioData.selfName || "";
    listEl.innerHTML = items.map(function (p, i) { return renderEntry(p, i, selfName); }).join("");
    var summary = byId("research-summary");
    if (summary) summary.textContent = items.length ? summaryText(items) : "";
    bindList(listEl, items);
    renderFilters(byId("research-filters"), listEl, items, byId("research-empty"));
    renderOngoing(byId("research-ongoing"), ongoing);
    injectJsonLd(items);
    return listEl;
  }

  window.ResearchRecord = { apa: apa, render: render, jsonLd: jsonLd, sort: sort, categoryOf: categoryOf };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () { render(); });
  } else {
    render();
  }
})();
