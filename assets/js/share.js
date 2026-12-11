// FeeCalc — share "Copy link" button. No dependencies.
// Delegated click handler for [data-share-copy]: copies the URL, shows
// "Link copied!" on the button for 2 seconds, never throws.
(function () {
  function copyText(text, done) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { done(true); }, function () { fallbackCopy(text, done); });
      return;
    }
    fallbackCopy(text, done);
  }

  function fallbackCopy(text, done) {
    var ok = false;
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      document.body.removeChild(ta);
    } catch (e) { ok = false; }
    done(ok);
  }

  document.addEventListener('click', function (event) {
    var btn = event.target && event.target.closest ? event.target.closest('[data-share-copy]') : null;
    if (!btn) return;
    var url = btn.getAttribute('data-share-copy') || '';
    if (!url) return;
    var original = btn.textContent;
    try {
      copyText(url, function () {
        try {
          btn.textContent = 'Link copied!';
          setTimeout(function () { btn.textContent = original; }, 2000);
        } catch (e) { /* never throw */ }
      });
    } catch (e) { /* never throw */ }
  });
})();
