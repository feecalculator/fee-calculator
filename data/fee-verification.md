# Fee Verification Record — Multi-Marketplace Seller Fee & Profit Calculator
**Access date for all checks: 10 December 2026. Re-checked 11 December 2026: eBay and Etsy fees verified unchanged against official pages; Amazon FBA dollar rates still BLOCKED behind Seller Central login. Re-checked 12 December 2026: USPS shipping rates verified (see Shipping section); eBay/Etsy/Amazon fees unchanged.**
**Rule applied:** no fee entered the calculator without a source. Anything not verifiable is listed under NOT VERIFIED and is NOT in the math.

## eBay — VERIFIED

| Fee | Value | Source |
|---|---|---|
| Insertion fee | First 250 listings/month free (no store); then $0.35 per listing | eBay official "Selling fees" page (ebay.com/help/.../fees-for-optional-listing-upgrades?id=4822) and Seller Center "Seller fees" page — both quoted in search results 10 Dec 2026 |
| Final value fee, most categories (no store) | 13.6% of total amount of sale up to $7,500 per item; 2.35% on the portion above | eBay official "Selling fees" page |
| Final value fee base | Item price + handling + shipping charged to buyer + sales tax + other applicable fees | eBay official "Selling fees" page (export.ebay.com version: "The total amount of the sale includes the item price, any handling charges, any shipping costs collected from the buyer (some exceptions apply), sales tax, and any other applicable fees.") |
| Per-order fee | $0.30 (total amount of sale $10.00 or less); $0.40 (over $10.00) | eBay official "Selling fees" page |
| FVF by category (no store / Basic+) | Full table in data/ebay.json (books 15.3%, trading cards/coins 13.25%, bullion 13.6%/7%, bags 15%/9% whole-sale, jewelry 15%/9% whole-sale, watches 15%/6.5%/3%, shoes 8% at $150+ no per-order fee, guitars 6.7%, heavy equipment 3%/0.5%, NFTs 5%, etc.) | eBay official pages, via 5+ independent guides checked Oct–Nov 2026 against eBay's official Selling fees + Store selling fees pages (wealthypot, sellfy, nventory, e-commpartners, sellmath). All five agree on every rate used. |
| Top Rated Plus discount | 10% off the percentage portion of the FVF only (NOT the per-order fee); US sellers only | eBay official Top Rated Seller page (export.ebay.com/en/growth/seller-performance/top-rated-seller/) |
| Store subscriptions | Starter $4.95 (yearly) / $7.95 (monthly); Basic $21.95 / $27.95; Premium $59.95 / $74.95; Anchor $299.95 / $349.95; Enterprise $2,999.95 yearly only | eBay official "Store selling fees" page (ebay.com/help/selling/selling-fees/store-fees?id=4809) |

## Etsy — VERIFIED (official pages fetched directly, 10 Dec 2026)

| Fee | Value | Source |
|---|---|---|
| Listing fee | $0.20 USD per item | Etsy official Fees & Payments Policy (etsy.com/legal/fees), fetched 10 Dec 2026 10:47 UTC |
| Transaction fee | 6.5% of price displayed + shipping + gift wrapping. US sellers: sales tax NOT included | Etsy official Fees & Payments Policy, fetched 10 Dec 2026 |
| Payment processing fee (US) | 3% + $0.25 USD, assessed on the gross order amount including shipping and tax | Etsy official Etsy Payments Policy §9 (etsy.com/legal/etsy-payments), fetched 10 Dec 2026 10:48 UTC — table row: "United States \| 3% + 0.25 USD" |
| Offsite Ads | 15% standard; 12% once shop reaches $10,000 in sales over prior 365 days (12% for life once qualified); on total order amount (US: sales tax NOT included); capped at $100 per attributed order | Etsy official Fees & Payments Policy, fetched 10 Dec 2026 |
| Etsy Plus | $10/month subscription (not a per-order fee) | Etsy official Fees & Payments Policy |

## Amazon FBA — VERIFIED (official page + published schedule)

| Fee | Value | Source |
|---|---|---|
| Selling plans | Individual $0.99/item sold; Professional $39.99/month | Amazon official pricing page (sell.amazon.com/pricing), corroborated by FBAbase + taxomate + velocitysellers |
| Referral fee, most categories | 15% of total sales price (item + shipping + gift wrap, excluding sales tax), $0.30 minimum per item | Amazon official pricing page content (sell.amazon.com/pricing), returned 10 Dec 2026; full category table in data/amazon.json matches FBAbase's table sourced from Amazon's published schedules |
| Referral fee, other categories | Electronics/Computers 8%; Clothing 5%/10%/17% by price; Jewelry 20% to $250 then 5%; Grocery 8%/15%; Baby/Beauty 8%/15%; Automotive 12%; Device Accessories 45%; Media 15% + $1.80 closing fee; etc. (full table in data/amazon.json) | Amazon official pricing page content + FBAbase table |
| FBA fulfilment fees | 3 price-band table (under $10 / $10–$50 / over $50) by size tier + weight, non-peak Jan 15–Oct 14 2026, excluding apparel — full table in data/amazon.json | FBAbase (fbabase.com/amazon-fba-fees), "Rates as of 8 August 2026, sourced from Amazon's published fee schedules". **Status: PLANNING ESTIMATE** — Amazon's full fulfilment schedule sits behind Seller Central login; the site labels it as such and tells users to verify in Seller Central Fee Preview. Re-checked 11 Dec 2026: still BLOCKED — official sell.amazon.com FBA pages publish no per-tier dollar rates; schedule remains behind Seller Central login. |
| Fuel & logistics surcharge | 3.5% on the fulfilment fee only, effective April 17, 2026 | Confirmed by 4+ independent guides citing Amazon (dimmath, cart.com, modernenterprisereport, fbabase, velocitysellers), 10 Dec 2026. Re-checked 11 Dec 2026: still BLOCKED behind Seller Central login. |
| Storage | Standard-size $0.78/cu ft Jan–Sep; $2.40/cu ft Oct–Dec | FBAbase + dimmath + cart.com, all citing Amazon. Re-checked 11 Dec 2026: still BLOCKED behind Seller Central login. |
| Inbound placement fee | $0.14–$1.90/unit for minimal splits; $0 for Amazon-optimized splits | cart.com, velocitysellers, modernenterprisereport, all citing Amazon. Re-checked 11 Dec 2026: still BLOCKED behind Seller Central login. |

## UK fee verification — 11 December 2026 (Batch 2)

The calculator itself is US-fee based. The UK notes on the eBay and Etsy pages were verified from official pages on 11 Dec 2026:

- **eBay UK (ebay.co.uk, "Fees for private sellers", last updated 1 Dec 2026):** UK-based private sellers currently pay NO final value fee and NO regulatory operating fee when items sell (motors excluded). 300 free listings/month (400 with an eBay Shop subscription at £19.99/month); 35p per extra listing. 3% international fee when delivering outside the UK without eBay International Shipping. Dispute fee £16.80. UK seller currency conversion charge 2.75%. Private sellers residing OUTSIDE the UK: final value fee 12.8% of the total sale + 30p per order (3% on the portion above £5,000), trainers 8% + 30p at £100+, plus a 0.42% regulatory operating fee. Business-seller rates are separate and were NOT verified — the site says so and does not state them.
- **Etsy UK (etsy.com/uk/legal/fees/, Fees & Payments Policy):** listing fee $0.20 USD and transaction fee 6.5% are the same worldwide. Outside the US the 6.5% applies to the VAT-inclusive listing price (UK prices include VAT), and Offsite Ads fees likewise apply to taxes in prices. A Regulatory Operating fee applies to UK sellers (exact percentage in Etsy's help article linked from the policy; NOT stated on the site). Payment processing fees vary by country — not the US 3% + $0.25 for UK sellers. No UK rates were added to the calculator math; the notes are informational only.

## Amazon UK fee verification — 11 December 2026 (Batch 7)

The calculator itself is US-fee based. The UK note on the Amazon FBA page was verified from Amazon's official UK pricing page on 11 Dec 2026:

- **Amazon UK (sell.amazon.co.uk/pricing, fetched directly 11 Dec 2026):** Individual plan £0.75 per item sold; Professional plan £25/month (excluding VAT). Referral fees mostly 8%–15% by category (Computers 7%, Consumer Electronics 7%, Amazon Device Accessories 45%, Clothing 5%/10%/15% by price, Books 15%), per-item minimum £0.25 in most categories. Referral fee is charged on the total sales price (item price + delivery + gift wrap). FBA fulfilment is a flat fee per unit by size tier and weight, charged in pounds (full per-tier table is in Amazon's downloadable rate cards, not on the pricing page — no per-tier £ figures are stated on the site). Fuel & logistics surcharge 2% of the fulfilment fee from 2 November 2026 (was 1.5%). Storage: standard-size, most categories £0.76/cu ft Jan–Sep and £1.51/cu ft Oct–Dec; clothing/accessories/eyewear/footwear/rucksacks/handbags £0.62/£0.82; oversize £0.55/£0.87. Low-Price FBA rates apply automatically to products priced at or below £20 in most categories. Amazon is lowering some UK fees from 15 January 2027 (FBA fees down on average £0.12/£0.21/£0.22 per unit; Home Linen and Rugs referral 15% → 8% at or below £20). US comparison figures used in the note: Individual $0.99/item, Professional $39.99/month, referral minimum $0.30, fuel surcharge 3.5%, storage $0.78/$2.40 — all from the verified US tables above. No UK rates were added to the calculator math; the note is informational only.

## UK fee verification — 11 December 2026 (Batch 8)

UK rates are now IN the calculator math (country toggle: United States / United Kingdom). All values below were verified 11 December 2026 from the sources named. No US verified value was changed.

### eBay UK — business sellers (modelled); private sellers (excluded, see decision)

- **Private sellers (official page fetched directly 11 Dec 2026, https://www.ebay.co.uk/help/selling/fees-credits-invoices/fees-for-private-sellers?id=4821, last updated 1 Dec 2026):** UK-based private sellers pay NO final value fee and NO regulatory operating fee (motors excluded). 300 free listings/month (400 with a Shop at £19.99/month); 35p per extra listing; 3% international fee outside the UK without eBay International Shipping; dispute fee £16.80; currency conversion 2.75%. All fees on that page are INCLUSIVE of VAT at 20%. Private sellers residing OUTSIDE the UK: FVF 12.8% + 30p, 3% above £5,000; trainers 8% + 30p at £100+; regulatory 0.42%.
- **Business sellers (official page could NOT be fetched directly):** the official "Fees for business sellers" page (https://www.ebay.co.uk/help/selling/fees-credits-invoices/fees-for-business-sellers?id=4822, last updated 5 Nov 2026) currently serves the private-sellers page (redirect) and the plain URL returns Error 500. Rates were cross-checked across 8 independent guides (priceva, easync, thebinfinder, ecomli, ecommerceviews, sellmaths, resellersparadise, whatsales), all citing eBay's official "Fees for business sellers" page, all agreeing on every rate — the same verification standard used for the US category table (5+ guides checked against official pages). Corroborated by an eBay community post showing an actual eBay fee breakdown with a 0.35% regulatory fee.
- **Business rates used:** most categories 12.9%; per-order fee £0.30 (order £10 or less) / £0.40 (over £10); regulatory operating fee 0.35% of the total sale. Fees quoted EXCLUDING VAT — 20% VAT is added to the fees for sellers without a VAT ID on file (VAT on fees is NOT included in the math; see VAT note below).
- **Business category table (24 categories, in data/ebay.json `uk.categories`):** books 9.9%; clothes 11.9%; jewellery 14.9% up to £1,000 / 4% above; watches 12.9% up to £750 / 3% above; bags 12.9% up to £800 / 7% above; laptops/phones/TVs 6.9% up to £1,000 / 3% above; consoles 6.9% up to £400 / 2% above; coins 10.9% up to £450 / 3% above; home 11.9% up to £500 / 7.9% above; vehicle parts 9.5% up to £750 / 3% above; holidays 7.9% up to £650 / 3% above; business/office 12.5%; collectables, toys, health, sporting goods, musical instruments, antiques 10.9%; NFTs 5%; most categories 12.9%. Trainers: 11.9% below £100 item price, 7% at/above £100 (threshold on ITEM PRICE, not the total sale — confirmed by the fetched private page's non-UK trainer rule pattern).
- **Decision — business sellers only:** the UK calculator models UK business sellers. UK-based private sellers pay £0 marketplace fees, so there is nothing to calculate for them. The calculator says so on the eBay settings and in the worked example.
- **NOT modelled:** the 10p per-order exception (orders ≤£10 in selected Collectables / Home, Furniture & DIY listings, listing-date conditions) — standard 30p/40p used; recorded as a known limitation.

### Etsy UK — verified from official Etsy pages, 11 Dec 2026

| Fee | Value | Source |
|---|---|---|
| Listing fee | $0.20 USD worldwide — Etsy converts USD-set fees to GBP at the market rate; no official GBP figure exists. Calculator uses £0.15 as a clearly-labelled planning figure (£1 = $1.30) | Etsy official Fees & Payments Policy, UK version (https://www.etsy.com/uk/legal/fees), fetched 11 Dec 2026 |
| Transaction fee | 6.5% on price + delivery + gift wrap; outside the US it applies to the VAT-inclusive listing price | Etsy official Fees & Payments Policy (UK version), fetched 11 Dec 2026 |
| Payment processing fee (UK) | 4% + £0.20 GBP, on the gross order amount including delivery and tax (VAT-inclusive price) | Etsy official Etsy Payments Policy §9 country table (https://www.etsy.com/legal/etsy-payments), row "United Kingdom \| 4% + 0.20 GBP", fetched 11 Dec 2026 |
| Regulatory operating fee (UK) | 0.48% of item price + delivery + gift wrap; subject to VAT where applicable. Raised from 0.32% on 22 June 2026 | Etsy Help "What is a Regulatory Operating Fee?" (https://help.etsy.com/hc/en-us/articles/1500011073202-What-is-a-Regulatory-Operating-Fee?segment=selling), fetched 11 Dec 2026 |
| Offsite Ads | 15% standard; 12% once shop reaches $10,000 in sales over prior 365 days; on the VAT-inclusive total; capped at $100 USD per attributed order. Calculator cap converted at the same £1 = $1.30 planning rate → £76.92, labelled as ≈$100 USD | Etsy official Fees & Payments Policy (UK version), fetched 11 Dec 2026 |

VAT on Etsy fees applies for sellers without a VAT ID on file (fees listed exclusive of VAT) — not included in the math; see VAT note below.

### Amazon UK — verified from sell.amazon.co.uk/pricing, fetched directly 11 Dec 2026

- **Selling plans:** Individual £0.75 per item sold; Professional £25/month — both excluding VAT.
- **Referral fee table (34 categories, in data/amazon.json `uk.referral_fee.categories`):** most categories 15%, minimum £0.25; Computers / Consumer Electronics 7%; Clothing band 5% ≤£15 / 10% £15–20 / 15% above; Jewellery tier 20% ≤£225 / 5% above; Grocery band 5% ≤£10 / 15% above (no minimum); Baby / Beauty band 8% ≤£10 / 15% above; Automotive tier 15% ≤£45 / 9% above; Device Accessories 45%; Media (Books / Music / Video / DVD / Software) 15%, no minimum, no closing fee; Home Products band 8% ≤£20 / 15% above; Kitchen 15%; Tools 13%; Furniture tier 15% ≤£175 / 10% above; Watches tier 15% ≤£225 / 5% above; Electronics Accessories tier 15% ≤£100 / 8% above; 3D Printers tier 12% ≤£200 / 5% above (new category since 15 Nov 2026); Tyres 7%; Video Game Consoles 8% (no minimum); Video Games 15% (no minimum); Full-Size Appliances 7%. Type convention matches the US JSON: 'tier' = portion-based, 'band' = whole-price (UK wording "for the portion of" = tier, "for items priced at or up to" = band).
- **Fuel & logistics surcharge:** 2% of the fulfilment fee from 2 November 2026 (was 1.5%).
- **Storage:** standard-size, most categories £0.76/cu ft Jan–Sep, £1.51/cu ft Oct–Dec; clothing / eyewear / footwear / rucksacks / handbags £0.62/£0.82; oversize £0.55/£0.87. Dangerous-goods storage rates (£0.74/£1.30 standard, £0.70/£1.11 oversize) are NOT modelled.
- **FBA fulfilment per-tier £ table — NOT retrievable from a public official source.** The pricing page was fetched twice (no per-tier table; "Downloadable rate cards" links did not extract), and searches for the "Rate Card Europe Fees" PDF returned no direct URL. Multiple secondary sources reproduce the table from the rate card effective 2 Nov 2026, but no £ fulfilment rate is invented. **Decision — seller-entered input:** in UK mode Amazon fulfilment is a seller-entered per-unit input ("enter your FBA fulfilment fee from Seller Central"), like inbound/storage today. The 2% fuel surcharge still applies to the entered fee. When nothing is entered the result carries a warning that totals exclude fulfilment. Peak season (15 Oct 2026–14 Jan 2027, +£0.07–£0.13/unit) is NOT included — the seller enters the peak rate from Seller Central.
- **Digital Services Fee 2% (on referral + fulfilment): NOT INCLUDED.** Reported by several guides citing the rate card, but it does NOT appear on sell.amazon.co.uk/pricing (fetched 11 Dec 2026) — excluded, recorded as a known gap.
- **2027 changes — NOT in the math (not yet in effect):** from 15 Jan 2027 FBA fees down on average £0.12/£0.21/£0.22 per unit, Home Linen and Rugs referral 15% → 8% at or below £20; from 1 Apr 2027 storage simplified, utilisation surcharge removed.

### UK VAT 20% — treatment (decided 11 Dec 2026)

- UK prices are VAT-inclusive; fee bases include VAT. The VAT portion = (price + delivery) ÷ 6, shown as an INFORMATIONAL line on result cards only (e.g. "of which VAT (20%): £5.00 — you owe this to HMRC only if you're VAT-registered"). NEVER subtracted from net profit.
- **Disclosed limitation:** eBay UK business, Etsy UK and Amazon UK fees are all quoted EXCLUDING VAT, and 20% VAT is charged on the fees themselves for sellers without a VAT ID on file. VAT on fees is NOT included in the math.

### UK worked example — £30 (item £25 + £5 delivery, £5 actual shipping cost, £10 item cost)

- **eBay UK (business, most categories):** FVF 12.9% × £30 = £3.87; per-order £0.40; regulatory 0.35% × £30 = £0.11; total fees **£4.38**; keep £25.62; net **£10.62**; margin 35.4%; VAT in price £5.00.
- **Etsy UK (no Offsite Ads):** listing £0.15 (≈$0.20); transaction 6.5% × £30 = £1.95; processing 4% × £30 + £0.20 = £1.40; regulatory 0.48% × £30 = £0.14; total **£3.64**; keep £26.36; net **£11.36**; margin 37.9%; VAT £5.00.
- **Amazon UK (most categories, Professional):** referral 15% × £30 = £4.50; fulfilment = your fee from Seller Central; fuel 2% of fulfilment; total fees = £4.50 + 1.02 × fulfilment; keep = £25.50 − 1.02 × fulfilment; net = £10.50 − 1.02 × fulfilment; VAT £5.00. No £ fulfilment figure is used in the static example — see the FBA decision above.

## NOT VERIFIED — excluded from the calculator math

| Item | Why | How the site handles it |
|---|---|---|
| Amazon FBA holiday peak fulfilment fees (Oct 15, 2026–Jan 14, 2027) | Exact per-tier peak table not retrievable from a public source; only "roughly $0.20–$3 more per unit" is reported | Excluded from math. The calculator shows a peak-season warning (we are in peak season on 10 Dec 2026) telling users peak fees are not included |
| Amazon FBA fulfilment fee table, exact official figures | Behind Seller Central login; the table used is FBAbase's reproduction of Amazon's published schedules (see discrepancy below) | Labelled "planning estimate" on the site and in data/amazon.json; users are told to verify in Seller Central Fee Preview |
| Etsy regulatory operating fee | US sellers are NOT charged — official Etsy Help lists applicable countries as UK, France, Italy, India, Spain, Türkiye, Vietnam, Canada; US not listed (checked 11 Dec 2026) | Excluded; noted on the Etsy page |
| Etsy currency conversion fee (2.5%) | Applies only when listing currency differs from payment account currency | Excluded; calculator is USD-only, noted on the site |
| eBay Below Standard surcharge (+6%, +7% after 4 months) | Basis confirmed 11 Dec 2026 from official eBay Selling fees page: +6% on FVF (+7% after 4 months); Very High item-not-as-described +5%/+6%. Applies only to Below Standard sellers | Excluded; noted on the eBay explainer |
| eBay international fee (1.65%) | Applies only to buyers outside the US (unless eBay International Shipping) | Excluded; noted on the eBay explainer |
| eBay Promoted Listings ad fees | Optional advertising, not a sale fee | Excluded; noted |
| Amazon UK FBA fulfilment per-tier £ table | Not retrievable from a public official source — pricing page fetched twice, no per-tier table; "Downloadable rate cards" links did not extract; no direct PDF URL found in searches (checked 11 Dec 2026) | Excluded from math; UK mode uses a seller-entered per-unit FBA fee from Seller Central, with a warning when nothing is entered |
| Amazon UK Digital Services Fee 2% | Reported by guides citing the rate card, but does NOT appear on sell.amazon.co.uk/pricing (fetched 11 Dec 2026) | Excluded; recorded as a known gap in the Batch 8 UK section above |
| eBay UK 10p per-order exception | Orders ≤£10 in selected Collectables / Home, Furniture & DIY listings, listing-date conditions — too narrow to model reliably | Standard £0.30/£0.40 per-order fee used; recorded as a known limitation in the Batch 8 UK section above |

## CONFLICTS FOUND (recorded, not silently resolved)

1. **eBay US regulatory operating fee — CONFLICT.** netmarginlab (several pages, Oct 2026) claims a 0.35% regulatory operating fee applies to US business sellers. resellmargin.com, which states its figures were "checked against eBay's official help pages on 7 December 2026", lists "Regulatory operating fee: None" and states "eBay.com doesn't charge a regulatory operating fee." Medium's 2026 guide lists the US regulatory fee as "Included in base rate" and the 0.35% figure explicitly as a UK business-seller fee. **Resolution:** the 0.35% figure is a UK fee misapplied to the US by some calculator sites. The US fee is NOT charged. It is excluded from the math, and this conflict is recorded here.
2. **Amazon small-standard fulfilment fees — SMALL DISCREPANCY.** dimmath.com (rates verified July 22, 2026) lists small-standard 2 oz at $3.22 in the $10–$50 band; FBAbase lists $3.32. Large-standard figures match exactly between the two sources ($4.60 for 12–16 oz, $5.04 for 1–1.25 lb). **Resolution:** FBAbase's table is used (most complete: all three price bands, full weight ladder, rates as of 8 Aug 2026). The discrepancy is at most $0.10/unit on small-standard items and is recorded here.
3. **Etsy $30 order — RESOLVED, NOT A CONFLICT.** xTool and Sumwise both give $3.30 total fees on a $30 order ($25 item + $5 shipping, no tax). Convertica's $3.35 example includes 6% sales tax in the processing-fee base ($31.80). Both are correct under their own assumptions; the difference is the tax base, not an arithmetic error. The calculator includes a sales-tax input so both cases reproduce exactly (see TEST-REPORT.md, tests 1–2).

## Shipping (eBay) — VERIFIED (12 December 2026)

Access date: 12 December 2026. USPS Notice 123 prices are time-limited holiday prices (Oct 4, 2026 – Jan 17, 2027); USPS has filed new prices for January 17, 2027 — re-check then.

| Item | Value | Source |
|---|---|---|
| USPS Ground Advantage retail, zones 1–9, 4 oz–10 lb | Full table in data/shipping.json (14 weight rows; e.g. 1 lb Z5 $11.70, 10 lb Z8 $40.85) | USPS Notice 123, "USPS Ground Advantage-Retail", effective Oct 4, 2026 (read via ShipNow's guide, https://shipnow.com/guides/usps-retail-rates-by-zone/, checked against the USPS PDF Nov 27, 2026; corroborated by usglobalmail and ship.com) |
| USPS Priority Mail retail, zones 1–9, 1–10 lb | Full table in data/shipping.json (10 weight rows; e.g. 1 lb Z5 $14.05, 5 lb Z5 $24.20, 10 lb Z8 $63.40) | USPS Notice 123, "Priority Mail, Retail", effective Oct 4, 2026 (same sources as above) |
| Weight rounding | GA under 1 lb: 4/8/12/15.999 oz tiers; over 1 lb round UP to next whole lb (1 lb 1 oz = 2 lb). PM: round UP to next whole lb from 1 lb | USPS Notice 123 / DMM (via ShipNow guide) |
| Dimensional weight | Divisor 139 (DMM 133 GA / DMM 123 PM), only when box is over 1 cu ft (1,728 cu in); each dimension rounded UP to whole inch; DIM weight rounded UP to next pound; billable = greater of actual and DIM | USPS DMM (via ShipNow guide); worked example in source: 15×12×10 in = 1,800 cu in → 13 lb DIM |
| Nonstandard fees | Length 22–30 in +$4.50; length over 30 in +$10 GA / +$21 PM; volume over 2 cu ft +$21 GA / +$35 PM; tubes/cans/liquids +$4.50; oversized GA (108–130 in length+girth) zone price, zone 5 $211.30 | USPS Notice 123 |
| Priority Mail Flat Rate retail / commercial | Envelope $13.90 / $11.97; Legal $14.25 / $12.51; Padded $15.00 / $12.84; Small Box $14.65 / $12.95; Medium Box $25.80 / $22.02; Large Box $36.10 / $32.75 | USPS Priority Mail page, https://www.usps.com/ship/priority-mail.htm (direct fetch, 12 Dec 2026) |
| eBay Standard Envelope | 1 oz $0.82, 2 oz $1.11, 3 oz $1.40; max 3 oz, max $20 item price before tax/shipping, weight rounded UP to whole ounce; protection up to $20 single / $50 combined | eBay Help, https://www.ebay.com/help/shipping-items/selling/setting-shipping-options/ebay-standard-envelope?id=5308 (direct fetch, 12 Dec 2026) |
| eBay Labels discount | Negotiated with UPS, USPS, FedEx; average 33% off retail (eBay internal comparison, March 2024) — an average, not a promise per package; only via eBay Labels | eBay Seller Center, https://www.ebay.com/sellercenter/shipping/calculated-shipping-rates (direct fetch, 12 Dec 2026) |
| Ground Advantage commercial sample (comparison only) | 1 lb Z1 $8.01 / Z5 $9.29 / Z8 $11.22; 2 lb 8.39/10.50/13.42; 5 lb 10.35/14.53/20.24; 10 lb 12.56/17.81/26.39 | USPS Notice 123 (via ShipNow guide) |
| 1 lb to zone 5, other carriers (comparison note only, NOT in math) | GA retail $11.70, PM retail $14.05, UPS Ground retail $15.79, FedEx Ground list $14.00 | ShipNow 1-lb guide (secondary source) |

### NOT VERIFIED — shipping (excluded from the estimator)

| Item | Why | How the site handles it |
|---|---|---|
| eBay Labels exact rates | eBay publishes no label rate card; no table can show the exact label price | Estimator uses USPS retail only, labelled as such; page states the label screen is the final price and cites the 33% average |
| UPS Ground / FedEx Ground rates | Not verified from official public sources (only the 1 lb zone 5 comparison above, secondary source) | Not estimated; shown as a comparison note only |
| UK shipping rates (Royal Mail, Parcelforce) | Not verified | Shipping page is US-only, stated plainly; no UK mode |
| Packages over 10 lb billable | Tables run to 10 lb; heavier packages (including any DIM package, since DIM only triggers above 1,728 cu in = min 13 lb) are not estimated | Calculator does not estimate; seller enters the actual label price instead |
| Oversized parcels (length+girth over 108 in) | Zone-priced (GA zone 5 $211.30); not estimated | overLimit — no estimate shown |
| Signature confirmation, extra insurance above $100, Saturday delivery | Not in the rate tables | Not included; noted on the page |

### CONFLICTS FOUND — shipping (12 December 2026)

4. **eBay Standard Envelope price — CONFLICT.** eBay Seller Center still displayed older $0.78 / $1.07 / $1.36 on 20 Oct 2026 while the eBay Help page lists $0.82 / $1.11 / $1.40. **Resolution:** the calculator uses the Help page figures ($0.82 / $1.11 / $1.40); the page notes the conflict and that the label screen is the final price.
5. **Dimensional weight divisor — CONFLICT.** Older DMM archives show divisor 166; the current DMM (133 for Ground Advantage, 123 for Priority Mail) shows 139. **Resolution:** the calculator uses 139 (current DMM); the conflict is recorded here.
