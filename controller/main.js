(function () {
  "use strict";

  /* ── Skills data ─────────────────────────────────────────── */
  var skillsData = [
    {
      id: "languages",
      title: "Programming Languages",
      highlightLevels: ["Strong"],
      maxVisible: 6,
      skills: [
        { name: "C++", level: "Strong" },
        { name: "Python", level: "Strong" },
        { name: "Java", level: "Strong" },
        { name: "C#", level: "Strong" },
        { name: "JavaScript", level: "Intermediate" },
        { name: "HTML", level: "Intermediate" }
      ]
    },
    {
      id: "frameworks",
      title: "Frameworks & Libraries",
      highlightLevels: ["Strong"],
      maxVisible: 5,
      skills: [
        { name: "Spring Boot", level: "Strong" },
        { name: "Pandas", level: "Strong" },
        { name: "Keras", level: "Intermediate" },
        { name: "TensorFlow", level: "Intermediate" },
        { name: "NumPy", level: "Intermediate" }
      ]
    },
    {
      id: "tools",
      title: "Software Tools",
      highlightLevels: ["Strong", "Daily use"],
      maxVisible: 6,
      skills: [
        { name: "Git", level: "Daily use" },
        { name: "MySQL", level: "Strong" },
        { name: "Code::Blocks", level: "Strong" },
        { name: "Jupyter Notebook", level: "Strong" },
        { name: "Anaconda", level: "Strong" },
        { name: "VS Code", level: "Daily use" },
        { name: "IntelliJ IDEA", level: "Daily use" },
        { name: "LaTeX", level: "Daily use" },
        { name: "MATLAB", level: "Academic" },
        { name: "SPSS", level: "Academic" },
        { name: "Oracle VM VirtualBox", level: "Intermediate" },
        { name: "Figma", level: "Intermediate" }
      ]
    }
  ];
  /* Also read by controller/skill-blocks.js. */
  window.portfolioSkills = skillsData;

  /* ── DOM refs ────────────────────────────────────────────── */
  var navLinks = document.querySelectorAll(".nav-link");
  var navChips = document.querySelectorAll(".nav-link-chip");
  var navCta = document.querySelectorAll(".nav-cta-btn[data-scroll]");
  var sections = {
    home: document.getElementById("home"),
    experience: document.getElementById("experience"),
    education: document.getElementById("educational-history"),
    projects: document.getElementById("projects"),
    research: document.getElementById("research"),
    skills: document.getElementById("skills"),
    tools: null,
    certificates: document.getElementById("certificates"),
    "photo-gallery": document.getElementById("photo-gallery"),
    contact: document.getElementById("contact")
  };

  /* ── Skills renderer ─────────────────────────────────────── */
  function renderSkills() {
    var skillsGrid = document.getElementById("skills-grid");
    if (!skillsGrid) return;
    skillsGrid.innerHTML = "";

    var levelOrder = ["Strong", "Daily use", "Intermediate", "Academic"];

    function normalizeLevel(level) {
      if (!level) return "Intermediate";
      var lower = level.toLowerCase();
      if (lower.startsWith("strong")) return "Strong";
      if (lower.startsWith("daily")) return "Daily use";
      if (lower.startsWith("academic")) return "Academic";
      return "Intermediate";
    }

    skillsData.forEach(function (category) {
      var card = document.createElement("article");
      card.className = "skills-group-card";
      if (category.id === "tools") card.id = "tools";

      var header = document.createElement("div");
      header.className = "skills-group-header";
      var titleEl = document.createElement("div");
      titleEl.className = "skills-group-title";
      titleEl.textContent = category.title;
      header.appendChild(titleEl);

      var body = document.createElement("div");
      body.className = "skills-group-body";
      var visibleWrapper = document.createElement("div");
      visibleWrapper.className = "skills-visible";
      var extraWrapper = document.createElement("div");
      extraWrapper.className = "skills-extra";

      var levelGroupsVisible = {};
      var levelGroupsExtra = {};

      function ensureGroup(wrapper, groups, levelLabel) {
        if (groups[levelLabel]) return groups[levelLabel];
        var group = document.createElement("div");
        group.className = "skills-proficiency-group";
        var label = document.createElement("div");
        label.className = "skills-proficiency-label";
        label.textContent = levelLabel;
        group.appendChild(label);
        var row = document.createElement("div");
        row.className = "skills-chips-row";
        group.appendChild(row);
        wrapper.appendChild(group);
        groups[levelLabel] = row;
        return row;
      }

      function createChip(skill) {
        var chip = document.createElement("div");
        chip.className = "skill-icon-pill";
        chip.setAttribute("role", "listitem");
        var labelEl = document.createElement("div");
        labelEl.className = "skill-icon-label";
        labelEl.textContent = skill.name;
        var levelEl = document.createElement("div");
        levelEl.className = "skill-icon-level";
        levelEl.textContent = normalizeLevel(skill.level);
        chip.appendChild(labelEl);
        chip.appendChild(levelEl);
        return chip;
      }

      var sortedSkills = category.skills.slice().sort(function (a, b) {
        var aI = levelOrder.indexOf(normalizeLevel(a.level));
        var bI = levelOrder.indexOf(normalizeLevel(b.level));
        if (aI !== bI) return aI - bI;
        return a.name.localeCompare(b.name);
      });

      var maxVisible = category.maxVisible || 6;
      var visibleSkills = sortedSkills.slice(0, maxVisible);
      var extraSkills = sortedSkills.slice(maxVisible);

      function addSkill(skill, wrapper, groups) {
        var levelLabel = normalizeLevel(skill.level);
        var row = ensureGroup(wrapper, groups, levelLabel);
        row.appendChild(createChip(skill));
      }

      visibleSkills.forEach(function (s) { addSkill(s, visibleWrapper, levelGroupsVisible); });
      extraSkills.forEach(function (s) { addSkill(s, extraWrapper, levelGroupsExtra); });

      visibleWrapper.setAttribute("role", "list");
      extraWrapper.setAttribute("role", "list");
      body.appendChild(visibleWrapper);

      if (extraSkills.length) {
        var extraId = "skills-extra-" + category.id;
        extraWrapper.id = extraId;
        extraWrapper.setAttribute("aria-hidden", "true");
        extraWrapper.hidden = true;
        extraWrapper.style.maxHeight = "0px";
        body.appendChild(extraWrapper);

        var footer = document.createElement("div");
        footer.className = "skills-group-footer";
        var toggleBtn = document.createElement("button");
        toggleBtn.type = "button";
        toggleBtn.className = "skills-toggle";
        toggleBtn.setAttribute("aria-expanded", "false");
        toggleBtn.setAttribute("aria-controls", extraId);
        toggleBtn.innerHTML =
          '<span class="skills-toggle-label">Show more</span>' +
          '<span class="skills-toggle-icon">⌄</span>';

        toggleBtn.addEventListener("click", function () {
          var expanded = toggleBtn.getAttribute("aria-expanded") === "true";
          var next = !expanded;
          toggleBtn.setAttribute("aria-expanded", String(next));
          extraWrapper.setAttribute("aria-hidden", String(!next));
          card.classList.toggle("skills-card-expanded", next);
          var lbl = toggleBtn.querySelector(".skills-toggle-label");
          if (next) {
            extraWrapper.hidden = false;
            extraWrapper.style.maxHeight = extraWrapper.scrollHeight + "px";
            if (lbl) lbl.textContent = "Show less";
          } else {
            extraWrapper.style.maxHeight = "0px";
            var done = function () {
              extraWrapper.hidden = true;
              extraWrapper.removeEventListener("transitionend", done);
            };
            extraWrapper.addEventListener("transitionend", done);
            if (lbl) lbl.textContent = "Show more";
          }
        });

        footer.appendChild(toggleBtn);
        card.appendChild(footer);
      }

      card.appendChild(header);
      card.appendChild(body);
      skillsGrid.appendChild(card);
    });
  }

  /* ── Education journey (markup only) ─────────────────────────
     Visuals live in view/css/education.css, scroll + motion
     behaviour in controller/education.js. Content is read from
     portfolioData.education and never altered, only arranged:
     chronological order, list splitting, typographic dash.     */
  var EDU_PIN =
    '<svg class="edu-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
    'stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' +
    '<path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg>';
  var EDU_CHEVRON =
    '<svg class="edu-toggle__icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
    'stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' +
    '<path d="M6 9l6 6 6-6"/></svg>';
  var EDU_STAR =
    '<svg class="edu-bridge__star" width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
    '<path fill="currentColor" d="M12 1.5c.7 5.6 4.9 9.8 10.5 10.5-5.6.7-9.8 4.9-10.5 10.5-.7-5.6-4.9-9.8-10.5-10.5C7.1 11.3 11.3 7.1 12 1.5z"/></svg>';

  function eduEsc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  /* "· A · B · C" or "A · B" -> ["A", "B", "C"] */
  function eduList(value) {
    return String(value || "")
      .split("\u00B7")
      .map(function (part) { return part.trim(); })
      .filter(Boolean);
  }

  /* Text lists that are comma separated rather than dot separated */
  function eduPlain(value) {
    return String(value || "").replace(/^[\s\u00B7]+/, "").trim();
  }

  /* "2016 - 2018" -> "2016 – 2018" (typographic only; thin spaces) */
  function eduPeriod(value) {
    return eduEsc(String(value || "").replace(/\s*-\s*/g, "\u2009\u2013\u2009"));
  }

  function eduStartYear(period) {
    var m = String(period || "").match(/\d{4}/);
    return m ? parseInt(m[0], 10) : NaN;
  }

  function eduIsCurrent(period) {
    return /ongoing|present|current/i.test(String(period || ""));
  }

  function eduChips(items, className) {
    return (
      '<ul class="edu-chips ' + (className || "") + '">' +
      items.map(function (item) { return "<li>" + eduEsc(item) + "</li>"; }).join("") +
      "</ul>"
    );
  }

  function eduOrder(entries) {
    var rows = entries.map(function (entry, i) {
      return { entry: entry, i: i, year: eduStartYear(entry.period) };
    });
    var sortable = rows.every(function (r) { return !isNaN(r.year); });
    if (sortable) {
      rows.sort(function (a, b) { return a.year - b.year || a.i - b.i; });
    } else {
      rows.reverse(); /* data is authored newest-first */
    }
    return rows.map(function (r) { return r.entry; });
  }

  function renderEducationStage(edu, index, total) {
    var tier = total === 1 ? "hero" : index === 0 ? "base" : index === total - 1 ? "hero" : "mid";
    var side = tier === "hero" ? "center" : index % 2 === 0 ? "left" : "right";
    var current = eduIsCurrent(edu.period);
    var headId = "edu-heading-" + index;
    var detailsId = "edu-details-" + index;

    var skills = eduList(edu.skills);
    var coursework = eduList(edu.coursework);
    var activities = eduPlain(edu.activities);

    /* Secondary tier: an explicit `focus` list, or a short skills list shown whole */
    var explicitFocus = Array.isArray(edu.focus) && edu.focus.length;
    var focus = explicitFocus ? edu.focus : skills.length && skills.length <= 4 ? skills : [];
    var skillsInDetails = !explicitFocus && focus.length ? [] : skills;

    var badge = current
      ? '<span class="edu-badge"><span class="edu-badge__dot" aria-hidden="true"></span>Current stage</span>'
      : "";
    var summary = edu.summary ? '<p class="edu-summary">' + eduEsc(edu.summary) + "</p>" : "";
    var focusHtml = focus.length
      ? '<div class="edu-focus"><span class="edu-focus__label">Selected focus</span>' +
        eduChips(focus, "edu-chips--focus") + "</div>"
      : "";

    var groups = "";
    if (coursework.length) {
      groups += '<section class="edu-group"><h4 class="edu-group__label">Coursework</h4>' +
        eduChips(coursework) + "</section>";
    }
    if (skillsInDetails.length) {
      groups += '<section class="edu-group"><h4 class="edu-group__label">Skills</h4>' +
        eduChips(skillsInDetails) + "</section>";
    }
    if (activities) {
      groups += '<section class="edu-group"><h4 class="edu-group__label">Activities and societies</h4>' +
        '<p class="edu-group__text">' + eduEsc(activities) + "</p></section>";
    }

    var details = groups
      ? '<button type="button" class="edu-toggle" aria-expanded="false" aria-controls="' + detailsId + '">' +
        '<span class="edu-toggle__label">Explore details</span>' + EDU_CHEVRON + "</button>" +
        '<div class="edu-details" id="' + detailsId + '"><div class="edu-details__inner">' + groups + "</div></div>"
      : "";

    return (
      '<li class="edu-stage edu-stage--' + side + '" data-tier="' + tier + '" data-state="upcoming" data-edu-stage>' +
      '<span class="edu-node" aria-hidden="true"></span>' +
      '<article class="edu-slab edu-hx-entry" data-edu-hx-entry="true" aria-labelledby="' + headId + '">' +
      '<span class="edu-slab__ground" aria-hidden="true"></span>' +
      '<div class="edu-slab__body"><div class="edu-slab__face">' +
      '<header class="edu-slab__head">' +
      '<h3 class="edu-slab__heading" id="' + headId + '">' +
      '<span class="edu-kicker">' + eduEsc(edu.kicker) + "</span>" +
      '<span class="edu-title">' + eduEsc(edu.title) + "</span></h3>" + badge +
      "</header>" +
      '<p class="edu-period">' + eduPeriod(edu.period) + "</p>" +
      '<p class="edu-inst">' + eduEsc(edu.institution) + "</p>" +
      '<p class="edu-loc">' + EDU_PIN + "<span>" + eduEsc(edu.location) + "</span></p>" +
      summary + focusHtml + details +
      "</div></div></article></li>"
    );
  }

  function renderEducationJourney(entries) {
    var ordered = eduOrder(entries);
    return (
      '<div class="edu-path" aria-hidden="true">' +
      '<span class="edu-path__track"></span><span class="edu-path__fill"></span><span class="edu-path__head"></span>' +
      "</div>" +
      '<ol class="edu-list" aria-label="Academic progression, earliest first">' +
      ordered.map(function (edu, i) { return renderEducationStage(edu, i, ordered.length); }).join("") +
      "</ol>" +
      '<a class="edu-bridge" href="#projects" data-edu-bridge>' +
      '<span class="edu-bridge__mark">' + EDU_STAR + "</span>" +
      '<span class="edu-bridge__line" aria-hidden="true"></span>' +
      '<span class="edu-bridge__label">Projects &amp; Research</span>' +
      "</a>"
    );
  }

  /* ── Other Projects card ("Gallery Exhibit") ─────────────────
     media plate (16:10, 1–2 stacked screenshots) → body → footer.
     Hooks other scripts rely on stay intact: article.card,
     data-project-key, .card-title, .card-details-cue and
     .view-repo-button (project-details.js, project-discovery-demo.js,
     project-filter.js, card-tilt.js, view-repo-button.js).        */
  var PROJECT_IMG_W = 1200;
  var PROJECT_IMG_H = 750;

  /* Images and files hosted on Google Drive (model/drive-assets.js);
     without that map the local path is used as it is. */
  function driveImage(path, width) {
    return typeof driveAssets !== "undefined" ? driveAssets.image(path, width) : path;
  }
  function driveLink(path) {
    return typeof driveAssets !== "undefined" ? driveAssets.link(path) : path;
  }

  function projectMedia(project) {
    if (project.media && project.media.length) return project.media.slice(0, 2);
    /* Legacy shape: images: ["path", ...] */
    return (project.images || []).slice(0, 2).map(function (src) {
      return { src: src, alt: project.title };
    });
  }

  /* Held back until after the page has loaded (controller/late-media.js);
     without it the address is set straight away. */
  function imageSrc(url) {
    return window.LateMedia ? window.LateMedia.attr(url) : 'src="' + eduEsc(url) + '"';
  }

  function projectShot(item, role) {
    var isBack = role === "back";
    return (
      '<figure class="xp-shot xp-shot--' + role + '"' + (isBack ? ' aria-hidden="true"' : "") + ">" +
      "<img " + imageSrc(driveImage(item.src, 720)) +
      (driveImage(item.src, 720) !== item.src ? ' data-local-src="' + eduEsc(item.src) + '" referrerpolicy="no-referrer"' : "") +
      ' alt="' + (isBack ? "" : eduEsc(item.alt)) + '"' +
      ' width="' + PROJECT_IMG_W + '" height="' + PROJECT_IMG_H + '"' +
      ' loading="lazy" decoding="async">' +
      "</figure>"
    );
  }

  function pad2(n) {
    return (n < 10 ? "0" : "") + n;
  }

  function renderProjectCard(project, index, total) {
    var article = document.createElement("article");
    article.className = "card xp-card";
    article.setAttribute("data-project-key", project.key);
    if (project.group) article.setAttribute("data-group", project.group);

    var media = projectMedia(project);
    var stacked = media.length > 1;
    var mediaHtml =
      '<div class="xp-media' + (stacked ? " xp-media--stack" : "") + '">' +
      (stacked ? projectShot(media[1], "back") : "") +
      (media.length ? projectShot(media[0], "front") : "") +
      (stacked ? '<span class="xp-count" aria-hidden="true">' + media.length + " screens</span>" : "") +
      "</div>";

    var tagsHtml = (project.tags || [])
      .map(function (tag) { return '<li class="xp-tag">' + eduEsc(tag) + "</li>"; })
      .join("");

    article.innerHTML =
      mediaHtml +
      '<div class="xp-body">' +
      '<div class="xp-meta">' +
      '<span class="card-kicker xp-kicker">' + eduEsc(project.kicker) + "</span>" +
      '<span class="xp-index" aria-hidden="true">' + pad2(index + 1) + " / " + pad2(total) + "</span>" +
      "</div>" +
      '<h3 class="card-title xp-title">' + eduEsc(project.title) + "</h3>" +
      '<p class="xp-desc">' + eduEsc(project.description) + "</p>" +
      (tagsHtml ? '<ul class="xp-tags" aria-label="Technologies">' + tagsHtml + "</ul>" : "") +
      "</div>" +
      '<div class="card-footer card-footer-split xp-foot">' +
      /* Permanent, non-interactive affordance: the whole card is the
         button (role/aria-label set in project-details.js). */
      '<span class="card-details-cue" aria-hidden="true">' +
      '<span class="card-details-cue-label">View details</span>' +
      '<svg class="card-details-cue-icon" viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4h8v8"/><path d="M12 4 4 12"/></svg>' +
      "</span>" +
      /* .xp-links keeps Live + Repository together when the footer wraps */
      '<div class="xp-links">' +
      '<div class="view-repo-button"' +
      ' data-repo-url="' + eduEsc(project.repoUrl) + '"' +
      ' data-live-link="' + eduEsc(project.liveLink || "") + '"' +
      ' data-project-name="' + eduEsc(project.title) + '"></div>' +
      "</div>" +
      "</div>";

    return article;
  }

  /* ── Hero snapshot counts ────────────────────────────────────
     <a data-stat="projects|research|certificates"> is filled from the
     data on every load; index.html carries no number of its own.
     Counts are of unique records, never of rendered DOM nodes:
       projects      Featured Projects + Other Projects, de-duplicated
                     by id/key and by normalised repository URL
       research      published outputs only (type listed in
                     researchCategories, not status "ongoing"),
                     de-duplicated by normalised DOI, else by key/title
       certificates  de-duplicated by id, else by file, else by title
     Exposed as window.PortfolioStats for tests and future sections. */
  function normRepo(url) {
    return String(url || "").trim().toLowerCase()
      .replace(/^https?:\/\//, "").replace(/^www\./, "")
      .replace(/\.git$/, "").replace(/[?#].*$/, "").replace(/\/+$/, "");
  }

  function normDoi(doi) {
    return String(doi || "").trim().toLowerCase()
      .replace(/^https?:\/\/(dx\.)?doi\.org\//, "").replace(/^doi:\s*/, "");
  }

  /* Counts items whose identity keys have not been seen. An item is a
     duplicate when ANY of its keys was already used by an earlier item. */
  function countUnique(items, keysOf) {
    var seen = {};
    var n = 0;
    (items || []).forEach(function (item) {
      if (!item) return;
      var keys = keysOf(item).filter(Boolean);
      if (!keys.length) return;
      var dup = keys.some(function (k) { return seen[k]; });
      keys.forEach(function (k) { seen[k] = true; });
      if (!dup) n++;
    });
    return n;
  }

  function getUniqueProjectCount(data, rw) {
    var all = (Array.isArray(rw) ? rw : []).concat(data && Array.isArray(data.projects) ? data.projects : []);
    return countUnique(all, function (p) {
      return [p.id || p.key ? "id:" + (p.id || p.key) : "", p.repoUrl ? "repo:" + normRepo(p.repoUrl) : ""];
    });
  }

  function publishedTypes(data) {
    var types = {};
    ((data && data.researchCategories) || []).forEach(function (c) {
      (c.types || []).forEach(function (t) { types[String(t).toLowerCase()] = true; });
    });
    return types;
  }

  function isPublished(pub, types) {
    return !!(pub && pub.title && String(pub.status || "").toLowerCase() !== "ongoing" &&
      types[String(pub.type || "").toLowerCase()]);
  }

  function getPublishedResearchCount(data) {
    var types = publishedTypes(data);
    var items = (data && Array.isArray(data.research) ? data.research : []).filter(function (p) { return isPublished(p, types); });
    return countUnique(items, function (p) {
      return [p.doi ? "doi:" + normDoi(p.doi) : "", p.key ? "key:" + p.key : "", "title:" + String(p.title).trim().toLowerCase()];
    });
  }

  function getUniqueCertificateCount(data) {
    return countUnique(data && data.certificates, function (c) {
      return [c.id ? "id:" + c.id : "", c.image ? "file:" + String(c.image).trim().toLowerCase() : "",
        c.title ? "title:" + String(c.title).trim().toLowerCase() : ""];
    });
  }

  function heroCounts() {
    var data = typeof portfolioData !== "undefined" ? portfolioData : null;
    var rw = typeof realWorldProjects !== "undefined" ? realWorldProjects : [];
    return {
      projects: getUniqueProjectCount(data, rw),
      research: getPublishedResearchCount(data),
      certificates: getUniqueCertificateCount(data)
    };
  }

  function renderHeroStats() {
    if (typeof portfolioData === "undefined") return;
    var counts = heroCounts();
    document.querySelectorAll("[data-stat]").forEach(function (el) {
      var key = el.getAttribute("data-stat");
      if (!Object.prototype.hasOwnProperty.call(counts, key)) return;
      el.textContent = String(counts[key]);
      var label = el.closest(".hero-highlight-stat");
      label = label ? label.querySelector(".hero-highlight-stat-label") : null;
      if (label) el.setAttribute("aria-label", counts[key] + " " + label.textContent.trim() + ": go to section");
    });
  }

  window.PortfolioStats = {
    getUniqueProjectCount: getUniqueProjectCount,
    getPublishedResearchCount: getPublishedResearchCount,
    getUniqueCertificateCount: getUniqueCertificateCount,
    counts: heroCounts,
    normRepo: normRepo,
    normDoi: normDoi
  };

  /* ── Contact: address + optional academic profiles ──────────
     portfolioData.contact.address replaces the fallback text in
     [data-contact="address"]; each non-empty profile URL adds one
     button to the Contact card and one link to the footer.     */
  var PROFILE_META = {
    orcid: {
      label: "ORCID",
      aria: "ORCID iD profile",
      svg: '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false">' +
        '<path d="M12 0C5.372 0 0 5.372 0 12s5.372 12 12 12 12-5.372 12-12S18.628 0 12 0zM7.369 4.378c.525 0 .947.431.947.947s-.422.947-.947.947a.95.95 0 0 1-.947-.947c0-.525.422-.947.947-.947zm-.722 3.038h1.444v10.041H6.647V7.416zm3.562 0h3.9c3.712 0 5.344 2.653 5.344 5.025 0 2.578-2.016 5.025-5.325 5.025h-3.919V7.416zm1.444 1.303v7.444h2.297c3.272 0 4.022-2.484 4.022-3.722 0-2.016-1.284-3.722-4.097-3.722h-2.222z"/></svg>'
    },
    researchgate: {
      label: "ResearchGate",
      aria: "ResearchGate profile",
      svg: '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
        '<text x="12" y="16.5" text-anchor="middle" font-family="Georgia, serif" font-size="12" font-weight="700" fill="currentColor">R<tspan font-size="9" dy="-3">G</tspan></text></svg>'
    }
  };

  function isHttpsUrl(url) {
    return /^https:\/\/[^\s"'<>]+$/.test(String(url || ""));
  }

  function renderContact() {
    if (typeof portfolioData === "undefined" || !portfolioData.contact) return;
    var contact = portfolioData.contact;
    if (contact.address) {
      document.querySelectorAll('[data-contact="address"]').forEach(function (el) {
        el.textContent = contact.address;
      });
    }
    var profiles = contact.profiles || {};
    var row = document.querySelector(".contact-social-row");
    var footer = document.querySelector(".footer-social-links");
    Object.keys(PROFILE_META).forEach(function (id) {
      var url = profiles[id];
      if (!isHttpsUrl(url)) return; /* unverified / empty: render nothing */
      var meta = PROFILE_META[id];
      if (row && !row.querySelector(".social-" + id)) {
        var a = document.createElement("a");
        a.href = url;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        a.className = "social-icon-btn social-" + id;
        a.setAttribute("aria-label", meta.aria + " (opens in a new tab)");
        a.title = meta.label;
        a.innerHTML = meta.svg;
        row.appendChild(a);
      }
      if (footer && !footer.querySelector(".social-" + id)) {
        var f = document.createElement("a");
        f.href = url;
        f.target = "_blank";
        f.rel = "noopener noreferrer";
        f.className = "footer-social-btn social-" + id;
        f.setAttribute("aria-label", meta.aria + " (opens in a new tab)");
        f.innerHTML = meta.svg.replace(/width="18" height="18"/, 'width="16" height="16"');
        f.appendChild(document.createTextNode(meta.label));
        footer.appendChild(f);
      }
    });
  }

  /* ── Portfolio content renderer ──────────────────────────── */
  function renderPortfolioContent() {
    // Education
    var eduGrid = document.getElementById("education-grid");
    if (eduGrid && typeof portfolioData !== "undefined" && portfolioData.education) {
      eduGrid.innerHTML = renderEducationJourney(portfolioData.education);
    }

    // Other Projects: "Gallery Exhibit" cards (view/css/other-projects.css)
    var projectsGrid = document.getElementById("projects-grid");
    if (projectsGrid && typeof portfolioData !== "undefined" && portfolioData.projects) {
      var projectTotal = portfolioData.projects.length;
      portfolioData.projects.forEach(function (project, index) {
        projectsGrid.appendChild(renderProjectCard(project, index, projectTotal));
      });
    }

    // Certificates
    var certGrid = document.getElementById("cert-grid");
    if (certGrid && typeof portfolioData !== "undefined" && portfolioData.certificates) {
      portfolioData.certificates.forEach(function (cert) {
        var div = document.createElement("div");
        div.className = "cert-card card" + (cert.premium ? " card-premium" : "");
        if (cert.id) div.setAttribute("data-cert-id", cert.id);
        var isPdf = /\.pdf($|[?#])/i.test(String(cert.image || ""));
        div.innerHTML =
          (cert.category ? '<div class="cert-category">' + eduEsc(cert.category) + "</div>" : "") +
          '<div class="cert-title">' + eduEsc(cert.title) + "</div>" +
          '<div class="cert-meta">' + eduEsc(cert.meta) + "</div>" +
          (cert.skills ? '<div class="cert-skills"><span>Skills:</span> ' + eduEsc(cert.skills) + "</div>" : "") +
          (cert.note ? '<div class="cert-skills cert-note">' + eduEsc(cert.note) + "</div>" : "") +
          '<div class="research-actions">' +
          '<a href="' + eduEsc(driveLink(cert.image)) + '" class="link-pill cert-view-link" target="_blank" rel="noopener noreferrer"' +
          ' aria-label="View certificate: ' + eduEsc(cert.title) + (isPdf ? " (PDF, opens in a new tab)" : " (opens in a new tab)") + '">' +
          "View Certificate" + (isPdf ? ' <span class="cert-format">PDF</span>' : "") +
          ' <span class="link-icon" aria-hidden="true">↗</span></a>' +
          "</div>";
        certGrid.appendChild(div);
      });
    }
  }

  /* ── Navigation ──────────────────────────────────────────── */
  /* Content above the target (reveal animations, lazy images) can change
     height while the smooth scroll runs, so the target is re-measured
     when scrolling settles and corrected (at most twice).              */
  var SCROLL_OFFSET = 82;
  var scrollFix = null;

  function scrollToSection(id) {
    var el = sections[id];
    if (!el) return;
    var target = function () { return window.pageYOffset + el.getBoundingClientRect().top - SCROLL_OFFSET; };
    window.scrollTo({ top: target(), behavior: "smooth" });

    if (scrollFix) scrollFix.cancel();
    var tries = 0;
    var timer = null;
    var settle = function () {
      clearTimeout(timer);
      timer = setTimeout(function () {
        var miss = el.getBoundingClientRect().top - SCROLL_OFFSET;
        if (Math.abs(miss) > 4 && tries < 2) {
          tries++;
          window.scrollTo({ top: target(), behavior: "smooth" });
        } else {
          cancel();
        }
      }, 140);
    };
    var cancel = function () {
      clearTimeout(timer);
      window.removeEventListener("scroll", settle);
      window.removeEventListener("wheel", cancel);
      window.removeEventListener("touchstart", cancel);
      window.removeEventListener("keydown", cancel);
      scrollFix = null;
    };
    window.addEventListener("scroll", settle, { passive: true });
    /* the user taking over the scroll ends any correction */
    window.addEventListener("wheel", cancel, { passive: true });
    window.addEventListener("touchstart", cancel, { passive: true });
    window.addEventListener("keydown", cancel);
    scrollFix = { cancel: cancel };
    settle();
  }

  function setActiveNav(id) {
    navLinks.forEach(function (link) {
      var target = link.getAttribute("data-target");
      var active = target === id;
      link.classList.toggle("active", active);
      active
        ? link.setAttribute("aria-current", "page")
        : link.removeAttribute("aria-current");
    });
    navChips.forEach(function (chip) {
      chip.classList.toggle("active", chip.getAttribute("data-target") === id);
    });
    /* Projects has no entry in the primary nav: its shortcut beside the
       theme switch carries the "you are here" state instead. */
    navCta.forEach(function (btn) {
      var on = btn.getAttribute("data-scroll") === id;
      btn.classList.toggle("active", on);
      on ? btn.setAttribute("aria-current", "location") : btn.removeAttribute("aria-current");
    });
  }

  function mobileNavOpen(open) {
    var navToggle = document.querySelector(".nav-toggle");
    var navMobile = document.querySelector(".nav-links-mobile");
    if (!navToggle || !navMobile) return;
    if (open) {
      navToggle.classList.add("open");
      navMobile.style.display = "block";
    } else {
      navToggle.classList.remove("open");
      navMobile.style.display = "none";
    }
  }

  navLinks.forEach(function (link) {
    link.addEventListener("click", function (event) {
      var target = link.getAttribute("data-target");
      /* href="#…" keeps the links keyboard-reachable; JS supplies the offset scroll */
      if (sections[target] && event && typeof event.preventDefault === "function") event.preventDefault();
      setActiveNav(target);
      scrollToSection(target);
    });
  });

  navChips.forEach(function (chip) {
    chip.addEventListener("click", function () {
      var target = chip.getAttribute("data-target");
      setActiveNav(target);
      scrollToSection(target);
      mobileNavOpen(false);
    });
  });

  document.querySelectorAll("[data-scroll]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var target = btn.getAttribute("data-scroll");
      setActiveNav(target);
      scrollToSection(target);
      mobileNavOpen(false);
    });
  });

  var navToggleBtn = document.querySelector(".nav-toggle");
  if (navToggleBtn) {
    navToggleBtn.addEventListener("click", function () {
      mobileNavOpen(!navToggleBtn.classList.contains("open"));
    });
  }

  document.addEventListener("click", function (e) {
    var navMobile = document.querySelector(".nav-links-mobile");
    var navToggle = document.querySelector(".nav-toggle");
    if (
      navMobile &&
      navToggle &&
      !navMobile.contains(e.target) &&
      !navToggle.contains(e.target) &&
      window.innerWidth <= 960
    ) {
      mobileNavOpen(false);
    }
  });

  /* ── Scroll spy ──────────────────────────────────────────── */
  var fadeSections = document.querySelectorAll(".fade-in");
  var fadeObserver = new IntersectionObserver(
    function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          fadeObserver.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.05 }
  );
  fadeSections.forEach(function (s) { fadeObserver.observe(s); });

  var sectionKeys = Object.keys(sections);
  window.addEventListener("scroll", function () {
    var current = "home";
    var viewportCenter = window.pageYOffset + window.innerHeight * 0.35;
    var closest = Infinity;
    var containing = null; /* section that actually holds the reference line */
    sectionKeys.forEach(function (key) {
      var el = sections[key];
      if (!el) return;
      var rect = el.getBoundingClientRect();
      var top = window.pageYOffset + rect.top;
      if (!containing && top <= viewportCenter && top + rect.height > viewportCenter) containing = key;
      var center = top + rect.height / 2;
      var dist = Math.abs(center - viewportCenter);
      if (dist < closest) { closest = dist; current = key; }
    });
    /* Nearest-centre alone misreads tall sections (Education, Projects); it stays as the fallback. */
    setActiveNav(containing || current);
  });

  setActiveNav("home");

  /* ── Theme toggle ────────────────────────────────────────── */
  var themeToggle = document.getElementById("theme-toggle");
  if (themeToggle) {
    themeToggle.addEventListener("click", function () {
      /* controller/theme-transition.js draws the switch; without it, switch at once */
      if (window.ThemeTransition) { window.ThemeTransition.toggle(themeToggle); return; }
      var isDark = document.documentElement.getAttribute("data-theme") === "dark";
      var next = isDark ? "light" : "dark";
      document.documentElement.setAttribute("data-theme", next);
      if (window.SiteTheme) window.SiteTheme.save(next);   /* for this visit only: controller/theme.js */
    });
  }

  /* ── Certificates marquee ────────────────────────────────── */
  function setupMarquee() {
    var certContainer = document.getElementById("cert-container");
    var certGrid = document.getElementById("cert-grid");
    if (certContainer && certContainer.classList.contains("marquee-mode") && certGrid) {
      var cards = Array.from(certGrid.children).filter(function (c) {
        return !c.classList.contains("cert-clone");
      });
      certGrid.querySelectorAll(".cert-clone").forEach(function (c) { c.remove(); });
      cards.forEach(function (card) {
        var clone = card.cloneNode(true);
        clone.classList.add("cert-clone");
        clone.setAttribute("aria-hidden", "true");
        clone.removeAttribute("data-cert-id"); /* the copy is decoration, not a record */
        /* aria-hidden copies must not be reachable by Tab either */
        clone.querySelectorAll("a, button").forEach(function (el) { el.setAttribute("tabindex", "-1"); });
        certGrid.appendChild(clone);
      });
    }
  }

  var certViewMoreBtn = document.getElementById("cert-view-more-btn");
  var certContainer = document.getElementById("cert-container");
  var certGrid2 = document.getElementById("cert-grid");
  var viewMoreText = certViewMoreBtn
    ? certViewMoreBtn.querySelector(".view-more-text")
    : null;

  if (certViewMoreBtn) {
    certViewMoreBtn.addEventListener("click", function () {
      if (!certContainer) return;
      var isMarquee = certContainer.classList.contains("marquee-mode");
      if (isMarquee) {
        certContainer.classList.replace("marquee-mode", "grid-mode");
        certViewMoreBtn.classList.add("active");
        if (viewMoreText) viewMoreText.textContent = "Show less";
        if (certGrid2) certGrid2.querySelectorAll(".cert-clone").forEach(function (c) { c.remove(); });
      } else {
        certContainer.classList.replace("grid-mode", "marquee-mode");
        certViewMoreBtn.classList.remove("active");
        if (viewMoreText) viewMoreText.textContent = "View all certificates";
        setupMarquee();
      }
    });
  }

  /* ── Projects hint ───────────────────────────────────────────
     The old "Click any project card" overlay (fired on #projects
     entry) is replaced by controller/project-discovery-demo.js,
     which triggers at Other Projects and owns the replay control. */

  /* ── Legacy repo modal (kept for compatibility) ──────────── */
  var repoModal = document.getElementById("repoModal");
  var closeModalBtn = document.querySelector(".close-button");
  var modalProjectName = document.getElementById("modalProjectName");
  var tempRepoLink = document.getElementById("tempRepoLink");
  var openTempRepoBtn = document.getElementById("openTempRepo");

  document.querySelectorAll(".open-repo-modal").forEach(function (btn) {
    btn.addEventListener("click", function (e) {
      e.preventDefault();
      if (modalProjectName) modalProjectName.textContent = btn.getAttribute("data-project-name");
      if (repoModal) repoModal.style.display = "block";
    });
  });

  if (closeModalBtn) {
    closeModalBtn.addEventListener("click", function () {
      if (repoModal) repoModal.style.display = "none";
    });
  }

  if (openTempRepoBtn) {
    openTempRepoBtn.addEventListener("click", function () {
      var url = tempRepoLink ? tempRepoLink.value : "";
      if (url) {
        window.open(url, "_blank", "noopener,noreferrer");
        if (modalProjectName)
          localStorage.setItem("tempRepoUrl-" + modalProjectName.textContent, url);
      }
    });
  }

  window.addEventListener("click", function (e) {
    if (repoModal && e.target === repoModal) repoModal.style.display = "none";
  });

  /* ── Boot ────────────────────────────────────────────────── */
  renderSkills();
  renderPortfolioContent();
  renderHeroStats();
  renderContact();

  // Re-init dynamic components
  if (typeof initViewRepoButtons === "function") initViewRepoButtons();
  setupMarquee();

  // Resolve tools section (rendered dynamically)
  sections.tools = document.getElementById("tools") || null;

})();
