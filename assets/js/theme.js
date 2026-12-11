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
  function init() {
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
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
