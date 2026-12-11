/* Fee & profit math — pure functions, no DOM.
   Works in the browser (global FeeCalc) and in Node (module.exports).
   All money is rounded to the cent per fee line, then lines are summed —
   the way the marketplaces present fees. */
var FeeCalc = (function () {
  'use strict';

  function round2(n) {
    // Half-up to the cent, with a tiny epsilon against float error.
    return Math.round((n + 1e-9) * 100) / 100;
  }

  function money(n) {
    return '$' + round2(n).toFixed(2);
  }

  // Portion-based tiers: rate applies to the slice of `base` inside each band.
  // bands: [{up_to: number|null, rate: number}]
  function tieredFee(base, bands) {
    var fee = 0, prev = 0;
    for (var i = 0; i < bands.length; i++) {
      var top = bands[i].up_to === null ? Infinity : bands[i].up_to;
      var slice = Math.max(0, Math.min(base, top) - prev);
      fee += slice * bands[i].rate;
      prev = top;
      if (base <= top) break;
    }
    return fee;
  }

  // Whole-base bands: one rate applies to the whole base, chosen by band.
  function wholeFee(base, bands) {
    for (var i = 0; i < bands.length; i++) {
      if (bands[i].up_to === null || base <= bands[i].up_to) return base * bands[i].rate;
    }
    return 0;
  }

  function describeBands(bands) {
    // Human-readable rate description, e.g. "13.6% up to $7,500, then 2.35% above".
    var parts = [];
    for (var i = 0; i < bands.length; i++) {
      var pct = (bands[i].rate * 100).toFixed(bands[i].rate * 100 % 1 ? 2 : 0) + '%';
      if (bands[i].up_to === null) {
        parts.push(i === 0 ? pct + ' (flat)' : 'then ' + pct + ' above');
      } else {
        parts.push(pct + ' up to $' + bands[i].up_to.toLocaleString('en-US'));
      }
    }
    return parts.join(', ');
  }

  // Gross profit = what is left of the money the buyer paid after the
  // item itself and the shipping you paid for. (Marketplace fees are
  // NOT subtracted here — that is net profit.)
  function grossProfit(revenue, itemCost, shippingCost) {
    return round2(revenue - itemCost - shippingCost);
  }

  // ROI = net profit ÷ money put in (item cost + shipping cost + fees),
  // rounded to one decimal (that is how it is shown). Returns null when
  // nothing was put in (e.g. a $0 sale) — the UI shows "—" instead of
  // a meaningless number.
  function roiPct(netProfit, itemCost, shippingCost, totalFees) {
    var denom = round2(itemCost + shippingCost + totalFees);
    if (denom <= 0) return null;
    return Math.round(netProfit / denom * 1000) / 10;
  }

  // Ad spend and returns/refunds are the seller's own costs, not
  // marketplace fees: they reduce net profit (and margin) but are NOT
  // part of gross profit or total fees. Both default to 0.
  function baseResult(revenue, totalFees, shippingCost, itemCost, adSpend, returnsCost) {
    var ad = round2(+adSpend || 0), ret = round2(+returnsCost || 0);
    var net = round2(revenue - totalFees - shippingCost - itemCost - ad - ret);
    var margin = revenue > 0 ? round2(net / revenue * 100) : 0;
    return { netProfit: net, marginPct: margin, grossProfit: grossProfit(revenue, itemCost, shippingCost), roiPct: roiPct(net, itemCost, shippingCost, totalFees), adSpend: ad, returnsCost: ret };
  }

  /* ---------------- Storage from dimensions (Batch 5) ----------------
     Amazon storage is billed monthly per cubic foot on daily average
     inventory volume — the per-cu-ft rates are already verified in
     data/amazon.json ($0.78 Jan–Sep / $2.40 Oct–Dec standard-size,
     $0.56 / $1.40 oversize). Given an item's dimensions in inches,
     this returns the per-unit monthly storage cost (item volume × rate).
     Returns null when any dimension is missing — the caller then falls
     back to the seller's per-unit storage allocation input. */
  function storageFromDimensions(inp, fees) {
    var L = +inp.storageLength || 0, W = +inp.storageWidth || 0, H = +inp.storageHeight || 0;
    if (!(L > 0 && W > 0 && H > 0)) return null;
    var size = inp.storageSize === 'oversize' ? 'oversize' : 'standard';
    var season = inp.storageSeason === 'oct_dec' ? 'oct_dec' : 'jan_sep';
    var key = size === 'oversize'
      ? (season === 'oct_dec' ? 'oversize_oct_dec_per_cuft' : 'oversize_jan_sep_per_cuft')
      : (season === 'oct_dec' ? 'standard_size_oct_dec_per_cuft' : 'standard_size_jan_sep_per_cuft');
    var rate = fees ? fees[key] : 0;
    if (!(rate > 0)) return null;
    var cuFt = L * W * H / 1728;
    var amount = round2(cuFt * rate);
    return {
      cuFt: round2(cuFt), rate: rate, amount: amount,
      detail: cuFt.toFixed(2) + ' cu ft × ' + money(rate) + '/cu ft (' + (season === 'oct_dec' ? 'Oct–Dec' : 'Jan–Sep') + ', ' + size + '-size) — per unit, per month. Storage is billed monthly on total inventory volume; this is one unit\'s share.'
    };
  }

  /* ---------------- Custom fee rates (Batch 5) ----------------
     Optional seller overrides for "what if" calculations. The official
     rates always stay the default; an override is passed in as
     inp.customRates = { ebayFvf, etsyTrans, amazonRef } (decimals or
     null). The UI must label overridden results "Custom rates in use —
     not official rates" and offer a one-click reset. Overrides are
     never written into the fee tables. */
  function customRate(customRates, key) {
    if (!customRates) return null;
    var v = customRates[key];
    if (v === null || v === undefined || isNaN(+v)) return null;
    v = +v;
    if (v < 0 || v > 1) return null;
    return v;
  }

  /* ---------------- eBay ---------------- */
  function ebayCalc(inp, data) {
    var d = data.ebay;
    var price = +inp.price || 0, ship = +inp.shippingCharged || 0, tax = +inp.tax || 0;
    var shipCost = +inp.shippingCost || 0, itemCost = +inp.itemCost || 0;
    var base = round2(price + ship + tax);
    var cat = null;
    for (var i = 0; i < d.categories.length; i++) {
      if (d.categories[i].id === inp.categoryId) { cat = d.categories[i]; break; }
    }
    if (!cat) cat = d.categories[0];
    var table = inp.store === 'basic' ? cat.basic : cat.no_store;
    var lines = [];
    var fvfPct, rateDesc;
    var customFvf = customRate(inp.customRates, 'ebayFvf');

    if (customFvf !== null) {
      // Custom rate replaces the category/store FVF table entirely
      // (flat rate on the same base); the per-order fee still applies.
      // The UI labels this result "Custom rates in use — not official rates".
      fvfPct = round2(base * customFvf);
      lines.push({ label: 'Final value fee', detail: 'Custom rate ' + (customFvf * 100).toFixed(customFvf * 100 % 1 ? 2 : 0) + '% of ' + money(base) + ' — not the official rate (official: 13.6% most categories, no store). Category/store rules not applied.', amount: fvfPct });
      lines.push({ label: 'Per-order fee', detail: base <= 10 ? '$0.30 (order $10 or less)' : '$0.40 (order over $10)', amount: base <= 10 ? 0.30 : 0.40 });
    } else if (table.type === 'shoes') {
      if (base >= table.threshold) {
        fvfPct = base * table.rate_at_or_above;
        rateDesc = (table.rate_at_or_above * 100) + '% (sale $150+, no per-order fee)';
        lines.push({ label: 'Final value fee', detail: rateDesc, amount: round2(fvfPct) });
      } else {
        fvfPct = tieredFee(base, table.below.bands);
        rateDesc = describeBands(table.below.bands);
        lines.push({ label: 'Final value fee', detail: rateDesc, amount: round2(fvfPct) });
        lines.push({ label: 'Per-order fee', detail: base <= 10 ? '$0.30 (order $10 or less)' : '$0.40 (order over $10)', amount: base <= 10 ? 0.30 : 0.40 });
      }
    } else {
      fvfPct = table.type === 'tiered' ? tieredFee(base, table.bands) : wholeFee(base, table.bands);
      rateDesc = describeBands(table.bands);
      lines.push({ label: 'Final value fee', detail: rateDesc + ' of ' + money(base), amount: round2(fvfPct) });
      lines.push({ label: 'Per-order fee', detail: base <= 10 ? '$0.30 (order $10 or less)' : '$0.40 (order over $10)', amount: base <= 10 ? 0.30 : 0.40 });
    }

    if (inp.topRatedPlus && customFvf === null) {
      // Discount is shown as its own negative line; the FVF line keeps its full amount.
      // With a custom rate the discount does not apply — the custom rate
      // already replaces the official percentage fee the discount is on.
      var discount = round2(lines[0].amount * d.top_rated_plus.discount);
      lines.splice(1, 0, { label: 'Top Rated Plus discount (−10%)', detail: '10% off the percentage fee only — not the per-order fee', amount: -discount });
    }

    var totalFees = round2(lines.reduce(function (s, l) { return s + l.amount; }, 0));
    var revenue = round2(price + ship);
    var r = baseResult(revenue, totalFees, shipCost, itemCost, inp.adSpend, inp.returnsCost);
    return {
      marketplace: 'eBay', lines: lines, totalFees: totalFees, feeBase: base,
      revenue: revenue, netProfit: r.netProfit, marginPct: r.marginPct,
      grossProfit: r.grossProfit, roiPct: r.roiPct,
      shippingCost: shipCost, itemCost: itemCost,
      adSpend: r.adSpend, returnsCost: r.returnsCost,
      customRatesActive: customFvf !== null,
      categoryName: cat.name
    };
  }

  /* ---------------- Etsy ---------------- */
  function etsyCalc(inp, data) {
    var d = data.etsy;
    var price = +inp.price || 0, ship = +inp.shippingCharged || 0, tax = +inp.tax || 0;
    var shipCost = +inp.shippingCost || 0, itemCost = +inp.itemCost || 0;
    var lines = [];
    lines.push({ label: 'Listing fee', detail: '$0.20 per item listed', amount: d.listing_fee.amount });
    var transBase = round2(price + ship);
    var customTrans = customRate(inp.customRates, 'etsyTrans');
    var trans = customTrans !== null
      ? round2(customTrans * transBase)
      : round2(d.transaction_fee.rate * transBase);
    lines.push({ label: 'Transaction fee (' + (customTrans !== null ? (customTrans * 100).toFixed(customTrans * 100 % 1 ? 2 : 0) + '% — custom rate, not the official 6.5%' : '6.5%') + ')', detail: (customTrans !== null ? (customTrans * 100).toFixed(customTrans * 100 % 1 ? 2 : 0) + '% of ' : '6.5% of ') + money(transBase) + ' (price + shipping; US: no sales tax)', amount: trans });
    var procBase = round2(price + ship + tax);
    var proc = round2(d.payment_processing_fee_us.rate * procBase + d.payment_processing_fee_us.flat);
    lines.push({ label: 'Payment processing (3% + $0.25)', detail: '3% of ' + money(procBase) + ' (price + shipping + tax) + $0.25', amount: proc });
    if (inp.offsiteAds && inp.offsiteAds !== 'none') {
      var rate = inp.offsiteAds === 'over10k' ? d.offsite_ads.at_or_over_10000_last_365_days : d.offsite_ads.under_10000_last_365_days;
      var raw = rate * transBase;
      var capped = raw > d.offsite_ads.cap_per_order;
      var off = round2(Math.min(raw, d.offsite_ads.cap_per_order));
      lines.push({ label: 'Offsite Ads fee (' + (rate * 100) + '%)', detail: (rate * 100) + '% of ' + money(transBase) + (capped ? ' — capped at $100 per order' : ''), amount: off });
    }
    var totalFees = round2(lines.reduce(function (s, l) { return s + l.amount; }, 0));
    var revenue = round2(price + ship);
    var r = baseResult(revenue, totalFees, shipCost, itemCost, inp.adSpend, inp.returnsCost);
    return {
      marketplace: 'Etsy', lines: lines, totalFees: totalFees, feeBase: transBase,
      revenue: revenue, netProfit: r.netProfit, marginPct: r.marginPct,
      grossProfit: r.grossProfit, roiPct: r.roiPct,
      shippingCost: shipCost, itemCost: itemCost,
      adSpend: r.adSpend, returnsCost: r.returnsCost,
      customRatesActive: customTrans !== null
    };
  }

  /* ---------------- Amazon FBA ---------------- */
  function priceBand(price) {
    if (price < 10) return 'under_10';
    if (price <= 50) return '10_to_50';
    return 'over_50';
  }

  function fulfilmentFee(tierId, weightOz, band, tiers) {
    var t = tiers[tierId];
    if (!t) return 0;
    if (tierId === 'small_standard' || tierId === 'large_standard') {
      for (var i = 0; i < t.rows.length; i++) {
        if (weightOz <= t.rows[i].max_oz) {
          var row = t.rows[i];
          var fee = row[band];
          if (row.extra_per_4oz_over_48oz && weightOz > 48) {
            fee += row.extra_per_4oz_over_48oz * ((weightOz - 48) / 4);
          }
          return fee;
        }
      }
      // Heavier than the last row: extend the last row's overage rule.
      var last = t.rows[t.rows.length - 1];
      var f = last[band];
      if (last.extra_per_4oz_over_48oz && weightOz > 48) f += last.extra_per_4oz_over_48oz * ((weightOz - 48) / 4);
      return f;
    }
    if (tierId === 'small_bulky' || tierId === 'large_bulky') {
      var overLb = Math.max(0, (weightOz - 16) / 16);
      return t.base_over_1lb[band] + t.extra_per_lb_over_1lb * overLb;
    }
    if (tierId === 'extra_large') {
      var lb = weightOz / 16;
      for (var j = 0; j < t.bands.length; j++) {
        var b = t.bands[j];
        if (b.max_lb === null || lb <= b.max_lb) {
          var fee2 = b[band];
          if (b.extra_per_lb_over_1lb) fee2 += b.extra_per_lb_over_1lb * Math.max(0, lb - 1);
          if (b.extra_per_lb_over_51lb) fee2 += b.extra_per_lb_over_51lb * Math.max(0, lb - 51);
          if (b.extra_per_lb_over_71lb) fee2 += b.extra_per_lb_over_71lb * Math.max(0, lb - 71);
          if (b.extra_per_lb_over_151lb) fee2 += b.extra_per_lb_over_151lb * Math.max(0, lb - 151);
          return fee2;
        }
      }
    }
    return 0;
  }

  function amazonCalc(inp, data) {
    var d = data.amazon;
    var price = +inp.price || 0, ship = +inp.shippingCharged || 0;
    var shipCost = +inp.shippingCost || 0, itemCost = +inp.itemCost || 0;
    var totalSalesPrice = round2(price + ship);
    var cat = null;
    for (var i = 0; i < d.referral_fee.categories.length; i++) {
      if (d.referral_fee.categories[i].id === inp.categoryId) { cat = d.referral_fee.categories[i]; break; }
    }
    if (!cat) cat = d.referral_fee.categories[0];
    var lines = [];

    var refRaw, refDetail;
    var customRef = customRate(inp.customRates, 'amazonRef');
    if (customRef !== null) {
      // Custom rate replaces the category referral table (flat rate on
      // the total sales price); the closing fee and minimum still apply.
      refRaw = customRef * totalSalesPrice;
      refDetail = 'Custom rate ' + (customRef * 100).toFixed(customRef * 100 % 1 ? 2 : 0) + '% of ' + money(totalSalesPrice) + ' — not the official rate (official: 15% most categories).';
    } else {
      refRaw = cat.type === 'tier' ? tieredFee(totalSalesPrice, cat.bands) : wholeFee(totalSalesPrice, cat.bands);
      refDetail = describeBands(cat.bands) + ' of ' + money(totalSalesPrice);
    }
    if (cat.closing_fee) refRaw += cat.closing_fee;
    if (cat.minimum !== null && cat.minimum !== undefined) refRaw = Math.max(refRaw, cat.minimum);
    var ref = round2(refRaw);
    refDetail += (cat.closing_fee ? ' + $1.80 closing fee' : '') +
      (cat.minimum ? ' (min $' + cat.minimum.toFixed(2) + ')' : '');
    lines.push({ label: 'Referral fee', detail: refDetail, amount: ref });

    var band = priceBand(price);
    var bandLabel = band === 'under_10' ? 'under $10' : band === '10_to_50' ? '$10–$50' : 'over $50';
    var ffRaw = fulfilmentFee(inp.sizeTier || 'small_standard', +inp.weightOz || 0, band, d.fulfilment_fees.tiers);
    var ff = round2(ffRaw);
    var tierName = (d.fulfilment_fees.tiers[inp.sizeTier] || {}).label || inp.sizeTier;
    lines.push({ label: 'FBA fulfilment fee', detail: tierName + ', ' + (+inp.weightOz || 0) + ' oz, ' + bandLabel + ' price band (non-peak rate)', amount: ff });

    var fuel = round2(d.fulfilment_fees.fuel_surcharge.rate * ff);
    lines.push({ label: 'Fuel & logistics surcharge (3.5%)', detail: '3.5% of the fulfilment fee, since April 17, 2026', amount: fuel });

    if (inp.plan === 'individual') {
      lines.push({ label: 'Individual selling plan', detail: '$0.99 per item sold', amount: d.selling_plans.individual_per_item });
    }
    var inbound = round2(+inp.inboundPerUnit || 0);
    if (inbound > 0) lines.push({ label: 'Inbound placement fee', detail: 'Your entered per-unit fee (minimal splits: $0.14–$1.90; $0 for Amazon-optimized splits)', amount: inbound });
    // Storage: if the seller entered the item's dimensions, the storage
    // fee is computed from the verified per-cu-ft rates; otherwise the
    // seller's per-unit allocation input is used as before.
    var storageInfo = storageFromDimensions(inp, d.fulfilment_fees.storage_fees);
    if (storageInfo) {
      lines.push({ label: 'Storage (computed from dimensions)', detail: storageInfo.detail, amount: storageInfo.amount });
    } else {
      var storage = round2(+inp.storagePerUnit || 0);
      if (storage > 0) lines.push({ label: 'Storage (your per-unit allocation)', detail: 'Your entered per-unit storage cost ($0.78/cu ft Jan–Sep, $2.40/cu ft Oct–Dec)', amount: storage });
    }

    var totalFees = round2(lines.reduce(function (s, l) { return s + l.amount; }, 0));
    var revenue = round2(price + ship);
    var r = baseResult(revenue, totalFees, shipCost, itemCost, inp.adSpend, inp.returnsCost);
    return {
      marketplace: 'Amazon FBA', lines: lines, totalFees: totalFees, feeBase: totalSalesPrice,
      revenue: revenue, netProfit: r.netProfit, marginPct: r.marginPct,
      grossProfit: r.grossProfit, roiPct: r.roiPct,
      shippingCost: shipCost, itemCost: itemCost,
      adSpend: r.adSpend, returnsCost: r.returnsCost,
      customRatesActive: customRef !== null,
      storageComputed: storageInfo ? { cuFt: storageInfo.cuFt, rate: storageInfo.rate, amount: storageInfo.amount } : null,
      categoryName: cat.name, priceBand: band
    };
  }

  /* ---------------- Solver: break-even & reverse pricing ---------------- */
  function profitAt(marketplace, price, inp, data) {
    var test = {};
    for (var k in inp) test[k] = inp[k];
    test.price = price;
    var res = marketplace === 'ebay' ? ebayCalc(test, data)
      : marketplace === 'etsy' ? etsyCalc(test, data)
      : amazonCalc(test, data);
    return res.netProfit;
  }

  // Bisection: find the price where profit(price) === target.
  // If profit is already >= target at the $0.01 floor (e.g. the shipping
  // charged covers all costs), the floor is returned — that is NOT a true
  // break-even price, and the UI must label it honestly instead of showing
  // $0.01 as a break-even. See solverLines() in calculator.js.
  function solvePrice(marketplace, inp, data, target) {
    var lo = 0.01, hi = 100000;
    if (profitAt(marketplace, hi, inp, data) < target) return null;
    if (profitAt(marketplace, lo, inp, data) >= target) return lo;
    for (var i = 0; i < 80; i++) {
      var mid = (lo + hi) / 2;
      if (profitAt(marketplace, mid, inp, data) < target) lo = mid; else hi = mid;
    }
    return round2((lo + hi) / 2);
  }

  function breakEven(marketplace, inp, data) { return solvePrice(marketplace, inp, data, 0); }
  function reversePrice(marketplace, inp, data, targetProfit) { return solvePrice(marketplace, inp, data, targetProfit); }

  /* ---------------- Bulk calculator (Batch 6) ----------------
     One row: { marketplace: 'ebay'|'etsy'|'amazon', price,
     shippingCharged, shippingCost, itemCost }. Marketplace-specific
     options are the defaults the single calculators open with (eBay:
     most categories, no store; Etsy: no Offsite Ads; Amazon: most
     categories, small standard 8 oz, Professional plan). Returns the
     same result shape as the single calcs. bulkTotals sums revenue,
     fees and net profit across rows and gives the overall margin. */
  function bulkCalc(row, data) {
    var shared = { price: +row.price || 0, shippingCharged: +row.shippingCharged || 0, tax: 0, shippingCost: +row.shippingCost || 0, itemCost: +row.itemCost || 0, targetProfit: 0, adSpend: 0, returnsCost: 0 };
    if (row.marketplace === 'etsy') return etsyCalc(Object.assign({}, shared, { offsiteAds: 'none' }), data);
    if (row.marketplace === 'amazon') return amazonCalc(Object.assign({}, shared, { categoryId: 'most', sizeTier: 'small_standard', weightOz: 8, plan: 'professional', inboundPerUnit: 0, storagePerUnit: 0 }), data);
    return ebayCalc(Object.assign({}, shared, { categoryId: 'most', store: 'none', topRatedPlus: false }), data);
  }
  function bulkTotals(results) {
    var revenue = 0, fees = 0, net = 0;
    results.forEach(function (r) { if (!r) return; revenue += r.revenue; fees += r.totalFees; net += r.netProfit; });
    revenue = round2(revenue); fees = round2(fees); net = round2(net);
    return { revenue: revenue, totalFees: fees, netProfit: net, marginPct: revenue > 0 ? round2(net / revenue * 100) : 0 };
  }

  function compareAll(inp, data) {
    var ebay = ebayCalc(inp.ebay, data);
    var etsy = etsyCalc(inp.etsy, data);
    var amazon = amazonCalc(inp.amazon, data);
    var best = 'ebay';
    if (etsy.netProfit > ebay.netProfit && etsy.netProfit >= amazon.netProfit) best = 'etsy';
    else if (amazon.netProfit > ebay.netProfit && amazon.netProfit > etsy.netProfit) best = 'amazon';
    return { ebay: ebay, etsy: etsy, amazon: amazon, best: best };
  }

  return {
    round2: round2, money: money, grossProfit: grossProfit, roiPct: roiPct,
    tieredFee: tieredFee, wholeFee: wholeFee, describeBands: describeBands,
    storageFromDimensions: storageFromDimensions,
    bulkCalc: bulkCalc, bulkTotals: bulkTotals,
    ebayCalc: ebayCalc, etsyCalc: etsyCalc, amazonCalc: amazonCalc,
    priceBand: priceBand, fulfilmentFee: fulfilmentFee,
    breakEven: breakEven, reversePrice: reversePrice, profitAt: profitAt,
    compareAll: compareAll
  };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = FeeCalc;
