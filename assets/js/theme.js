/* Theme toggle (Batch 5) — light/dark mode, no dependency.
   The choice is stored in this browser only (feeCalc.theme). On a
   first visit with no stored choice, the OS preference is used.
   A tiny inline script in <head> applies the stored theme before
   first paint; this file only wires the toggle button and keeps the
   stored choice in sync. On file:// pages localStorage throws, so
   access is wrapped in try/catch with an in-memory fallback. */
(function () {
  'use strict';
  var KEY = 'feeCalc.theme';
  var mem = null;
  function get() {
    try { return localStorage.getItem(KEY); } catch (e) { return mem; }
  }
  function set(v) {
    try { localStorage.setItem(KEY, v); } catch (e) { mem = v; }
  }
  function apply(t) {
    document.documentElement.classList.toggle('dark', t === 'dark');
    var b = document.getElementById('theme-toggle');
    if (b) b.setAttribute('aria-label', t === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
  }
  /* Service worker registration (Batch 6) — offline support for the
     calculator. Only on http/https (file:// has no service workers and
     GitHub Pages serves this site under /fee-calculator/). A failed
     registration is silent by design: the site works exactly the same
     online without it. The worker itself is cache-first for static
     assets and network-first for pages, so updates are never stale. */
  function registerServiceWorker() {
    try {
      if (!('serviceWorker' in navigator)) return;
      if (!window.location || (window.location.protocol !== 'http:' && window.location.protocol !== 'https:')) return;
      navigator.serviceWorker.register('/fee-calculator/sw.js').catch(function () { /* offline support is a nicety */ });
    } catch (e) { /* never throw */ }
  }
  /* ---------- Recent tools + pinnable Quick tools (Batch 7, #84/#85) ----------
     Every visit to a tool page (the 4 calculators, the tutorial, FAQ)
     is logged locally — newest first, max 5, page path + label only,
     never numbers, inputs or personal data. The homepage shows the
     list as a "Recent tools" row under Quick tools. Each Quick-tools
     link has a pin button; pinned links move to the front and stay
     there. Matching is by path segment, so it works on the live site
     (/fee-calculator/…) and on file:// too. */
  var RECENT_KEY = 'feeCalc.recentTools.v1';
  var PIN_KEY = 'feeCalc.pinnedTools.v1';
  var TOOL_PAGES = [
    { dir: 'ebay-fee-calculator', href: 'ebay-fee-calculator/', label: 'eBay calculator' },
    { dir: 'etsy-fee-calculator', href: 'etsy-fee-calculator/', label: 'Etsy calculator' },
    { dir: 'amazon-fba-calculator', href: 'amazon-fba-calculator/', label: 'Amazon FBA calculator' },
    { dir: 'tutorials/how-to-price-a-product', href: 'tutorials/how-to-price-a-product/', label: 'Pricing tutorial' },
    { dir: 'faq', href: 'faq/', label: 'FAQ' }
  ];
  var memLists = {};
  function getList(key) {
    try {
      var v = JSON.parse(localStorage.getItem(key) || '[]');
      return Array.isArray(v) ? v : [];
    } catch (e) { return memLists[key] ? memLists[key].slice() : []; }
  }
  function setList(key, list) {
    try { localStorage.setItem(key, JSON.stringify(list)); } catch (e) { memLists[key] = list.slice(); }
  }
  function escHtml(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function logRecentTool() {
    var path = '';
    try { path = window.location.pathname || ''; } catch (e) { return; }
    var found = null;
    TOOL_PAGES.forEach(function (t) {
      if (path.indexOf('/' + t.dir + '/') !== -1 || path.slice(-t.dir.length - 1) === '/' + t.dir) found = t;
    });
    if (!found) return;
    var list = getList(RECENT_KEY).filter(function (r) { return r.href !== found.href; });
    list.unshift({ href: found.href, label: found.label });
    setList(RECENT_KEY, list.slice(0, 5));
  }
  function renderRecentTools() {
    var nav = document.getElementById('recent-tools');
    if (!nav) return;
    var list = getList(RECENT_KEY);
    if (!list.length) { nav.hidden = true; nav.innerHTML = ''; return; }
    var html = '<span>Recent tools:</span>';
    list.forEach(function (r) {
      html += '<a href="' + escHtml(r.href) + '">' + escHtml(r.label) + '</a>';
    });
    nav.innerHTML = html;
    nav.hidden = false;
  }
  function syncPinButtons() {
    var nav = document.querySelector('.quick-tools');
    if (!nav) return;
    var pins = getList(PIN_KEY);
    nav.querySelectorAll('.pin-btn').forEach(function (btn) {
      var pinned = pins.indexOf(btn.getAttribute('data-pin')) !== -1;
      btn.classList.toggle('pinned', pinned);
      btn.textContent = pinned ? '★' : '☆';
      btn.setAttribute('aria-pressed', pinned ? 'true' : 'false');
      btn.setAttribute('aria-label', (pinned ? 'Unpin ' : 'Pin ') + (btn.getAttribute('data-label') || 'tool'));
    });
  }
  function orderQuickTools() {
    var nav = document.querySelector('.quick-tools');
    if (!nav) return;
    var pins = getList(PIN_KEY);
    var items = Array.prototype.slice.call(nav.querySelectorAll('.qt-item'));
    // Remember the original (unpinned) order on first run, so unpinning
    // restores it instead of leaving the last pinned order behind.
    items.forEach(function (it, i) { if (!it.hasAttribute('data-orig')) it.setAttribute('data-orig', String(i)); });
    items.sort(function (a, b) {
      var ah = a.querySelector('a').getAttribute('href');
      var bh = b.querySelector('a').getAttribute('href');
      var ap = pins.indexOf(ah), bp = pins.indexOf(bh);
      if ((ap !== -1) !== (bp !== -1)) return ap !== -1 ? -1 : 1;
      if (ap !== -1 && bp !== -1) return ap - bp;
      return (+a.getAttribute('data-orig')) - (+b.getAttribute('data-orig'));
    });
    items.forEach(function (it) { nav.appendChild(it); });
    syncPinButtons();
  }
  function initQuickToolsPins() {
    var nav = document.querySelector('.quick-tools');
    if (!nav) return;
    nav.querySelectorAll('.pin-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var href = btn.getAttribute('data-pin');
        var cur = getList(PIN_KEY);
        var i = cur.indexOf(href);
        if (i === -1) cur.push(href); else cur.splice(i, 1);
        setList(PIN_KEY, cur);
        orderQuickTools();
      });
    });
    orderQuickTools();
  }
  function init() {
    registerServiceWorker();
    var t = get();
    if (!t) {
      try {
        if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) t = 'dark';
      } catch (e) { /* no media query support */ }
    }
    apply(t || 'light');
    var b = document.getElementById('theme-toggle');
    if (b) b.addEventListener('click', function () {
      var next = document.documentElement.classList.contains('dark') ? 'light' : 'dark';
      set(next);
      apply(next);
    });
    logRecentTool();
    renderRecentTools();
    initQuickToolsPins();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
