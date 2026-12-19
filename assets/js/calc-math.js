/* Fee & profit math — pure functions, no DOM.
   Works in the browser (global FeeCalc) and in Node (module.exports).
   All money is rounded to the cent per fee line, then lines are summed —
   the way the marketplaces present fees.
   Country support (Batch 8): calc functions take inp.country ('us'
   default, 'uk') and select the UK tables in data/*.json when 'uk'.
   Each calc sets the display currency from the country, so money() and
   describeBands() render £ in UK mode and $ in US mode. */
var FeeCalc = (function () {
  'use strict';

  function round2(n) {
    // Half-up to the cent, with a tiny epsilon against float error.
    return Math.round((n + 1e-9) * 100) / 100;
  }

  // Display currency. The calc functions set it from inp.country on
  // every call, so a UK calculation always renders £ and a US one $ —
  // callers never have to set it first. The UI also sets it directly
  // on the country toggle so copy text, charts and solver lines render
  // in the right currency before the first recompute.
  var currencySymbol = '$';
  function setCurrency(sym) { currencySymbol = (sym === '£') ? '£' : '$'; }
  function getCurrency() { return currencySymbol; }

  function money(n, sym) {
    return (sym || currencySymbol) + round2(n).toFixed(2);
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
        parts.push(pct + ' up to ' + currencySymbol + bands[i].up_to.toLocaleString('en-US'));
      }
    }
    return parts.join(', ');
  }

  // 'us' unless inp.country is exactly 'uk'.
  function countryOf(inp) { return (inp && inp.country === 'uk') ? 'uk' : 'us'; }

  // VAT portion of a VAT-inclusive UK price: the price already includes
  // 20% VAT, so the VAT in it is (price / 1.2) * 0.2 = price / 6.
  // Informational only — never subtracted from profit.
  function vatAmount(price, ship) { return round2(((+price || 0) + (+ship || 0)) / 6); }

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
    var denom = (itemCost + shippingCost > 0) ? round2(itemCost + shippingCost + totalFees) : 0;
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
    var size = inp.storageSize === 'oversize' ? 'oversize' : (inp.storageSize === 'clothing' ? 'clothing' : 'standard');
    var season = inp.storageSeason === 'oct_dec' ? 'oct_dec' : 'jan_sep';
    // Rate keys differ by size class: standard_size_*, oversize_*,
    // clothing_* (UK only — clothing, eyewear, footwear, rucksacks &
    // handbags). A missing key means that size class has no rate in
    // this country's table, so the caller falls back to the seller's
    // per-unit storage input.
    var prefix = size === 'oversize' ? 'oversize' : (size === 'clothing' ? 'clothing' : 'standard_size');
    var key = prefix + '_' + season + '_per_cuft';
    var sizeLabel = size === 'oversize' ? 'oversize' : (size === 'clothing' ? 'clothing, eyewear, footwear, rucksacks & handbags' : 'standard');
    var rate = fees ? fees[key] : 0;
    if (!(rate > 0)) return null;
    var cuFt = L * W * H / 1728;
    var amount = round2(cuFt * rate);
    return {
      cuFt: round2(cuFt), rate: rate, amount: amount,
      detail: cuFt.toFixed(2) + ' cu ft × ' + money(rate) + '/cu ft (' + (season === 'oct_dec' ? 'Oct–Dec' : 'Jan–Sep') + ', ' + sizeLabel + '-size) — per unit, per month. Storage is billed monthly on total inventory volume; this is one unit\'s share.'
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

  /* ---------------- eBay ----------------
     US: category FVF table (no-store / Basic store) + per-order fee,
     Top Rated Plus 10% off the percentage fee (US only).
     UK (Batch 8): BUSINESS sellers only — UK-based private sellers pay
     no final value fee and no regulatory operating fee, so there is
     nothing to calculate for them. One FVF table (no store distinction)
     + per-order fee + 0.35% regulatory operating fee. No sales-tax
     input in UK mode: UK prices are VAT-inclusive, so the tax is
     already inside the price and inp.tax is ignored. */
  function ebayCalc(inp, data) {
    var d = data.ebay;
    var uk = countryOf(inp) === 'uk';
    setCurrency(uk ? '£' : '$');
    var price = +inp.price || 0, ship = +inp.shippingCharged || 0, tax = uk ? 0 : (+inp.tax || 0);
    var shipCost = +inp.shippingCost || 0, itemCost = +inp.itemCost || 0;
    var base = round2(price + ship + tax);
    var cats = uk ? d.uk.categories : d.categories;
    var cat = null;
    for (var i = 0; i < cats.length; i++) {
      if (cats[i].id === inp.categoryId) { cat = cats[i]; break; }
    }
    if (!cat) cat = cats[0];
    var table = uk ? cat.table : (inp.store === 'basic' ? cat.basic : cat.no_store);
    var po = uk ? d.uk.per_order_fee : d.per_order_fee;
    var poDetail = base <= 10
      ? money(po.at_or_under_10) + ' (order ' + money(10).replace(/\.00$/, '') + ' or less)'
      : money(po.over_10) + ' (order over ' + money(10).replace(/\.00$/, '') + ')';
    var lines = [];
    var fvfPct, rateDesc;
    var customFvf = customRate(inp.customRates, 'ebayFvf');

    if (customFvf !== null) {
      // Custom rate replaces the category/store FVF table entirely
      // (flat rate on the same base); the per-order fee still applies.
      // The UI labels this result "Custom rates in use — not official rates".
      fvfPct = round2(base * customFvf);
      lines.push({ label: 'Final value fee', detail: 'Custom rate ' + (customFvf * 100).toFixed(customFvf * 100 % 1 ? 2 : 0) + '% of ' + money(base) + ' — not the official rate (official: ' + (uk ? '12.9% most categories, UK business' : '13.6% most categories, no store') + '). Category/store rules not applied.', amount: fvfPct });
      lines.push({ label: 'Per-order fee', detail: poDetail, amount: base <= 10 ? po.at_or_under_10 : po.over_10 });
    } else if (table.type === 'shoes') {
      // US: threshold on the total amount of the sale. UK (trainers):
      // the threshold is on the ITEM PRICE alone (eBay UK: "when the
      // selling price (per item) is £100 or more"), and the 7% applies
      // to the whole sale.
      var thrBase = table.threshold_basis === 'item_price' ? price : base;
      if (thrBase >= table.threshold) {
        fvfPct = base * table.rate_at_or_above;
        rateDesc = (table.rate_at_or_above * 100) + '% (' + (uk ? 'item price ' : 'sale ') + money(table.threshold).replace(/\.00$/, '') + '+' + (uk ? '' : ', no per-order fee') + ')';
        lines.push({ label: 'Final value fee', detail: rateDesc, amount: round2(fvfPct) });
        // UK trainers: the per-order fee still applies at/above £100
        // (the non-UK rule is "8% + 30p"). US shoes at $150+ pay no
        // per-order fee, so the line is UK-only here.
        if (uk) lines.push({ label: 'Per-order fee', detail: poDetail, amount: base <= 10 ? po.at_or_under_10 : po.over_10 });
      } else {
        fvfPct = tieredFee(base, table.below.bands);
        rateDesc = describeBands(table.below.bands);
        lines.push({ label: 'Final value fee', detail: rateDesc, amount: round2(fvfPct) });
        lines.push({ label: 'Per-order fee', detail: poDetail, amount: base <= 10 ? po.at_or_under_10 : po.over_10 });
      }
    } else {
      fvfPct = table.type === 'tiered' ? tieredFee(base, table.bands) : wholeFee(base, table.bands);
      rateDesc = describeBands(table.bands);
      lines.push({ label: 'Final value fee', detail: rateDesc + ' of ' + money(base) + (uk ? ' (UK business seller)' : ''), amount: round2(fvfPct) });
      lines.push({ label: 'Per-order fee', detail: poDetail, amount: base <= 10 ? po.at_or_under_10 : po.over_10 });
    }

    if (inp.topRatedPlus && customFvf === null && !uk) {
      // Discount is shown as its own negative line; the FVF line keeps its full amount.
      // With a custom rate the discount does not apply — the custom rate
      // already replaces the official percentage fee the discount is on.
      // UK: Top Rated Plus is US-only, so no discount line in UK mode.
      var discount = round2(lines[0].amount * d.top_rated_plus.discount);
      lines.splice(1, 0, { label: 'Top Rated Plus discount (−10%)', detail: '10% off the percentage fee only — not the per-order fee', amount: -discount });
    }

    if (uk) {
      // UK business sellers pay a 0.35% regulatory operating fee on the
      // total amount of the sale, on top of the final value fee.
      var reg = round2(d.uk.regulatory_operating_fee.rate * base);
      lines.push({ label: 'Regulatory operating fee (0.35%)', detail: '0.35% of ' + money(base) + ' (total amount of the sale)', amount: reg });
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
      categoryName: cat.name,
      country: uk ? 'uk' : 'us', currency: uk ? '£' : '$',
      vatAmount: uk ? vatAmount(price, ship) : null
    };
  }

  /* ---------------- Etsy ----------------
     US: $0.20 listing, 6.5% transaction (no sales tax in the base),
     3% + $0.25 processing on the gross amount incl. tax, Offsite Ads
     15%/12% capped at $100.
     UK (Batch 8): same 6.5% transaction fee, but on the VAT-inclusive
     price (UK prices include VAT, so no separate tax input — inp.tax
     is ignored); payment processing 4% + £0.20 on the gross amount;
     a 0.48% regulatory operating fee; Offsite Ads 15%/12% capped at
     $100 USD (≈ £76.92 at the £1 = $1.30 planning rate). The listing
     fee is $0.20 USD worldwide — Etsy converts it to GBP at the market
     rate, so the calculator uses £0.15 as a labelled planning figure. */
  function etsyCalc(inp, data) {
    var d = data.etsy;
    var uk = countryOf(inp) === 'uk';
    setCurrency(uk ? '£' : '$');
    var price = +inp.price || 0, ship = +inp.shippingCharged || 0, tax = uk ? 0 : (+inp.tax || 0);
    var shipCost = +inp.shippingCost || 0, itemCost = +inp.itemCost || 0;
    var lines = [];
    if (uk) {
      lines.push({ label: 'Listing fee', detail: '$0.20 USD, about ' + money(d.uk.listing_fee.amount_gbp_planning) + ' at £1 = $1.30 — Etsy converts at the market rate on the day', amount: d.uk.listing_fee.amount_gbp_planning });
    } else {
      lines.push({ label: 'Listing fee', detail: '$0.20 per item listed', amount: d.listing_fee.amount });
    }
    var transBase = round2(price + ship);
    var customTrans = customRate(inp.customRates, 'etsyTrans');
    var trans = customTrans !== null
      ? round2(customTrans * transBase)
      : round2(d.transaction_fee.rate * transBase);
    lines.push({ label: 'Transaction fee (' + (customTrans !== null ? (customTrans * 100).toFixed(customTrans * 100 % 1 ? 2 : 0) + '% — custom rate, not the official 6.5%' : '6.5%') + ')', detail: (customTrans !== null ? (customTrans * 100).toFixed(customTrans * 100 % 1 ? 2 : 0) + '% of ' : '6.5% of ') + money(transBase) + (uk ? ' (price + delivery; VAT-inclusive)' : ' (price + shipping; US: no sales tax)'), amount: trans });
    var procBase = round2(price + ship + tax);
    var procRate = uk ? d.uk.payment_processing_fee_uk.rate : d.payment_processing_fee_us.rate;
    var procFlat = uk ? d.uk.payment_processing_fee_uk.flat : d.payment_processing_fee_us.flat;
    var proc = round2(procRate * procBase + procFlat);
    var procPct = (procRate * 100).toFixed(procRate * 100 % 1 ? 2 : 0);
    lines.push({ label: 'Payment processing (' + procPct + '% + ' + money(procFlat) + ')', detail: procPct + '% of ' + money(procBase) + (uk ? ' (price + delivery, VAT-inclusive) + ' : ' (price + shipping + tax) + ') + money(procFlat), amount: proc });
    if (uk) {
      var reg = round2(d.uk.regulatory_operating_fee_uk.rate * transBase);
      lines.push({ label: 'Regulatory operating fee (0.48%)', detail: '0.48% of ' + money(transBase) + ' (price + delivery)', amount: reg });
    }
    if (inp.offsiteAds && inp.offsiteAds !== 'none') {
      var rate = inp.offsiteAds === 'over10k' ? d.offsite_ads.at_or_over_10000_last_365_days : d.offsite_ads.under_10000_last_365_days;
      var raw = rate * transBase;
      var cap = uk ? d.uk.offsite_ads.cap_gbp_planning : d.offsite_ads.cap_per_order;
      var capped = raw > cap;
      var off = round2(Math.min(raw, cap));
      lines.push({ label: 'Offsite Ads fee (' + (rate * 100) + '%)', detail: (rate * 100) + '% of ' + money(transBase) + (capped ? (uk ? ' — capped at $100 USD (≈ ' + money(cap) + ' at £1 = $1.30)' : ' — capped at $100 per order') : ''), amount: off });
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
      customRatesActive: customTrans !== null,
      country: uk ? 'uk' : 'us', currency: uk ? '£' : '$',
      vatAmount: uk ? vatAmount(price, ship) : null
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

  /* ---------------- Amazon FBA ----------------
     US: referral table + FBA fulfilment from the verified $ table +
     3.5% fuel surcharge + Individual $0.99 / Professional $39.99.
     UK (Batch 8): referral table from sell.amazon.co.uk/pricing,
     Individual £0.75 / Professional £25 (excl. VAT), 2% fuel surcharge
     since 2 Nov 2026, storage £0.76/£1.51 (standard), £0.55/£0.87
     (oversize), £0.62/£0.82 (clothing etc.). FBA fulfilment is
     SELLER-ENTERED in UK mode: Amazon's per-tier £ table is in its
     downloadable rate card, not on a public page, so no £ fulfilment
     rate is invented — the seller enters the per-unit fee from Seller
     Central Fee Preview (inp.fbaFeePerUnit). When nothing is entered
     the result carries fulfilmentMissing: true and the UI warns that
     the totals exclude fulfilment. */
  function amazonCalc(inp, data) {
    var d = data.amazon;
    var uk = countryOf(inp) === 'uk';
    setCurrency(uk ? '£' : '$');
    var price = +inp.price || 0, ship = +inp.shippingCharged || 0;
    var shipCost = +inp.shippingCost || 0, itemCost = +inp.itemCost || 0;
    var totalSalesPrice = round2(price + ship);
    var cats = uk ? d.uk.referral_fee.categories : d.referral_fee.categories;
    var cat = null;
    for (var i = 0; i < cats.length; i++) {
      if (cats[i].id === inp.categoryId) { cat = cats[i]; break; }
    }
    if (!cat) cat = cats[0];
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
    refDetail += (cat.closing_fee ? ' + ' + money(cat.closing_fee) + ' closing fee' : '') +
      (cat.minimum ? ' (min ' + money(cat.minimum) + ')' : '');
    lines.push({ label: 'Referral fee', detail: refDetail, amount: ref });

    var ff = 0, fulfilmentMissing = false;
    if (uk) {
      // UK fulfilment is seller-entered (see header note above).
      ff = round2(+inp.fbaFeePerUnit || 0);
      if (ff > 0) {
        lines.push({ label: 'FBA fulfilment fee', detail: 'Your entered per-unit fee from Seller Central Fee Preview — Amazon\'s per-tier £ table is in its downloadable rate card, not on a public page', amount: ff });
      } else {
        fulfilmentMissing = true;
      }
      var fuelUk = round2(d.uk.fulfilment_fees.fuel_surcharge.rate * ff);
      if (ff > 0) lines.push({ label: 'Fuel & logistics surcharge (2%)', detail: '2% of the fulfilment fee, since November 2, 2026', amount: fuelUk });
    } else {
      var band = priceBand(price);
      var bandLabel = band === 'under_10' ? 'under $10' : band === '10_to_50' ? '$10–$50' : 'over $50';
      var ffRaw = fulfilmentFee(inp.sizeTier || 'small_standard', +inp.weightOz || 0, band, d.fulfilment_fees.tiers);
      ff = round2(ffRaw);
      var tierName = (d.fulfilment_fees.tiers[inp.sizeTier] || {}).label || inp.sizeTier;
      lines.push({ label: 'FBA fulfilment fee', detail: tierName + ', ' + (+inp.weightOz || 0) + ' oz, ' + bandLabel + ' price band (non-peak rate)', amount: ff });

      var fuel = round2(d.fulfilment_fees.fuel_surcharge.rate * ff);
      lines.push({ label: 'Fuel & logistics surcharge (3.5%)', detail: '3.5% of the fulfilment fee, since April 17, 2026', amount: fuel });
    }

    var plans = uk ? d.uk.selling_plans : d.selling_plans;
    if (inp.plan === 'individual') {
      lines.push({ label: 'Individual selling plan', detail: money(plans.individual_per_item) + ' per item sold' + (uk ? ' (excl. VAT)' : ''), amount: plans.individual_per_item });
    }
    var inbound = round2(+inp.inboundPerUnit || 0);
    if (inbound > 0) lines.push({ label: 'Inbound placement fee', detail: uk ? 'Your entered per-unit fee (check Amazon\'s UK rate card for the per-unit range)' : 'Your entered per-unit fee (minimal splits: $0.14–$1.90; $0 for Amazon-optimized splits)', amount: inbound });
    // Storage: if the seller entered the item's dimensions, the storage
    // fee is computed from the verified per-cu-ft rates; otherwise the
    // seller's per-unit allocation input is used as before.
    var storageFees = uk ? d.uk.fulfilment_fees.storage_fees : d.fulfilment_fees.storage_fees;
    var storageInfo = storageFromDimensions(inp, storageFees);
    if (storageInfo) {
      lines.push({ label: 'Storage (computed from dimensions)', detail: storageInfo.detail, amount: storageInfo.amount });
    } else {
      var storage = round2(+inp.storagePerUnit || 0);
      if (storage > 0) lines.push({ label: 'Storage (your per-unit allocation)', detail: uk ? 'Your entered per-unit storage cost (£0.76/cu ft Jan–Sep, £1.51/cu ft Oct–Dec, standard-size)' : 'Your entered per-unit storage cost ($0.78/cu ft Jan–Sep, $2.40/cu ft Oct–Dec)', amount: storage });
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
      categoryName: cat.name, priceBand: uk ? null : band,
      country: uk ? 'uk' : 'us', currency: uk ? '£' : '$',
      vatAmount: uk ? vatAmount(price, ship) : null,
      fulfilmentMissing: fulfilmentMissing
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
/* Round UP to the cent so the price reaches the target (nearest-cent rounding showed $9.99 for a $10 Amazon target). */ var price = Math.ceil(((lo + hi) / 2) * 100 - 1e-9) / 100; while (price > 0.01 && profitAt(price - 0.01) >= target) price = round2(price - 0.01); while (profitAt(price) < target) price = round2(price + 0.01); return price;
  }

  function breakEven(marketplace, inp, data) { return solvePrice(marketplace, inp, data, 0); }
  function reversePrice(marketplace, inp, data, targetProfit) { return solvePrice(marketplace, inp, data, targetProfit); }

  /* ---------------- eBay shipping (Batch 12) ----------------
     USPS retail estimates (Notice 123, Oct 4 2026 – Jan 17 2027) +
     the seller's own label price. US only — no UK shipping rates are
     verified yet. The estimator's tables run to 10 lb billable weight;
     heavier packages (including any package whose dimensional weight
     pushes it over 10 lb) are NOT estimated — the caller asks for the
     label price instead of guessing. eBay Labels are negotiated and
     unpublished, so every estimate is the RETAIL (Post Office counter)
     price and is labelled as such; the label screen is the final price.
     eBay fees come from ebayCalc with the label + packaging as the
     shipping cost, so the net profit matches the fee calculator. */

  // Billable weight: actual weight vs dimensional weight (divisor 139,
  // only when the box is over 1 cu ft / 1,728 cu in; each side rounded
  // UP to the next whole inch; DIM weight rounded UP to the next pound).
  function shippingBillableWeight(inp) {
    var actualOz = (+inp.weightLb || 0) * 16 + (+inp.weightOz || 0);
    var actualLb = actualOz / 16;
    var L = Math.ceil(+inp.length || 0), W = Math.ceil(+inp.width || 0), H = Math.ceil(+inp.height || 0);
    var volume = (L > 0 && W > 0 && H > 0) ? L * W * H : 0;
    var dimLb = null;
    if (volume > 1728) dimLb = Math.ceil(volume / 139);
    var dimApplies = dimLb !== null && dimLb > actualLb;
    return {
      actualLb: round2(actualLb), actualOz: actualOz,
      length: L, width: W, height: H, volume: volume,
      dimLb: dimLb, dimApplies: dimApplies,
      billableLb: dimApplies ? dimLb : actualLb
    };
  }

  // Table row for a billable weight: Ground Advantage uses 4/8/12/
  // 15.999 oz tiers under 1 lb, then whole pounds rounded up; Priority
  // Mail uses whole pounds rounded up from 1 lb (anything up to 1 lb
  // is the 1 lb price).
  function shippingWeightTier(billableLb, service) {
    if (service === 'pm') return Math.max(1, Math.ceil(billableLb));
    if (billableLb <= 0.25) return '4oz';
    if (billableLb <= 0.5) return '8oz';
    if (billableLb <= 0.75) return '12oz';
    if (billableLb < 1) return '15.999oz';
    return Math.ceil(billableLb);
  }

  // Nonstandard fees (Notice 123): length, volume, irregular shape.
  // Length is the longest side. Volume is the ceiled box volume.
  function shippingNonstandard(inp, service, data) {
    var s = data.shipping;
    var table = service === 'pm' ? s.priority_mail.nonstandard : s.ground_advantage.nonstandard;
    var w = shippingBillableWeight(inp);
    var longest = Math.max(w.length, w.width, w.height);
    var fees = [];
    if (longest > 22 && longest <= 30) fees.push({ label: 'Length over 22 in (up to 30 in)', detail: 'Longest side ' + longest + ' in', amount: table.length_22_30 });
    else if (longest > 30) fees.push({ label: 'Length over 30 in', detail: 'Longest side ' + longest + ' in', amount: table.length_over_30 });
    if (w.volume > 3456) fees.push({ label: 'Volume over 2 cu ft', detail: w.volume.toLocaleString('en-US') + ' cu in', amount: table.volume_over_2cuft });
    if (inp.irregular) fees.push({ label: 'Tube, can or liquid (irregular shape)', detail: 'Cylindrical tube/roll, can, wooden or metal box, or large liquid quantity', amount: table.irregular });
    return fees;
  }

  // Length + girth: girth is twice the two shorter sides. Null when
  // no dimensions are entered.
  function shippingLengthGirth(inp) {
    var w = shippingBillableWeight(inp);
    var sides = [w.length, w.width, w.height].sort(function (a, b) { return a - b; });
    if (!(sides[2] > 0)) return null;
    return sides[2] + 2 * (sides[0] + sides[1]);
  }

  // Marginal (first-band) final value fee rate for the solver. The
  // solver is exact while the fee base stays in the first band; the
  // page verifies by plugging the solved charge back into shippingCalc.
  function ebayMarginalFvfRate(categoryId, store, data) {
    var cats = data.ebay.categories, cat = null;
    for (var i = 0; i < cats.length; i++) if (cats[i].id === categoryId) { cat = cats[i]; break; }
    if (!cat) cat = cats[0];
    var table = store === 'basic' ? cat.basic : cat.no_store;
    if (table.type === 'shoes') return table.below.bands[0].rate;
    return table.bands[0].rate;
  }

  // Shipping charge that leaves exactly `target` net profit:
  //   net = price + ship - (fvfRate x (price + ship + tax) + perOrder)
  //         - itemCost - labelTotal - packaging
  //   ship = [target + fvfRate x (price + tax) + perOrder + itemCost
  //           + labelTotal + packaging - price] / (1 - fvfRate)
  // The per-order fee is $0.40 when the total is over $10, $0.30 at
  // $10 or less — both candidates are computed and the consistent one
  // is used. A negative answer means the target is already met at free
  // shipping, so the charge is $0.00. Known limit: assumes the standard
  // per-order fee (athletic shoes of $150+ pay none).
  function shippingChargeForTarget(o) {
    var rate = +o.fvfRate || 0;
    if (rate >= 1) return null;
    var price = +o.price || 0, tax = +o.tax || 0;
    var fixed = (+o.target || 0) + rate * (price + tax) + (+o.itemCost || 0) + (+o.labelTotal || 0) + (+o.packaging || 0) - price;
    var ship40 = (fixed + 0.40) / (1 - rate);
    var ship30 = (fixed + 0.30) / (1 - rate);
    var ship = ship40;
    if (price + tax + ship40 <= 10) ship = ship30;
    if (price + tax + ship > 10) ship = ship40;
    if (ship < 0) ship = 0;
    return round2(ship);
  }

  // Full shipping calculation. inp: { price, shippingCharged, tax,
  // itemCost, packaging, weightLb, weightOz, length, width, height,
  // irregular, zone (1-9), service ('ga'|'pm'|'flat'|'envelope'|
  // 'manual'), flatSize, labelCost, categoryId, store, topRatedPlus,
  // targetProfit }. Returns the label estimate (or the reason it cannot
  // be estimated), the nonstandard fees, the shipping result, the eBay
  // fee breakdown from ebayCalc, and the charge needed for the target
  // profit. When the label cannot be estimated (overLimit or
  // labelUnknown), ebay/net-profit are null — the page must not show a
  // net profit that excludes the label.
  function shippingCalc(inp, data) {
    var s = data.shipping;
    setCurrency('$');
    var price = +inp.price || 0, ship = +inp.shippingCharged || 0, tax = +inp.tax || 0;
    var itemCost = +inp.itemCost || 0, packaging = +inp.packaging || 0;
    var zone = parseInt(inp.zone, 10);
    if (!(zone >= 1 && zone <= 9)) zone = s.zones.default;
    var service = inp.service || 'ga';
    if (['ga', 'pm', 'flat', 'envelope', 'manual'].indexOf(service) === -1) service = 'ga';
    var w = shippingBillableWeight(inp);
    var warnings = [];
    var labelCost = null, labelDetail = '', labelSource = '';
    var nonstandard = [], nonstandardTotal = 0;
    var overLimit = false, labelUnknown = false;

    var lg = shippingLengthGirth(inp);
    if (lg !== null && lg > 108) {
      overLimit = true;
      warnings.push(service === 'ga'
        ? 'Length + girth is ' + lg + ' in — over 108 in, so this is an Oversized Ground Advantage parcel (108–130 in), priced by zone. Only the zone-5 oversized price ($211.30) is recorded; the estimator cannot price it.'
        : 'Length + girth is ' + lg + ' in — over the 108 in Priority Mail limit. Use another service or get the price at the Post Office.');
    } else if (w.billableLb > s.rules.max_weight_lb) {
      overLimit = true;
      warnings.push('Billable weight ' + w.billableLb + ' lb is over the 70 lb USPS limit for these services.');
    }

    if (!overLimit) {
      if (service === 'ga' || service === 'pm') {
        if (w.billableLb <= 0) {
          labelUnknown = true;
          warnings.push('Enter the package weight to estimate the label.');
        } else if (w.billableLb > s.rules.estimator_max_billable_lb) {
          labelUnknown = true;
          warnings.push('Billable weight ' + (w.dimApplies ? w.dimLb + ' lb (dimensional weight)' : w.billableLb + ' lb') + ' is over this estimator\'s 10 lb table. Enter your actual label price instead of guessing.');
        } else {
          var table = service === 'ga' ? s.ground_advantage.retail : s.priority_mail.retail;
          var tier = shippingWeightTier(w.billableLb, service);
          labelCost = table[String(tier)][zone - 1];
          labelSource = 'retail-estimate';
          labelDetail = (service === 'ga' ? 'USPS Ground Advantage' : 'Priority Mail') + ' retail, ' + (service === 'ga' ? (typeof tier === 'string' ? 'up to ' + tier : tier + ' lb') : tier + ' lb') + ', zone ' + zone + ' (Notice 123, Oct 4 2026 – Jan 17 2027)';
          nonstandard = shippingNonstandard(inp, service, data);
          nonstandard.forEach(function (f) { nonstandardTotal = round2(nonstandardTotal + f.amount); });
        }
      } else if (service === 'flat') {
        var size = inp.flatSize || 'small_box';
        var fr = s.priority_flat_rate[size];
        if (!fr) { fr = s.priority_flat_rate.small_box; size = 'small_box'; }
        if (w.billableLb > s.rules.max_weight_lb) {
          overLimit = true;
          warnings.push('Billable weight is over the 70 lb Flat Rate limit.');
        } else {
          labelCost = fr.retail;
          labelSource = 'flat-rate';
          labelDetail = 'Priority Mail Flat Rate — ' + fr.name + ', retail $' + fr.retail.toFixed(2) + ' (commercial $' + fr.commercial.toFixed(2) + ' online). Weight and zone do not change the price.';
        }
      } else if (service === 'envelope') {
        var totalOz = (+inp.weightLb || 0) * 16 + (+inp.weightOz || 0);
        if (price > s.ebay_standard_envelope.max_item_price) {
          labelUnknown = true;
          warnings.push('eBay Standard Envelope is only for items sold for $20 or less (before tax and shipping). This item is $' + price.toFixed(2) + ' — use a tracked package service.');
        } else if (totalOz > s.ebay_standard_envelope.max_weight_oz) {
          labelUnknown = true;
          warnings.push('eBay Standard Envelope is only for envelopes up to 3 oz. This one is ' + totalOz + ' oz — use a tracked package service.');
        } else if (totalOz <= 0) {
          labelUnknown = true;
          warnings.push('Enter the envelope weight (up to 3 oz) to price the Standard Envelope.');
        } else {
          var ozTier = Math.ceil(totalOz);
          labelCost = s.ebay_standard_envelope.rates[String(ozTier)];
          labelSource = 'standard-envelope';
          labelDetail = 'eBay Standard Envelope, up to ' + ozTier + ' oz — $' + labelCost.toFixed(2) + ' (eBay Help). Flat item, $20 or less, limited tracking inside eBay.';
        }
      } else { // manual
        labelCost = +inp.labelCost || 0;
        if (!(labelCost > 0)) {
          labelUnknown = true;
          warnings.push('Enter the label price you paid (or were quoted) to see the shipping result and net profit.');
        } else {
          labelSource = 'manual';
          labelDetail = 'Your label price — the price on the label screen is the final price.';
        }
      }
    }

    var labelTotal = labelCost === null ? null : round2(labelCost + nonstandardTotal);
    var shippingResult = null, ebay = null, chargeForTarget = null;
    if (!overLimit && !labelUnknown && labelTotal !== null) {
      shippingResult = round2(ship - labelTotal - packaging);
      ebay = ebayCalc({ price: price, shippingCharged: ship, tax: tax, shippingCost: labelTotal + packaging, itemCost: itemCost, categoryId: inp.categoryId || 'most', store: inp.store || 'none', topRatedPlus: !!inp.topRatedPlus, country: 'us' }, data);
      var rate = ebayMarginalFvfRate(inp.categoryId || 'most', inp.store || 'none', data);
      chargeForTarget = shippingChargeForTarget({ price: price, tax: tax, fvfRate: rate, target: +inp.targetProfit || 0, itemCost: itemCost, labelTotal: labelTotal, packaging: packaging });
    }

    return {
      service: service, zone: zone,
      price: price, shippingCharged: ship, tax: tax, itemCost: itemCost, packaging: packaging,
      actualLb: w.actualLb, actualOz: w.actualOz, volume: w.volume,
      length: w.length, width: w.width, height: w.height,
      dimLb: w.dimLb, dimApplies: w.dimApplies, billableLb: w.billableLb,
      weightTier: (service === 'ga' || service === 'pm') && w.billableLb > 0 ? shippingWeightTier(w.billableLb, service) : null,
      lengthGirth: lg,
      labelCost: labelCost, labelSource: labelSource, labelDetail: labelDetail,
      nonstandard: nonstandard, nonstandardTotal: nonstandardTotal,
      labelTotal: labelTotal, labelUnknown: labelUnknown, overLimit: overLimit,
      warnings: warnings,
      shippingResult: shippingResult,
      ebay: ebay,
      chargeForTarget: chargeForTarget,
      targetProfit: +inp.targetProfit || 0
    };
  }

  /* ---------------- Bulk calculator (Batch 6) ----------------
     One row: { marketplace: 'ebay'|'etsy'|'amazon', price,
     shippingCharged, shippingCost, itemCost }. Marketplace-specific
     options are the defaults the single calculators open with (eBay:
     most categories, no store; Etsy: no Offsite Ads; Amazon: most
     categories, small standard 8 oz, Professional plan). Returns the
     same result shape as the single calcs. bulkTotals sums revenue,
     fees and net profit across rows and gives the overall margin. */
  function bulkCalc(row, data, country) {
    var shared = { price: +row.price || 0, shippingCharged: +row.shippingCharged || 0, tax: 0, shippingCost: +row.shippingCost || 0, itemCost: +row.itemCost || 0, targetProfit: 0, adSpend: 0, returnsCost: 0, country: country === 'uk' ? 'uk' : 'us' };
    if (row.marketplace === 'etsy') return etsyCalc(Object.assign({}, shared, { offsiteAds: 'none' }), data);
    if (row.marketplace === 'amazon') return amazonCalc(Object.assign({}, shared, { categoryId: 'most', sizeTier: 'small_standard', weightOz: 8, plan: 'professional', inboundPerUnit: 0, storagePerUnit: 0, fbaFeePerUnit: 0 }), data);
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
    round2: round2, money: money, setCurrency: setCurrency, getCurrency: getCurrency,
    grossProfit: grossProfit, roiPct: roiPct,
    tieredFee: tieredFee, wholeFee: wholeFee, describeBands: describeBands,
    storageFromDimensions: storageFromDimensions, vatAmount: vatAmount, countryOf: countryOf,
    bulkCalc: bulkCalc, bulkTotals: bulkTotals,
    ebayCalc: ebayCalc, etsyCalc: etsyCalc, amazonCalc: amazonCalc,
    priceBand: priceBand, fulfilmentFee: fulfilmentFee,
    breakEven: breakEven, reversePrice: reversePrice, profitAt: profitAt,
    compareAll: compareAll,
    shippingBillableWeight: shippingBillableWeight, shippingWeightTier: shippingWeightTier,
    shippingNonstandard: shippingNonstandard, shippingLengthGirth: shippingLengthGirth,
    shippingCalc: shippingCalc, shippingChargeForTarget: shippingChargeForTarget,
    ebayMarginalFvfRate: ebayMarginalFvfRate
  };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = FeeCalc;
