/* ── Offline copy of the portfolio (service worker) ───────────
   After a first visit the site opens from the visitor's device, works
   with no internet, and updates itself after a deploy. Nothing here has
   to be maintained: no build step, file list or version number; the
   list of files is read from the two pages themselves.

     pf-shell-<time>  one complete snapshot: the pages with their CSS, JS,
                      fonts and images, all from the same deploy
     pf-media         other images, the last gallery list, opened PDFs
     pf-meta          name of the current snapshot and when it was saved

   The copy is kept for 30 days. Page side: controller/offline.js.
   ──────────────────────────────────────────────────────────── */
var OFF = false; /* KILL SWITCH: set to true and deploy to delete every copy and remove this worker. */

(function () {
  "use strict";

  var DAY = 24 * 60 * 60 * 1000;
  var MAX_AGE = 30 * DAY;
  var RESTAMP_AGE = 7 * DAY;          /* images still in use get a new date */
  var MEDIA_MAX = 200;
  var WARM_MAX = 80;
  var PAGE_TIMEOUT = 4000;
  var GALLERY_TIMEOUT = 6000;

  var PREFIX = "pf-";
  var SHELL = "pf-shell-";
  var MEDIA = "pf-media";
  var META = "pf-meta";
  var META_KEY = "/pf-meta.json";
  var TIME = "x-pf-time";             /* when a pf-media entry was stored */

  var IMAGE_HOST = "lh3.googleusercontent.com";
  var GALLERY = "/.netlify/functions/gallery";
  var HOME = "/";
  var DETAIL = "/view/pages/project-detail.html";
  var PAGES = [HOME, DETAIL];

  var IMAGE_FILE = /\.(png|jpe?g|webp|gif|svg|ico|avif)$/i;
  var FONT_FILE = /\.(woff2?|ttf|otf|eot)$/i;
  var ASSET_FILE = /\.(css|js|woff2?|ttf|otf|png|jpe?g|webp|gif|svg|ico|avif|webmanifest)$/i;
  var CODE_FILE = /(\/|\.(html?|css|js))$/i;     /* a snapshot needs every one of these */
  var CHECKED_FILE = /(\/|\.(html?|css|js|json|webmanifest))$/i;

  /* ══ Pure helpers (tests/offline.test.js) ════════════════════ */
  function unique(list) {
    return list.filter(function (item, i) { return item && list.indexOf(item) === i; });
  }

  /* Absolute same-origin URL without its hash, or "". */
  function sameOrigin(value, base) {
    var raw = String(value || "").trim().replace(/&amp;/g, "&");
    if (!raw || raw.charAt(0) === "#") return "";
    try {
      var url = new URL(raw, base);
      if (url.origin !== new URL(base).origin) return "";
      url.hash = "";
      return url.href;
    } catch (e) {
      return "";
    }
  }

  function attributes(text) {
    var out = {};
    var re = /([^\s=\/"'>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g;
    var m;
    while ((m = re.exec(text))) {
      out[m[1].toLowerCase()] = m[2] !== undefined ? m[2] : m[3] !== undefined ? m[3] : m[4] || "";
    }
    return out;
  }

  /* Stylesheets, icons, manifest, preloads, scripts and images named in a page. */
  function extractFromHtml(html, pageUrl) {
    var text = String(html || "")
      .replace(/<!--[\s\S]*?-->/g, "")
      .replace(/(<(script|style)\b(?:"[^"]*"|'[^']*'|[^'">])*>)[\s\S]*?(<\/\2\s*>)/gi, "$1$3");
    var tag = /<(link|script|img)\b((?:"[^"]*"|'[^']*'|[^'">])*)>/gi;
    var found = [];
    var m;
    while ((m = tag.exec(text))) {
      var name = m[1].toLowerCase();
      var a = attributes(m[2]);
      if (name === "link") {
        if (/(^|\s)(stylesheet|icon|apple-touch-icon|manifest|preload|modulepreload)(\s|$)/i.test(a.rel || "")) {
          found.push(sameOrigin(a.href, pageUrl));
        }
      } else {
        found.push(sameOrigin(a.src, pageUrl));
      }
    }
    return unique(found);
  }

  /* Font files named by url(...) in a stylesheet. */
  function extractFromCss(css, cssUrl) {
    var text = String(css || "").replace(/\/\*[\s\S]*?\*\//g, "");
    var re = /url\(\s*(?:"([^"]*)"|'([^']*)'|([^'")\s]+))\s*\)/gi;
    var found = [];
    var m;
    while ((m = re.exec(text))) {
      var url = sameOrigin(m[1] || m[2] || m[3], cssUrl);
      if (url && FONT_FILE.test(new URL(url).pathname)) found.push(url);
    }
    return unique(found);
  }

  /* "/" or the detail page when a path is one of the two saved pages. */
  function pageKey(pathname) {
    if (pathname === HOME || pathname === "/index.html") return HOME;
    return pathname === DETAIL ? DETAIL : "";
  }

  /* request: {method, url, mode, destination, range} */
  function routeFor(request, origin) {
    if (request.method !== "GET" || request.range) return "pass";
    var url = new URL(request.url);
    var kind = request.destination || "";
    if (url.protocol === "https:" && url.hostname === IMAGE_HOST) {
      return kind === "" || kind === "image" ? "remote" : "pass";
    }
    if (url.origin !== origin) return "pass";
    if (url.pathname === GALLERY) return "gallery";
    if (url.pathname.indexOf("/.netlify/") === 0 || url.pathname === "/sw.js") return "pass";
    if (/\.pdf$/i.test(url.pathname)) return "pdf";
    if (request.mode === "navigate") return pageKey(url.pathname) ? "page" : "navigate";
    if (ASSET_FILE.test(url.pathname) || /^(style|script|font|image)$/.test(kind)) return "asset";
    return "pass";
  }

  function isExpired(saved, now, maxAge) {
    return !(saved > 0) || now - saved > maxAge;
  }

  /* entries: [{url, time}] -> URLs to delete: too old, then the oldest over the limit. */
  function pruneSelect(entries, now, maxAge, max) {
    var drop = [];
    var keep = [];
    entries.forEach(function (e) {
      if (isExpired(e.time, now, maxAge)) drop.push(e.url);
      else keep.push(e);
    });
    keep.sort(function (a, b) { return a.time - b.time; });
    keep.slice(0, Math.max(0, keep.length - max)).forEach(function (e) { drop.push(e.url); });
    return drop;
  }

  /* Never an opaque or partial response. */
  function isStorable(response) {
    return !!response && response.ok === true && response.status === 200 && response.type !== "opaque";
  }

  /* What the page may ask to have stored ahead of time. */
  function isWarmable(value, origin) {
    try {
      var url = new URL(value);
      if (url.origin === origin) return IMAGE_FILE.test(url.pathname);
      return url.protocol === "https:" && url.hostname === IMAGE_HOST;
    } catch (e) {
      return false;
    }
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = {
      MAX_AGE: MAX_AGE,
      extractFromHtml: extractFromHtml,
      extractFromCss: extractFromCss,
      routeFor: routeFor,
      isExpired: isExpired,
      pruneSelect: pruneSelect,
      isStorable: isStorable,
      isWarmable: isWarmable
    };
    return;
  }

  /* ══ Worker ══════════════════════════════════════════════════ */
  var ORIGIN = self.location.origin;
  var building = null;

  function noop() {}

  function ownCaches() {
    return caches.keys().then(function (names) {
      return names.filter(function (n) { return n.indexOf(PREFIX) === 0; });
    });
  }

  if (OFF) {
    self.addEventListener("install", function () { self.skipWaiting(); });
    self.addEventListener("activate", function (event) {
      event.waitUntil(ownCaches()
        .then(function (names) { return Promise.all(names.map(function (n) { return caches.delete(n); })); })
        .then(function () { return self.registration.unregister(); }));
    });
    return;                                   /* no fetch handler: the network does everything */
  }

  /* At most "size" jobs at a time. */
  function pool(list, size, job) {
    var next = 0;
    var lanes = [];
    function run() {
      if (next >= list.length) return Promise.resolve();
      return job(list[next++]).then(run);
    }
    for (var i = 0; i < size && i < list.length; i++) lanes.push(run());
    return Promise.all(lanes);
  }

  function within(promise, ms) {
    return new Promise(function (resolve, reject) {
      var timer = setTimeout(function () { reject(new Error("timeout")); }, ms);
      promise.then(
        function (value) { clearTimeout(timer); resolve(value); },
        function (error) { clearTimeout(timer); reject(error); }
      );
    });
  }

  /* A cached response keeps the URL it was stored under; a new Response has
     none, so the page keeps the address the visitor asked for (?id=…). */
  function copyOf(response) {
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers: response.headers
    });
  }

  /* Scripts and styles leave the worker marked "no-cache": otherwise the
     browser reuses the one it has in memory when "Show" reloads the page,
     and the old script runs with the new page. */
  function revalidated(response) {
    if (!response || response.type === "opaque" || response.status !== 200) return response;
    var headers = new Headers(response.headers);
    headers.set("cache-control", "no-cache");
    return new Response(response.body, { status: 200, statusText: "OK", headers: headers });
  }

  /* ── Meta ──────────────────────────────────────────────────── */
  function readMeta() {
    return caches.match(ORIGIN + META_KEY, { cacheName: META })
      .then(function (res) { return res ? res.json() : null; })
      .catch(function () { return null; });
  }

  function writeMeta(meta) {
    return caches.open(META).then(function (cache) {
      return cache.put(ORIGIN + META_KEY, new Response(JSON.stringify(meta), {
        headers: { "content-type": "application/json" }
      }));
    });
  }

  /* ── Snapshot ──────────────────────────────────────────────── */
  /* One file, read completely. Rebuilt as a new Response, which also
     removes the "redirected" mark. */
  function download(url) {
    var path = new URL(url).pathname;
    var mode = CHECKED_FILE.test(path) ? "no-cache" : "default";
    return fetch(url, { cache: mode, credentials: "same-origin" }).then(function (res) {
      if (!res.ok || res.status !== 200) throw new Error(res.status + " " + url);
      var code = CODE_FILE.test(path);
      return (code ? res.text() : res.blob()).then(function (body) {
        return { url: url, code: code, body: body, headers: res.headers };
      });
    });
  }

  function toResponse(file) {
    return new Response(file.body, { status: 200, statusText: "OK", headers: file.headers });
  }

  function notify() {
    return self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(function (list) {
      list.forEach(function (client) { client.postMessage({ type: "updated" }); });
    });
  }

  /* Is every page, stylesheet and script byte for byte what is stored? */
  function isSame(meta, files, urls) {
    if ((meta.urls || []).join("\n") !== urls.join("\n")) return Promise.resolve(false);
    return Promise.all(files.filter(function (f) { return f.code; }).map(function (f) {
      return caches.match(f.url, { cacheName: meta.name, ignoreVary: true }).then(function (res) {
        if (!res) return false;
        return res.text().then(function (text) { return text === f.body; });
      });
    })).then(function (results) { return results.indexOf(false) < 0; });
  }

  function save(files, urls) {
    return readMeta().then(function (meta) {
      return (meta ? caches.has(meta.name) : Promise.resolve(false)).then(function (had) {
        return (had ? isSame(meta, files, urls) : Promise.resolve(false)).then(function (same) {
          if (same) {
            /* Nothing new: fill any gap (an image that failed last time) and renew the date. */
            return caches.open(meta.name).then(function (cache) {
              return Promise.all(files.map(function (f) {
                return cache.match(f.url, { ignoreVary: true }).then(function (hit) {
                  return hit ? null : cache.put(f.url, toResponse(f));
                });
              }));
            }).then(function () {
              return writeMeta({ name: meta.name, saved: Date.now(), urls: urls });
            }).then(function () { return "same"; });
          }
          var name = SHELL + Date.now();
          return caches.open(name).then(function (cache) {
            return Promise.all(files.map(function (f) { return cache.put(f.url, toResponse(f)); }));
          }).then(function () {
            return writeMeta({ name: name, saved: Date.now(), urls: urls });
          }).then(function () {
            return ownCaches().then(function (names) {
              return Promise.all(names.filter(function (n) { return n.indexOf(SHELL) === 0 && n !== name; })
                .map(function (n) { return caches.delete(n); }));
            });
          }, function (error) {
            return caches.delete(name).then(function () { throw error; });   /* keep the old one */
          }).then(function () {
            return had ? notify() : null;
          }).then(function () { return "new"; });
        });
      });
    });
  }

  function build() {
    var pages = PAGES.map(function (p) { return ORIGIN + p; });
    var files = [];
    var urls = pages.slice();
    var homeText = "";

    function add(file) { files.push(file); }
    function grab(url) {
      return download(url).then(add, function (error) {
        if (CODE_FILE.test(new URL(url).pathname)) throw error;      /* a missing image is skipped */
      });
    }
    function queue(found) {
      var fresh = unique(found).filter(function (u) { return urls.indexOf(u) < 0; });
      urls = urls.concat(fresh);
      return pool(fresh, 6, grab);
    }

    return Promise.all(pages.map(download)).then(function (docs) {
      homeText = docs[0].body;
      var found = [];
      docs.forEach(function (doc) {
        files.push(doc);
        found = found.concat(extractFromHtml(doc.body, doc.url));
      });
      return queue(found);
    }).then(function () {
      var fonts = [];
      files.forEach(function (f) {
        if (f.code && /\.css$/i.test(new URL(f.url).pathname)) fonts = fonts.concat(extractFromCss(f.body, f.url));
      });
      return queue(fonts);
    }).then(function () {
      return download(pages[0]);                       /* deployed in the middle? */
    }).then(function (again) {
      if (again.body !== homeText) throw new Error("the site changed while it was being saved");
      return save(files, urls.sort());
    });
  }

  /* Never two builds at once. */
  function buildSnapshot() {
    if (!building) {
      building = build()
        .catch(function () { return "failed"; })
        .then(function (result) { building = null; return result; });
    }
    return building;
  }

  /* ── pf-media ──────────────────────────────────────────────── */
  function stored(url, loose) {
    return caches.match(url, { cacheName: MEDIA, ignoreVary: true, ignoreSearch: !!loose });
  }

  function keep(url, response) {
    if (!isStorable(response)) return Promise.resolve();
    return response.blob().then(function (blob) {
      var headers = new Headers(response.headers);
      headers.set(TIME, String(Date.now()));
      return caches.open(MEDIA).then(function (cache) {
        return cache.put(url, new Response(blob, { status: 200, statusText: "OK", headers: headers }));
      });
    }).catch(noop);                                    /* storage full: simply not kept */
  }

  function pruneMedia() {
    return caches.open(MEDIA).then(function (cache) {
      return cache.keys().then(function (requests) {
        return Promise.all(requests.map(function (request) {
          return cache.match(request, { ignoreVary: true }).then(function (res) {
            return { url: request.url, time: Number(res && res.headers.get(TIME)) || 0 };
          });
        }));
      }).then(function (entries) {
        return Promise.all(pruneSelect(entries, Date.now(), MAX_AGE, MEDIA_MAX).map(function (url) {
          return cache.delete(url, { ignoreVary: true });
        }));
      });
    }).catch(noop);
  }

  function fetchImage(url) {
    var remote = new URL(url).hostname === IMAGE_HOST;
    return fetch(url, remote
      ? { mode: "cors", credentials: "omit", referrerPolicy: "no-referrer" }
      : { credentials: "same-origin" });
  }

  function warm(list) {
    var urls = unique(list.filter(function (u) { return isWarmable(u, ORIGIN); })).slice(0, WARM_MAX);
    return readMeta().then(function (meta) {
      return pool(urls, 3, function (url) {
        var inShell = meta ? caches.match(url, { cacheName: meta.name, ignoreVary: true }) : Promise.resolve();
        return inShell.then(function (hit) {
          if (hit) return null;
          return stored(url).then(function (old) {
            if (old) {
              return isExpired(Number(old.headers.get(TIME)), Date.now(), RESTAMP_AGE) ? keep(url, old) : null;
            }
            return fetchImage(url).then(function (res) {
              return /^image\//i.test(res.headers.get("content-type") || "") ? keep(url, res) : null;
            });
          });
        }).catch(noop);
      });
    });
  }

  /* ── Fetch handlers ────────────────────────────────────────── */
  function fromShell(meta, url, loose) {
    if (!meta) return Promise.resolve();
    return caches.match(url, { cacheName: meta.name, ignoreVary: true, ignoreSearch: !!loose });
  }

  function isStale(meta) {
    return !!meta && isExpired(meta.saved, Date.now(), MAX_AGE);
  }

  /* Fetch and put aside a copy of what arrives. */
  function fetchAndKeep(event, url) {
    return fetch(event.request).then(function (res) {
      if (isStorable(res)) event.waitUntil(keep(url, res.clone()));
      return res;
    });
  }

  var HANDLERS = {
    /* The saved page at once; over 30 days old, the network gets the first go. */
    page: function (event) {
      var key = pageKey(new URL(event.request.url).pathname);
      return readMeta().then(function (meta) {
        return fromShell(meta, ORIGIN + key).then(function (copy) {
          if (!copy) return fetch(event.request);
          if (!isStale(meta)) return copyOf(copy);
          return within(fetch(event.request), PAGE_TIMEOUT).then(
            function (res) { return res.status >= 500 ? copyOf(copy) : res; },
            function () { return copyOf(copy); }
          );
        });
      });
    },

    navigate: function (event) {
      return fetch(event.request).catch(function (error) {
        return readMeta().then(function (meta) {
          return fromShell(meta, ORIGIN + HOME);
        }).then(function (home) {
          if (!home) throw error;
          /* Relative links in the home page only work at the top level. */
          return new URL(event.request.url).pathname.lastIndexOf("/") === 0
            ? copyOf(home)
            : Response.redirect(ORIGIN + HOME, 302);
        });
      });
    },

    pdf: function (event) {
      var url = event.request.url;
      return fetchAndKeep(event, url).catch(function (error) {
        return stored(url)
          .then(function (hit) { return hit || stored(url, true); })
          .then(function (hit) {
            if (!hit) throw error;
            return hit;
          });
      });
    },

    asset: function (event) {
      var url = event.request.url;
      var path = new URL(url).pathname;
      var image = event.request.destination === "image" || IMAGE_FILE.test(path);
      var answer = readMeta().then(function (meta) {
        function local() {
          return fromShell(meta, url).then(function (hit) { return hit || stored(url); });
        }
        /* Offline and not saved under this exact address: an older ?v= will do. */
        function loose(error) {
          return fromShell(meta, url, true)
            .then(function (hit) { return hit || stored(url, true); })
            .then(function (hit) {
              if (!hit) throw error;
              return hit;
            });
        }
        function network() {
          return image ? fetchAndKeep(event, url) : fetch(event.request);
        }
        /* An expired copy must not be mixed with a newer page from the network. */
        if (isStale(meta)) {
          return network().then(
            function (res) { return res.ok ? res : local().then(function (hit) { return hit || res; }); },
            function (error) { return local().then(function (hit) { return hit || loose(error); }); }
          );
        }
        return local().then(function (hit) { return hit || network().catch(loose); });
      });
      return /\.(css|js)$/i.test(path) ? answer.then(revalidated) : answer;
    },

    /* Google-hosted images: stored copy first; only readable (CORS) answers are stored. */
    remote: function (event) {
      var url = event.request.url;
      return stored(url).then(function (hit) {
        if (hit) return hit;
        return fetchImage(url).then(
          function (res) {
            if (isStorable(res)) event.waitUntil(keep(url, res.clone()));
            return res;
          },
          function () { return fetch(event.request); }
        );
      });
    },

    /* The newest list; the last good one when that cannot be had. */
    gallery: function (event) {
      var url = event.request.url;
      var network = fetch(event.request);
      function lastGood(otherwise) {
        return stored(url).then(function (hit) { return hit || otherwise; });
      }
      return within(network, GALLERY_TIMEOUT).then(function (res) {
        return res.clone().json()
          .then(function (body) { return res.ok && !!body && body.success === true; }, function () { return false; })
          .then(function (good) {
            if (!good) return lastGood(res);
            event.waitUntil(keep(url, res.clone()));
            return res;
          });
      }, function () {
        return lastGood(network);
      });
    }
  };

  self.addEventListener("install", function () {
    self.skipWaiting();                        /* the snapshot is built later, on request */
  });

  self.addEventListener("activate", function (event) {
    event.waitUntil(readMeta().then(function (meta) {
      var known = [META, MEDIA, meta && meta.name];
      return ownCaches().then(function (names) {
        return Promise.all(names.filter(function (n) { return known.indexOf(n) < 0; })
          .map(function (n) { return caches.delete(n); }));
      });
    }).then(function () { return self.clients.claim(); }));
  });

  self.addEventListener("fetch", function (event) {
    var request = event.request;
    var kind;
    try {
      kind = routeFor({
        method: request.method,
        url: request.url,
        mode: request.mode,
        destination: request.destination,
        range: request.headers.has("range")
      }, ORIGIN);
    } catch (e) {
      return;
    }
    if (kind === "pass") return;
    /* Whatever goes wrong in here, the request still goes to the network. */
    event.respondWith(
      new Promise(function (resolve) { resolve(HANDLERS[kind](event)); })
        .catch(function () { return fetch(request); })
    );
  });

  self.addEventListener("message", function (event) {
    var data = event.data;
    if (data === "refresh") {
      event.waitUntil(buildSnapshot().then(function (result) {
        return result === "failed" ? null : pruneMedia();   /* offline: throw nothing away */
      }));
    } else if (data && data.type === "warm" && Array.isArray(data.urls)) {
      event.waitUntil(warm(data.urls).then(pruneMedia));
    }
  });
})();
