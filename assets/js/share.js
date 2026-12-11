// FeeCalc — share "Copy link" / "Copy calculation link" buttons. No dependencies.
// Delegated click handler for [data-share-copy] and [data-share-calc-link]:
// copies the URL, then confirms with the toast (calculator.js, where it is
// loaded) or falls back to swapping the button text where it is not
// (comparison page has no calculator). Never throws.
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
    var btn = event.target && event.target.closest ? event.target.closest('[data-share-copy], [data-share-calc-link]') : null;
    if (!btn) return;
    var isCalc = btn.hasAttribute('data-share-calc-link');
    var url = btn.getAttribute('data-share-calc-link') || btn.getAttribute('data-share-copy') || '';
    if (!url) return;
    var original = btn.textContent;
    var doneMsg = isCalc ? 'Calculation link copied!' : 'Link copied!';
    try {
      copyText(url, function () {
        try {
          if (typeof window !== 'undefined' && typeof window.FeeCalcToast === 'function') {
            window.FeeCalcToast(doneMsg);
          } else {
            btn.textContent = doneMsg;
            setTimeout(function () { btn.textContent = original; }, 2000);
          }
        } catch (e) { /* never throw */ }
      });
    } catch (e) { /* never throw */ }
  });
})();
