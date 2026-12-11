/* Calculator UI — builds the form and results inside a .calc-app container.
   Depends on FEE_DATA (assets/js/fees.js) and FeeCalc (assets/js/calc-math.js).
   No framework. Works from file:// and any static host. */
(function () {
  'use strict';

  var DATA = (typeof FEE_DATA !== 'undefined') ? FEE_DATA : null;
  var FC = (typeof FeeCalc !== 'undefined') ? FeeCalc : null;

  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

  // Placeholders + tooltips (Batch 4): every numeric input shows an
  // example value when empty and a short native tooltip (title) that
  // explains the field. The hint paragraph below the field stays as is.
  var PLACEHOLDERS = { price: '25.00', ship: '5.00', tax: '0.00', shipcost: '0.00', cost: '15.00', target: '10.00', 'amz-weight': '8.0', 'amz-inbound': '0.00', 'amz-storage': '0.00' };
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
      ['target', 'Target profit per sale', 0]
    ];
    if (marketplace === 'amazon') {
      fields.push(['amz-weight', 'Shipping weight', 0.1], ['amz-inbound', 'Inbound placement fee per unit', 0], ['amz-storage', 'Storage cost per unit', 0]);
    }
    return fields;
  }

  function validateField(root, p, spec) {
    var el = root.querySelector('#' + p + '-' + spec[0]);
    var err = root.querySelector('#' + p + '-' + spec[0] + '-err');
    if (!el || !err) return true;
    var field = el.closest ? el.closest('.field') : null;
    var raw = el.value;
    var msg = '';
    if (el.validity && el.validity.badInput) msg = spec[1] + ': enter a valid number.';
    else if (raw === '' || raw === null) msg = spec[1] + ': enter a number (' + (spec[2] > 0 ? 'at least ' + spec[2] : '$0 or more') + ').';
    else if (isNaN(parseFloat(raw))) msg = spec[1] + ': enter a valid number.';
    else if (parseFloat(raw) < spec[2]) msg = spec[1] + ': enter ' + (spec[2] > 0 ? spec[2] + ' or more' : '$0 or more') + ' — negative amounts are not allowed.';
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

  function validateAll(root, p, marketplace) {
    var ok = true;
    numericFields(marketplace).forEach(function (spec) {
      if (!validateField(root, p, spec)) ok = false;
    });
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
    lines.push('You keep (revenue − fees): ' + FC.money(result.revenue - result.totalFees));
    lines.push('Gross profit (revenue − item cost − shipping cost): ' + FC.money(result.grossProfit));
    lines.push('Net profit (after shipping + item cost): ' + FC.money(result.netProfit));
    lines.push('Profit margin: ' + result.marginPct.toFixed(1) + '%');
    lines.push('ROI: ' + (result.roiPct === null ? '—' : result.roiPct.toFixed(1) + '%'));
    lines.push('Fees last checked 10 December 2026. https://feecalculator.github.io/fee-calculator/');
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
    rows.push(['You keep (revenue - fees)', FC.money(result.revenue - result.totalFees)]);
    rows.push(['Gross profit', FC.money(result.grossProfit)]);
    rows.push(['Net profit', FC.money(result.netProfit)]);
    rows.push(['Profit margin', result.marginPct.toFixed(1) + '%']);
    rows.push(['ROI', result.roiPct === null ? '—' : result.roiPct.toFixed(1) + '%']);
    rows.push(['Fees last checked', '10 December 2026']);
    return csvRowsToText(rows);
  }
  function csvForHistory(entries) {
    var rows = [['Date', 'Mode', 'Price', 'Shipping charged', 'eBay fees', 'eBay net', 'eBay margin', 'Etsy fees', 'Etsy net', 'Etsy margin', 'Amazon fees', 'Amazon net', 'Amazon margin']];
    entries.forEach(function (e) {
      var r = e.results || {};
      function cell(mp) { var x = r[mp]; return x ? [FC.money(x.fees), FC.money(x.net), x.margin.toFixed(1) + '%'] : ['', '', '']; }
      rows.push([fmtDate(e.ts), e.mode, FC.money(e.price), FC.money(e.ship)].concat(cell('ebay'), cell('etsy'), cell('amazon')));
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
  var PARAM_NUMS = ['price', 'ship', 'tax', 'shipcost', 'cost', 'target', 'inbound', 'storage'];
  var PARAM_ENUMS = {
    store: ['none', 'basic'],
    trp: ['0', '1'],
    ads: ['none', 'under10k', 'over10k'],
    tier: ['small_standard', 'large_standard', 'small_bulky', 'large_bulky', 'extra_large'],
    plan: ['professional', 'individual']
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
    }
    return base.split('#')[0] + '?' + p.toString();
  }
  function applyUrlParams(state, params, mode, marketplace) {
    if (!params || !Object.keys(params).length) return;
    if (params.price !== undefined) state.price = params.price;
    if (params.ship !== undefined) state.shippingCharged = params.ship;
    if (params.tax !== undefined) state.tax = params.tax;
    if (params.shipcost !== undefined) state.shippingCost = params.shipcost;
    if (params.cost !== undefined) state.itemCost = params.cost;
    if (params.target !== undefined) state.targetProfit = params.target;
    // Compare mode keeps settings in sub-objects; single mode flat.
    var ebay = mode === 'compare' ? state.ebay : (marketplace === 'ebay' ? state : null);
    var etsy = mode === 'compare' ? state.etsy : (marketplace === 'etsy' ? state : null);
    var amazon = mode === 'compare' ? state.amazon : (marketplace === 'amazon' ? state : null);
    if (ebay) {
      if (params.ecat && DATA.ebay.categories.some(function (c) { return c.id === params.ecat; })) ebay.categoryId = params.ecat;
      if (params.store) ebay.store = params.store;
      if (params.trp !== undefined) ebay.topRatedPlus = params.trp === '1';
    }
    if (etsy && params.ads) etsy.offsiteAds = params.ads;
    if (amazon) {
      if (params.acat && DATA.amazon.referral_fee.categories.some(function (c) { return c.id === params.acat; })) amazon.categoryId = params.acat;
      if (params.tier) amazon.sizeTier = params.tier;
      if (params.weight !== undefined) amazon.weightOz = params.weight;
      if (params.plan) amazon.plan = params.plan;
      if (params.inbound !== undefined) amazon.inboundPerUnit = params.inbound;
      if (params.storage !== undefined) amazon.storagePerUnit = params.storage;
    }
  }
  function updateCalcLink(state, mode, marketplace) {
    try {
      var btn = document.querySelector('[data-share-calc-link]');
      if (btn) btn.setAttribute('data-share-calc-link', buildCalcLink(state, mode, marketplace));
    } catch (e) { /* never throw */ }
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

  function commonInputs(p, v) {
    return '<fieldset><legend>Your sale</legend>' +
      '<div class="grid-2">' +
      numInput(p + '-price', 'Selling price (USD)', v.price, '0.01', 0, 'The price the buyer pays for the item.') +
      numInput(p + '-ship', 'Shipping charged to buyer (USD)', v.shippingCharged, '0.01', 0, 'What you charge the buyer for shipping. $0 = free shipping.') +
      numInput(p + '-tax', 'Sales tax collected (USD)', v.tax, '0.01', 0, 'Tax you collect. eBay charges its final value fee on tax; Etsy does not (transaction fee), but its processing fee does include tax.') +
      numInput(p + '-shipcost', 'Your actual shipping cost (USD)', v.shippingCost, '0.01', 0, 'What it costs YOU to ship the item (label, packaging, postage).') +
      numInput(p + '-cost', 'Item cost (USD)', v.itemCost, '0.01', 0, 'What you paid for the item (product + any prep). Used for profit and margin only.') +
      numInput(p + '-target', 'Target profit per sale (USD)', v.targetProfit, '0.01', 0, 'Used for reverse pricing: "what price do I need to keep this much?"') +
      '</div></fieldset>';
  }

  function ebaySettings(p, v) {
    var cats = DATA.ebay.categories.map(function (c) { return { value: c.id, label: c.name }; });
    return '<fieldset><legend>eBay settings</legend>' +
      selectInput(p + '-ebay-cat', 'Category', cats, v.categoryId) +
      selectInput(p + '-ebay-store', 'Store', [
        { value: 'none', label: 'No store' },
        { value: 'basic', label: 'Basic store or above ($21.95+/mo)' }
      ], v.store) +
      checkInput(p + '-ebay-trp', 'Top Rated Plus seller', v.topRatedPlus, '10% off the percentage part of the final value fee (US only). Does not reduce the per-order fee.') +
      '<p class="hint">Insertion fees are per listing, not per sale — they are not included. First 250 listings/month are free without a store.</p></fieldset>';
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

  function amazonSettings(p, v) {
    var cats = DATA.amazon.referral_fee.categories.map(function (c) { return { value: c.id, label: c.name }; });
    return '<fieldset><legend>Amazon FBA settings</legend>' +
      selectInput(p + '-amz-cat', 'Category', cats, v.categoryId) +
      selectInput(p + '-amz-tier', 'Package size tier', [
        { value: 'small_standard', label: 'Small standard (up to 16 oz)' },
        { value: 'large_standard', label: 'Large standard (up to 20 lb)' },
        { value: 'small_bulky', label: 'Small bulky (up to 50 lb)' },
        { value: 'large_bulky', label: 'Large bulky (up to 50 lb)' },
        { value: 'extra_large', label: 'Extra-large (over 50 lb)' }
      ], v.sizeTier) +
      numInput(p + '-amz-weight', 'Shipping weight (oz)', v.weightOz, '0.1', 0.1, 'Use the greater of actual weight and dimensional weight (L × W × H ÷ 139). Small standard uses actual weight only.') +
      selectInput(p + '-amz-plan', 'Selling plan', [
        { value: 'professional', label: 'Professional ($39.99/mo — no per-item fee)' },
        { value: 'individual', label: 'Individual ($0.99 per item sold)' }
      ], v.plan) +
      numInput(p + '-amz-inbound', 'Inbound placement fee per unit (USD)', v.inboundPerUnit, '0.01', 0, '$0 for Amazon-optimized splits. $0.14–$1.90 for minimal splits.') +
      numInput(p + '-amz-storage', 'Storage cost per unit (USD)', v.storagePerUnit, '0.01', 0, 'Your per-unit storage allocation. Storage is billed per cubic foot: $0.78 Jan–Sep, $2.40 Oct–Dec.') +
      '</fieldset>';
  }

  function resultCard(result, isBest, key) {
    var rows = result.lines.map(function (l) {
      var cls = l.amount < 0 ? ' class="neg"' : '';
      return '<tr' + cls + '><td>' + esc(l.label) + '<span class="detail">' + esc(l.detail) + '</span></td><td class="amt">' +
        (l.amount < 0 ? '−' : '') + FC.money(Math.abs(l.amount)) + '</td></tr>';
    }).join('');
    var profitCls = result.netProfit >= 0 ? 'pos' : 'neg';
    return '<div class="result-card' + (isBest ? ' best' : '') + '">' +
      (isBest ? '<p class="best-badge">Best net profit</p>' : '') +
      '<h3>' + esc(result.marketplace) + '</h3>' +
      '<table class="breakdown"><tbody>' + rows + '</tbody><tfoot>' +
      '<tr><td>Total fees</td><td class="amt">' + FC.money(result.totalFees) + '</td></tr>' +
      '<tr><td>You keep (revenue − fees)</td><td class="amt">' + FC.money(result.revenue - result.totalFees) + '</td></tr>' +
      '<tr><td>Gross profit (revenue − item cost − shipping cost)</td><td class="amt">' + FC.money(result.grossProfit) + '</td></tr>' +
      '<tr><td>Net profit (after shipping + item cost)</td><td class="amt ' + profitCls + '">' + FC.money(result.netProfit) + '</td></tr>' +
      '<tr><td>Profit margin</td><td class="amt ' + profitCls + '">' + result.marginPct.toFixed(1) + '%</td></tr>' +
      '<tr><td>Return on investment (ROI)</td><td class="amt ' + profitCls + '">' + (result.roiPct === null ? '—' : result.roiPct.toFixed(1) + '%') + '</td></tr>' +
      '</tfoot></table>' +
      '<div class="card-actions"><button type="button" class="btn small secondary" data-act="copy" data-mp="' + esc(key || '') + '">Copy results</button> ' +
      '<button type="button" class="btn small secondary" data-act="csv" data-mp="' + esc(key || '') + '">Export CSV</button></div></div>';
  }

  function solverLines(marketplace, inp) {
    var be = FC.breakEven(marketplace, inp, DATA);
    var rp = FC.reversePrice(marketplace, inp, DATA, +inp.targetProfit || 0);
    var target = +inp.targetProfit || 0;
    var html = '<div class="solver">';
    html += be === null
      ? '<p>Break-even price: <strong>never</strong> — fees and costs exceed the price at any price up to $100,000.</p>'
      : be <= 0.01
      ? '<p>Break-even price: <strong>none</strong> — the shipping charged already covers your costs, so you profit at any list price.</p>'
      : '<p>Break-even price: <strong>' + FC.money(be) + '</strong> — at this list price you make exactly $0.00.</p>';
    html += rp === null
      ? '<p>Price for ' + FC.money(target) + ' profit: <strong>not reachable</strong> up to $100,000.</p>'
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
  function shipHelperHtml(p, initWeight, initTier) {
    var opts = SHIP_TIERS.map(function (t) {
      return '<option value="' + t.value + '"' + (t.value === initTier ? ' selected' : '') + '>' + esc(t.label) + '</option>';
    }).join('');
    return '<section class="ship-helper" aria-label="Shipping cost helper">' +
      '<h3>Shipping cost helper</h3>' +
      '<p>Two things, no guesswork. First, look up the <strong>Amazon FBA fulfilment fee</strong> for a package — that is a marketplace fee from the verified FBA table, already included in the Amazon card, <strong>not</strong> a postage quote. Second, enter <strong>your actual shipping cost</strong> and apply it to the calculator.</p>' +
      '<div class="grid-2">' +
      '<div class="field"><label for="' + p + '-shiphelp-weight">Package shipping weight (oz)</label>' +
      '<input type="number" id="' + p + '-shiphelp-weight" value="' + (initWeight || 8) + '" step="0.1" min="0.1" inputmode="decimal" placeholder="8.0" title="Package shipping weight in ounces — greater of actual weight and dimensional weight.">' +
      '<p class="hint">Greater of actual weight and dimensional weight (L × W × H ÷ 139). Small standard uses actual weight only.</p></div>' +
      '<div class="field"><label for="' + p + '-shiphelp-tier">Package size tier</label><select id="' + p + '-shiphelp-tier">' + opts + '</select></div>' +
      '</div>' +
      '<p class="shiphelp-result" aria-live="polite"></p>' +
      '<div class="field"><label for="' + p + '-shiphelp-cost">Your actual shipping cost (USD)</label>' +
      '<input type="number" id="' + p + '-shiphelp-cost" value="" step="0.01" min="0" inputmode="decimal" placeholder="e.g. 4.75" title="What it costs you to ship the item — label, packaging and postage.">' +
      '<p class="field-error" id="' + p + '-shiphelp-cost-err" role="alert" hidden></p>' +
      '<p class="hint">What it costs YOU to ship the item (label, packaging, postage).</p></div>' +
      '<div class="actions"><button type="button" class="btn secondary" data-act="apply-shipcost">Use this shipping cost in the calculator</button></div>' +
      '<p class="shiphelp-applied hint" aria-live="polite"></p>' +
      '<p class="hint">Carrier rates vary — confirm the exact postage on the carrier\'s site before you list. FeeCalc has no live carrier lookup (carrier rate APIs are paid services), so it never quotes postage.</p>' +
      '</section>';
  }
  function initShipHelper(root, p, getPrice) {
    var weightEl = root.querySelector('#' + p + '-shiphelp-weight');
    var tierEl = root.querySelector('#' + p + '-shiphelp-tier');
    var out = root.querySelector('.shiphelp-result');
    if (!weightEl || !tierEl || !out) return { render: function () {} };
    function render() {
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
        if (costErr) { costErr.textContent = 'Enter a shipping cost of $0 or more.'; costErr.hidden = false; }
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

  function trustBar(marketplace) {
    var links = {
      ebay: '<a href="https://www.ebay.com/help/selling/selling-fees/selling-fees?id=4822" target="_blank" rel="noopener">eBay Selling fees</a> · <a href="https://www.ebay.com/help/selling/selling-fees/store-fees?id=4809" target="_blank" rel="noopener">eBay Store fees</a>',
      etsy: '<a href="https://www.etsy.com/legal/fees/" target="_blank" rel="noopener">Etsy Fees &amp; Payments Policy</a> · <a href="https://www.etsy.com/legal/etsy-payments/" target="_blank" rel="noopener">Etsy Payments Policy</a>',
      amazon: '<a href="https://sell.amazon.com/pricing" target="_blank" rel="noopener">Amazon Selling on Amazon pricing</a> · <a href="https://fbabase.com/amazon-fba-fees/" target="_blank" rel="noopener">FBA fee table (rates as of 8 Aug 2026)</a>'
    };
    var all = links.ebay + ' · ' + links.etsy + ' · ' + links.amazon;
    return '<p class="trust">Fees last checked: <strong>10 December 2026</strong>. Sources: ' + (links[marketplace] || all) + '. ' +
      'FBA fulfilment fees are a planning estimate — verify your exact fee in Seller Central Fee Preview. ' +
      'Full verification record: <a href="../data/fee-verification.md">fee-verification.md</a>.</p>';
  }

  function peakWarning() {
    var now = new Date();
    var m = now.getMonth() + 1, d = now.getDate();
    var inPeak = (m === 10 && d >= 15) || m === 11 || m === 12 || (m === 1 && d <= 14);
    if (!inPeak) return '';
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
      '<button type="button" class="btn" data-act="save">Save this calculation</button></div>' +
      '<ul class="saved-list">' + (list.length ? '' : '<li class="hint">Nothing saved yet. Saved products stay in this browser only — no account, nothing leaves your device.</li>') + '</ul></details>';
    return html;
  }
  function renderSavedList(root, p, applyState) {
    var list = loadSaved();
    var ul = root.querySelector('.saved-list');
    if (!ul) return;
    ul.innerHTML = list.length ? list.map(function (s, i) {
      return '<li><button type="button" class="linklike" data-load="' + i + '">' + esc(s.name) + '</button> ' +
        '<span class="hint">' + FC.money(s.state.price) + ' · ' + esc(s.marketplace) + ' · saved ' + esc(s.savedOn) + '</span> ' +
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
    return mp + ' · ' + FC.money(e.price) + (e.ship ? ' + ' + FC.money(e.ship) + ' ship' : '');
  }
  function histSummary(e) {
    return Object.keys(e.results).map(function (mp) {
      var r = e.results[mp];
      return mpName(mp) + ' fees ' + FC.money(r.fees) + ', net ' + FC.money(r.net) + ', margin ' + r.margin.toFixed(1) + '%';
    }).join(' · ');
  }
  function monthlySummaryHtml(entries) {
    var now = new Date();
    var rows = { ebay: { n: 0, fees: 0, net: 0 }, etsy: { n: 0, fees: 0, net: 0 }, amazon: { n: 0, fees: 0, net: 0 } };
    var any = false;
    entries.forEach(function (e) {
      var d = new Date(e.ts);
      if (d.getFullYear() !== now.getFullYear() || d.getMonth() !== now.getMonth()) return;
      Object.keys(e.results).forEach(function (mp) {
        if (!rows[mp]) return;
        rows[mp].n++; rows[mp].fees += e.results[mp].fees; rows[mp].net += e.results[mp].net; any = true;
      });
    });
    if (!any) return '<p class="hint">No calculations this month yet.</p>';
    var monthName = now.toLocaleString(undefined, { month: 'long', year: 'numeric' });
    var html = '<h4>This month — ' + esc(monthName) + '</h4><table><thead><tr><th>Marketplace</th><th>Calculations</th><th>Total fees</th><th>Total net profit</th></tr></thead><tbody>';
    ['ebay', 'etsy', 'amazon'].forEach(function (mp) {
      var r = rows[mp];
      if (!r.n) return;
      html += '<tr><td>' + mpName(mp) + '</td><td>' + r.n + '</td><td>' + FC.money(r.fees) + '</td><td>' + FC.money(r.net) + '</td></tr>';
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

  /* ---------- Compare mode (home page) ---------- */
  function initCompare(root) {
    var p = 'cmp';
    var state = {
      price: 25, shippingCharged: 5, tax: 0, shippingCost: 0, itemCost: 0, targetProfit: 10,
      ebay: { categoryId: 'most', store: 'none', topRatedPlus: false },
      etsy: { offsiteAds: 'none' },
      amazon: { categoryId: 'most', sizeTier: 'small_standard', weightOz: 8, plan: 'professional', inboundPerUnit: 0, storagePerUnit: 0 }
    };
    // Shareable link (Batch 4): a URL with ?price=… replays that exact
    // calculation on load. Invalid parameters are ignored safely.
    applyUrlParams(state, parseCalcParams(window.location.search), 'compare');
    root.innerHTML =
      '<form class="calc-form" onsubmit="return false;">' + commonInputs(p, state) +
      '<div class="settings-grid">' + ebaySettings(p, state.ebay) + etsySettings(p, state.etsy) + amazonSettings(p, state.amazon) + '</div>' +
      '<div class="actions"><button type="button" class="btn" data-act="example">Load the Etsy $30 example</button> ' +
      '<button type="button" class="btn secondary" data-act="reset">Reset</button> ' +
      '<button type="button" class="btn secondary" data-act="print">Print results</button></div>' +
      '</form>' + peakWarning() +
      '<div class="results-grid" aria-live="polite"></div>' +
      '<div class="solver-wrap"></div>' + shipHelperHtml(p, state.amazon.weightOz, state.amazon.sizeTier) + trustBar() + savedSection(p) + historySection(p, true);

    var shipHelper = initShipHelper(root, p, function () { return state.price; });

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
      state.price = parseFloat(g('price')) || 0;
      state.shippingCharged = parseFloat(g('ship')) || 0;
      state.tax = parseFloat(g('tax')) || 0;
      state.shippingCost = parseFloat(g('shipcost')) || 0;
      state.itemCost = parseFloat(g('cost')) || 0;
      state.targetProfit = parseFloat(g('target')) || 0;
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
    }

    function render() {
      readState();
      validateAll(root, p, 'compare');
      var shared = { price: state.price, shippingCharged: state.shippingCharged, tax: state.tax, shippingCost: state.shippingCost, itemCost: state.itemCost, targetProfit: state.targetProfit };
      var cmp = FC.compareAll({
        ebay: Object.assign({}, shared, state.ebay),
        etsy: Object.assign({}, shared, state.etsy),
        amazon: Object.assign({}, shared, state.amazon)
      }, DATA);
      root._lastResults = { ebay: cmp.ebay, etsy: cmp.etsy, amazon: cmp.amazon, inputs: shared };
      root.querySelector('.results-grid').innerHTML =
        resultCard(cmp.ebay, cmp.best === 'ebay', 'ebay') + resultCard(cmp.etsy, cmp.best === 'etsy', 'etsy') + resultCard(cmp.amazon, cmp.best === 'amazon', 'amazon');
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
      var set = function (id, v) { if (v === undefined || v === null) return; var el = root.querySelector('#' + p + '-' + id); if (el) el.value = v; };
      set('price', s.price); set('ship', s.shippingCharged); set('tax', s.tax);
      set('shipcost', s.shippingCost); set('cost', s.itemCost); set('target', s.targetProfit);
      if (s.ebay) { set('ebay-cat', s.ebay.categoryId); set('ebay-store', s.ebay.store); var trp = root.querySelector('#' + p + '-ebay-trp'); if (trp) trp.checked = !!s.ebay.topRatedPlus; }
      if (s.etsy) set('etsy-ads', s.etsy.offsiteAds);
      if (s.amazon) { set('amz-cat', s.amazon.categoryId); set('amz-tier', s.amazon.sizeTier); set('amz-weight', s.amazon.weightOz); set('amz-plan', s.amazon.plan); set('amz-inbound', s.amazon.inboundPerUnit); set('amz-storage', s.amazon.storagePerUnit); }
      render();
    }

    root.addEventListener('input', function (e) { if (e.target && e.target.closest && e.target.closest('.ship-helper')) return; userTouched = true; render(); });
    root.addEventListener('change', function (e) { if (e.target && e.target.closest && e.target.closest('.ship-helper')) return; userTouched = true; render(); });
    root.querySelector('[data-act="example"]').addEventListener('click', function () {
      applyState({ price: 25, shippingCharged: 5, tax: 0, shippingCost: 0, itemCost: 0, targetProfit: 10, etsy: { offsiteAds: 'none' } });
    });
    root.querySelector('[data-act="reset"]').addEventListener('click', function () {
      applyState({ price: 25, shippingCharged: 5, tax: 0, shippingCost: 0, itemCost: 0, targetProfit: 10,
        ebay: { categoryId: 'most', store: 'none', topRatedPlus: false }, etsy: { offsiteAds: 'none' },
        amazon: { categoryId: 'most', sizeTier: 'small_standard', weightOz: 8, plan: 'professional', inboundPerUnit: 0, storagePerUnit: 0 } });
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
    render();
    renderSavedList(root, p, applyState);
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
  }

  /* ---------- Single-marketplace mode ---------- */
  function initSingle(root, marketplace) {
    var p = 'single';
    var defaults = {
      ebay: { price: 100, shippingCharged: 0, tax: 0, shippingCost: 7, itemCost: 40, targetProfit: 10, categoryId: 'most', store: 'none', topRatedPlus: false },
      etsy: { price: 25, shippingCharged: 5, tax: 0, shippingCost: 0, itemCost: 0, targetProfit: 10, offsiteAds: 'none' },
      amazon: { price: 24.99, shippingCharged: 0, tax: 0, shippingCost: 0, itemCost: 10, targetProfit: 10, categoryId: 'home_kitchen', sizeTier: 'large_standard', weightOz: 19.2, plan: 'professional', inboundPerUnit: 0, storagePerUnit: 0.04 }
    };
    var state = JSON.parse(JSON.stringify(defaults[marketplace]));
    // Shareable link (Batch 4): a URL with ?price=… replays that exact
    // calculation on load. Invalid parameters are ignored safely.
    applyUrlParams(state, parseCalcParams(window.location.search), 'single', marketplace);
    var settingsHtml = marketplace === 'ebay' ? ebaySettings(p, state) : marketplace === 'etsy' ? etsySettings(p, state) : amazonSettings(p, state);
    root.innerHTML =
      '<form class="calc-form" onsubmit="return false;">' + commonInputs(p, state) + settingsHtml +
      '<div class="actions"><button type="button" class="btn" data-act="example">Load the worked example</button> ' +
      '<button type="button" class="btn secondary" data-act="reset">Reset</button> ' +
      '<button type="button" class="btn secondary" data-act="print">Print results</button></div>' +
      '</form>' + (marketplace === 'amazon' ? peakWarning() : '') +
      '<div class="results-grid single" aria-live="polite"></div>' +
      '<div class="solver-wrap"></div>' + shipHelperHtml(p, marketplace === 'amazon' ? state.weightOz : 8, marketplace === 'amazon' ? state.sizeTier : 'small_standard') + trustBar(marketplace) + savedSection(p) + historySection(p, false);

    var shipHelper = initShipHelper(root, p, function () { return state.price; });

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
      state.price = parseFloat(g('price')) || 0;
      state.shippingCharged = parseFloat(g('ship')) || 0;
      state.tax = parseFloat(g('tax')) || 0;
      state.shippingCost = parseFloat(g('shipcost')) || 0;
      state.itemCost = parseFloat(g('cost')) || 0;
      state.targetProfit = parseFloat(g('target')) || 0;
      if (marketplace === 'ebay') {
        state.categoryId = g('ebay-cat'); state.store = g('ebay-store');
        var trp = root.querySelector('#' + p + '-ebay-trp'); state.topRatedPlus = trp ? trp.checked : false;
      }
      if (marketplace === 'etsy') state.offsiteAds = g('etsy-ads');
      if (marketplace === 'amazon') {
        state.categoryId = g('amz-cat'); state.sizeTier = g('amz-tier');
        state.weightOz = parseFloat(g('amz-weight')) || 0; state.plan = g('amz-plan');
        state.inboundPerUnit = parseFloat(g('amz-inbound')) || 0; state.storagePerUnit = parseFloat(g('amz-storage')) || 0;
      }
    }

    function render() {
      readState();
      validateAll(root, p, marketplace);
      var res = marketplace === 'ebay' ? FC.ebayCalc(state, DATA)
        : marketplace === 'etsy' ? FC.etsyCalc(state, DATA)
        : FC.amazonCalc(state, DATA);
      root._lastResults = { inputs: { price: state.price, shippingCharged: state.shippingCharged, tax: state.tax, shippingCost: state.shippingCost, itemCost: state.itemCost, targetProfit: state.targetProfit } };
      root._lastResults[marketplace] = res;
      root.querySelector('.results-grid').innerHTML = resultCard(res, false, marketplace);
      root.querySelector('.solver-wrap').innerHTML = '<h3>Break-even &amp; reverse pricing</h3>' + solverLines(marketplace, state);
      shipHelper.render();
      updateCalcLink(state, 'single', marketplace);
      scheduleLog();
    }

    function applyState(s) {
      if (!s) return;
      userTouched = true;
      var set = function (id, v) { if (v === undefined || v === null) return; var el = root.querySelector('#' + p + '-' + id); if (el) el.value = v; };
      set('price', s.price); set('ship', s.shippingCharged); set('tax', s.tax);
      set('shipcost', s.shippingCost); set('cost', s.itemCost); set('target', s.targetProfit);
      if (marketplace === 'ebay') { set('ebay-cat', s.categoryId); set('ebay-store', s.store); var trp = root.querySelector('#' + p + '-ebay-trp'); if (trp) trp.checked = !!s.topRatedPlus; }
      if (marketplace === 'etsy') set('etsy-ads', s.offsiteAds);
      if (marketplace === 'amazon') { set('amz-cat', s.categoryId); set('amz-tier', s.sizeTier); set('amz-weight', s.weightOz); set('amz-plan', s.plan); set('amz-inbound', s.inboundPerUnit); set('amz-storage', s.storagePerUnit); }
      render();
    }

    root.addEventListener('input', function (e) { if (e.target && e.target.closest && e.target.closest('.ship-helper')) return; userTouched = true; render(); });
    root.addEventListener('change', function (e) { if (e.target && e.target.closest && e.target.closest('.ship-helper')) return; userTouched = true; render(); });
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
    render();
    renderSavedList(root, p, applyState);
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
  }

  /* ---------- Boot ---------- */
  function boot() {
    if (!DATA || !FC) {
      // Fee tables or math failed to load — say so instead of a blank calculator.
      document.querySelectorAll('.calc-app').forEach(function (root) {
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
    // Fee-tracker template download (homepage only, Batch 4 toast).
    document.addEventListener('click', function (e) {
      var a = e.target && e.target.closest ? e.target.closest('a[href$="fee-tracker-template.csv"]') : null;
      if (a) showToast('Template downloading — check your downloads folder');
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
