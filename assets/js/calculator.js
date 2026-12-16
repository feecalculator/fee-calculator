/* Calculator UI — builds the form and results inside a .calc-app container.
   Depends on FEE_DATA (assets/js/fees.js) and FeeCalc (assets/js/calc-math.js).
   No framework. Works from file:// and any static host. */
(function () {
  'use strict';

  var DATA = (typeof FEE_DATA !== 'undefined') ? FEE_DATA : null;
  var FC = (typeof FeeCalc !== 'undefined') ? FeeCalc : null;

  /* ---------- Country (Batch 8) ----------
     'us' (USD, US marketplace rates) or 'uk' (GBP, UK rates, VAT-inclusive
     prices). One toggle per calculator page, persisted with the saved
     settings and carried in shared calculation links. The bulk calculator
     follows the same country. */
  var currentCountry = 'us';
  function repaintBulk() {
    try {
      document.querySelectorAll('.bulk-wrap').forEach(function (w) { if (w._repaintBulk) w._repaintBulk(); });
    } catch (e) { /* no bulk calculator on this page */ }
  }

  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

  /* ---------- Inline SVG icon set (Batch 5) ----------
     One consistent stroke style (1.8px, round caps, currentColor, 16×16
     viewBox) used in calculator buttons, the hero and the card grid.
     No icon font, no external file — the SVGs are inline strings, so
     they work offline and in dark mode. The brand logo mark is inline
     SVG in the page header (not here). */
  var ICONS = {
    copy: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>',
    download: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M7 10l5 5 5-5"/><path d="M12 15V3"/></svg>',
    print: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9V2h12v7"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>',
    star: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>',
    check: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6L9 17l-5-5"/></svg>',
    chart: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 3v18h18"/><rect x="7" y="12" width="3" height="6"/><rect x="12" y="8" width="3" height="10"/><rect x="17" y="5" width="3" height="13"/></svg>',
    calc: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="2" width="16" height="20" rx="2"/><path d="M8 6h8"/><path d="M8 11h.01M12 11h.01M16 11h.01M8 15h.01M12 15h.01M16 15h.01M8 19h.01M12 19h.01M16 19h.01"/></svg>',
    tag: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.59 13.41L11 3H4v7l9.59 9.59a2 2 0 0 0 2.82 0l4.18-4.18a2 2 0 0 0 0-2.82z"/><circle cx="7.5" cy="7.5" r="1.5"/></svg>',
    box: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><path d="M3.27 6.96L12 12.01l8.73-5.05"/><path d="M12 22.08V12"/></svg>',
    columns: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M12 3v18"/></svg>',
    list: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 6h13M8 12h13M8 18h13"/><path d="M3 6h.01M3 12h.01M3 18h.01"/></svg>'
  };
  function icon(name) { return ICONS[name] || ''; }

  // Placeholders + tooltips (Batch 4): every numeric input shows an
  // example value when empty and a short native tooltip (title) that
  // explains the field. The hint paragraph below the field stays as is.
  var PLACEHOLDERS = { price: '25.00', ship: '5.00', tax: '0.00', shipcost: '0.00', cost: '15.00', target: '10.00', adspend: '0.00', returns: '0.00', 'amz-weight': '8.0', 'amz-inbound': '0.00', 'amz-storage': '0.00', 'amz-ukfba': '3.00', 'slen': '12.0', 'swid': '9.0', 'sht': '6.0' };
  function numInput(id, label, value, step, min, hint) {
    var key = id.split('-').slice(1).join('-');
    var ph = PLACEHOLDERS[key] || '';
    return '<div class="field"><label for="' + id + '">' + label + '</label>' +
      '<input type="number" id="' + id + '" value="' + value + '" step="' + (step || '0.01') + '" min="' + (min === undefined ? 0 : min) + '" inputmode="decimal" aria-describedby="' + id + '-err"' +
      (ph ? ' placeholder="' + ph + '"' : '') +
      (hint ? ' title="' + esc(hint) + '"' : '') + '>' +
      '<p class="field-error" id="' + id + '-err" role="alert" hidden></p>' +
      (hint ? '<p class="hint">' + hint + '</p>' : '') + '</div>';
  }

  /* ---------- Input validation (Batch 1) ----------
     Invalid values are NEVER silently coerced: the field shows a specific
     error message next to it until the value is fixed. The math still runs
     on a clamped 0 so the page never goes blank — but the error stays visible. */
  function numericFields(marketplace) {
    var fields = [
      ['price', 'Selling price', 0],
      ['ship', 'Shipping charged to buyer', 0],
      ['tax', 'Sales tax collected', 0],
      ['shipcost', 'Your actual shipping cost', 0],
      ['cost', 'Item cost', 0],
      ['target', 'Target profit per sale', 0],
      ['adspend', 'Advertising spend per sale', 0],
      ['returns', 'Returns / refunds cost per sale', 0]
    ];
    if (marketplace === 'amazon') {
      fields.push(['amz-weight', 'Shipping weight', 0.1], ['amz-inbound', 'Inbound placement fee per unit', 0], ['amz-storage', 'Storage cost per unit', 0]);
    }
    return fields;
  }

  /* Optional fields (Amazon storage dimensions): empty is fine — the
     per-unit storage input is used instead. A filled-in value must
     still be a number ≥ 0. */
  function validateOptionalField(root, p, id, label) {
    var el = root.querySelector('#' + p + '-' + id);
    var err = root.querySelector('#' + p + '-' + id + '-err');
    if (!el || !err) return true;
    var raw = el.value;
    if (raw === '' || raw === null) { err.textContent = ''; err.hidden = true; return true; }
    var v = parseFloat(raw);
    if (isNaN(v) || v < 0) {
      err.textContent = label + ': enter a number of ' + FC.getCurrency() + '0 or more, or leave it blank.';
      err.hidden = false;
      return false;
    }
    err.textContent = '';
    err.hidden = true;
    return true;
  }

  function validateField(root, p, spec) {
    var el = root.querySelector('#' + p + '-' + spec[0]);
    var err = root.querySelector('#' + p + '-' + spec[0] + '-err');
    if (!el || !err) return true;
    var field = el.closest ? el.closest('.field') : null;
    var raw = el.value;
    var msg = '';
    if (el.validity && el.validity.badInput) msg = spec[1] + ': enter a valid number.';
    else if (raw === '' || raw === null) msg = spec[1] + ': enter a number (' + (spec[2] > 0 ? 'at least ' + spec[2] : FC.getCurrency() + '0 or more') + ').';
    else if (isNaN(parseFloat(raw))) msg = spec[1] + ': enter a valid number.';
    else if (parseFloat(raw) < spec[2]) msg = spec[1] + ': enter ' + (spec[2] > 0 ? spec[2] + ' or more' : FC.getCurrency() + '0 or more') + ' — negative amounts are not allowed.';
    if (msg) {
      err.textContent = msg;
      err.hidden = false;
      if (field) field.classList.add('invalid');
      el.setAttribute('aria-invalid', 'true');
      return false;
    }
    err.textContent = '';
    err.hidden = true;
    if (field) field.classList.remove('invalid');
    el.removeAttribute('aria-invalid');
    return true;
  }

  function setFrozen(root, frozen) { var r = root.querySelector('.results'); if (r) { r.classList.toggle('is-frozen', frozen); r.setAttribute('aria-disabled', frozen ? 'true' : 'false'); } var n = root.querySelector('.frozen-note'); if (frozen && !n && r) { n = document.createElement('p'); n.className = 'frozen-note'; n.setAttribute('role', 'status'); n.textContent = 'Fix the highlighted field — results are paused at the last valid values.'; r.insertBefore(n, r.firstChild); } else if (!frozen && n) { n.remove(); } }   function validateAll(root, p, marketplace, country) {
    var ok = true;
    numericFields(marketplace).forEach(function (spec) {
      if (!validateField(root, p, spec)) ok = false;
    });
    if (marketplace === 'amazon') {
      // Storage dimensions are optional — validate only when filled in.
      if (!validateOptionalField(root, p, 'slen', 'Length')) ok = false;
      if (!validateOptionalField(root, p, 'swid', 'Width')) ok = false;
      if (!validateOptionalField(root, p, 'sht', 'Height')) ok = false;
      // UK FBA fulfilment fee is optional — validate only when filled in.
      if (country === 'uk') {
        if (!validateOptionalField(root, p, 'amz-ukfba', 'FBA fulfilment fee')) ok = false;
      }
    }
    return ok;
  }

  /* ---------- Toast notifications (Batch 4) ----------
     One small toast for copy/save/clear/download feedback — the single
     feedback path for these actions, so buttons no longer swap their
     own text. No library. Exposed as window.FeeCalcToast so share.js
     can route its "Link copied!" through the same toast on pages where
     the calculator is loaded; where it is not (comparison page),
     share.js falls back to its own button text. */
  var toastEl = null, toastTimer = null;
  function showToast(msg) {
    try {
      if (!toastEl) {
        toastEl = document.createElement('div');
        toastEl.className = 'toast';
        toastEl.setAttribute('role', 'status');
        toastEl.setAttribute('aria-live', 'polite');
        document.body.appendChild(toastEl);
      }
      toastEl.textContent = msg;
      toastEl.classList.add('show');
      if (toastTimer) clearTimeout(toastTimer);
      toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, 2500);
    } catch (e) { /* never throw */ }
  }
  if (typeof window !== 'undefined') window.FeeCalcToast = showToast;

  /* ---------- Copy results (Batch 1, toast feedback in Batch 4) ---------- */
  function copyTextFor(result, inputs) {
    var lines = ['FeeCalc — ' + result.marketplace + ' fee breakdown'];
    lines.push('Selling price: ' + FC.money(inputs.price || 0) + ' + ' + FC.money(inputs.shippingCharged || 0) + ' shipping charged');
    result.lines.forEach(function (l) {
      lines.push(l.label + ' (' + l.detail + '): ' + (l.amount < 0 ? '−' : '') + FC.money(Math.abs(l.amount)));
    });
    lines.push('Total fees: ' + FC.money(result.totalFees));
    if (result.vatAmount != null) lines.push('Of which VAT (20%) included in the price — information only, not a fee, not subtracted: ' + FC.money(result.vatAmount));
    lines.push('You keep (revenue − fees): ' + FC.money(result.revenue - result.totalFees));
    lines.push('Gross profit (revenue − item cost − shipping cost): ' + FC.money(result.grossProfit));
    if (result.adSpend > 0) lines.push('Advertising spend (your cost): ' + FC.money(result.adSpend));
    if (result.returnsCost > 0) lines.push('Returns / refunds (your cost): ' + FC.money(result.returnsCost));
    lines.push('Net profit (after shipping + item cost): ' + FC.money(result.netProfit));
    lines.push('Profit margin: ' + result.marginPct.toFixed(1) + '%');
    lines.push('ROI: ' + (result.roiPct === null ? '—' : result.roiPct.toFixed(1) + '%'));
    lines.push('Fees last checked ' + (inputs.country === 'uk' ? '11 December 2026 (UK rates)' : '10 December 2026') + '. https://feecalculator.github.io/fee-calculator/');
    return lines.join('\n');
  }

  function fallbackCopy(text, done) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      done(!!ok);
    } catch (e) { done(false); }
  }

  function copyText(text, btn) {
    function done(ok) {
      showToast(ok ? 'Copied!' : 'Copy failed — select the text manually');
      if (ok && btn) {
        // Brief green flash on the button (micro-interaction, Batch 4) —
        // the toast carries the message, the flash is only visual.
        btn.classList.add('copied');
        setTimeout(function () { btn.classList.remove('copied'); }, 1200);
      }
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { done(true); }, function () { fallbackCopy(text, done); });
    } else fallbackCopy(text, done);
  }

  /* ---------- CSV export (Batch 4) ----------
     Exports the calculation on screen as a .csv download — separate
     from the Batch 3 fee-tracker template, which is a blank tracker.
     The CSV text is also kept on the root (_lastCsvText) so the DOM
     tests can verify it without triggering a download. */
  function csvEscape(v) {
    var s = String(v === null || v === undefined ? '' : v);
    return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }
  function csvRowsToText(rows) {
    return rows.map(function (r) { return r.map(csvEscape).join(','); }).join('\n') + '\n';
  }
  function csvForResult(result, inputs) {
    var rows = [['Marketplace', result.marketplace],
      ['Selling price', FC.money(inputs.price || 0)],
      ['Shipping charged', FC.money(inputs.shippingCharged || 0)],
      ['Sales tax collected', FC.money(inputs.tax || 0)],
      ['Shipping cost', FC.money(inputs.shippingCost || 0)],
      ['Item cost', FC.money(inputs.itemCost || 0)]];
    result.lines.forEach(function (l) { rows.push(['Fee — ' + l.label, FC.money(l.amount)]); });
    rows.push(['Total fees', FC.money(result.totalFees)]);
    if (result.vatAmount != null) rows.push(['Of which VAT (20%) included in the price (info only, not a fee)', FC.money(result.vatAmount)]);
    rows.push(['You keep (revenue - fees)', FC.money(result.revenue - result.totalFees)]);
    rows.push(['Gross profit', FC.money(result.grossProfit)]);
    if (result.adSpend > 0) rows.push(['Advertising spend (your cost)', FC.money(result.adSpend)]);
    if (result.returnsCost > 0) rows.push(['Returns / refunds (your cost)', FC.money(result.returnsCost)]);
    rows.push(['Net profit', FC.money(result.netProfit)]);
    rows.push(['Profit margin', result.marginPct.toFixed(1) + '%']);
    rows.push(['ROI', result.roiPct === null ? '—' : result.roiPct.toFixed(1) + '%']);
    rows.push(['Fees last checked', inputs.country === 'uk' ? '11 December 2026 (UK rates)' : '10 December 2026']);
    return csvRowsToText(rows);
  }
  function csvForHistory(entries) {
    var rows = [['Date', 'Mode', 'Price', 'Shipping charged', 'eBay fees', 'eBay net', 'eBay margin', 'Etsy fees', 'Etsy net', 'Etsy margin', 'Amazon fees', 'Amazon net', 'Amazon margin']];
    entries.forEach(function (e) {
      var r = e.results || {};
      var sym = e.state && e.state.country === 'uk' ? '£' : '$';
      function cell(mp) { var x = r[mp]; return x ? [FC.money(x.fees, sym), FC.money(x.net, sym), x.margin.toFixed(1) + '%'] : ['', '', '']; }
      rows.push([fmtDate(e.ts), e.mode, FC.money(e.price, sym), FC.money(e.ship, sym)].concat(cell('ebay'), cell('etsy'), cell('amazon')));
    });
    return csvRowsToText(rows);
  }
  function downloadFile(filename, text) {
    try {
      var blob = new Blob([text], { type: 'text/csv;charset=utf-8' });
      var URLObj = window.URL || window.webkitURL;
      var url = URLObj.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url; a.download = filename;
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      setTimeout(function () { URLObj.revokeObjectURL(url); }, 1000);
      return true;
    } catch (e) { return false; }
  }

  /* ---------- Shareable calculation links (Batch 4) ----------
     The current inputs are encoded in the URL query string, so opening
     a shared link replays the exact calculation. Only validated values
     are applied — unknown, negative, or absurd parameters are ignored,
     never crash the page. The button in the share block ("Copy
     calculation link") is kept up to date on every render; the plain
     "Copy link" button keeps copying the static page URL. */
  var PARAM_NUMS = ['price', 'ship', 'tax', 'shipcost', 'cost', 'target', 'adspend', 'returns', 'inbound', 'storage', 'slen', 'swid', 'sht', 'ukfba'];
  var PARAM_ENUMS = {
    country: ['us', 'uk'],
    store: ['none', 'basic'],
    trp: ['0', '1'],
    ads: ['none', 'under10k', 'over10k'],
    tier: ['small_standard', 'large_standard', 'small_bulky', 'large_bulky', 'extra_large'],
    plan: ['professional', 'individual'],
    ssize: ['standard', 'oversize', 'clothing'],
    sseas: ['jan_sep', 'oct_dec']
  };
  function parseCalcParams(search) {
    var out = {};
    var q = (search || '').replace(/^\?/, '');
    if (!q) return out;
    q.split('&').forEach(function (pair) {
      var kv = pair.split('=');
      if (kv.length !== 2) return;
      var k = '', v = '';
      try { k = decodeURIComponent(kv[0] || ''); v = decodeURIComponent(kv[1] || ''); } catch (e) { return; }
      if (PARAM_NUMS.indexOf(k) !== -1 || k === 'weight') {
        var n = parseFloat(v);
        if (isNaN(n) || n < 0 || n >= 1000000) return;
        if (k === 'weight' && n <= 0) return; // Amazon weight must be above 0 oz
        out[k] = n;
      } else if (k in PARAM_ENUMS) {
        if (PARAM_ENUMS[k].indexOf(v) !== -1) out[k] = v;
      } else if (k === 'ecat' || k === 'acat') {
        out[k] = v; // validated against the real category lists at apply time
      }
    });
    return out;
  }
  function buildCalcLink(state, mode, marketplace) {
    var base = 'https://feecalculator.github.io/fee-calculator/';
    try {
      var canon = document.querySelector('link[rel="canonical"]');
      if (canon && canon.href) base = canon.href;
    } catch (e) { /* use default */ }
    var p = new URLSearchParams();
    p.set('country', state.country === 'uk' ? 'uk' : 'us');
    p.set('price', String(state.price));
    p.set('ship', String(state.shippingCharged));
    p.set('tax', String(state.tax));
    p.set('shipcost', String(state.shippingCost));
    p.set('cost', String(state.itemCost));
    p.set('target', String(state.targetProfit));
    // Compare mode keeps settings in sub-objects (state.ebay / .etsy /
    // .amazon); single mode keeps them flat on state itself.
    var ebay = mode === 'compare' ? state.ebay : (marketplace === 'ebay' ? state : null);
    var etsy = mode === 'compare' ? state.etsy : (marketplace === 'etsy' ? state : null);
    var amazon = mode === 'compare' ? state.amazon : (marketplace === 'amazon' ? state : null);
    if (ebay) {
      p.set('ecat', ebay.categoryId);
      p.set('store', ebay.store);
      p.set('trp', ebay.topRatedPlus ? '1' : '0');
    }
    if (etsy) p.set('ads', etsy.offsiteAds);
    if (amazon) {
      p.set('acat', amazon.categoryId);
      p.set('tier', amazon.sizeTier);
      p.set('weight', String(amazon.weightOz));
      p.set('plan', amazon.plan);
      p.set('inbound', String(amazon.inboundPerUnit));
      p.set('storage', String(amazon.storagePerUnit));
      if (amazon.fbaFeePerUnit) p.set('ukfba', String(amazon.fbaFeePerUnit));
    }
    return base.split('#')[0] + '?' + p.toString();
  }
  function applyUrlParams(state, params, mode, marketplace) {
    if (!params || !Object.keys(params).length) return;
    if (params.country) state.country = params.country;
    if (params.price !== undefined) state.price = params.price;
    if (params.ship !== undefined) state.shippingCharged = params.ship;
    if (params.tax !== undefined) state.tax = params.tax;
    if (params.shipcost !== undefined) state.shippingCost = params.shipcost;
    if (params.cost !== undefined) state.itemCost = params.cost;
    if (params.target !== undefined) state.targetProfit = params.target;
    if (params.adspend !== undefined) state.adSpend = params.adspend;
    if (params.returns !== undefined) state.returnsCost = params.returns;
    // Compare mode keeps settings in sub-objects; single mode flat.
    var ebay = mode === 'compare' ? state.ebay : (marketplace === 'ebay' ? state : null);
    var etsy = mode === 'compare' ? state.etsy : (marketplace === 'etsy' ? state : null);
    var amazon = mode === 'compare' ? state.amazon : (marketplace === 'amazon' ? state : null);
    if (ebay) {
      // Category ids are validated against the UNION of the US and UK
      // lists — a UK link carries UK-only ids (e.g. clothes, home).
      var ebayCatOk = DATA.ebay.categories.concat(DATA.ebay.uk.categories).some(function (c) { return c.id === params.ecat; });
      if (params.ecat && ebayCatOk) ebay.categoryId = params.ecat;
      if (params.store) ebay.store = params.store;
      if (params.trp !== undefined) ebay.topRatedPlus = params.trp === '1';
    }
    if (etsy && params.ads) etsy.offsiteAds = params.ads;
    if (amazon) {
      var amzCatOk = DATA.amazon.referral_fee.categories.concat(DATA.amazon.uk.referral_fee.categories).some(function (c) { return c.id === params.acat; });
      if (params.acat && amzCatOk) amazon.categoryId = params.acat;
      if (params.tier) amazon.sizeTier = params.tier;
      if (params.weight !== undefined) amazon.weightOz = params.weight;
      if (params.plan) amazon.plan = params.plan;
      if (params.inbound !== undefined) amazon.inboundPerUnit = params.inbound;
      if (params.storage !== undefined) amazon.storagePerUnit = params.storage;
      if (params.ukfba !== undefined) amazon.fbaFeePerUnit = params.ukfba;
      if (params.slen !== undefined) amazon.storageLength = params.slen;
      if (params.swid !== undefined) amazon.storageWidth = params.swid;
      if (params.sht !== undefined) amazon.storageHeight = params.sht;
      if (params.ssize) amazon.storageSize = params.ssize;
      if (params.sseas) amazon.storageSeason = params.sseas;
    }
  }
  function updateCalcLink(state, mode, marketplace) {
    try {
      var btn = document.querySelector('[data-share-calc-link]');
      if (btn) btn.setAttribute('data-share-calc-link', buildCalcLink(state, mode, marketplace));
    } catch (e) { /* never throw */ }
  }

  /* ---------- Static forms (Batch 13) ----------
     The 4 main calculator pages carry the form + default results in
     static HTML (generated from this same code by
     tools/gen-static-forms.js), so the calculator is visible and the
     worked-example results readable with JavaScript off or broken.
     The static form tag carries data-static="1". On load, buildUI
     attaches to it instead of rebuilding it — same fields, same
     handlers, same results. Non-default state (shared links, saved
     settings) is synced onto the static fields; a UK country always
     takes the rebuild path (the static form is US). */
  function defaultSeason() {
    var m = new Date().getMonth() + 1;
    return (m >= 10 || m <= 12) ? 'oct_dec' : 'jan_sep';
  }
  function syncPeakWarning(root, country) {
    // The static form may carry a peak-season warning baked at
    // generation time; make it match today's date either way.
    var form = root.querySelector('.calc-form');
    if (!form) return;
    var old = form.nextElementSibling;
    if (old && old.classList && old.classList.contains('warning')) old.parentNode.removeChild(old);
    var w = peakWarning(country);
    if (w) form.insertAdjacentHTML('afterend', w);
  }

  /* ---------- Country toggle (Batch 8) ----------
     Radio buttons (not a select — the DOM tests assert exact select
     counts per page). One toggle at the top of every calculator form;
     switching rebuilds the form for that country's rates and currency. */
  function countryToggleHtml(p, country) {
    return '<fieldset class="country-toggle"><legend>Seller country</legend>' +
      '<p class="hint">Fees, currency and tax rules differ by country. United States uses US marketplace rates in dollars; United Kingdom uses UK rates in pounds, with 20% VAT included in prices.</p>' +
      '<label class="radio"><input type="radio" name="' + p + '-country" value="us" data-country-toggle' + (country !== 'uk' ? ' checked' : '') + '> United States (USD)</label> ' +
      '<label class="radio"><input type="radio" name="' + p + '-country" value="uk" data-country-toggle' + (country === 'uk' ? ' checked' : '') + '> United Kingdom (GBP)</label></fieldset>';
  }

  function selectInput(id, label, options, value) {
    var html = '<div class="field"><label for="' + id + '">' + label + '</label><select id="' + id + '">';
    options.forEach(function (o) {
      html += '<option value="' + esc(o.value) + '"' + (o.value === value ? ' selected' : '') + '>' + esc(o.label) + '</option>';
    });
    return html + '</select></div>';
  }

  function checkInput(id, label, checked, hint) {
    return '<div class="field check"><label><input type="checkbox" id="' + id + '"' + (checked ? ' checked' : '') + '> ' + label + '</label>' +
      (hint ? '<p class="hint">' + hint + '</p>' : '') + '</div>';
  }

  function commonInputs(p, v, country) {
    var cur = country === 'uk' ? 'GBP' : 'USD';
    // UK mode: no sales-tax input — UK prices are VAT-inclusive and the
    // fee bases already include VAT. The field stays in the DOM (hidden)
    // so its value survives a switch back to US mode.
    var taxHtml = numInput(p + '-tax', 'Sales tax collected (' + cur + ')', v.tax, '0.01', 0, 'Tax you collect. eBay charges its final value fee on tax; Etsy does not (transaction fee), but its processing fee does include tax.');
    if (country === 'uk') taxHtml = taxHtml.replace('<div class="field">', '<div class="field" style="display:none">');
    return '<fieldset><legend>Your sale</legend>' +
      '<div class="grid-2">' +
      numInput(p + '-price', 'Selling price (' + cur + ')', v.price, '0.01', 0, 'The price the buyer pays for the item.') +
      numInput(p + '-ship', 'Shipping charged to buyer (' + cur + ')', v.shippingCharged, '0.01', 0, 'What you charge the buyer for shipping. ' + FC.getCurrency() + '0 = free shipping.') +
      taxHtml +
      numInput(p + '-shipcost', 'Your actual shipping cost (' + cur + ')', v.shippingCost, '0.01', 0, 'What it costs YOU to ship the item (label, packaging, postage).') +
      numInput(p + '-cost', 'Item cost (' + cur + ')', v.itemCost, '0.01', 0, 'What you paid for the item (product + any prep). Used for profit and margin only.') +
      numInput(p + '-target', 'Target profit per sale (' + cur + ')', v.targetProfit, '0.01', 0, 'Used for reverse pricing: "what price do I need to keep this much?"') +
      numInput(p + '-adspend', 'Advertising spend per sale (' + cur + ')', v.adSpend || 0, '0.01', 0, 'Optional. What you spend on ads to get this sale (eBay Promoted Listings, Etsy Ads, Amazon PPC). Subtracted from net profit only — it is your cost, not a marketplace fee.') +
      numInput(p + '-returns', 'Returns / refunds cost per sale (' + cur + ')', v.returnsCost || 0, '0.01', 0, 'Optional. Your average cost of returns and refunds per sale. Subtracted from net profit only — it is your cost, not a marketplace fee.') +
      '</div>' + (country === 'uk' ? '<p class="hint">UK prices include 20% VAT. Fees are charged on the VAT-inclusive price, and the VAT portion is shown as information only on the result cards — it is never subtracted from your profit.</p>' : '') + '</fieldset>';
  }

  function ebaySettings(p, v, country) {
    var cats = (country === 'uk' ? DATA.ebay.uk.categories : DATA.ebay.categories).map(function (c) { return { value: c.id, label: c.name }; });
    var storeHtml = selectInput(p + '-ebay-store', 'Store', [
      { value: 'none', label: 'No store' },
      { value: 'basic', label: 'Basic store or above ($21.95+/mo)' }
    ], v.store);
    var trpHtml = checkInput(p + '-ebay-trp', 'Top Rated Plus seller', v.topRatedPlus, '10% off the percentage part of the final value fee (US only). Does not reduce the per-order fee.');
    var noteHtml;
    if (country === 'uk') {
      // Store and Top Rated Plus are US-only concepts — hidden in UK
      // mode (values preserved in the DOM for a switch back).
      storeHtml = storeHtml.replace('<div class="field">', '<div class="field" style="display:none">');
      trpHtml = trpHtml.replace('<div class="field check">', '<div class="field check" style="display:none">');
      noteHtml = '<p class="hint">UK business sellers: one final value fee table — the same with or without a Shop. Top Rated Plus discounts are US-only. UK-based private sellers pay no final value fee at all, so this calculator models UK business sellers.</p>';
    } else {
      noteHtml = '<p class="hint">Insertion fees are per listing, not per sale — they are not included. First 250 listings/month are free without a store.</p>';
    }
    return '<fieldset><legend>eBay settings</legend>' +
      selectInput(p + '-ebay-cat', 'Category', cats, v.categoryId) +
      storeHtml + trpHtml + noteHtml + '</fieldset>';
  }

  function etsySettings(p, v) {
    return '<fieldset><legend>Etsy settings</legend>' +
      selectInput(p + '-etsy-ads', 'Offsite Ads', [
        { value: 'none', label: 'Offsite Ads off' },
        { value: 'under10k', label: 'Offsite Ads on — under $10,000 in last 365 days (15%)' },
        { value: 'over10k', label: 'Offsite Ads on — $10,000+ in last 365 days (12%)' }
      ], v.offsiteAds) +
      '<p class="hint">Offsite Ads fees apply only when an Etsy ad directly leads to a sale, and are capped at $100 per order.</p></fieldset>';
  }

  function amazonSettings(p, v, country) {
    var uk = country === 'uk';
    var cur = uk ? 'GBP' : 'USD';
    var cats = (uk ? DATA.amazon.uk.referral_fee.categories : DATA.amazon.referral_fee.categories).map(function (c) { return { value: c.id, label: c.name }; });
    var nowMonth = new Date().getMonth() + 1;
    var defaultSeason = (nowMonth >= 10 || nowMonth <= 12) ? 'oct_dec' : 'jan_sep';
    var season = v.storageSeason || defaultSeason;
    // UK mode: weight and size tier are not used — the FBA fulfilment
    // fee is entered directly (Amazon's per-tier £ table is in its
    // downloadable rate card, not on a public page). Hidden, values kept.
    var tierHtml = selectInput(p + '-amz-tier', 'Package size tier', [
      { value: 'small_standard', label: 'Small standard (up to 16 oz)' },
      { value: 'large_standard', label: 'Large standard (up to 20 lb)' },
      { value: 'small_bulky', label: 'Small bulky (up to 50 lb)' },
      { value: 'large_bulky', label: 'Large bulky (up to 50 lb)' },
      { value: 'extra_large', label: 'Extra-large (over 50 lb)' }
    ], v.sizeTier);
    var weightHtml = numInput(p + '-amz-weight', 'Shipping weight (oz)', v.weightOz, '0.1', 0.1, 'Use the greater of actual weight and dimensional weight (L × W × H ÷ 139). Small standard uses actual weight only.');
    var ukfbaHtml = numInput(p + '-amz-ukfba', 'FBA fulfilment fee per unit (' + cur + ')', v.fbaFeePerUnit === undefined || v.fbaFeePerUnit === null ? '' : v.fbaFeePerUnit, '0.01', 0, 'Enter your per-unit FBA fulfilment fee from Seller Central Fee Preview — Amazon\'s per-tier £ table is in its downloadable rate card, not on a public page. Leave blank if you do not know it; totals will then exclude fulfilment.');
    if (uk) {
      tierHtml = tierHtml.replace('<div class="field">', '<div class="field" style="display:none">');
      weightHtml = weightHtml.replace('<div class="field">', '<div class="field" style="display:none">');
    } else {
      ukfbaHtml = ukfbaHtml.replace('<div class="field">', '<div class="field" style="display:none">');
    }
    var planOptions = uk
      ? [
        { value: 'professional', label: 'Professional (£25/mo excl. VAT — no per-item fee)' },
        { value: 'individual', label: 'Individual (£0.75 per item sold, excl. VAT)' }
      ]
      : [
        { value: 'professional', label: 'Professional ($39.99/mo — no per-item fee)' },
        { value: 'individual', label: 'Individual ($0.99 per item sold)' }
      ];
    var sizeOptions = [
      { value: 'standard', label: uk ? 'Standard-size (£0.76 / £1.51 per cu ft)' : 'Standard-size ($0.78 / $2.40 per cu ft)' },
      { value: 'oversize', label: uk ? 'Oversize (£0.55 / £0.87 per cu ft)' : 'Oversize ($0.56 / $1.40 per cu ft)' }
    ];
    if (uk) sizeOptions.push({ value: 'clothing', label: 'Clothing, eyewear, footwear, rucksacks & handbags (£0.62 / £0.82 per cu ft)' });
    var storageHint = uk
      ? 'Storage is billed monthly per cubic foot on your total inventory volume: £0.76/cu ft Jan–Sep, £1.51/cu ft Oct–Dec (standard-size). Enter the item\'s dimensions and the calculator works out one unit\'s share. Leave all three blank to use the per-unit allocation above instead.'
      : 'Storage is billed monthly per cubic foot on your total inventory volume: $0.78/cu ft Jan–Sep, $2.40/cu ft Oct–Dec (standard-size). Enter the item\'s dimensions and the calculator works out one unit\'s share. Leave all three blank to use the per-unit allocation above instead.';
    var seasonOptions = uk
      ? [
        { value: 'jan_sep', label: 'January – September (£0.76 standard / £0.55 oversize)' },
        { value: 'oct_dec', label: 'October – December (£1.51 standard / £0.87 oversize)' }
      ]
      : [
        { value: 'jan_sep', label: 'January – September ($0.78 standard / $0.56 oversize)' },
        { value: 'oct_dec', label: 'October – December ($2.40 standard / $1.40 oversize)' }
      ];
    return '<fieldset><legend>Amazon FBA settings</legend>' +
      selectInput(p + '-amz-cat', 'Category', cats, v.categoryId) +
      tierHtml + weightHtml + ukfbaHtml +
      selectInput(p + '-amz-plan', 'Selling plan', planOptions, v.plan) +
      numInput(p + '-amz-inbound', 'Inbound placement fee per unit (' + cur + ')', v.inboundPerUnit, '0.01', 0, uk ? 'Your entered per-unit fee — check Amazon\'s UK rate card for the per-unit range.' : '$0 for Amazon-optimized splits. $0.14–$1.90 for minimal splits.') +
      numInput(p + '-amz-storage', 'Storage cost per unit (' + cur + ')', v.storagePerUnit, '0.01', 0, uk ? 'Your per-unit storage allocation. Used only when no dimensions are entered below — otherwise storage is computed from the item\'s size.' : 'Your per-unit storage allocation. Used only when no dimensions are entered below — otherwise storage is computed from the item\'s size.') +
      '</fieldset>' +
      '<fieldset><legend>Storage — compute it from the item\'s size (optional)</legend>' +
      '<p class="hint">' + storageHint + '</p>' +
      '<div class="grid-2">' +
      numInput(p + '-slen', 'Length (inches)', v.storageLength === undefined || v.storageLength === null ? '' : v.storageLength, '0.1', 0, 'Item length in inches — used only to compute storage volume.') +
      numInput(p + '-swid', 'Width (inches)', v.storageWidth === undefined || v.storageWidth === null ? '' : v.storageWidth, '0.1', 0, 'Item width in inches — used only to compute storage volume.') +
      numInput(p + '-sht', 'Height (inches)', v.storageHeight === undefined || v.storageHeight === null ? '' : v.storageHeight, '0.1', 0, 'Item height in inches — used only to compute storage volume.') +
      selectInput(p + '-ssize', 'Size class', sizeOptions, v.storageSize || 'standard') +
      '</div>' +
      selectInput(p + '-sseas', 'Storage season', seasonOptions, season) +
      '</fieldset>';
  }

  /* ---------- Custom fee rates (Batch 5) ----------
     Optional "what if" overrides, stored in this browser only. The
     official rates always stay the default; an override is a flat
     percentage that replaces the official rate for that marketplace.
     Overridden results are labelled "Custom rates in use — not official
     rates" on every card, and one click restores the official rates.
     Overrides are never written into data/*.json or the fee tables,
     and are never encoded in shared calculation links. */
  var CUSTOM_KEY = 'feeCalc.customRates.v1';
  function loadCustomRates() {
    try {
      var raw = JSON.parse(lsGet(CUSTOM_KEY) || 'null');
      if (!raw || typeof raw !== 'object') return { ebayFvf: null, etsyTrans: null, amazonRef: null };
      function rate(v) { v = +v; return (isNaN(v) || v < 0 || v > 1) ? null : v; }
      return { ebayFvf: rate(raw.ebayFvf), etsyTrans: rate(raw.etsyTrans), amazonRef: rate(raw.amazonRef) };
    } catch (e) { return { ebayFvf: null, etsyTrans: null, amazonRef: null }; }
  }
  function storeCustomRates(cr) {
    try { lsSet(CUSTOM_KEY, JSON.stringify(cr)); } catch (e) { /* storage unavailable */ }
  }
  function customRatesActive(cr) {
    return !!(cr && (cr.ebayFvf !== null || cr.etsyTrans !== null || cr.amazonRef !== null));
  }
  function customRatesPanel(p, cr, country) {
    cr = cr || { ebayFvf: null, etsyTrans: null, amazonRef: null };
    function val(v) { return v === null || v === undefined ? '' : (v * 100).toFixed(v * 100 % 1 ? 2 : 0); }
    var ebayOfficial = country === 'uk' ? '12.9% most categories (UK business)' : '13.6% most categories, no store';
    return '<details class="custom-rates"><summary>Custom rates (optional)' + (customRatesActive(cr) ? ' — <span class="custom-active-label">custom rates in use</span>' : '') + '</summary>' +
      '<p class="hint">Test a different rate — "what if eBay charged 10%?" The official rates stay the default and are never changed. A custom rate replaces the official percentage for that marketplace only (the per-order fee, closing fees and minimums still apply). Results computed with custom rates are clearly labelled.</p>' +
      '<div class="grid-2">' +
      '<div class="field"><label for="' + p + '-cr-ebay">eBay final value fee (%)</label>' +
      '<input type="number" id="' + p + '-cr-ebay" value="' + val(cr.ebayFvf) + '" step="0.1" min="0" max="100" inputmode="decimal" placeholder="' + (country === 'uk' ? '12.9' : '13.6') + '" title="Optional override for eBay\'s final value fee, as a percentage. Leave blank to use the official rate (' + ebayOfficial + ').">' +
      '<p class="field-error" id="' + p + '-cr-ebay-err" role="alert" hidden></p>' +
      '<p class="hint">Official: ' + ebayOfficial + '.</p></div>' +
      '<div class="field"><label for="' + p + '-cr-etsy">Etsy transaction fee (%)</label>' +
      '<input type="number" id="' + p + '-cr-etsy" value="' + val(cr.etsyTrans) + '" step="0.1" min="0" max="100" inputmode="decimal" placeholder="6.5" title="Optional override for Etsy\'s transaction fee, as a percentage. Leave blank to use the official rate (6.5%).">' +
      '<p class="field-error" id="' + p + '-cr-etsy-err" role="alert" hidden></p>' +
      '<p class="hint">Official: 6.5% of price + shipping.</p></div>' +
      '<div class="field"><label for="' + p + '-cr-amazon">Amazon referral fee (%)</label>' +
      '<input type="number" id="' + p + '-cr-amazon" value="' + val(cr.amazonRef) + '" step="0.1" min="0" max="100" inputmode="decimal" placeholder="15.0" title="Optional override for Amazon\'s referral fee, as a percentage. Leave blank to use the official rate (15% most categories).">' +
      '<p class="field-error" id="' + p + '-cr-amazon-err" role="alert" hidden></p>' +
      '<p class="hint">Official: 15% most categories.</p></div>' +
      '</div>' +
      '<div class="actions"><button type="button" class="btn" data-act="apply-custom">Apply custom rates</button> ' +
      '<button type="button" class="btn secondary" data-act="reset-custom">Reset to official rates</button></div>' +
      '</details>';
  }
  function readCustomRatesFromPanel(root, p) {
    function one(id) {
      var el = root.querySelector('#' + p + '-' + id);
      var err = root.querySelector('#' + p + '-' + id + '-err');
      if (!el) return { value: null, ok: true };
      var raw = (el.value || '').trim();
      if (raw === '') { if (err) { err.textContent = ''; err.hidden = true; } return { value: null, ok: true }; }
      var v = parseFloat(raw);
      if (isNaN(v) || v < 0 || v > 100) {
        if (err) { err.textContent = 'Enter a percentage from 0 to 100, or leave it blank for the official rate.'; err.hidden = false; }
        return { value: null, ok: false };
      }
      if (err) { err.textContent = ''; err.hidden = true; }
      return { value: v / 100, ok: true };
    }
    var e = one('cr-ebay'), t = one('cr-etsy'), a = one('cr-amazon');
    if (!e.ok || !t.ok || !a.ok) return null;
    return { ebayFvf: e.value, etsyTrans: t.value, amazonRef: a.value };
  }

  /* ---------- Fee-split chart (Batch 5) ----------
     "Where your money goes" — a dependency-free stacked bar on every
     result card: fees vs shipping cost vs item cost vs net profit,
     all as shares of the revenue (price + shipping charged). The bars
     come from the already-computed numbers; nothing is invented. When
     net profit is negative the bar is omitted and the card says so. */
  function feeChartHtml(result, key) {
    var rev = result.revenue || 0;
    if (!(rev > 0)) return '';
    var parts = [
      { key: 'fees', label: 'Fees', amount: result.totalFees, cls: 'seg-fees' },
      { key: 'shipcost', label: 'Shipping cost', amount: result.shippingCost || 0, cls: 'seg-ship' },
      { key: 'cost', label: 'Item cost', amount: result.itemCost || 0, cls: 'seg-cost' },
      { key: 'ad', label: 'Advertising spend', amount: result.adSpend || 0, cls: 'seg-ad' },
      { key: 'ret', label: 'Returns / refunds', amount: result.returnsCost || 0, cls: 'seg-ret' },
      { key: 'net', label: 'Net profit', amount: result.netProfit, cls: 'seg-net' }
    ];
    // Net profit is shown only when positive; a negative net means the
    // costs already exceed the revenue, so the bar cannot sum to 100%.
    var segs = [];
    var used = 0;
    parts.forEach(function (part) {
      if (part.key === 'net' && part.amount <= 0) return;
      var pct = part.amount / rev * 100;
      if (pct <= 0) return;
      used += pct;
      segs.push({ label: part.label, amount: part.amount, pct: pct, cls: part.cls });
    });
    if (!segs.length) return '';
    // Segments are buttons (Batch 7): hover/focus shows the segment in
    // the readout line, click isolates it, second click restores. The
    // numbers are identical to the legend — this only adds behaviour.
    var bar = segs.map(function (s) {
      return '<button type="button" class="fee-seg ' + s.cls + '" style="width:' + s.pct.toFixed(1) + '%" data-seg="' + esc(s.label) + '" data-amount="' + esc(FC.money(s.amount)) + '" data-pct="' + s.pct.toFixed(1) + '" aria-label="' + esc(s.label) + ': ' + esc(FC.money(s.amount)) + ' (' + s.pct.toFixed(1) + '% of revenue) — activate to highlight this segment" aria-pressed="false" title="' + esc(s.label) + ' ' + esc(FC.money(s.amount)) + ' (' + s.pct.toFixed(1) + '%)"></button>';
    }).join('');
    var legend = segs.map(function (s) {
      return '<li><span class="swatch ' + s.cls + '"></span>' + esc(s.label) + ' ' + FC.money(s.amount) + ' (' + s.pct.toFixed(1) + '%)</li>';
    }).join('');
    var note = result.netProfit < 0
      ? '<p class="hint">Net profit is negative — fees and costs exceed the revenue, so there is no profit slice to show.</p>'
      : '';
    return '<div class="fee-chart" data-mp="' + esc(key || '') + '"><p class="fee-chart-title">' + icon('chart') + ' Where your ' + FC.money(rev) + ' goes</p>' +
      '<div class="fee-chart-bar" role="group" aria-label="Fee split chart: ' + esc(segs.map(function (s) { return s.label + ' ' + s.pct.toFixed(1) + '%'; }).join(', ')) + '. Activate a segment to highlight it.">' + bar + '</div>' +
      '<p class="fee-chart-readout" aria-live="polite">Hover or tap a segment to see its amount.</p>' +
      '<ul class="fee-chart-legend">' + legend + '</ul>' + note + '</div>';
  }

  /* ---------- Interactive fee charts (Batch 7, #28) ----------
     Hovering/focusing a segment highlights it and shows its label +
     amount in the readout line under the bar; clicking toggles an
     isolated view (that segment full-strength, the rest dimmed) and a
     second click restores the full bar. The isolated choice survives
     re-renders (kept on the root as _chartIso), because result cards
     re-render on every keystroke. Numbers are unchanged — this only
     restyles and re-labels. */
  var CHART_READOUT_DEFAULT = 'Hover or tap a segment to see its amount.';
  function chartSegText(btn) {
    return btn.getAttribute('data-seg') + ': ' + btn.getAttribute('data-amount') + ' (' + btn.getAttribute('data-pct') + '% of revenue)';
  }
  function chartShowSeg(chart, btn) {
    if (!chart) return;
    var ro = chart.querySelector('.fee-chart-readout');
    if (ro) ro.textContent = btn ? chartSegText(btn) : CHART_READOUT_DEFAULT;
    chart.querySelectorAll('.fee-seg').forEach(function (s) { s.classList.toggle('active', s === btn); });
  }
  function chartApplyIsolation(root) {
    var iso = root._chartIso || {};
    root.querySelectorAll('.fee-chart[data-mp]').forEach(function (chart) {
      var label = iso[chart.getAttribute('data-mp')];
      if (!label) return;
      var btn = chart.querySelector('.fee-seg[data-seg="' + label + '"]');
      if (!btn) return;
      chart.classList.add('isolated');
      btn.classList.add('active');
      btn.setAttribute('aria-pressed', 'true');
      var ro = chart.querySelector('.fee-chart-readout');
      if (ro) ro.textContent = chartSegText(btn);
    });
  }
  function chartToggleIsolate(root, btn) {
    var chart = btn.closest('.fee-chart');
    if (!chart) return;
    var mp = chart.getAttribute('data-mp') || '';
    var label = btn.getAttribute('data-seg');
    root._chartIso = root._chartIso || {};
    var isOn = root._chartIso[mp] === label;
    chart.querySelectorAll('.fee-seg').forEach(function (s) { s.classList.remove('active'); s.setAttribute('aria-pressed', 'false'); });
    if (isOn) {
      delete root._chartIso[mp];
      chart.classList.remove('isolated');
      chartShowSeg(chart, null);
    } else {
      root._chartIso[mp] = label;
      chart.classList.add('isolated');
      btn.classList.add('active');
      btn.setAttribute('aria-pressed', 'true');
      chartShowSeg(chart, btn);
    }
  }
  function attachChartHandlers(root) {
    root.addEventListener('mouseover', function (e) {
      var btn = e.target && e.target.closest ? e.target.closest('.fee-seg') : null;
      if (!btn || !root.contains(btn)) return;
      chartShowSeg(btn.closest('.fee-chart'), btn);
    });
    root.addEventListener('mouseout', function (e) {
      var btn = e.target && e.target.closest ? e.target.closest('.fee-seg') : null;
      if (!btn) return;
      var chart = btn.closest('.fee-chart');
      if (!chart) return;
      var to = e.relatedTarget && e.relatedTarget.closest ? e.relatedTarget.closest('.fee-seg') : null;
      if (to && chart.contains(to)) return; // moving to another segment: its mouseover takes over
      var iso = (root._chartIso || {})[chart.getAttribute('data-mp') || ''];
      var isoBtn = iso ? chart.querySelector('.fee-seg[data-seg="' + iso + '"]') : null;
      chartShowSeg(chart, isoBtn);
    });
    root.addEventListener('focusin', function (e) {
      var btn = e.target && e.target.closest ? e.target.closest('.fee-seg') : null;
      if (!btn || !root.contains(btn)) return;
      chartShowSeg(btn.closest('.fee-chart'), btn);
    });
    root.addEventListener('focusout', function (e) {
      var btn = e.target && e.target.closest ? e.target.closest('.fee-seg') : null;
      if (!btn) return;
      var chart = btn.closest('.fee-chart');
      if (!chart) return;
      var iso = (root._chartIso || {})[chart.getAttribute('data-mp') || ''];
      var isoBtn = iso ? chart.querySelector('.fee-seg[data-seg="' + iso + '"]') : null;
      chartShowSeg(chart, isoBtn);
    });
    root.addEventListener('click', function (e) {
      var btn = e.target && e.target.closest ? e.target.closest('.fee-seg') : null;
      if (!btn || !root.contains(btn)) return;
      chartToggleIsolate(root, btn);
    });
  }

  /* ---------- Result value flash (Batch 7, #29) ----------
     When the computed totals change, the cards get a brief soft
     highlight so an update is visible, without any layout shift
     (box-shadow only). The first render never flashes. Disabled
     under prefers-reduced-motion by the CSS. */
  function flashUpdatedCards(root, grid, sig) {
    if (root._lastTotalsSig === undefined) { root._lastTotalsSig = sig; return; }
    if (root._lastTotalsSig === sig) return;
    root._lastTotalsSig = sig;
    grid.querySelectorAll('.result-card').forEach(function (c) { c.classList.add('value-flash'); });
    setTimeout(function () { grid.querySelectorAll('.result-card').forEach(function (c) { c.classList.remove('value-flash'); }); }, 500);
  }

  function resultCard(result, isBest, key) {
    var rows = result.lines.map(function (l) {
      var cls = l.amount < 0 ? ' class="neg"' : '';
      return '<tr' + cls + '><td>' + esc(l.label) + '<span class="detail">' + esc(l.detail) + '</span></td><td class="amt">' +
        (l.amount < 0 ? '−' : '') + FC.money(Math.abs(l.amount)) + '</td></tr>';
    }).join('');
    // Seller-entered costs (Batch 5): shown as their own rows, clearly
    // marked as your costs — they are NOT marketplace fees and are not
    // included in "Total fees" above.
    var otherRows = '';
    if (result.adSpend > 0) otherRows += '<tr><td>Advertising spend (your cost)<span class="detail">What you spend on ads per sale — subtracted from net profit, not a marketplace fee</span></td><td class="amt neg">−' + FC.money(result.adSpend) + '</td></tr>';
    if (result.returnsCost > 0) otherRows += '<tr><td>Returns / refunds (your cost)<span class="detail">Your average returns and refunds cost per sale — subtracted from net profit, not a marketplace fee</span></td><td class="amt neg">−' + FC.money(result.returnsCost) + '</td></tr>';
    // UK VAT (Batch 8): informational only — the VAT included in the
    // price, shown for awareness. It is NOT a fee and is NOT subtracted
    // from profit; it is owed to HMRC only if you are VAT-registered.
    var vatRow = '';
    if (result.vatAmount != null) vatRow = '<tr class="vat-info"><td>Of which VAT (20%) included in the price<span class="detail">VAT you may owe HMRC if you\'re VAT-registered — information only, not a fee, and not subtracted from your profit</span></td><td class="amt">' + FC.money(result.vatAmount) + '</td></tr>';
    var fulfilWarn = result.fulfilmentMissing
      ? '<p class="warning"><strong>No FBA fulfilment fee entered.</strong> These totals exclude fulfilment — enter your per-unit FBA fee from Seller Central Fee Preview in the Amazon settings above.</p>'
      : '';
    var profitCls = result.netProfit >= 0 ? 'pos' : 'neg';
    return '<div class="result-card' + (isBest ? ' best' : '') + '">' +
      (isBest ? '<p class="best-badge">Best net profit</p>' : '') +
      (result.customRatesActive ? '<p class="custom-rates-warning" role="alert">Custom rates in use — not official rates</p>' : '') +
      '<h3>' + esc(result.marketplace) + '</h3>' +
      '<table class="breakdown"><tbody>' + rows + otherRows + vatRow + '</tbody><tfoot>' +
      '<tr><td>Total fees</td><td class="amt">' + FC.money(result.totalFees) + '</td></tr>' +
      '<tr><td>You keep (revenue − fees)</td><td class="amt">' + FC.money(result.revenue - result.totalFees) + '</td></tr>' +
      '<tr><td>Gross profit (revenue − item cost − shipping cost)</td><td class="amt">' + FC.money(result.grossProfit) + '</td></tr>' +
      '<tr><td>Net profit (after shipping + item cost)</td><td class="amt ' + profitCls + '">' + FC.money(result.netProfit) + '</td></tr>' +
      '<tr><td>Profit margin</td><td class="amt ' + profitCls + '">' + result.marginPct.toFixed(1) + '%</td></tr>' +
      '<tr><td>Return on investment (ROI)</td><td class="amt ' + profitCls + '">' + (result.roiPct === null ? '—' : result.roiPct.toFixed(1) + '%') + '</td></tr>' +
      '</tfoot></table>' +
      fulfilWarn +
      feeChartHtml(result, key) +
      '<div class="card-actions"><button type="button" class="btn small secondary" data-act="copy" data-mp="' + esc(key || '') + '">' + icon('copy') + ' Copy results</button> ' +
      '<button type="button" class="btn small secondary" data-act="csv" data-mp="' + esc(key || '') + '">' + icon('download') + ' Export CSV</button> ' +
      '<button type="button" class="btn small secondary" data-act="pdf" data-mp="' + esc(key || '') + '" title="Download PDF — saves these results as a PDF using your browser’s print dialog (choose “Save as PDF”)">' + icon('download') + ' Download PDF</button></div></div>';
  }

  function solverLines(marketplace, inp) {
    var be = FC.breakEven(marketplace, inp, DATA);
    var rp = FC.reversePrice(marketplace, inp, DATA, +inp.targetProfit || 0);
    var target = +inp.targetProfit || 0;
    var html = '<div class="solver">';
    html += be === null
      ? '<p>Break-even price: <strong>never</strong> — fees and costs exceed the price at any price up to ' + FC.getCurrency() + '100,000.</p>'
      : be <= 0.01
      ? '<p>Break-even price: <strong>none</strong> — the shipping charged already covers your costs, so you profit at any list price.</p>'
      : '<p>Break-even price: <strong>' + FC.money(be) + '</strong> — at this list price you make exactly ' + FC.money(0) + '.</p>';
    html += rp === null
      ? '<p>Price for ' + FC.money(target) + ' profit: <strong>not reachable</strong> up to ' + FC.getCurrency() + '100,000.</p>'
      : rp <= 0.01
      ? '<p>Price to keep ' + FC.money(target) + ' profit: <strong>none</strong> — the shipping charged already covers it, so you keep ' + FC.money(target) + ' or more at any list price.</p>'
      : '<p>Price to keep ' + FC.money(target) + ' profit: <strong>' + FC.money(rp) + '</strong>.</p>';
    return html + '</div>';
  }

  /* ---------- Shipping cost helper (Batch 3) ----------
     No live carrier lookup exists (carrier rate APIs are paid), and no
     carrier rate is ever invented. The helper does two honest things:
     (a) looks up the Amazon FBA fulfilment fee for a package from the
     already-verified fulfilment table (a marketplace fee, NOT a postage
     quote — it is already included in the Amazon card), and
     (b) lets the seller type their actual shipping cost and apply it to
     the calculator's shipping-cost field. */
  var SHIP_TIERS = [
    { value: 'small_standard', label: 'Small standard (up to 16 oz)', maxOz: 16, limitLabel: '16 oz' },
    { value: 'large_standard', label: 'Large standard (up to 20 lb)', maxOz: 320, limitLabel: '20 lb' },
    { value: 'small_bulky', label: 'Small bulky (up to 50 lb)', maxOz: 800, limitLabel: '50 lb' },
    { value: 'large_bulky', label: 'Large bulky (up to 50 lb)', maxOz: 800, limitLabel: '50 lb' },
    { value: 'extra_large', label: 'Extra-large (over 50 lb)', maxOz: Infinity, limitLabel: 'no limit' }
  ];
  function shipHelperHtml(p, initWeight, initTier, country) {
    var uk = country === 'uk';
    var opts = SHIP_TIERS.map(function (t) {
      return '<option value="' + t.value + '"' + (t.value === initTier ? ' selected' : '') + '>' + esc(t.label) + '</option>';
    }).join('');
    // UK mode: the FBA fulfilment lookup is US-only — Amazon's per-tier
    // £ table is in its downloadable rate card, not on a public page.
    // The lookup block is hidden and replaced by a note; the shipping
    // cost part still works in both countries.
    return '<section class="ship-helper" aria-label="Shipping cost helper">' +
      '<h3>Shipping cost helper</h3>' +
      '<p>Two things, no guesswork. First, look up the <strong>Amazon FBA fulfilment fee</strong> for a package — that is a marketplace fee from the verified FBA table, already included in the Amazon card, <strong>not</strong> a postage quote. Second, enter <strong>your actual shipping cost</strong> and apply it to the calculator.</p>' +
      '<div class="shiphelp-lookup"' + (uk ? ' style="display:none"' : '') + '>' +
      '<div class="grid-2">' +
      '<div class="field"><label for="' + p + '-shiphelp-weight">Package shipping weight (oz)</label>' +
      '<input type="number" id="' + p + '-shiphelp-weight" value="' + (initWeight || 8) + '" step="0.1" min="0.1" inputmode="decimal" placeholder="8.0" title="Package shipping weight in ounces — greater of actual weight and dimensional weight.">' +
      '<p class="hint">Greater of actual weight and dimensional weight (L × W × H ÷ 139). Small standard uses actual weight only.</p></div>' +
      '<div class="field"><label for="' + p + '-shiphelp-tier">Package size tier</label><select id="' + p + '-shiphelp-tier">' + opts + '</select></div>' +
      '</div>' +
      '<p class="shiphelp-result" aria-live="polite"></p>' +
      '</div>' +
      '<p class="shiphelp-uk-note hint"' + (uk ? '' : ' style="display:none"') + '>UK mode: FBA fulfilment fees are charged in pounds by size tier and weight, and Amazon publishes them in its downloadable rate card — not on a public page. This helper cannot look up UK fees. Enter your per-unit FBA fee in the Amazon settings above.</p>' +
      '<div class="field"><label for="' + p + '-shiphelp-cost">Your actual shipping cost (' + (uk ? 'GBP' : 'USD') + ')</label>' +
      '<input type="number" id="' + p + '-shiphelp-cost" value="" step="0.01" min="0" inputmode="decimal" placeholder="e.g. 4.75" title="What it costs you to ship the item — label, packaging and postage.">' +
      '<p class="field-error" id="' + p + '-shiphelp-cost-err" role="alert" hidden></p>' +
      '<p class="hint">What it costs YOU to ship the item (label, packaging, postage).</p></div>' +
      '<div class="actions"><button type="button" class="btn secondary" data-act="apply-shipcost">Use this shipping cost in the calculator</button></div>' +
      '<p class="shiphelp-applied hint" aria-live="polite"></p>' +
      '<p class="hint">Carrier rates vary — confirm the exact postage on the carrier\'s site before you list. FeeCalc has no live carrier lookup (carrier rate APIs are paid services), so it never quotes postage.</p>' +
      '</section>';
  }
  function initShipHelper(root, p, getPrice, country) {
    var weightEl = root.querySelector('#' + p + '-shiphelp-weight');
    var tierEl = root.querySelector('#' + p + '-shiphelp-tier');
    var out = root.querySelector('.shiphelp-result');
    if (!weightEl || !tierEl || !out) return { render: function () {} };
    function render() {
      // UK mode: no US lookup — the note above explains why.
      if (country === 'uk') { out.textContent = ''; return; }
      var w = parseFloat(weightEl.value);
      var tier = tierEl.value;
      var tierDef = null;
      SHIP_TIERS.forEach(function (t) { if (t.value === tier) tierDef = t; });
      if (!tierDef) tierDef = SHIP_TIERS[0];
      if (!(w > 0)) { out.textContent = 'Enter a package weight above 0 oz to look up the FBA fulfilment fee.'; return; }
      if (w > tierDef.maxOz) {
        out.textContent = 'This package does not fit the ' + tierDef.label.split(' (')[0] + ' tier (limit ' + tierDef.limitLabel + ') — pick a larger tier for a real fee.';
        return;
      }
      var price = getPrice() || 0;
      var band = FC.priceBand(price);
      var bandLabel = band === 'under_10' ? 'under $10' : band === '10_to_50' ? '$10–$50' : 'over $50';
      var ff = FC.round2(FC.fulfilmentFee(tier, w, band, DATA.amazon.fulfilment_fees.tiers));
      var fuel = FC.round2(DATA.amazon.fulfilment_fees.fuel_surcharge.rate * ff);
      var total = FC.round2(ff + fuel);
      out.textContent = 'FBA fulfilment fee: ' + FC.money(ff) + ' (' + tierDef.label + ', ' + w + ' oz, ' + bandLabel + ' price band, non-peak rate) + fuel & logistics surcharge 3.5% ' + FC.money(fuel) + ' = ' + FC.money(total) + ' total. Planning estimate — verify your exact fee in Seller Central Fee Preview.';
    }
    weightEl.addEventListener('input', render);
    tierEl.addEventListener('change', render);
    var applyBtn = root.querySelector('[data-act="apply-shipcost"]');
    var costEl = root.querySelector('#' + p + '-shiphelp-cost');
    var costErr = root.querySelector('#' + p + '-shiphelp-cost-err');
    var appliedEl = root.querySelector('.shiphelp-applied');
    if (applyBtn && costEl) applyBtn.addEventListener('click', function () {
      var raw = costEl.value;
      var v = parseFloat(raw);
      if (raw === '' || raw === null || isNaN(v) || v < 0) {
        if (costErr) { costErr.textContent = 'Enter a shipping cost of ' + FC.getCurrency() + '0 or more.'; costErr.hidden = false; }
        if (appliedEl) appliedEl.textContent = '';
        return;
      }
      if (costErr) { costErr.textContent = ''; costErr.hidden = true; }
      var main = root.querySelector('#' + p + '-shipcost');
      if (main) {
        main.value = v.toFixed(2);
        main.dispatchEvent(new window.Event('input', { bubbles: true }));
      }
      if (appliedEl) appliedEl.textContent = 'Applied ' + FC.money(v) + ' as your shipping cost — see the updated results above.';
    });
    render();
    return { render: render };
  }

  function trustBar(marketplace, country) {
    var uk = country === 'uk';
    // Batch 13 fix: the verification-record link is depth-sensitive —
    // the homepage sits at the site root (data/...) while the single
    // pages live one folder down (../data/...). The old hardcoded
    // ../data/... was a 404 on the live homepage; the static HTML
    // made the raw-file link check see it for the first time.
    var rootPrefix = marketplace ? '../' : '';
    var links = {
      ebay: '<a href="https://www.ebay.com/help/selling/selling-fees/selling-fees?id=4822" target="_blank" rel="noopener">eBay Selling fees</a> · <a href="https://www.ebay.com/help/selling/selling-fees/store-fees?id=4809" target="_blank" rel="noopener">eBay Store fees</a>',
      etsy: '<a href="https://www.etsy.com/legal/fees/" target="_blank" rel="noopener">Etsy Fees &amp; Payments Policy</a> · <a href="https://www.etsy.com/legal/etsy-payments/" target="_blank" rel="noopener">Etsy Payments Policy</a>',
      amazon: '<a href="https://sell.amazon.com/pricing" target="_blank" rel="noopener">Amazon Selling on Amazon pricing</a> · <a href="https://fbabase.com/amazon-fba-fees/" target="_blank" rel="noopener">FBA fee table (rates as of 8 Aug 2026)</a>'
    };
    var ukLinks = {
      ebay: '<a href="https://www.ebay.co.uk/help/selling/fees-credits-invoices/fees-for-business-sellers?id=4822" target="_blank" rel="noopener">eBay UK selling fees</a>',
      etsy: '<a href="https://www.etsy.com/uk/legal/fees/" target="_blank" rel="noopener">Etsy UK Fees &amp; Payments Policy</a> · <a href="https://www.etsy.com/legal/etsy-payments/" target="_blank" rel="noopener">Etsy Payments Policy</a>',
      amazon: '<a href="https://sell.amazon.co.uk/pricing" target="_blank" rel="noopener">Amazon UK pricing</a>'
    };
    var all = uk ? (ukLinks.ebay + ' · ' + ukLinks.etsy + ' · ' + ukLinks.amazon) : (links.ebay + ' · ' + links.etsy + ' · ' + links.amazon);
    return '<p class="trust">Fees last checked: <strong>' + (uk ? '11 December 2026 (UK rates)' : '10 December 2026') + '</strong>. Sources: ' + ((uk ? ukLinks : links)[marketplace] || all) + '. ' +
      (uk ? 'UK FBA fulfilment fees are entered by you from Seller Central — Amazon\'s per-tier £ table is not on a public page. UK marketplace fees are quoted excluding VAT: if you have no VAT ID on file, the marketplace adds 20% VAT to the fees themselves, and that extra VAT is not included in the figures above. ' : 'FBA fulfilment fees are a planning estimate — verify your exact fee in Seller Central Fee Preview. ') +
      'Full verification record: <a href="' + rootPrefix + 'data/fee-verification.md">fee-verification.md</a>.</p>';
  }

  function peakWarning(country) {
    var now = new Date();
    var m = now.getMonth() + 1, d = now.getDate();
    var inPeak = (m === 10 && d >= 15) || m === 11 || m === 12 || (m === 1 && d <= 14);
    if (!inPeak) return '';
    if (country === 'uk') return '<p class="warning"><strong>Holiday peak season (Oct 15 – Jan 14):</strong> Amazon charges higher peak fulfilment fees right now. In UK mode, enter the peak rate from Seller Central Fee Preview — peak rates are not added automatically.</p>';
    return '<p class="warning"><strong>Holiday peak season (Oct 15 – Jan 14):</strong> Amazon charges higher peak fulfilment fees right now — roughly $0.20–$3 more per unit depending on size. ' +
      'We could not verify the exact per-tier peak table from a public source, so peak rates are NOT included in the numbers below. Expect your real FBA fee to be a little higher.</p>';
  }

  /* ---------- Storage: localStorage, with an in-memory fallback ----------
     On file:// pages the origin is opaque and localStorage throws, so
     saved products and history would silently do nothing. Probe once:
     if localStorage is unusable, keep the same data in memory for the
     session instead. Real browsers (http/https) always use localStorage. */
  var memStore = {};
  var lsOK = false;
  try { localStorage.setItem('__feeCalc_probe__', '1'); localStorage.removeItem('__feeCalc_probe__'); lsOK = true; } catch (e) { lsOK = false; }
  function lsGet(k) {
    if (lsOK) { try { return localStorage.getItem(k); } catch (e) { return null; } }
    return (k in memStore) ? memStore[k] : null;
  }
  function lsSet(k, v) {
    if (lsOK) { try { localStorage.setItem(k, v); return; } catch (e) { /* fall through to memory */ } }
    memStore[k] = v;
  }

  /* ---------- Saved products (localStorage, max 20, no account) ---------- */
  var SAVE_KEY = 'feeCalc.savedProducts.v1';
  function loadSaved() {
    try { return JSON.parse(lsGet(SAVE_KEY) || '[]'); } catch (e) { return []; }
  }
  function storeSaved(list) {
    try { lsSet(SAVE_KEY, JSON.stringify(list.slice(0, 20))); } catch (e) { /* storage unavailable */ }
  }

  function savedSection(p, getState) {
    var list = loadSaved();
    var html = '<details class="saved"><summary>Saved products (' + list.length + ' / 20)</summary>' +
      '<div class="save-row"><input type="text" id="' + p + '-save-name" placeholder="Name this product (e.g. Vintage mug)" maxlength="80">' +
      '<button type="button" class="btn" data-act="save">' + icon('check') + ' Save this calculation</button></div>' +
      '<ul class="saved-list">' + (list.length ? '' : '<li class="hint">Nothing saved yet. Saved products stay in this browser only — no account, nothing leaves your device.</li>') + '</ul>' +
      '<div class="compare-row"><button type="button" class="btn secondary" data-act="compare-selected">Compare selected</button> ' +
      '<span class="hint">Tick up to 3 saved products to compare them side by side.</span></div>' +
      '<div class="compare-wrap"></div>' +
      '<p class="hint">Your marketplace settings (store tier, Offsite Ads, size tier, plan) are remembered in this browser for next time. <button type="button" class="linklike" data-act="reset-settings">Reset saved settings</button></p>' +
      '</details>';
    return html;
  }

  /* ---------- Multi-product comparison (Batch 5) ----------
     Compare up to 3 saved products side by side. Each saved product is
     recomputed from its stored inputs with the official rates, so the
     figures always match what the calculator would show for it. A
     product saved from the compare page is shown at its best-net
     marketplace. */
  function computeSavedResult(s) {
    if (!s || !s.state) return null;
    var st = s.state;
    var shared = { price: st.price, shippingCharged: st.shippingCharged, tax: st.tax, shippingCost: st.shippingCost, itemCost: st.itemCost, targetProfit: st.targetProfit, adSpend: st.adSpend, returnsCost: st.returnsCost, country: st.country || 'us' };
    function one(mp, res) {
      return { marketplace: mpName(mp), price: st.price, ship: st.shippingCharged, fees: res.totalFees, keep: res.revenue - res.totalFees, gross: res.grossProfit, net: res.netProfit, margin: res.marginPct, roi: res.roiPct, currency: res.currency || (st.country === 'uk' ? '£' : '$') };
    }
    if (s.marketplace === 'ebay') return one('ebay', FC.ebayCalc(st, DATA));
    if (s.marketplace === 'etsy') return one('etsy', FC.etsyCalc(st, DATA));
    if (s.marketplace === 'amazon') return one('amazon', FC.amazonCalc(st, DATA));
    // Saved from the compare page: compute all three, show the best.
    var cmp = FC.compareAll({
      ebay: Object.assign({}, shared, st.ebay),
      etsy: Object.assign({}, shared, st.etsy),
      amazon: Object.assign({}, shared, st.amazon)
    }, DATA);
    var best = one(cmp.best, cmp[cmp.best]);
    best.marketplace = 'All three — best: ' + best.marketplace;
    return best;
  }
  function compareTableHtml(selected) {
    var rows = selected.map(computeSavedResult).filter(Boolean);
    if (rows.length < 2) return '';
    var bestNet = Math.max.apply(null, rows.map(function (r) { return r.net; }));
    function row(label, fmt) {
      return '<tr><th scope="row">' + label + '</th>' + rows.map(function (r) {
        return '<td class="' + (fmt === 'net' && r.net === bestNet ? 'best-cell' : '') + '">' + fmtCell(r, fmt) + '</td>';
      }).join('') + '</tr>';
    }
    function fmtCell(r, fmt) {
      if (fmt === 'marketplace') return esc(r.marketplace);
      if (fmt === 'price') return FC.money(r.price, r.currency);
      if (fmt === 'ship') return FC.money(r.ship, r.currency);
      if (fmt === 'fees') return FC.money(r.fees, r.currency);
      if (fmt === 'keep') return FC.money(r.keep, r.currency);
      if (fmt === 'gross') return FC.money(r.gross, r.currency);
      if (fmt === 'net') return FC.money(r.net, r.currency);
      if (fmt === 'margin') return r.margin.toFixed(1) + '%';
      if (fmt === 'roi') return r.roi === null ? '—' : r.roi.toFixed(1) + '%';
      return '';
    }
    return '<div class="table-scroll"><table class="compare-table"><caption>Comparing ' + rows.length + ' saved products — best net profit is highlighted.</caption>' +
      '<thead><tr><th scope="col"></th>' + selected.map(function (s) { return '<th scope="col">' + esc(s.name) + '</th>'; }).join('') + '</tr></thead><tbody>' +
      row('Marketplace', 'marketplace') + row('Selling price', 'price') + row('Shipping charged', 'ship') +
      row('Total fees', 'fees') + row('You keep', 'keep') + row('Gross profit', 'gross') +
      row('Net profit', 'net') + row('Margin', 'margin') + row('ROI', 'roi') +
      '</tbody></table></div>';
  }
  function renderSavedList(root, p, applyState) {
    var list = loadSaved();
    var ul = root.querySelector('.saved-list');
    if (!ul) return;
    // Favorites first (stable order otherwise). All data attributes
    // keep the ORIGINAL index so load/delete/favorite still work.
    var order = list.map(function (s, i) { return i; }).sort(function (a, b) {
      return ((list[b].favorite ? 1 : 0) - (list[a].favorite ? 1 : 0)) || (a - b);
    });
    ul.innerHTML = list.length ? order.map(function (i) {
      var s = list[i];
      return '<li><input type="checkbox" data-cmp="' + i + '" aria-label="Compare ' + esc(s.name) + '"> ' +
        '<button type="button" class="star-btn' + (s.favorite ? ' fav' : '') + '" data-fav="' + i + '" aria-label="' + (s.favorite ? 'Remove from favorites: ' : 'Mark as favorite: ') + esc(s.name) + '" title="' + (s.favorite ? 'Favorite — click to remove' : 'Click to mark as favorite') + '">' + icon('star') + '</button> ' +
        '<button type="button" class="linklike" data-load="' + i + '">' + esc(s.name) + '</button> ' +
        '<span class="hint">' + FC.money(s.state.price, s.state.country === 'uk' ? '£' : '$') + ' · ' + esc(s.marketplace) + ' · saved ' + esc(s.savedOn) + '</span> ' +
        '<button type="button" class="linklike danger" data-del="' + i + '">Delete</button></li>';
    }).join('') : '<li class="hint">Nothing saved yet. Saved products stay in this browser only — no account, nothing leaves your device.</li>';
    var summary = root.querySelector('.saved summary');
    if (summary) summary.textContent = 'Saved products (' + list.length + ' / 20)';
    ul.querySelectorAll('[data-load]').forEach(function (b) {
      b.addEventListener('click', function () { applyState(loadSaved()[+b.getAttribute('data-load')].state); });
    });
    ul.querySelectorAll('[data-del]').forEach(function (b) {
      b.addEventListener('click', function () {
        var l = loadSaved(); l.splice(+b.getAttribute('data-del'), 1); storeSaved(l); renderSavedList(root, p, applyState);
      });
    });
  }

  /* ---------- Calculation templates (Batch 5) ----------
     Named input presets ("$30 Etsy order") saved from the current
     inputs and re-applied in one click. Separate store from saved
     products (feeCalc.templates.v1, max 10) — a template is a starting
     point, not a product. Templates remember which calculator they
     were saved on; applying one on a different calculator shows a
     message instead of loading the wrong inputs. */
  var TPL_KEY = 'feeCalc.templates.v1';
  var TPL_MAX = 10;
  function loadTemplates() {
    try { return JSON.parse(lsGet(TPL_KEY) || '[]'); } catch (e) { return []; }
  }
  function storeTemplates(list) {
    try { lsSet(TPL_KEY, JSON.stringify(list.slice(0, TPL_MAX))); } catch (e) { /* storage unavailable */ }
  }
  function modeLabel(mode) {
    return { compare: 'Compare all three', ebay: 'eBay', etsy: 'Etsy', amazon: 'Amazon FBA' }[mode] || mode;
  }
  function templatesSection(p) {
    var list = loadTemplates();
    return '<details class="templates" id="saved-templates"><summary>Calculation templates (' + list.length + ' / ' + TPL_MAX + ')</summary>' +
      '<p class="hint">Save the current inputs as a named preset and re-apply them in one click — for example "$30 Etsy order". Templates stay in this browser only, like saved products.</p>' +
      '<div class="save-row"><input type="text" id="' + p + '-tpl-name" placeholder="Template name (e.g. $30 Etsy order)" maxlength="80">' +
      '<button type="button" class="btn" data-act="save-template">Save current inputs as template</button></div>' +
      '<ul class="templates-list">' + (list.length ? '' : '<li class="hint">No templates yet.</li>') + '</ul></details>';
  }
  function renderTemplatesList(root, p, applyState, mode) {
    var list = loadTemplates();
    var ul = root.querySelector('.templates-list');
    if (!ul) return;
    ul.innerHTML = list.length ? list.map(function (t, i) {
      return '<li><button type="button" class="linklike" data-tpl-apply="' + i + '">' + esc(t.name) + '</button> ' +
        '<span class="hint">' + esc(modeLabel(t.mode)) + ' · saved ' + esc(t.savedOn) + '</span> ' +
        '<button type="button" class="linklike danger" data-tpl-del="' + i + '">Delete</button></li>';
    }).join('') : '<li class="hint">No templates yet.</li>';
    var summary = root.querySelector('.templates summary');
    if (summary) summary.textContent = 'Calculation templates (' + list.length + ' / ' + TPL_MAX + ')';
    ul.querySelectorAll('[data-tpl-apply]').forEach(function (b) {
      b.addEventListener('click', function () {
        var t = loadTemplates()[+b.getAttribute('data-tpl-apply')];
        if (!t) return;
        if (t.mode !== mode) {
          showToast('This template was saved on the ' + modeLabel(t.mode) + ' calculator — open that page to use it.');
          return;
        }
        applyState(t.state);
        showToast('Template applied: ' + t.name);
      });
    });
    ul.querySelectorAll('[data-tpl-del]').forEach(function (b) {
      b.addEventListener('click', function () {
        var l = loadTemplates(); l.splice(+b.getAttribute('data-tpl-del'), 1); storeTemplates(l); renderTemplatesList(root, p, applyState, mode);
      });
    });
  }

  /* ---------- Saved settings (Batch 5) ----------
     The seller's last-used marketplace options (store tier, Offsite
     Ads, size tier, plan, categories) are remembered in this browser
     and applied on the next visit. Numbers are NOT remembered — only
     the options. A reset restores the page defaults. */
  var SET_KEY = 'feeCalc.settings.v1';
  function loadSettings() {
    try { return JSON.parse(lsGet(SET_KEY) || '{}'); } catch (e) { return {}; }
  }
  function storeSettings(all) {
    try { lsSet(SET_KEY, JSON.stringify(all)); } catch (e) { /* storage unavailable */ }
  }
  function validEbayCat(id) { return DATA.ebay.categories.concat(DATA.ebay.uk.categories).some(function (c) { return c.id === id; }); }
  function validAmzCat(id) { return DATA.amazon.referral_fee.categories.concat(DATA.amazon.uk.referral_fee.categories).some(function (c) { return c.id === id; }); }
  function applySavedSettings(state, mode) {
    var all = loadSettings();
    // Country is a top-level preference shared by every calculator page.
    if (all.country === 'us' || all.country === 'uk') state.country = all.country;
    var s = all[mode];
    if (!s) return;
    if (mode === 'compare') {
      if (s.ebay) {
        if (validEbayCat(s.ebay.categoryId)) state.ebay.categoryId = s.ebay.categoryId;
        if (s.ebay.store === 'none' || s.ebay.store === 'basic') state.ebay.store = s.ebay.store;
        state.ebay.topRatedPlus = !!s.ebay.topRatedPlus;
      }
      if (s.etsy && ['none', 'under10k', 'over10k'].indexOf(s.etsy.offsiteAds) !== -1) state.etsy.offsiteAds = s.etsy.offsiteAds;
      if (s.amazon) {
        if (validAmzCat(s.amazon.categoryId)) state.amazon.categoryId = s.amazon.categoryId;
        if (['small_standard', 'large_standard', 'small_bulky', 'large_bulky', 'extra_large'].indexOf(s.amazon.sizeTier) !== -1) state.amazon.sizeTier = s.amazon.sizeTier;
        if (s.amazon.plan === 'professional' || s.amazon.plan === 'individual') state.amazon.plan = s.amazon.plan;
      }
    } else if (mode === 'ebay') {
      if (validEbayCat(s.categoryId)) state.categoryId = s.categoryId;
      if (s.store === 'none' || s.store === 'basic') state.store = s.store;
      state.topRatedPlus = !!s.topRatedPlus;
    } else if (mode === 'etsy') {
      if (['none', 'under10k', 'over10k'].indexOf(s.offsiteAds) !== -1) state.offsiteAds = s.offsiteAds;
    } else if (mode === 'amazon') {
      if (validAmzCat(s.categoryId)) state.categoryId = s.categoryId;
      if (['small_standard', 'large_standard', 'small_bulky', 'large_bulky', 'extra_large'].indexOf(s.sizeTier) !== -1) state.sizeTier = s.sizeTier;
      if (s.plan === 'professional' || s.plan === 'individual') state.plan = s.plan;
    }
  }
  function captureSettings(state, mode) {
    var all = loadSettings();
    all.country = state.country === 'uk' ? 'uk' : 'us';
    if (mode === 'compare') {
      all.compare = { ebay: { categoryId: state.ebay.categoryId, store: state.ebay.store, topRatedPlus: state.ebay.topRatedPlus }, etsy: { offsiteAds: state.etsy.offsiteAds }, amazon: { categoryId: state.amazon.categoryId, sizeTier: state.amazon.sizeTier, plan: state.amazon.plan } };
    } else if (mode === 'ebay') {
      all.ebay = { categoryId: state.categoryId, store: state.store, topRatedPlus: state.topRatedPlus };
    } else if (mode === 'etsy') {
      all.etsy = { offsiteAds: state.offsiteAds };
    } else if (mode === 'amazon') {
      all.amazon = { categoryId: state.categoryId, sizeTier: state.sizeTier, plan: state.plan };
    }
    storeSettings(all);
  }

  /* ---------- Automatic calculation history (Batch 2) ----------
     Every completed calculation is logged automatically to a SEPARATE
     localStorage key from the manually saved products (max 20, newest
     first). Nothing leaves the browser — no account, no server.
     Logged only after the visitor changes something (never on page
     load), debounced so typing does not flood the list, and never
     twice in a row for the same inputs. */
  var HIST_KEY = 'feeCalc.history.v1';
  var HIST_MAX = 20;
  var HIST_DEBOUNCE_MS = 1200;
  function loadHistory() {
    try { return JSON.parse(lsGet(HIST_KEY) || '[]'); } catch (e) { return []; }
  }
  function storeHistory(list) {
    try { lsSet(HIST_KEY, JSON.stringify(list.slice(0, HIST_MAX))); } catch (e) { /* storage unavailable */ }
  }
  function fmtDate(ts) {
    try { return new Date(ts).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }); } catch (e) { return ts; }
  }
  function mpName(mp) { return { ebay: 'eBay', etsy: 'Etsy', amazon: 'Amazon' }[mp] || mp; }
  function histLabel(e) {
    var mp = e.mode === 'compare' ? 'All three' : mpName(e.mode);
    var sym = e.state && e.state.country === 'uk' ? '£' : '$';
    return mp + ' · ' + FC.money(e.price, sym) + (e.ship ? ' + ' + FC.money(e.ship, sym) + ' ship' : '');
  }
  function histSummary(e) {
    var sym = e.state && e.state.country === 'uk' ? '£' : '$';
    return Object.keys(e.results).map(function (mp) {
      var r = e.results[mp];
      return mpName(mp) + ' fees ' + FC.money(r.fees, sym) + ', net ' + FC.money(r.net, sym) + ', margin ' + r.margin.toFixed(1) + '%';
    }).join(' · ');
  }
  function monthlySummaryHtml(entries) {
    var now = new Date();
    // Group by marketplace AND currency: a month can hold both $ and £
    // calculations, and summing them into one figure would be wrong.
    var rows = {};
    var any = false;
    entries.forEach(function (e) {
      var d = new Date(e.ts);
      if (d.getFullYear() !== now.getFullYear() || d.getMonth() !== now.getMonth()) return;
      var cur = (e.state && e.state.country === 'uk') ? 'uk' : 'us';
      Object.keys(e.results).forEach(function (mp) {
        if (mp !== 'ebay' && mp !== 'etsy' && mp !== 'amazon') return;
        var k = mp + '|' + cur;
        if (!rows[k]) rows[k] = { n: 0, fees: 0, net: 0, sym: cur === 'uk' ? '\u00a3' : '$' };
        rows[k].n++; rows[k].fees += e.results[mp].fees; rows[k].net += e.results[mp].net; any = true;
      });
    });
    if (!any) return '<p class="hint">No calculations this month yet.</p>';
    var monthName = now.toLocaleString(undefined, { month: 'long', year: 'numeric' });
    var html = '<h4>This month — ' + esc(monthName) + '</h4><table><thead><tr><th>Marketplace</th><th>Calculations</th><th>Total fees</th><th>Total net profit</th></tr></thead><tbody>';
    ['ebay', 'etsy', 'amazon'].forEach(function (mp) {
      ['us', 'uk'].forEach(function (cur) {
        var r = rows[mp + '|' + cur];
        if (!r || !r.n) return;
        html += '<tr><td>' + mpName(mp) + (cur === 'uk' ? ' (\u00a3)' : '') + '</td><td>' + r.n + '</td><td>' + FC.money(r.fees, r.sym) + '</td><td>' + FC.money(r.net, r.sym) + '</td></tr>';
      });
    });
    return html + '</tbody></table><p class="hint">A compare run counts once per marketplace. Only calculations made in this browser are counted.</p>';
  }
  function historySection(p, showSummary) {
    return '<details class="history"><summary>Recent calculations (0 / 20)</summary>' +
      (showSummary ? '<div class="monthly-summary"></div>' : '') +
      '<div class="history-actions"><button type="button" class="btn secondary" data-act="clear-history">Clear history</button> ' +
      '<button type="button" class="btn secondary" data-act="export-history">Export history CSV</button></div>' +
      '<ul class="history-list"><li class="hint">Nothing calculated yet. History is recorded automatically when you change a value — it stays in this browser only, no account, nothing leaves your device.</li></ul></details>';
  }
  function renderHistoryList(root, p, applyState, showSummary) {
    var list = loadHistory();
    var ul = root.querySelector('.history-list');
    if (!ul) return;
    ul.innerHTML = list.length ? list.map(function (e, i) {
      return '<li><button type="button" class="linklike" data-hist-load="' + i + '">' + esc(histLabel(e)) + '</button> ' +
        '<span class="hint">' + esc(histSummary(e)) + ' · ' + esc(fmtDate(e.ts)) + '</span> ' +
        '<button type="button" class="linklike danger" data-hist-del="' + i + '">Delete</button></li>';
    }).join('') : '<li class="hint">Nothing calculated yet. History is recorded automatically when you change a value — it stays in this browser only, no account, nothing leaves your device.</li>';
    var summary = root.querySelector('.history summary');
    if (summary) summary.textContent = 'Recent calculations (' + list.length + ' / 20)';
    if (showSummary) {
      var ms = root.querySelector('.monthly-summary');
      if (ms) ms.innerHTML = monthlySummaryHtml(list);
    }
    ul.querySelectorAll('[data-hist-load]').forEach(function (b) {
      b.addEventListener('click', function () { applyState(loadHistory()[+b.getAttribute('data-hist-load')].state); });
    });
    ul.querySelectorAll('[data-hist-del]').forEach(function (b) {
      b.addEventListener('click', function () {
        var l = loadHistory(); l.splice(+b.getAttribute('data-hist-del'), 1); storeHistory(l); renderHistoryList(root, p, applyState, showSummary);
      });
    });
  }

  /* ---------- Bulk calculator (Batch 6, homepage only) ----------
     Price several products at once — one row per product, each row
     computed with the standard marketplace settings (see bulkCalc in
     calc-math.js). No file upload: rows are typed in, and the table
     exports as CSV. Nothing leaves the browser. */
  var BULK_MAX_ROWS = 20;
  var BULK_STARTERS = [
    { marketplace: 'ebay', price: 25, shippingCharged: 5, shippingCost: 5, itemCost: 15 },
    { marketplace: 'etsy', price: 25, shippingCharged: 5, shippingCost: 5, itemCost: 15 },
    { marketplace: 'amazon', price: 25, shippingCharged: 5, shippingCost: 5, itemCost: 15 }
  ];
  function bulkRowHtml(row, i) {
    // Placeholders + titles (Batch 4 standard): every numeric input
    // shows an example value and a short native tooltip.
    var cur = currentCountry === 'uk' ? 'GBP' : 'USD';
    var FIELD_META = {
      price: { ph: '25.00', title: 'Item price in ' + cur + ' — what the buyer pays for the item.' },
      ship: { ph: '5.00', title: 'Shipping charged to the buyer in ' + cur + '. ' + (currentCountry === 'uk' ? '£' : '$') + '0 = free shipping.' },
      shipcost: { ph: '0.00', title: 'What it costs you to ship the item in ' + cur + '.' },
      cost: { ph: '15.00', title: 'What you paid for the item in ' + cur + '.' }
    };
    function num(name, v) {
      var meta = FIELD_META[name] || { ph: '', title: '' };
      return '<input type="number" data-bulk="' + name + '" value="' + v + '" step="0.01" min="0" inputmode="decimal" placeholder="' + meta.ph + '" title="' + esc(meta.title) + '" aria-label="' + name + ' row ' + (i + 1) + '">';
    }
    var opts = ['ebay', 'etsy', 'amazon'].map(function (mp) {
      return '<option value="' + mp + '"' + (row.marketplace === mp ? ' selected' : '') + '>' + mpName(mp) + (mp === 'amazon' ? ' FBA' : '') + '</option>';
    }).join('');
    return '<tr class="bulk-row" data-row="' + i + '">' +
      '<td><select data-bulk="marketplace" aria-label="Marketplace row ' + (i + 1) + '">' + opts + '</select></td>' +
      '<td>' + num('price', row.price) + '</td>' +
      '<td>' + num('ship', row.shippingCharged) + '</td>' +
      '<td>' + num('shipcost', row.shippingCost) + '</td>' +
      '<td>' + num('cost', row.itemCost) + '</td>' +
      '<td class="amt bulk-fees">—</td>' +
      '<td class="amt bulk-keep">—</td>' +
      '<td class="amt bulk-net">—</td>' +
      '<td class="amt bulk-margin">—</td>' +
      '<td><button type="button" class="linklike danger" data-bulk-del="' + i + '" aria-label="Delete row ' + (i + 1) + '">Delete</button></td></tr>';
  }
  function bulkCsvText(rows, results, totals) {
    var out = [['Marketplace', 'Price', 'Shipping charged', 'Shipping cost', 'Item cost', 'Total fees', 'You keep', 'Net profit', 'Margin']];
    rows.forEach(function (row, i) {
      var r = results[i];
      out.push([mpName(row.marketplace) + (row.marketplace === 'amazon' ? ' FBA' : ''), FC.money(row.price), FC.money(row.shippingCharged), FC.money(row.shippingCost), FC.money(row.itemCost),
        r ? FC.money(r.totalFees) : '—', r ? FC.money(r.revenue - r.totalFees) : '—', r ? FC.money(r.netProfit) : '—', r ? r.marginPct.toFixed(1) + '%' : '—']);
    });
    out.push(['TOTALS', FC.money(totals.revenue), '', '', '', FC.money(totals.totalFees), '', FC.money(totals.netProfit), totals.marginPct.toFixed(1) + '%']);
    out.push(['Fees last checked', currentCountry === 'uk' ? '11 December 2026 (UK rates)' : '10 December 2026']);
    return csvRowsToText(out);
  }
  function initBulk(root) {
    var wrap = root.querySelector('.bulk-wrap');
    if (!wrap) return;
    if (!DATA || !FC) {
      wrap.innerHTML = '<p class="calc-error" role="alert"><strong>The bulk calculator could not load.</strong> The fee tables failed to load — check your connection and refresh the page.</p>';
      return;
    }
    var rows = JSON.parse(JSON.stringify(BULK_STARTERS));
    function readRows() {
      var out = [];
      wrap.querySelectorAll('.bulk-row').forEach(function (tr) {
        function num(name) { var el = tr.querySelector('[data-bulk="' + name + '"]'); return el ? el.value : ''; }
        function valid(raw) { if (raw === '' || raw === null) return false; var v = parseFloat(raw); return !isNaN(v) && v >= 0; }
        var mp = tr.querySelector('[data-bulk="marketplace"]');
        var vals = { price: num('price'), ship: num('ship'), shipcost: num('shipcost'), cost: num('cost') };
        var ok = valid(vals.price) && valid(vals.ship) && valid(vals.shipcost) && valid(vals.cost);
        out.push({ marketplace: mp ? mp.value : 'ebay', price: ok ? parseFloat(vals.price) : 0, shippingCharged: ok ? parseFloat(vals.ship) : 0, shippingCost: ok ? parseFloat(vals.shipcost) : 0, itemCost: ok ? parseFloat(vals.cost) : 0, valid: ok });
      });
      return out;
    }
    function snapshotRows() {
      return readRows().map(function (r) { return { marketplace: r.marketplace, price: r.price, shippingCharged: r.shippingCharged, shippingCost: r.shippingCost, itemCost: r.itemCost }; });
    }
    function render() {
      var current = readRows();
      var results = [], skipped = 0;
      current.forEach(function (row, i) {
        var tr = wrap.querySelector('.bulk-row[data-row="' + i + '"]');
        if (!tr) return;
        if (!row.valid) {
          skipped++; tr.classList.add('invalid');
          ['.bulk-fees', '.bulk-keep', '.bulk-net', '.bulk-margin'].forEach(function (s) { tr.querySelector(s).textContent = '—'; });
          results.push(null); return;
        }
        tr.classList.remove('invalid');
        var res = FC.bulkCalc(row, DATA, currentCountry);
        results.push(res);
        tr.querySelector('.bulk-fees').textContent = FC.money(res.totalFees);
        tr.querySelector('.bulk-keep').textContent = FC.money(res.revenue - res.totalFees);
        tr.querySelector('.bulk-net').textContent = FC.money(res.netProfit);
        tr.querySelector('.bulk-margin').textContent = res.marginPct.toFixed(1) + '%';
      });
      var totals = FC.bulkTotals(results);
      function setTxt(sel, v) { var el = wrap.querySelector(sel); if (el) el.textContent = v; }
      setTxt('.bulk-totals-rev', FC.money(totals.revenue));
      setTxt('.bulk-totals-fees', FC.money(totals.totalFees));
      setTxt('.bulk-totals-keep', FC.money(totals.revenue - totals.totalFees));
      setTxt('.bulk-totals-net', FC.money(totals.netProfit));
      setTxt('.bulk-totals-margin', totals.marginPct.toFixed(1) + '%');
      var note = wrap.querySelector('.bulk-note');
      if (note) note.textContent = skipped ? skipped + (skipped === 1 ? ' row' : ' rows') + ' skipped — check the highlighted values (enter ' + FC.getCurrency() + '0 or more).' : '';
      root._lastBulk = { rows: current, results: results, totals: totals };
    }
    // Exposed so a country toggle repaints the bulk table in the new
    // country: re-reads the current rows first (paint() uses the stale
    // closure `rows`, user edits live only in the DOM).
    wrap._repaintBulk = function () { rows = snapshotRows(); paint(); };
    function paint() {
      wrap.innerHTML = '<div class="table-scroll"><table><thead><tr><th scope="col">Marketplace</th><th scope="col">Price</th><th scope="col">Shipping charged</th><th scope="col">Shipping cost</th><th scope="col">Item cost</th><th scope="col">Total fees</th><th scope="col">You keep</th><th scope="col">Net profit</th><th scope="col">Margin</th><th scope="col"></th></tr></thead>' +
        '<tbody>' + rows.map(bulkRowHtml).join('') + '</tbody>' +
        '<tfoot><tr><td>Totals</td><td class="amt bulk-totals-rev">—</td><td></td><td></td><td></td><td class="amt bulk-totals-fees">—</td><td class="amt bulk-totals-keep">—</td><td class="amt bulk-totals-net">—</td><td class="amt bulk-totals-margin">—</td><td></td></tr></tfoot></table></div>' +
        '<p class="bulk-note" role="alert"></p>' +
        '<div class="actions"><button type="button" class="btn" data-bulk-act="add">Add a row</button> ' +
        '<button type="button" class="btn secondary" data-bulk-act="csv">' + icon('download') + ' Export bulk CSV</button> ' +
        '<button type="button" class="btn secondary" data-bulk-act="clear">Reset to the $30 examples</button></div>' +
        '<p class="hint">Each row uses the standard settings — eBay: most categories, no store; Etsy: no Offsite Ads; Amazon: most categories, small standard 8 oz, Professional plan.' + (currentCountry === 'uk' ? ' In UK mode, Amazon rows exclude the FBA fulfilment fee — enter it in the Amazon calculator.' : '') + ' For full settings (store, category, weight, plan) use the single calculators above. Rows stay in this browser only; nothing is uploaded.</p>';
      render();
    }
    wrap.addEventListener('input', function () { render(); });
    wrap.addEventListener('change', function () { render(); });
    wrap.addEventListener('click', function (e) {
      var del = e.target && e.target.closest ? e.target.closest('[data-bulk-del]') : null;
      if (del) {
        var idx = +del.getAttribute('data-bulk-del');
        rows = snapshotRows();
        rows.splice(idx, 1);
        if (!rows.length) rows = JSON.parse(JSON.stringify(BULK_STARTERS));
        paint();
        showToast('Row deleted');
        return;
      }
      var btn = e.target && e.target.closest ? e.target.closest('[data-bulk-act]') : null;
      if (!btn) return;
      var act = btn.getAttribute('data-bulk-act');
      if (act === 'add') {
        if (wrap.querySelectorAll('.bulk-row').length >= BULK_MAX_ROWS) { showToast('Bulk calculator holds up to 20 rows.'); return; }
        rows = snapshotRows();
        rows.push({ marketplace: 'etsy', price: 25, shippingCharged: 5, shippingCost: 5, itemCost: 15 });
        paint();
        return;
      }
      if (act === 'clear') {
        rows = JSON.parse(JSON.stringify(BULK_STARTERS));
        paint();
        showToast('Bulk table reset to the $30 examples');
        return;
      }
      if (act === 'csv') {
        var last = root._lastBulk || { rows: [], results: [], totals: { revenue: 0, totalFees: 0, netProfit: 0, marginPct: 0 } };
        var csv = bulkCsvText(last.rows, last.results, last.totals);
        root._lastBulkCsvText = csv;
        var ok = downloadFile('feecalc-bulk-calculation.csv', csv);
        if (window.FeeCalcAnalytics) FeeCalcAnalytics.bulkUsed();
        showToast(ok ? 'Bulk CSV downloaded' : 'Bulk CSV ready — your browser blocked the download');
        return;
      }
    });
    paint();
  }

  /* ---------- Compare mode (home page) ---------- */
  function initCompare(root) {
    var p = 'cmp';
    var state = {
      price: 25, shippingCharged: 5, tax: 0, shippingCost: 5, itemCost: 15, targetProfit: 10,
      adSpend: 0, returnsCost: 0, country: 'us', customRates: loadCustomRates(),
      ebay: { categoryId: 'most', store: 'none', topRatedPlus: false },
      etsy: { offsiteAds: 'none' },
      amazon: { categoryId: 'most', sizeTier: 'small_standard', weightOz: 8, plan: 'professional', inboundPerUnit: 0, storagePerUnit: 0, fbaFeePerUnit: 0, storageLength: '', storageWidth: '', storageHeight: '', storageSize: 'standard', storageSeason: '' }
    };
    // Saved settings (Batch 5): the seller's last-used marketplace
    // options are applied first; a shared link's parameters win over
    // them (applyUrlParams below runs after).
    applySavedSettings(state, 'compare');
    // Shareable link (Batch 4): a URL with ?price=… replays that exact
    // calculation on load. Invalid parameters are ignored safely.
    applyUrlParams(state, parseCalcParams(window.location.search), 'compare');
    FC.setCurrency(state.country === 'uk' ? '£' : '$');
    currentCountry = state.country;

    // ---------- Country rebuild (Batch 8) ----------
    // The form is built for one country at a time (rates, currency,
    // labels, hidden inputs). Switching country rebuilds it from
    // state — the numbers stay, the rates and currency change. The
    // delegated listeners (copy, CSV, charts, Batch 5 actions) attach
    // ONCE to the root below and survive a rebuild; the direct button
    // bindings and the ship helper live here and are re-bound each time.
    var shipHelper = null;
    // Static form (Batch 13): sync the baked US form's field values
    // from state (shared link / saved settings) without touching
    // userTouched — the page must not log history on load.
    function syncStaticForm() {
      if (!state.amazon.storageSeason) state.amazon.storageSeason = defaultSeason();
      var set = function (id, v) { if (v === undefined || v === null) return; var el = root.querySelector('#' + p + '-' + id); if (el) el.value = v; };
      set('price', state.price); set('ship', state.shippingCharged); set('tax', state.tax);
      set('shipcost', state.shippingCost); set('cost', state.itemCost); set('target', state.targetProfit);
      set('adspend', state.adSpend); set('returns', state.returnsCost);
      set('ebay-cat', state.ebay.categoryId); set('ebay-store', state.ebay.store);
      var trp = root.querySelector('#' + p + '-ebay-trp'); if (trp) trp.checked = !!state.ebay.topRatedPlus;
      set('etsy-ads', state.etsy.offsiteAds);
      set('amz-cat', state.amazon.categoryId); set('amz-tier', state.amazon.sizeTier); set('amz-weight', state.amazon.weightOz);
      set('amz-plan', state.amazon.plan); set('amz-inbound', state.amazon.inboundPerUnit); set('amz-storage', state.amazon.storagePerUnit);
      set('amz-ukfba', state.amazon.fbaFeePerUnit); set('slen', state.amazon.storageLength); set('swid', state.amazon.storageWidth);
      set('sht', state.amazon.storageHeight); set('ssize', state.amazon.storageSize); set('sseas', state.amazon.storageSeason);
      syncCustomRatesPanel();
      syncPeakWarning(root, state.country);
    }
    function buildUI() {
      FC.setCurrency(state.country === 'uk' ? '£' : '$');
      var staticForm = root.querySelector('.calc-form[data-static]');
      if (staticForm && state.country === 'us') {
        // Static form baked into the page (Batch 13): attach to it.
        // Remove the marker so a later rebuild can never double-attach.
        staticForm.removeAttribute('data-static');
        syncStaticForm();
      } else {
      root.innerHTML =
        '<form class="calc-form" onsubmit="return false;">' + countryToggleHtml(p, state.country) + commonInputs(p, state, state.country) +
        '<div class="settings-grid">' + ebaySettings(p, state.ebay, state.country) + etsySettings(p, state.etsy) + amazonSettings(p, state.amazon, state.country) + '</div>' +
        customRatesPanel(p, state.customRates, state.country) +
        '<div class="actions"><button type="button" class="btn" data-act="example">Load the Etsy $30 example</button> ' +
        '<button type="button" class="btn secondary" data-act="reset">Reset</button> ' +
        '<button type="button" class="btn secondary" data-act="print">' + icon('print') + ' Print results</button> ' +
        '<button type="button" class="btn secondary" data-act="pdf" title="Download PDF — saves the results as a PDF using your browser’s print dialog (choose “Save as PDF”)">' + icon('download') + ' Download PDF</button></div>' +
        '<p class="hint print-tip">Tip: Print results → Save as PDF gives you a clean one-page results sheet (fees, profit, margin, date and site address — no navigation or form).</p>' +
        '</form>' + peakWarning(state.country) +
        '<div class="results-grid" aria-live="polite"></div>' +
        '<div class="solver-wrap"></div>' + shipHelperHtml(p, state.amazon.weightOz, state.amazon.sizeTier, state.country) + trustBar(null, state.country) + savedSection(p) + templatesSection(p) + historySection(p, true);
      } // end of JS-built form branch (else); the static-form branch attached above
      shipHelper = initShipHelper(root, p, function () { return state.price; }, state.country);
      root.querySelector('[data-act="example"]').addEventListener('click', function () {
        applyState({ price: 25, shippingCharged: 5, tax: 0, shippingCost: 5, itemCost: 15, targetProfit: 10, adSpend: 0, returnsCost: 0, etsy: { offsiteAds: 'none' } });
      });
      root.querySelector('[data-act="reset"]').addEventListener('click', function () {
        applyState({ price: 25, shippingCharged: 5, tax: 0, shippingCost: 5, itemCost: 15, targetProfit: 10, adSpend: 0, returnsCost: 0,
          ebay: { categoryId: 'most', store: 'none', topRatedPlus: false }, etsy: { offsiteAds: 'none' },
          amazon: { categoryId: 'most', sizeTier: 'small_standard', weightOz: 8, plan: 'professional', inboundPerUnit: 0, storagePerUnit: 0, fbaFeePerUnit: 0, storageLength: '', storageWidth: '', storageHeight: '', storageSize: 'standard', storageSeason: '' } });
      });
      root.querySelector('[data-act="print"]').addEventListener('click', function () { window.print(); });
      root.querySelector('[data-act="save"]').addEventListener('click', function () {
        readState();
        var name = (root.querySelector('#' + p + '-save-name').value || '').trim() || ('Product ' + FC.money(state.price));
        var list = loadSaved();
        list.unshift({ name: name, marketplace: 'All three', savedOn: new Date().toISOString().slice(0, 10), state: JSON.parse(JSON.stringify(state)) });
        storeSaved(list);
        root.querySelector('#' + p + '-save-name').value = '';
        renderSavedList(root, p, applyState);
        showToast('Saved to this browser');
      });
      renderSavedList(root, p, applyState);
      renderTemplatesList(root, p, applyState, 'compare');
      var clearHist = root.querySelector('[data-act="clear-history"]');
      if (clearHist) clearHist.addEventListener('click', function () { storeHistory([]); renderHistoryList(root, p, applyState, true); showToast('History cleared'); });
      var exportHist = root.querySelector('[data-act="export-history"]');
      if (exportHist) exportHist.addEventListener('click', function () {
        var csv = csvForHistory(loadHistory());
        root._lastHistoryCsvText = csv;
        var ok = downloadFile('feecalc-calculation-history.csv', csv);
        showToast(ok ? 'History CSV downloaded' : 'History CSV ready — your browser blocked the download');
      });
      renderHistoryList(root, p, applyState, true);
      render();
    }

    // Interactive fee charts (Batch 7): delegated handlers on the root,
    // so they survive the result-card re-renders.
    attachChartHandlers(root);

    // --- Automatic history (Batch 2): debounced log after the visitor
    // changes something. Never logs the defaults on page load.
    var histTimer = null;
    var userTouched = false;
    function scheduleLog() {
      if (!userTouched) return;
      if (histTimer) clearTimeout(histTimer);
      histTimer = setTimeout(logHistoryNow, HIST_DEBOUNCE_MS);
    }
    function logHistoryNow() {
      if (!(state.price > 0)) return;
      var last = root._lastResults || {};
      if (!last.ebay || !last.etsy || !last.amazon) return;
      var entry = {
        ts: new Date().toISOString(), mode: 'compare',
        price: state.price, ship: state.shippingCharged,
        state: JSON.parse(JSON.stringify(state)),
        results: {
          ebay: { fees: last.ebay.totalFees, net: last.ebay.netProfit, margin: last.ebay.marginPct },
          etsy: { fees: last.etsy.totalFees, net: last.etsy.netProfit, margin: last.etsy.marginPct },
          amazon: { fees: last.amazon.totalFees, net: last.amazon.netProfit, margin: last.amazon.marginPct }
        }
      };
      var list = loadHistory();
      var prev = list[0];
      if (prev && JSON.stringify(prev.state) === JSON.stringify(entry.state)) return; // same inputs twice in a row
      list.unshift(entry);
      storeHistory(list);
      if (window.FeeCalcAnalytics) FeeCalcAnalytics.calculatorUsed('compare');
      renderHistoryList(root, p, applyState, true);
    }

    // Delegated copy handler: result cards re-render on every keystroke,
    // so the button cannot hold a direct listener. The last computed
    // results are kept on the root for the handler (and for tests).
    root.addEventListener('click', function (e) {
      var btn = e.target && e.target.closest ? e.target.closest('[data-act="copy"]') : null;
      if (!btn) return;
      var last = root._lastResults || {};
      var res = last[btn.getAttribute('data-mp')];
      if (!res) return;
      var text = copyTextFor(res, last.inputs || {});
      root._lastCopiedText = text;
      copyText(text, btn);
    });

    // Delegated CSV export handler (Batch 4): same delegation reason as copy.
    root.addEventListener('click', function (e) {
      var btn = e.target && e.target.closest ? e.target.closest('[data-act="csv"]') : null;
      if (!btn) return;
      var last = root._lastResults || {};
      var res = last[btn.getAttribute('data-mp')];
      if (!res) return;
      var csv = csvForResult(res, last.inputs || {});
      root._lastCsvText = csv;
      var ok = downloadFile('feecalc-' + (btn.getAttribute('data-mp') || 'result') + '-calculation.csv', csv);
      showToast(ok ? 'CSV downloaded' : 'CSV ready — your browser blocked the download');
    });

    function readState() {
      var g = function (id) { var el = root.querySelector('#' + p + '-' + id); return el ? el.value : ''; };
      var cr = root.querySelector('input[data-country-toggle]:checked');
      if (cr) state.country = cr.value === 'uk' ? 'uk' : 'us';
      state.price = parseFloat(g('price')) || 0;
      state.shippingCharged = parseFloat(g('ship')) || 0;
      state.tax = parseFloat(g('tax')) || 0;
      state.shippingCost = parseFloat(g('shipcost')) || 0;
      state.itemCost = parseFloat(g('cost')) || 0;
      state.targetProfit = parseFloat(g('target')) || 0;
      state.adSpend = parseFloat(g('adspend')) || 0;
      state.returnsCost = parseFloat(g('returns')) || 0;
      state.ebay.categoryId = g('ebay-cat');
      state.ebay.store = g('ebay-store');
      var trp = root.querySelector('#' + p + '-ebay-trp'); state.ebay.topRatedPlus = trp ? trp.checked : false;
      state.etsy.offsiteAds = g('etsy-ads');
      state.amazon.categoryId = g('amz-cat');
      state.amazon.sizeTier = g('amz-tier');
      state.amazon.weightOz = parseFloat(g('amz-weight')) || 0;
      state.amazon.plan = g('amz-plan');
      state.amazon.inboundPerUnit = parseFloat(g('amz-inbound')) || 0;
      state.amazon.storagePerUnit = parseFloat(g('amz-storage')) || 0;
      state.amazon.fbaFeePerUnit = parseFloat(g('amz-ukfba')) || 0;
      state.amazon.storageLength = g('slen') === '' ? '' : parseFloat(g('slen')) || 0;
      state.amazon.storageWidth = g('swid') === '' ? '' : parseFloat(g('swid')) || 0;
      state.amazon.storageHeight = g('sht') === '' ? '' : parseFloat(g('sht')) || 0;
      state.amazon.storageSize = g('ssize') || 'standard';
      state.amazon.storageSeason = g('sseas') || '';
      captureSettings(state, 'compare');
    }

    function render() {
      readState();
      if (!validateAll(root, p, 'compare', currentCountry)) { setFrozen(root, true); return; } setFrozen(root, false);
      var shared = { price: state.price, shippingCharged: state.shippingCharged, tax: state.tax, shippingCost: state.shippingCost, itemCost: state.itemCost, targetProfit: state.targetProfit, adSpend: state.adSpend, returnsCost: state.returnsCost, country: state.country, customRates: state.customRates };
      var cmp = FC.compareAll({
        ebay: Object.assign({}, shared, state.ebay),
        etsy: Object.assign({}, shared, state.etsy),
        amazon: Object.assign({}, shared, state.amazon)
      }, DATA);
      root._lastResults = { ebay: cmp.ebay, etsy: cmp.etsy, amazon: cmp.amazon, inputs: shared };
      root.querySelector('.results-grid').innerHTML =
        resultCard(cmp.ebay, cmp.best === 'ebay', 'ebay') + resultCard(cmp.etsy, cmp.best === 'etsy', 'etsy') + resultCard(cmp.amazon, cmp.best === 'amazon', 'amazon');
      chartApplyIsolation(root);
      flashUpdatedCards(root, root.querySelector('.results-grid'), [cmp.ebay.totalFees, cmp.etsy.totalFees, cmp.amazon.totalFees, cmp.ebay.netProfit, cmp.etsy.netProfit, cmp.amazon.netProfit].join('|'));
      root.querySelector('.solver-wrap').innerHTML =
        '<h3>Break-even &amp; reverse pricing</h3>' +
        '<div class="solver-grid">' +
        '<div><h4>eBay</h4>' + solverLines('ebay', Object.assign({}, shared, state.ebay)) + '</div>' +
        '<div><h4>Etsy</h4>' + solverLines('etsy', Object.assign({}, shared, state.etsy)) + '</div>' +
        '<div><h4>Amazon FBA</h4>' + solverLines('amazon', Object.assign({}, shared, state.amazon)) + '</div>' +
        '</div>';
      shipHelper.render();
      updateCalcLink(state, 'compare');
      scheduleLog();
    }

    function applyState(s) {
      if (!s) return;
      userTouched = true;
      // A snapshot saved in the other country switches the toggle and
      // rebuilds the form first — then the field values below land in
      // the right country's form.
      if (s.country && (s.country === 'us' || s.country === 'uk') && s.country !== state.country) {
        state.country = s.country;
        currentCountry = state.country;
        FC.setCurrency(state.country === 'uk' ? '£' : '$');
        buildUI();
      }
      var set = function (id, v) { if (v === undefined || v === null) return; var el = root.querySelector('#' + p + '-' + id); if (el) el.value = v; };
      set('price', s.price); set('ship', s.shippingCharged); set('tax', s.tax);
      set('shipcost', s.shippingCost); set('cost', s.itemCost); set('target', s.targetProfit);
      set('adspend', s.adSpend); set('returns', s.returnsCost);
      if (s.customRates) {
        // A saved snapshot restores the custom rates it was saved with;
        // the warning on the card makes that visible. The panel inputs
        // are updated to match.
        state.customRates = { ebayFvf: s.customRates.ebayFvf === undefined ? null : s.customRates.ebayFvf, etsyTrans: s.customRates.etsyTrans === undefined ? null : s.customRates.etsyTrans, amazonRef: s.customRates.amazonRef === undefined ? null : s.customRates.amazonRef };
        syncCustomRatesPanel();
      }
      if (s.ebay) { set('ebay-cat', s.ebay.categoryId); set('ebay-store', s.ebay.store); var trp = root.querySelector('#' + p + '-ebay-trp'); if (trp) trp.checked = !!s.ebay.topRatedPlus; }
      if (s.etsy) set('etsy-ads', s.etsy.offsiteAds);
      if (s.amazon) { set('amz-cat', s.amazon.categoryId); set('amz-tier', s.amazon.sizeTier); set('amz-weight', s.amazon.weightOz); set('amz-plan', s.amazon.plan); set('amz-inbound', s.amazon.inboundPerUnit); set('amz-storage', s.amazon.storagePerUnit); set('amz-ukfba', s.amazon.fbaFeePerUnit); set('slen', s.amazon.storageLength); set('swid', s.amazon.storageWidth); set('sht', s.amazon.storageHeight); set('ssize', s.amazon.storageSize); set('sseas', s.amazon.storageSeason); }
      render();
    }

    /* Custom rates panel: keep the panel inputs + summary in sync with
       state.customRates (after apply/reset or loading a snapshot). */
    function syncCustomRatesPanel() {
      var cr = state.customRates || { ebayFvf: null, etsyTrans: null, amazonRef: null };
      function setVal(id, v) { var el = root.querySelector('#' + p + '-' + id); if (el) el.value = (v === null || v === undefined) ? '' : (v * 100).toFixed(v * 100 % 1 ? 2 : 0); }
      setVal('cr-ebay', cr.ebayFvf); setVal('cr-etsy', cr.etsyTrans); setVal('cr-amazon', cr.amazonRef);
      var summary = root.querySelector('.custom-rates summary');
      if (summary) summary.innerHTML = 'Custom rates (optional)' + (customRatesActive(cr) ? ' — <span class="custom-active-label">custom rates in use</span>' : '');
    }

    root.addEventListener('input', function (e) { if (e.target && e.target.matches && e.target.matches('[data-country-toggle]')) return; if (e.target && e.target.closest && (e.target.closest('.ship-helper') || e.target.closest('.saved') || e.target.closest('.templates') || e.target.closest('.custom-rates'))) return; userTouched = true; render(); });
    root.addEventListener('change', function (e) {
      var t = e.target;
      // Country toggle: rebuild the whole form in the new country.
      if (t && t.matches && t.matches('[data-country-toggle]')) {
        state.country = t.value === 'uk' ? 'uk' : 'us';
        currentCountry = state.country;
        FC.setCurrency(state.country === 'uk' ? '£' : '$');
        captureSettings(state, 'compare');
        userTouched = true;
        buildUI();
        repaintBulk();
        return;
      }
      if (e.target && e.target.closest && (e.target.closest('.ship-helper') || e.target.closest('.saved') || e.target.closest('.templates') || e.target.closest('.custom-rates'))) return; userTouched = true; render();
    });
    /* ---------- Batch 5 delegation: favorites, compare, templates,
       custom rates, saved-settings reset ----------
       All of these live inside .saved / .templates / .custom-rates,
       which the input/change render listeners skip — so one delegated
       click handler on the root covers them without double-binding. */
    root.addEventListener('click', function (e) {
      var t = e.target && e.target.closest ? e.target.closest('[data-fav], [data-act="compare-selected"], [data-act="save-template"], [data-act="apply-custom"], [data-act="reset-custom"], [data-act="reset-settings"]') : null;
      if (!t) return;
      if (t.hasAttribute('data-fav')) {
        var list = loadSaved();
        var idx = +t.getAttribute('data-fav');
        if (list[idx]) { list[idx].favorite = !list[idx].favorite; storeSaved(list); renderSavedList(root, p, applyState); showToast(list[idx].favorite ? 'Marked as favorite' : 'Removed from favorites'); }
        return;
      }
      var act = t.getAttribute('data-act');
      if (act === 'compare-selected') {
        var checked = Array.prototype.slice.call(root.querySelectorAll('[data-cmp]:checked')).map(function (cb) { return +cb.getAttribute('data-cmp'); });
        var wrap = root.querySelector('.compare-wrap');
        if (checked.length < 2) { if (wrap) wrap.innerHTML = ''; showToast('Tick 2 or 3 saved products to compare them.'); return; }
        var sel = checked.map(function (i) { return loadSaved()[i]; }).filter(Boolean);
        if (wrap) wrap.innerHTML = compareTableHtml(sel);
        return;
      }
      if (act === 'save-template') {
        readState();
        var name = (root.querySelector('#' + p + '-tpl-name').value || '').trim();
        if (!name) { showToast('Give the template a name first.'); return; }
        var tpls = loadTemplates();
        tpls.unshift({ name: name, mode: 'compare', savedOn: new Date().toISOString().slice(0, 10), state: JSON.parse(JSON.stringify(state)) });
        storeTemplates(tpls);
        root.querySelector('#' + p + '-tpl-name').value = '';
        renderTemplatesList(root, p, applyState, 'compare');
        showToast('Template saved to this browser');
        if (window.FeeCalcAnalytics) FeeCalcAnalytics.templateSaved();
        return;
      }
      if (act === 'apply-custom') {
        var cr = readCustomRatesFromPanel(root, p);
        if (!cr) { showToast('Check the custom rates — a percentage must be 0 to 100.'); return; }
        state.customRates = cr;
        storeCustomRates(cr);
        syncCustomRatesPanel();
        render();
        showToast(customRatesActive(cr) ? 'Custom rates applied — results are labelled, not official rates.' : 'Custom rates cleared — official rates in use.');
        return;
      }
      if (act === 'reset-custom') {
        state.customRates = { ebayFvf: null, etsyTrans: null, amazonRef: null };
        storeCustomRates(state.customRates);
        syncCustomRatesPanel();
        render();
        showToast('Official rates restored.');
        return;
      }
      if (act === 'reset-settings') {
        var all = loadSettings();
        delete all.compare;
        storeSettings(all);
        applyState({ price: state.price, shippingCharged: state.shippingCharged, tax: state.tax, shippingCost: state.shippingCost, itemCost: state.itemCost, targetProfit: state.targetProfit, adSpend: state.adSpend, returnsCost: state.returnsCost,
          ebay: { categoryId: 'most', store: 'none', topRatedPlus: false }, etsy: { offsiteAds: 'none' },
          amazon: { categoryId: 'most', sizeTier: 'small_standard', weightOz: 8, plan: 'professional', inboundPerUnit: 0, storagePerUnit: 0, fbaFeePerUnit: 0, storageLength: state.amazon.storageLength, storageWidth: state.amazon.storageWidth, storageHeight: state.amazon.storageHeight, storageSize: state.amazon.storageSize, storageSeason: state.amazon.storageSeason } });
        showToast('Saved settings reset to defaults.');
        return;
      }
    });
    // Compare checkboxes: at most 3 at a time.
    root.addEventListener('change', function (e) {
      var cb = e.target && e.target.closest ? e.target.closest('[data-cmp]') : null;
      if (!cb || !cb.checked) return;
      if (root.querySelectorAll('[data-cmp]:checked').length > 3) {
        cb.checked = false;
        showToast('Compare up to 3 products — untick one first.');
      }
    });

    buildUI();
  }

  /* ---------- Single-marketplace mode ---------- */
  function initSingle(root, marketplace) {
    var p = 'single';
    var defaults = {
      ebay: { price: 100, shippingCharged: 0, tax: 0, shippingCost: 7, itemCost: 40, targetProfit: 10, adSpend: 0, returnsCost: 0, categoryId: 'most', store: 'none', topRatedPlus: false },
      etsy: { price: 25, shippingCharged: 5, tax: 0, shippingCost: 5, itemCost: 15, targetProfit: 10, adSpend: 0, returnsCost: 0, offsiteAds: 'none' },
      amazon: { price: 24.99, shippingCharged: 0, tax: 0, shippingCost: 0, itemCost: 10, targetProfit: 10, adSpend: 0, returnsCost: 0, categoryId: 'home_kitchen', sizeTier: 'large_standard', weightOz: 19.2, plan: 'professional', inboundPerUnit: 0, storagePerUnit: 0.04, fbaFeePerUnit: 0, storageLength: '', storageWidth: '', storageHeight: '', storageSize: 'standard', storageSeason: '' }
    };
    var state = JSON.parse(JSON.stringify(defaults[marketplace]));
    state.country = 'us';
    state.customRates = loadCustomRates();
    // Saved settings (Batch 5) first, then a shared link's parameters.
    applySavedSettings(state, marketplace);
    // Shareable link (Batch 4): a URL with ?price=… replays that exact
    // calculation on load. Invalid parameters are ignored safely.
    applyUrlParams(state, parseCalcParams(window.location.search), 'single', marketplace);
    FC.setCurrency(state.country === 'uk' ? '£' : '$');
    currentCountry = state.country;

    // ---------- Country rebuild (Batch 8): see initCompare. ----------
    var shipHelper = null;
    // Static form (Batch 13): sync the baked US form's field values
    // from state (shared link / saved settings) without touching
    // userTouched — the page must not log history on load.
    function syncStaticForm() {
      if (marketplace === 'amazon' && !state.storageSeason) state.storageSeason = defaultSeason();
      var set = function (id, v) { if (v === undefined || v === null) return; var el = root.querySelector('#' + p + '-' + id); if (el) el.value = v; };
      set('price', state.price); set('ship', state.shippingCharged); set('tax', state.tax);
      set('shipcost', state.shippingCost); set('cost', state.itemCost); set('target', state.targetProfit);
      set('adspend', state.adSpend); set('returns', state.returnsCost);
      if (marketplace === 'ebay') { set('ebay-cat', state.categoryId); set('ebay-store', state.store); var trp = root.querySelector('#' + p + '-ebay-trp'); if (trp) trp.checked = !!state.topRatedPlus; }
      if (marketplace === 'etsy') set('etsy-ads', state.offsiteAds);
      if (marketplace === 'amazon') { set('amz-cat', state.categoryId); set('amz-tier', state.sizeTier); set('amz-weight', state.weightOz); set('amz-plan', state.plan); set('amz-inbound', state.inboundPerUnit); set('amz-storage', state.storagePerUnit); set('amz-ukfba', state.fbaFeePerUnit); set('slen', state.storageLength); set('swid', state.storageWidth); set('sht', state.storageHeight); set('ssize', state.storageSize); set('sseas', state.storageSeason); }
      syncCustomRatesPanel();
      if (marketplace === 'amazon') syncPeakWarning(root, state.country);
    }
    function buildUI() {
      FC.setCurrency(state.country === 'uk' ? '£' : '$');
      var settingsHtml = marketplace === 'ebay' ? ebaySettings(p, state, state.country) : marketplace === 'etsy' ? etsySettings(p, state) : amazonSettings(p, state, state.country);
      var staticForm = root.querySelector('.calc-form[data-static]');
      if (staticForm && state.country === 'us') {
        // Static form baked into the page (Batch 13): attach to it.
        // Remove the marker so a later rebuild can never double-attach.
        staticForm.removeAttribute('data-static');
        syncStaticForm();
      } else {
      root.innerHTML =
        '<form class="calc-form" onsubmit="return false;">' + countryToggleHtml(p, state.country) + commonInputs(p, state, state.country) + settingsHtml +
        customRatesPanel(p, state.customRates, state.country) +
        '<div class="actions"><button type="button" class="btn" data-act="example">Load the worked example</button> ' +
        '<button type="button" class="btn secondary" data-act="reset">Reset</button> ' +
        '<button type="button" class="btn secondary" data-act="print">' + icon('print') + ' Print results</button> ' +
        '<button type="button" class="btn secondary" data-act="pdf" title="Download PDF — saves the results as a PDF using your browser’s print dialog (choose “Save as PDF”)">' + icon('download') + ' Download PDF</button></div>' +
        '<p class="hint print-tip">Tip: Print results → Save as PDF gives you a clean one-page results sheet (fees, profit, margin, date and site address — no navigation or form).</p>' +
        '</form>' + (marketplace === 'amazon' ? peakWarning(state.country) : '') +
        '<div class="results-grid single" aria-live="polite"></div>' +
        '<div class="solver-wrap"></div>' + shipHelperHtml(p, marketplace === 'amazon' ? state.weightOz : 8, marketplace === 'amazon' ? state.sizeTier : 'small_standard', state.country) + trustBar(marketplace, state.country) + savedSection(p) + templatesSection(p) + historySection(p, false);
      } // end of JS-built form branch (else); the static-form branch attached above
      shipHelper = initShipHelper(root, p, function () { return state.price; }, state.country);
      root.querySelector('[data-act="example"]').addEventListener('click', function () { applyState(JSON.parse(JSON.stringify(defaults[marketplace]))); });
      root.querySelector('[data-act="reset"]').addEventListener('click', function () { applyState(JSON.parse(JSON.stringify(defaults[marketplace]))); });
      root.querySelector('[data-act="print"]').addEventListener('click', function () { window.print(); });
      root.querySelector('[data-act="save"]').addEventListener('click', function () {
        readState();
        var name = (root.querySelector('#' + p + '-save-name').value || '').trim() || ('Product ' + FC.money(state.price));
        var list = loadSaved();
        list.unshift({ name: name, marketplace: marketplace, savedOn: new Date().toISOString().slice(0, 10), state: JSON.parse(JSON.stringify(state)) });
        storeSaved(list);
        root.querySelector('#' + p + '-save-name').value = '';
        renderSavedList(root, p, applyState);
        showToast('Saved to this browser');
      });
      renderSavedList(root, p, applyState);
      renderTemplatesList(root, p, applyState, marketplace);
      var clearHist = root.querySelector('[data-act="clear-history"]');
      if (clearHist) clearHist.addEventListener('click', function () { storeHistory([]); renderHistoryList(root, p, applyState, false); showToast('History cleared'); });
      var exportHist = root.querySelector('[data-act="export-history"]');
      if (exportHist) exportHist.addEventListener('click', function () {
        var csv = csvForHistory(loadHistory());
        root._lastHistoryCsvText = csv;
        var ok = downloadFile('feecalc-calculation-history.csv', csv);
        showToast(ok ? 'History CSV downloaded' : 'History CSV ready — your browser blocked the download');
      });
      renderHistoryList(root, p, applyState, false);
      render();
    }

    // Interactive fee charts (Batch 7): delegated handlers on the root,
    // so they survive the result-card re-renders.
    attachChartHandlers(root);

    // --- Automatic history (Batch 2): see initCompare for the rules.
    var histTimer = null;
    var userTouched = false;
    function scheduleLog() {
      if (!userTouched) return;
      if (histTimer) clearTimeout(histTimer);
      histTimer = setTimeout(logHistoryNow, HIST_DEBOUNCE_MS);
    }
    function logHistoryNow() {
      if (!(state.price > 0)) return;
      var last = root._lastResults || {};
      var res = last[marketplace];
      if (!res) return;
      var entry = {
        ts: new Date().toISOString(), mode: marketplace,
        price: state.price, ship: state.shippingCharged,
        state: JSON.parse(JSON.stringify(state)),
        results: {}
      };
      entry.results[marketplace] = { fees: res.totalFees, net: res.netProfit, margin: res.marginPct };
      var list = loadHistory();
      var prev = list[0];
      if (prev && JSON.stringify(prev.state) === JSON.stringify(entry.state)) return;
      list.unshift(entry);
      storeHistory(list);
      if (window.FeeCalcAnalytics) FeeCalcAnalytics.calculatorUsed(marketplace);
      renderHistoryList(root, p, applyState, false);
    }

    // Delegated copy handler — see initCompare for why it is delegated.
    root.addEventListener('click', function (e) {
      var btn = e.target && e.target.closest ? e.target.closest('[data-act="copy"]') : null;
      if (!btn) return;
      var last = root._lastResults || {};
      var res = last[btn.getAttribute('data-mp')];
      if (!res) return;
      var text = copyTextFor(res, last.inputs || {});
      root._lastCopiedText = text;
      copyText(text, btn);
    });

    // Delegated CSV export handler (Batch 4): same delegation reason as copy.
    root.addEventListener('click', function (e) {
      var btn = e.target && e.target.closest ? e.target.closest('[data-act="csv"]') : null;
      if (!btn) return;
      var last = root._lastResults || {};
      var res = last[btn.getAttribute('data-mp')];
      if (!res) return;
      var csv = csvForResult(res, last.inputs || {});
      root._lastCsvText = csv;
      var ok = downloadFile('feecalc-' + (btn.getAttribute('data-mp') || 'result') + '-calculation.csv', csv);
      showToast(ok ? 'CSV downloaded' : 'CSV ready — your browser blocked the download');
    });

    function readState() {
      var g = function (id) { var el = root.querySelector('#' + p + '-' + id); return el ? el.value : ''; };
      var cr = root.querySelector('input[data-country-toggle]:checked');
      if (cr) state.country = cr.value === 'uk' ? 'uk' : 'us';
      state.price = parseFloat(g('price')) || 0;
      state.shippingCharged = parseFloat(g('ship')) || 0;
      state.tax = parseFloat(g('tax')) || 0;
      state.shippingCost = parseFloat(g('shipcost')) || 0;
      state.itemCost = parseFloat(g('cost')) || 0;
      state.targetProfit = parseFloat(g('target')) || 0;
      state.adSpend = parseFloat(g('adspend')) || 0;
      state.returnsCost = parseFloat(g('returns')) || 0;
      if (marketplace === 'ebay') {
        state.categoryId = g('ebay-cat'); state.store = g('ebay-store');
        var trp = root.querySelector('#' + p + '-ebay-trp'); state.topRatedPlus = trp ? trp.checked : false;
      }
      if (marketplace === 'etsy') state.offsiteAds = g('etsy-ads');
      if (marketplace === 'amazon') {
        state.categoryId = g('amz-cat'); state.sizeTier = g('amz-tier');
        state.weightOz = parseFloat(g('amz-weight')) || 0; state.plan = g('amz-plan');
        state.inboundPerUnit = parseFloat(g('amz-inbound')) || 0; state.storagePerUnit = parseFloat(g('amz-storage')) || 0;
        state.fbaFeePerUnit = parseFloat(g('amz-ukfba')) || 0;
        state.storageLength = g('slen') === '' ? '' : parseFloat(g('slen')) || 0;
        state.storageWidth = g('swid') === '' ? '' : parseFloat(g('swid')) || 0;
        state.storageHeight = g('sht') === '' ? '' : parseFloat(g('sht')) || 0;
        state.storageSize = g('ssize') || 'standard';
        state.storageSeason = g('sseas') || '';
      }
      captureSettings(state, marketplace);
    }

    function render() {
      readState();
      if (!validateAll(root, p, marketplace, state.country)) { setFrozen(root, true); return; } setFrozen(root, false);
      var res = marketplace === 'ebay' ? FC.ebayCalc(state, DATA)
        : marketplace === 'etsy' ? FC.etsyCalc(state, DATA)
        : FC.amazonCalc(state, DATA);
      root._lastResults = { inputs: { price: state.price, shippingCharged: state.shippingCharged, tax: state.tax, shippingCost: state.shippingCost, itemCost: state.itemCost, targetProfit: state.targetProfit, country: state.country } };
      root._lastResults[marketplace] = res;
      root.querySelector('.results-grid').innerHTML = resultCard(res, false, marketplace);
      chartApplyIsolation(root);
      flashUpdatedCards(root, root.querySelector('.results-grid'), [res.totalFees, res.netProfit].join('|'));
      root.querySelector('.solver-wrap').innerHTML = '<h3>Break-even &amp; reverse pricing</h3>' + solverLines(marketplace, state);
      shipHelper.render();
      updateCalcLink(state, 'single', marketplace);
      scheduleLog();
    }

    function applyState(s) {
      if (!s) return;
      userTouched = true;
      // A snapshot saved in the other country switches the toggle and
      // rebuilds the form first — then the field values below land in
      // the right country's form.
      if (s.country && (s.country === 'us' || s.country === 'uk') && s.country !== state.country) {
        state.country = s.country;
        currentCountry = state.country;
        FC.setCurrency(state.country === 'uk' ? '£' : '$');
        buildUI();
      }
      var set = function (id, v) { if (v === undefined || v === null) return; var el = root.querySelector('#' + p + '-' + id); if (el) el.value = v; };
      set('price', s.price); set('ship', s.shippingCharged); set('tax', s.tax);
      set('shipcost', s.shippingCost); set('cost', s.itemCost); set('target', s.targetProfit);
      set('adspend', s.adSpend); set('returns', s.returnsCost);
      if (s.customRates) {
        state.customRates = { ebayFvf: s.customRates.ebayFvf === undefined ? null : s.customRates.ebayFvf, etsyTrans: s.customRates.etsyTrans === undefined ? null : s.customRates.etsyTrans, amazonRef: s.customRates.amazonRef === undefined ? null : s.customRates.amazonRef };
        syncCustomRatesPanel();
      }
      if (marketplace === 'ebay') { set('ebay-cat', s.categoryId); set('ebay-store', s.store); var trp = root.querySelector('#' + p + '-ebay-trp'); if (trp) trp.checked = !!s.topRatedPlus; }
      if (marketplace === 'etsy') set('etsy-ads', s.offsiteAds);
      if (marketplace === 'amazon') { set('amz-cat', s.categoryId); set('amz-tier', s.sizeTier); set('amz-weight', s.weightOz); set('amz-plan', s.plan); set('amz-inbound', s.inboundPerUnit); set('amz-storage', s.storagePerUnit); set('amz-ukfba', s.fbaFeePerUnit); set('slen', s.storageLength); set('swid', s.storageWidth); set('sht', s.storageHeight); set('ssize', s.storageSize); set('sseas', s.storageSeason); }
      render();
    }

    /* Custom rates panel: keep the panel inputs + summary in sync with
       state.customRates (after apply/reset or loading a snapshot). */
    function syncCustomRatesPanel() {
      var cr = state.customRates || { ebayFvf: null, etsyTrans: null, amazonRef: null };
      function setVal(id, v) { var el = root.querySelector('#' + p + '-' + id); if (el) el.value = (v === null || v === undefined) ? '' : (v * 100).toFixed(v * 100 % 1 ? 2 : 0); }
      setVal('cr-ebay', cr.ebayFvf); setVal('cr-etsy', cr.etsyTrans); setVal('cr-amazon', cr.amazonRef);
      var summary = root.querySelector('.custom-rates summary');
      if (summary) summary.innerHTML = 'Custom rates (optional)' + (customRatesActive(cr) ? ' — <span class="custom-active-label">custom rates in use</span>' : '');
    }

    root.addEventListener('input', function (e) { if (e.target && e.target.matches && e.target.matches('[data-country-toggle]')) return; if (e.target && e.target.closest && (e.target.closest('.ship-helper') || e.target.closest('.saved') || e.target.closest('.templates') || e.target.closest('.custom-rates'))) return; userTouched = true; render(); });
    root.addEventListener('change', function (e) {
      var t = e.target;
      // Country toggle: rebuild the whole form in the new country.
      if (t && t.matches && t.matches('[data-country-toggle]')) {
        state.country = t.value === 'uk' ? 'uk' : 'us';
        currentCountry = state.country;
        FC.setCurrency(state.country === 'uk' ? '£' : '$');
        captureSettings(state, marketplace);
        userTouched = true;
        buildUI();
        repaintBulk();
        return;
      }
      if (e.target && e.target.closest && (e.target.closest('.ship-helper') || e.target.closest('.saved') || e.target.closest('.templates') || e.target.closest('.custom-rates'))) return; userTouched = true; render();
    });
    /* ---------- Batch 5 delegation (see initCompare) ---------- */
    root.addEventListener('click', function (e) {
      var t = e.target && e.target.closest ? e.target.closest('[data-fav], [data-act="compare-selected"], [data-act="save-template"], [data-act="apply-custom"], [data-act="reset-custom"], [data-act="reset-settings"]') : null;
      if (!t) return;
      if (t.hasAttribute('data-fav')) {
        var list = loadSaved();
        var idx = +t.getAttribute('data-fav');
        if (list[idx]) { list[idx].favorite = !list[idx].favorite; storeSaved(list); renderSavedList(root, p, applyState); showToast(list[idx].favorite ? 'Marked as favorite' : 'Removed from favorites'); }
        return;
      }
      var act = t.getAttribute('data-act');
      if (act === 'compare-selected') {
        var checked = Array.prototype.slice.call(root.querySelectorAll('[data-cmp]:checked')).map(function (cb) { return +cb.getAttribute('data-cmp'); });
        var wrap = root.querySelector('.compare-wrap');
        if (checked.length < 2) { if (wrap) wrap.innerHTML = ''; showToast('Tick 2 or 3 saved products to compare them.'); return; }
        var sel = checked.map(function (i) { return loadSaved()[i]; }).filter(Boolean);
        if (wrap) wrap.innerHTML = compareTableHtml(sel);
        return;
      }
      if (act === 'save-template') {
        readState();
        var name = (root.querySelector('#' + p + '-tpl-name').value || '').trim();
        if (!name) { showToast('Give the template a name first.'); return; }
        var tpls = loadTemplates();
        tpls.unshift({ name: name, mode: marketplace, savedOn: new Date().toISOString().slice(0, 10), state: JSON.parse(JSON.stringify(state)) });
        storeTemplates(tpls);
        root.querySelector('#' + p + '-tpl-name').value = '';
        renderTemplatesList(root, p, applyState, marketplace);
        showToast('Template saved to this browser');
        if (window.FeeCalcAnalytics) FeeCalcAnalytics.templateSaved();
        return;
      }
      if (act === 'apply-custom') {
        var cr = readCustomRatesFromPanel(root, p);
        if (!cr) { showToast('Check the custom rates — a percentage must be 0 to 100.'); return; }
        state.customRates = cr;
        storeCustomRates(cr);
        syncCustomRatesPanel();
        render();
        showToast(customRatesActive(cr) ? 'Custom rates applied — results are labelled, not official rates.' : 'Custom rates cleared — official rates in use.');
        return;
      }
      if (act === 'reset-custom') {
        state.customRates = { ebayFvf: null, etsyTrans: null, amazonRef: null };
        storeCustomRates(state.customRates);
        syncCustomRatesPanel();
        render();
        showToast('Official rates restored.');
        return;
      }
      if (act === 'reset-settings') {
        var all = loadSettings();
        delete all[marketplace];
        storeSettings(all);
        var d = JSON.parse(JSON.stringify(defaults[marketplace]));
        var keep = { price: state.price, shippingCharged: state.shippingCharged, tax: state.tax, shippingCost: state.shippingCost, itemCost: state.itemCost, targetProfit: state.targetProfit, adSpend: state.adSpend, returnsCost: state.returnsCost };
        applyState(Object.assign({}, d, keep));
        showToast('Saved settings reset to defaults.');
        return;
      }
    });
    root.addEventListener('change', function (e) {
      var cb = e.target && e.target.closest ? e.target.closest('[data-cmp]') : null;
      if (!cb || !cb.checked) return;
      if (root.querySelectorAll('[data-cmp]:checked').length > 3) {
        cb.checked = false;
        showToast('Compare up to 3 products — untick one first.');
      }
    });

    buildUI();
  }

  /* ---------- Boot ---------- */
  function boot() {
    // Print header (Batch 5): a results-sheet header that only shows
    // in print — site name, page title, print date and site URL — so
    // Print → Save as PDF produces a clean, labelled results sheet.
    try {
      var dateStr = new Date().toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
      document.querySelectorAll('main .container').forEach(function (c) {
        var h = document.createElement('div');
        h.className = 'print-header';
        h.innerHTML = '<strong>FeeCalc</strong> — ' + esc(document.title) + '<br>Printed ' + esc(dateStr) + ' · https://feecalculator.github.io/fee-calculator/ · Fees last checked 10 December 2026 (US rates); UK rates 11 December 2026';
        c.insertBefore(h, c.firstChild);
      });
    } catch (e) { /* print header is a nicety */ }
    if (!DATA || !FC) {
      // Fee tables or math failed to load — say so instead of a blank calculator.
      document.querySelectorAll('.calc-app').forEach(function (root) {
        if (root.querySelector('.calc-form[data-static]')) {
          // Batch 13: a static form is baked into the page — keep it
          // (and its worked-example results) visible and only add the
          // error notice on top; live recalculation is what is lost.
          var note = document.createElement('p');
          note.className = 'calc-error';
          note.setAttribute('role', 'alert');
          note.innerHTML = '<strong>The calculator could not load.</strong> ' +
            'The fee tables failed to load — check your connection and refresh the page. ' +
            'The form and worked-example results below are still visible, but changing the numbers will not recalculate them.';
          root.insertBefore(note, root.firstChild);
          return;
        }
        root.innerHTML = '<p class="calc-error" role="alert"><strong>The calculator could not load.</strong> ' +
          'The fee tables failed to load — check your connection and refresh the page. ' +
          'If the problem continues, the worked examples and fee tables on this page still show the exact fee math.</p>';
      });
      return;
    }
    document.querySelectorAll('.calc-app').forEach(function (root) {
      var mode = root.getAttribute('data-mode') || 'compare';
      if (mode === 'compare') initCompare(root);
      else initSingle(root, mode);
    });
    // Bulk calculator (Batch 6): homepage only — the section exists
    // only on index.html, so this is a no-op on every other page.
    document.querySelectorAll('#bulk-calc').forEach(function (el) { initBulk(el); });
    // Fee-tracker template download (homepage only, Batch 4 toast).
    document.addEventListener('click', function (e) {
      var a = e.target && e.target.closest ? e.target.closest('a[href$="fee-tracker-template.csv"]') : null;
      if (a) showToast('Template downloading — check your downloads folder');
    });
    // "Download PDF" buttons (Batch 7, #53): the site has no PDF library
    // by design — the button opens the browser print dialog, where
    // "Save as PDF" produces the clean results sheet (print header +
    // results only, Batch 5). The toast says so explicitly, and each
    // button's title says the same. root._pdfClicked lets tests assert
    // the click reached the handler (jsdom has no print dialog).
    document.addEventListener('click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('[data-act="pdf"]') : null;
      if (!b) return;
      var root = b.closest ? b.closest('.calc-app') : null;
      if (root) root._pdfClicked = true;
      try { window.print(); } catch (err) { /* print dialog unavailable */ }
      if (window.FeeCalcAnalytics) FeeCalcAnalytics.pdfDownloaded();
      showToast('In the print dialog, choose “Save as PDF” to download the results');
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
