# Design, quote and order demonstration

Open **Design & quote** in the main navigation. This extension connects the existing 3D product illustration to calculated fictional USD pricing, immutable saved quotes and separate simulated orders. It targets the design/quote/order, configuration accuracy, pricing-data and support responsibilities in the [Customer Solutions Developer posting](https://jobs.equest.com/jobs/WI/wausau-supply-co/customer-solutions-developer-499576737.html). It does not claim an Optimizely, EQ/CPQ, M3, Dynamics, EDI or payment integration.

## Interview sequence

1. Choose **Start a quote in 3D**. The base Panel/Sand/Standard design with 20 siding panels, 10 trim boards and four packs totals **$1,203.00 before tax**, including sample delivery.
2. Select Lap Siding and attempt to apply Standard demo width. The fictional scene rule rejects this choice; the last accepted design and pricing remain visible and saving is blocked while choices are unapplied.
3. Select Graphite and Wide demo width. **Apply design & update price** updates both the preview and the calculated sample pricing. With the original quantities, the total is **$803.00**.
4. Change siding quantity to **40**. The sample merchandise subtotal is **$1,158.00** and the 5% volume discount is **$57.90**. Sample delivery produces **$1,185.10**; switching to pickup produces **$1,100.10**. Tax is explicitly not calculated.
5. Name the project and **Save demo quote**. Review its accepted products, quantities, unit prices, discount, fulfillment method and total. **Print quote** provides a focused print layout.
6. **Create simulated order** creates **DEMO-3001**, linked to **QUOTE-001**, with the quoted line quantities and zero units shipped. Open it in the existing Orders experience. Its saved quote remains linked for pricing review.
7. Return to Design & quote. One saved quote and one converted quote produce **100% conversion for this demo session**. The original DEMO-1042 remains unchanged.

For a recovery example, simulate an order-source outage after saving the quote. Creating an order is blocked, the quote is retained, and the message describes how to restore the source through Presenter tools. Restore and retry. Repeated submissions return the same order rather than producing duplicates.

## Presentation shortcuts

- **Color swatches** select the same pending color as the named dropdown. A checkmark and pressed state identify the choice; **Apply design & update price** still validates it before changing the preview or price. Swatches remain approximate.
- **Front view**, **Angled view** and **Detail view** frame the real 3D scene. **More camera controls** reveals incremental rotation, tilt, zoom and reset. Camera buttons are disabled in the static fallback.
- **Load showroom example** validates Lap / Graphite / Wide, then sets 40 siding units, 10 trim boards, four fastener packs, pickup and the project name Showroom refresh. It produces the fictional **$1,100.10 before-tax** total without saving a quote or creating an order. It replaces the current builder inputs; previously saved quotes are preserved.
- The price-change message compares each successful calculation with the previous successful total in this open builder. It includes the baseline and excludes tax; unapplied choices and invalid quantities do not show a new change. The base-to-showroom example decreases by **$102.90**. A change is not a promised discount or a business-savings claim.
- Saved quotes include a small static illustration and summary generated from their saved profile/color/trim. The same illustration prints with the quote and does not follow later draft edits. It uses the existing approximate catalog swatches and does not require WebGL.

## Fictional price book

| Item or rule | Sample value |
|---|---:|
| Panel Siding | $45.00 per panel |
| Lap Siding | $18.00 per piece |
| Graphite finish | +$4.00 per siding unit |
| White finish | +$2.00 per siding unit |
| Sand finish | No sample surcharge |
| Standard / Wide demo trim | $12.00 / $18.00 per board |
| Generic fastener pack | $24.50 per pack |
| At least 40 siding units | 5% off the merchandise subtotal |
| Sample delivery / pickup | $85.00 / $0.00 |
| Tax | Not calculated |

These values are invented for the presentation, not Wausau, Diamond Kote or dealer prices. Catalog names retain their existing manufacturer sources; configuration constraints, sample SKU mappings, geometry and swatches retain their existing illustration boundaries. Pricing version: `SAMPLE-USD-2026-01`. Quantities do not resize the illustration or establish installation coverage.

## Behavior and data boundaries

- `CommerceService` performs decimal arithmetic, quantity and option validation, price calculation, quote saves and order creation in the existing C# WebAssembly runtime. The browser never supplies trusted prices or totals.
- Pricing uses the current accepted configuration or the base configuration. Unapplied or unsupported choices cannot be saved. Siding quantities must be whole numbers from 1–500; trim/pack quantities can be 0–500. Zero-quantity accessories are omitted from the quote.
- A saved quote is an immutable snapshot. Later design changes do not reprice it. The total equals merchandise minus discount plus sample freight, excluding tax. No expiry or price guarantee is implied.
- A save request ID deduplicates repeated saves with the same content; reusing it with different content is rejected. Order conversion is idempotent per quote. At most 50 quotes are retained per run.
- The Northwoods Supply Company dealer can create quotes and orders. Other dealers cannot read its quotes; the support persona can review scoped quotes but cannot submit them. These are executable demo rules, not production authorization.
- New orders are added to the session's simulated source and directory. They use the existing read, validation, snapshot and outage behavior. Existing seeded orders and shipment assignments are preserved. New orders have no shipment, ETA, stock reservation or payment. The seeded delivery example is a separate order.
- Browser-session state survives hash navigation but clears on reset or reload. Run/revision guards reject obsolete actions. No database, HTTP API or persistent business storage was added.
- Saved quote count, summed quoted value, converted-order count and conversion percentage use actual scoped session records. Quoted value includes converted quotes, is before tax and is not revenue. An empty denominator is **Not measured**. These are demonstrations of measurement, not Wausau business outcomes.

## Verification and capture

`CommerceTests.cs` checks exact decimal arithmetic, valid/invalid quantities, accepted-design requirements, immutable quote snapshots, duplicate prevention, new-order/source behavior, original-order preservation, outages, account scope and reset. `commerce.spec.ts` runs the actual compiled service and WebGL scene, verifies the worked price example, exercises the recovery handoff, checks the static preview, keyboard use, responsive themes and print layout.

The standard screenshots and live smoke now include the workflow. `node scripts/capture-commerce.mjs` captures focused light/dark screens and phone/tablet layouts; pass a deployed base URL to check the public site. Existing order, tracking, Insights, product and scenario tests remain required. Browser emulation does not establish physical-tablet performance.
