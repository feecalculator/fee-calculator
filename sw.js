/* FeeCalc service worker (Batch 6, 11 Dec 2026) — offline support, no dependency.
   Scope: /fee-calculator/ (this file lives at /fee-calculator/sw.js).
   Strategy: navigations are NETWORK-FIRST (an updated page is served as
   soon as the network has it; the cache is only an offline fallback, so
   no page is ever served stale after an update while online). Same-origin
   static assets (CSS/JS/images/CSV/manifest) are CACHE-FIRST and refreshed
   in the background cache on each successful fetch.
   VERSION BUMP PATH: when a deploy changes any cached file, bump
   CACHE_VERSION below (v1 -> v2 ...). On activate the
   worker deletes every cache whose name is not the current version.
   The worker is registered from assets/js/theme.js (loaded on every page)
   and only on http/https — file:// pages skip registration silently. */
'use strict';

var CACHE_VERSION = 'v5'; /* Priority fixes: invalid freeze, unified defaults, mobile CSS */ /* Hero image variants: clear cached 1920px hero */
var CACHE_NAME = 'feecalc-' + CACHE_VERSION;

/* Core shell: every page + the assets the pages load. Paths resolve
   relative to this file (/fee-calculator/sw.js). data/*.json is NOT
   listed — the site loads the fee tables from assets/js/fees.min.js. */
var CORE = [
  './',
  './index.html',
  './ebay-fee-calculator/index.html',
  './etsy-fee-calculator/index.html',
  './amazon-fba-calculator/index.html',
  './ebay-vs-etsy-vs-amazon-fees/index.html',
  './fee-change-log/index.html',
  './about/index.html',
  './privacy/index.html',
  './terms/index.html',
  './contact/index.html',
  './faq/index.html',
  './how-it-works/index.html',
  './how-we-calculate-fees/index.html',
  './disclaimer/index.html',
  './sitemap/index.html',
  './tutorials/how-to-price-a-product/index.html',
  './blog/index.html',
  './blog/ebay-final-value-fee-2026/index.html',
  './ebay-uk-fee-calculator/index.html',
  './etsy-uk-fee-calculator/index.html',
  './amazon-uk-fba-calculator/index.html',
  './assets/css/style.min.css',
  './assets/js/fees.min.js',
  './assets/js/calc-math.min.js',
  './assets/js/calculator.min.js',
  './assets/js/share.min.js',
  './assets/js/theme.min.js',
  './favicon.png',
  './og-image.png',
  './icon-192.png',
  './icon-512.png',
  './manifest.json',
  './fee-tracker-template.csv'
];

self.addEventListener('install', function (event) {
  // Cache each file individually: one failed file must not fail the
  // whole install (GitHub Pages can be slow on a single asset).
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return Promise.all(CORE.map(function (url) {
        return cache.add(url).catch(function () { /* skip on failure */ });
      }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (key) {
        if (key !== CACHE_NAME) return caches.delete(key);
        return undefined;
      }));
    }).then(function () {
      if (self.clients && self.clients.claim) return self.clients.claim();
      return undefined;
    })
  );
});

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return; // never intercept posts/forms
  var url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return; // cross-origin passes through
  if (url.pathname.indexOf('/fee-calculator/') !== 0) return; // outside this site

  var isNavigation = req.mode === 'navigate' ||
    (req.headers.get('accept') || '').indexOf('text/html') !== -1;

  if (isNavigation) {
    // Network-first: a fresh page wins whenever the network answers.
    // Shared calculation links (?price=...) are never cached — they
    // must always replay live. Offline, fall back to the cached page.
    event.respondWith(
      fetch(req).then(function (res) {
        if (res && res.ok && !url.search) {
          var copy = res.clone();
          caches.open(CACHE_NAME).then(function (cache) { cache.put(req, copy); });
        }
        return res;
      }).catch(function () {
        return caches.match(req).then(function (cached) {
          if (cached) return cached;
          return caches.match('./');
        });
      })
    );
    return;
  }

  // Static asset: cache-first, then network (and refresh the cache).
  event.respondWith(
    caches.match(req).then(function (cached) {
      if (cached) return cached;
      return fetch(req).then(function (res) {
        if (res && res.ok) {
          var copy = res.clone();
          caches.open(CACHE_NAME).then(function (cache) { cache.put(req, copy); });
        }
        return res;
      });
    })
  );
});
