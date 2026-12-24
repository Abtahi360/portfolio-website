/* ── Theme: every visit starts light ──────────────────────────
   Loaded in <head>, before the first paint, by index.html and
   view/pages/project-detail.html.

   Dark is remembered only while the visitor stays on the site: through
   reloads, Back / Forward and links between our own pages. Arriving from
   anywhere else (typed address, bookmark, another site, a new tab)
   starts light again.
   ──────────────────────────────────────────────────────────── */
(function () {
  "use strict";

  var KEY = "portfolio-theme";

  /* nav: how the page was opened; from: referrer; origin: this site */
  function startTheme(o) {
    var inside = o.nav === "reload" || o.nav === "back_forward" || (!!o.from && (o.from + "/").indexOf(o.origin + "/") === 0);
    return inside && o.saved === "dark" ? "dark" : "light";
  }

  if (typeof module !== "undefined" && module.exports) { module.exports = { startTheme: startTheme }; return; }

  function save(theme) { try { sessionStorage.setItem(KEY, theme); } catch (e) { /* storage blocked */ } }
  var saved = null, nav = performance.getEntriesByType && performance.getEntriesByType("navigation")[0];
  try { saved = sessionStorage.getItem(KEY); localStorage.removeItem(KEY); /* older versions kept dark for good */ } catch (e) { /* storage blocked */ }

  var theme = startTheme({ nav: nav ? nav.type : "", from: document.referrer, origin: location.origin, saved: saved });
  document.documentElement.setAttribute("data-theme", theme);
  save(theme);
  window.SiteTheme = { save: save };
})();
