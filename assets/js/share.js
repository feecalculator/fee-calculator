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

  /* ---------- Static fee-split charts (Batch 7, #28) ----------
     The comparison page has static fee-split bars (no calculator on
     that page, so calculator.js never runs there). Make those segments
     interactive the same way: hover/focus shows label + amount in a
     readout line, click isolates the segment, second click restores.
     Calculator result cards are handled by calculator.js and skipped
     here (they live inside .result-card). Segment data comes from the
     data-seg / data-amount / data-pct attributes in the HTML. */
  function initStaticCharts() {
    var bars = document.querySelectorAll('.fee-chart-bar');
    if (!bars.length) return;
    bars.forEach(function (bar) {
      if (bar.closest('.result-card')) return; // calculator.js owns these
      if (bar.getAttribute('data-static-chart')) return;
      bar.setAttribute('data-static-chart', 'true');
      var chart = bar.closest('.fee-chart');
      var readout = document.createElement('p');
      readout.className = 'fee-chart-readout';
      readout.setAttribute('aria-live', 'polite');
      readout.textContent = 'Hover or tap a segment to see its amount.';
      bar.parentNode.insertBefore(readout, bar.nextSibling);
      var segs = bar.querySelectorAll('.fee-seg');
      segs.forEach(function (seg) {
        seg.setAttribute('tabindex', '0');
        seg.setAttribute('role', 'button');
        seg.setAttribute('aria-pressed', 'false');
        var label = seg.getAttribute('data-seg') || '';
        var amount = seg.getAttribute('data-amount') || '';
        var pct = seg.getAttribute('data-pct') || '';
        if (label && amount) {
          seg.setAttribute('aria-label', label + ': ' + amount + (pct ? ' (' + pct + '% of revenue)' : '') + ' — activate to highlight this segment');
          seg.setAttribute('title', label + ' ' + amount + (pct ? ' (' + pct + '%)' : ''));
        }
      });
      function show(seg) {
        var label = seg.getAttribute('data-seg') || '';
        var amount = seg.getAttribute('data-amount') || '';
        var pct = seg.getAttribute('data-pct') || '';
        readout.textContent = label && amount ? label + ': ' + amount + (pct ? ' (' + pct + '% of revenue)' : '') : 'Hover or tap a segment to see its amount.';
        segs.forEach(function (s) { s.classList.toggle('active', s === seg); });
      }
      function restore() {
        var iso = bar.getAttribute('data-isolated') || '';
        var isoSeg = iso ? bar.querySelector('.fee-seg[data-seg="' + iso + '"]') : null;
        if (isoSeg) show(isoSeg);
        else { readout.textContent = 'Hover or tap a segment to see its amount.'; segs.forEach(function (s) { s.classList.remove('active'); }); }
      }
      function toggle(seg) {
        var label = seg.getAttribute('data-seg') || '';
        var isOn = bar.getAttribute('data-isolated') === label;
        segs.forEach(function (s) { s.classList.remove('active'); s.setAttribute('aria-pressed', 'false'); });
        if (isOn) {
          bar.removeAttribute('data-isolated');
          bar.classList.remove('isolated');
          restore();
        } else {
          bar.setAttribute('data-isolated', label);
          bar.classList.add('isolated');
          seg.classList.add('active');
          seg.setAttribute('aria-pressed', 'true');
          show(seg);
        }
      }
      segs.forEach(function (seg) {
        seg.addEventListener('mouseover', function () { show(seg); });
        seg.addEventListener('mouseout', function (e) {
          var to = e.relatedTarget && e.relatedTarget.closest ? e.relatedTarget.closest('.fee-seg') : null;
          if (to && bar.contains(to)) return;
          restore();
        });
        seg.addEventListener('focus', function () { show(seg); });
        seg.addEventListener('blur', function () { restore(); });
        seg.addEventListener('click', function () { toggle(seg); });
        seg.addEventListener('keydown', function (e) {
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(seg); }
        });
      });
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initStaticCharts);
  else initStaticCharts();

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
