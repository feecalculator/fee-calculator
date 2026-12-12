/* eBay shipping calculator (Batch 12, 12 Dec 2026) — page script for
   ebay-shipping-calculator/index.html. No dependency on calculator.js:
   this page is a standalone tool (it does not use the shared calc-app,
   history, templates or bulk calculator). It reuses the pure math in
   calc-math.js (FeeCalc.shippingCalc + FeeCalc.ebayCalc) and the fee
   tables in fees.js (FEE_DATA, including data/shipping.json).
   US only — no UK shipping rates are verified yet, so there is no
   country toggle on this page. Works in the browser (global) and in
   Node (module.exports, for tests). */
(function () {
  'use strict';

  var FC = (typeof window !== 'undefined' && window.FeeCalc) || (typeof FeeCalc !== 'undefined' ? FeeCalc : null);
  var DATA = (typeof window !== 'undefined' && window.FEE_DATA) || (typeof FEE_DATA !== 'undefined' ? FEE_DATA : null);

  var DEFAULTS = {
    price: 25, shippingCharged: 5, tax: 0, itemCost: 15, packaging: 0,
    weightLb: 1, weightOz: 0, length: '', width: '', height: '', irregular: false,
    zone: 5, service: 'ga', flatSize: 'small_box', labelCost: '',
    categoryId: 'most', store: 'none', topRatedPlus: false, targetProfit: 5
  };

  function $(id) { return document.getElementById(id); }
  function num(id) { var el = $(id); if (!el) return 0; var v = parseFloat(el.value); return isNaN(v) || v < 0 ? 0 : v; }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function money(n) { return FC.money(n); }

  function readInputs() {
    return {
      price: num('ship-price'), shippingCharged: num('ship-charged'), tax: num('ship-tax'),
      itemCost: num('ship-cost'), packaging: num('ship-packaging'),
      weightLb: num('ship-lb'), weightOz: num('ship-oz'),
      length: num('ship-length'), width: num('ship-width'), height: num('ship-height'),
      irregular: !!($('ship-irregular') && $('ship-irregular').checked),
      zone: $('ship-zone') ? parseInt($('ship-zone').value, 10) || 5 : 5,
      service: $('ship-service') ? $('ship-service').value : 'ga',
      flatSize: $('ship-flat') ? $('ship-flat').value : 'small_box',
      labelCost: num('ship-label'),
      categoryId: $('ship-cat') ? $('ship-cat').value : 'most',
      store: $('ship-store') ? $('ship-store').value : 'none',
      topRatedPlus: !!($('ship-trp') && $('ship-trp').checked),
      targetProfit: num('ship-target')
    };
  }

  function weightLine(r) {
    var s = 'Billable weight: <strong>' + (r.dimApplies ? r.dimLb + ' lb' : (r.actualLb % 1 ? r.actualLb.toFixed(2) : r.actualLb) + ' lb') + '</strong>';
    if (r.dimApplies) {
      s += '<span class="detail">Dimensional weight — box ' + r.length + ' × ' + r.width + ' × ' + r.height + ' in = ' + r.volume.toLocaleString('en-US') + ' cu in (over 1 cu ft) ÷ 139 = ' + r.dimLb + ' lb, more than the actual ' + r.actualLb + ' lb, so USPS bills the dimensional weight.</span>';
    } else if (r.volume > 0) {
      s += '<span class="detail">Actual weight ' + r.actualLb + ' lb; box ' + r.length + ' × ' + r.width + ' × ' + r.height + ' in = ' + r.volume.toLocaleString('en-US') + ' cu in' + (r.volume > 1728 ? ' — dimensional weight ' + r.dimLb + ' lb is below the actual weight, so it does not apply.' : ' (under 1 cu ft, so dimensional weight does not apply).') + '</span>';
    } else {
      s += '<span class="detail">Actual weight ' + r.actualLb + ' lb. Add the box dimensions to check dimensional weight and length/volume fees.</span>';
    }
    return s;
  }

  function render() {
    if (!FC || !DATA) return;
    var inp = readInputs();
    var r = FC.shippingCalc(inp, DATA);
    var out = $('ship-results');
    if (!out) return;

    // Conditional fields: flat-rate size only for Flat Rate, label price
    // only for "I already have a label price".
    var flatRow = $('ship-flat-row'), labelRow = $('ship-label-row');
    if (flatRow) flatRow.hidden = r.service !== 'flat';
    if (labelRow) labelRow.hidden = r.service !== 'manual';

    var h = '<h3>Your shipping result</h3>';
    h += '<table class="breakdown"><tbody>';
    h += '<tr><td>' + weightLine(r) + '</td><td class="amt">' + (r.dimApplies ? r.dimLb + ' lb' : r.actualLb + ' lb') + '</td></tr>';
    if (r.overLimit || r.labelUnknown) {
      h += '</tbody></table>';
      r.warnings.forEach(function (w) { h += '<p class="warning">' + esc(w) + '</p>'; });
      if (r.labelUnknown) h += '<p><strong>No net profit is shown</strong> — the label is not known, and a net profit without the label would be wrong. Enter the weight (or your label price) above.</p>';
      if (r.overLimit) h += '<p><strong>No estimate is shown</strong> — this package is outside the estimator\'s tables. Enter your actual label price (switch the service to “I already have a label price”) to see the fees and net profit.</p>';
      h += '<p class="hint">Estimates are USPS <strong>retail</strong> (Post Office counter) prices from Notice 123, Oct 4 2026 – Jan 17 2027. eBay Labels are negotiated and usually lower — eBay says 33% off retail on average — and the price on the label screen is the final price.</p>';
      out.innerHTML = h;
      updateCalcLink(inp);
      return;
    }
    h += '<tr><td>Estimated label (RETAIL)<span class="detail">' + esc(r.labelDetail) + '</span></td><td class="amt">' + money(r.labelCost) + '</td></tr>';
    r.nonstandard.forEach(function (f) {
      h += '<tr><td>' + esc(f.label) + '<span class="detail">' + esc(f.detail) + '</span></td><td class="amt">' + money(f.amount) + '</td></tr>';
    });
    if (r.nonstandardTotal > 0) h += '<tr><td><strong>Label total</strong><span class="detail">Retail estimate + nonstandard fees</span></td><td class="amt"><strong>' + money(r.labelTotal) + '</strong></td></tr>';
    h += '<tr><td>Packaging (box, mailer, tape)<span class="detail">Your cost, not a marketplace fee</span></td><td class="amt">' + money(r.packaging) + '</td></tr>';
    h += '<tr><td>Shipping charged to the buyer</td><td class="amt">' + money(r.shippingCharged) + '</td></tr>';
    h += '<tr><td><strong>Shipping result</strong><span class="detail">Charged − label − packaging. ' + (r.shippingResult >= 0 ? 'The buyer covers the shipping.' : 'You pay ' + money(-r.shippingResult) + ' of the shipping yourself.') + '</span></td><td class="amt"><strong>' + money(r.shippingResult) + '</strong></td></tr>';
    r.ebay.lines.forEach(function (l) {
      h += '<tr><td>' + esc(l.label) + '<span class="detail">' + esc(l.detail) + '</span></td><td class="amt">' + money(l.amount) + '</td></tr>';
    });
    h += '</tbody><tfoot><tr><td>Total eBay fees<span class="detail">Final value fee applies to item + shipping charged + tax</span></td><td class="amt">' + money(r.ebay.totalFees) + '</td></tr>';
    h += '<tr><td>Net profit<span class="detail">Revenue ' + money(r.ebay.revenue) + ' − fees − label − packaging − item cost</span></td><td class="amt">' + money(r.ebay.netProfit) + ' (' + r.ebay.marginPct + '%)</td></tr></tfoot></table>';
    h += '<p class="solver"><strong>Charge ' + money(r.chargeForTarget) + ' shipping to keep ' + money(r.targetProfit) + ' profit.</strong> ' + (r.chargeForTarget === 0 ? 'Even free shipping keeps more than your target on this sale.' : 'Enter that charge above to check it — the final value fee grows with the shipping charge, so the answer is not simply label + target.') + '</p>';
    h += '<p class="hint">Retail estimate — the Post Office counter price. eBay Labels are negotiated (eBay says 33% off retail on average) and usually lower; the price on the label screen is the final price. <a href="../ebay-fee-calculator/">Full eBay fee calculator</a> for store rates, other categories and Top Rated Plus.</p>';
    r.warnings.forEach(function (w) { h += '<p class="warning">' + esc(w) + '</p>'; });
    out.innerHTML = h;
    updateCalcLink(inp);
  }

  function buildCalcLink(inp) {
    var q = [];
    function add(k, v) { if (v !== '' && v !== null && v !== undefined) q.push(k + '=' + encodeURIComponent(v)); }
    add('price', inp.price); add('ship', inp.shippingCharged); add('tax', inp.tax);
    add('cost', inp.itemCost); add('pkg', inp.packaging);
    add('lb', inp.weightLb); add('oz', inp.weightOz);
    add('len', inp.length); add('wid', inp.width); add('hgt', inp.height);
    if (inp.irregular) add('irr', 1);
    add('zone', inp.zone); add('service', inp.service);
    if (inp.service === 'flat') add('flat', inp.flatSize);
    if (inp.service === 'manual') add('label', inp.labelCost);
    add('cat', inp.categoryId); add('store', inp.store);
    if (inp.topRatedPlus) add('trp', 1);
    add('target', inp.targetProfit);
    return 'https://feecalculator.github.io/fee-calculator/ebay-shipping-calculator/?' + q.join('&');
  }

  function updateCalcLink(inp) {
    var btn = document.querySelector('[data-share-calc-link]');
    if (btn) btn.setAttribute('data-share-calc-link', buildCalcLink(inp || readInputs()));
  }

  function applyParams() {
    var p = new URLSearchParams(window.location.search);
    function setNum(id, key, def) {
      var el = $(id); if (!el) return;
      var v = parseFloat(p.get(key));
      el.value = (!isNaN(v) && v >= 0) ? v : def;
    }
    setNum('ship-price', 'price', DEFAULTS.price);
    setNum('ship-charged', 'ship', DEFAULTS.shippingCharged);
    setNum('ship-tax', 'tax', DEFAULTS.tax);
    setNum('ship-cost', 'cost', DEFAULTS.itemCost);
    setNum('ship-packaging', 'pkg', DEFAULTS.packaging);
    setNum('ship-lb', 'lb', DEFAULTS.weightLb);
    setNum('ship-oz', 'oz', DEFAULTS.weightOz);
    setNum('ship-length', 'len', '');
    setNum('ship-width', 'wid', '');
    setNum('ship-height', 'hgt', '');
    setNum('ship-label', 'label', '');
    setNum('ship-target', 'target', DEFAULTS.targetProfit);
    var z = parseInt(p.get('zone'), 10);
    if ($('ship-zone')) $('ship-zone').value = (z >= 1 && z <= 9) ? z : DEFAULTS.zone;
    var svc = p.get('service');
    if ($('ship-service') && ['ga', 'pm', 'flat', 'envelope', 'manual'].indexOf(svc) !== -1) $('ship-service').value = svc;
    var fl = p.get('flat');
    if ($('ship-flat') && fl) $('ship-flat').value = fl;
    var cat = p.get('cat');
    if ($('ship-cat') && cat) $('ship-cat').value = cat;
    var st = p.get('store');
    if ($('ship-store') && (st === 'none' || st === 'basic')) $('ship-store').value = st;
    if ($('ship-irregular')) $('ship-irregular').checked = p.get('irr') === '1';
    if ($('ship-trp')) $('ship-trp').checked = p.get('trp') === '1';
  }

  function applyDefaults() {
    var d = DEFAULTS;
    $('ship-price').value = d.price; $('ship-charged').value = d.shippingCharged;
    $('ship-tax').value = d.tax; $('ship-cost').value = d.itemCost;
    $('ship-packaging').value = d.packaging;
    $('ship-lb').value = d.weightLb; $('ship-oz').value = d.weightOz;
    $('ship-length').value = ''; $('ship-width').value = ''; $('ship-height').value = '';
    $('ship-irregular').checked = false;
    $('ship-zone').value = d.zone; $('ship-service').value = d.service;
    $('ship-flat').value = d.flatSize; $('ship-label').value = '';
    $('ship-cat').value = d.categoryId; $('ship-store').value = d.store;
    $('ship-trp').checked = false; $('ship-target').value = d.targetProfit;
    render();
  }

  function init() {
    if (!FC || !DATA || !$('ship-price')) return;
    // Category options come from the verified eBay table (US, no store).
    var cat = $('ship-cat');
    if (cat && DATA.ebay && DATA.ebay.categories) {
      // Clear the static no-JS fallback option first, so 'most' is not listed twice.
      cat.innerHTML = '';
      DATA.ebay.categories.forEach(function (c) {
        var o = document.createElement('option');
        o.value = c.id; o.textContent = c.name;
        cat.appendChild(o);
      });
      cat.value = DEFAULTS.categoryId;
    }
    if (window.location.search) applyParams(); else applyDefaults();
    var form = document.querySelector('.ship-form');
    if (form) {
      form.addEventListener('input', function () { render(); sendAnalytics(); });
      form.addEventListener('change', function () { render(); sendAnalytics(); });
    }
    var ex = document.querySelector('[data-act="example"]');
    if (ex) ex.addEventListener('click', applyDefaults);
    render();
  }

  var analyticsTimer = null;
  function sendAnalytics() {
    if (typeof window === 'undefined' || !window.FeeCalcAnalytics) return;
    if (analyticsTimer) clearTimeout(analyticsTimer);
    analyticsTimer = setTimeout(function () { window.FeeCalcAnalytics.calculatorUsed('shipping'); }, 800);
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { DEFAULTS: DEFAULTS, buildCalcLink: buildCalcLink };
  }
})();
