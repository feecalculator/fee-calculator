/* FeeCalc analytics helper (Batch 8, 11 Dec 2026) — GA4 event wrapper, no dependency.
   Every send is guarded (try/catch + typeof window.gtag check) so the site
   works silently when gtag is blocked (ad-blockers) or not yet loaded.
   Only the four events below are sent — no ecommerce, no advertising
   features, no personal data, no calculator inputs/values. Works in the
   browser (global FeeCalcAnalytics) and in Node (module.exports). */
(function () {
  'use strict';

  function send(eventName, params) {
    try {
      if (typeof window !== 'undefined' && typeof window.gtag === 'function') {
        window.gtag('event', eventName, params || {});
      }
    } catch (e) { /* analytics must never break the calculator */ }
  }

  var FeeCalcAnalytics = {
    /* Settled calculator use — call once per debounced recalculation, not
       on every keystroke. marketplace: 'ebay' | 'etsy' | 'amazon' |
       'compare' | 'shipping'. */
    calculatorUsed: function (marketplace) {
      send('calculator_used', { marketplace: marketplace || 'unknown' }); send('calculator_use', { marketplace: marketplace || 'unknown' });
    },
    /* Bulk calculator run or CSV export. */
    bulkUsed: function () {
      send('bulk_calculator_used');
    },
    /* A named fee template was saved. */
    templateSaved: function () {
      send('template_saved');
    },
    /* A "Download PDF" (print) action was started. */
    pdfDownloaded: function () {
      send('pdf_downloaded'); send('printable_download');
    }
  };

  if (typeof window !== 'undefined') window.FeeCalcAnalytics = FeeCalcAnalytics;
  if (typeof module !== 'undefined' && module.exports) module.exports = FeeCalcAnalytics;
})();
