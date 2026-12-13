# Visual experience review

These five additions were implemented and verified on `feat/visual-experience-review`, then approved by the owner for merging and deployment. [Release status](VISUAL_RELEASE.md) records publication and live checks. [Rollback instructions](ROLLBACK.md) preserve the previous version.

## Open the branch preview

From the checkout, run `npm run build`, then `npm run preview`. Open <http://127.0.0.1:4173/dealer-order-desk/>. See the repository README for Node/.NET prerequisites.

The [successful branch verification run](https://github.com/NorthwoodsCode/dealer-order-desk/actions/runs/49066140594) provides a **review-preview** artifact. Extract the complete archive into an empty directory and run `node scripts/preview.mjs` from its root with Node 24. It contains the compiled application, so .NET and npm install are not needed to serve it. Keep the `artifacts/pages/` directory structure intact. Open the same local URL above. Screenshots are available in the separate **verification-evidence** artifact and in this branch below. The branch workflow does not deploy to GitHub Pages.

The prepared local preview is available at <http://127.0.0.1:4173/dealer-order-desk/#/quotes> while its server is running. The local `artifacts/dealer-order-desk-visual-review.zip` contains that tested build, this guide and the screenshot gallery; it starts with the same Node command after extraction.

## Review the five additions

| Addition | Where to look | What to verify |
|---|---|---|
| House exterior | **Design & quote → Start a quote in 3D** | The default view is an illustrative house, with textured siding, roof, windows, trim, daylight and landscaping. Switch to **Product assembly** and use Front/Angled/Detail controls. Proposed colors update only after **Apply design & update price**. |
| Design comparison | Save two quotes, then **Compare saved designs** or **Design & quote** | A and B use their saved configurations, matching front elevations and saved prices. Differing options are highlighted. **Show differences only** removes equal rows. Quantities and fulfillment remain visible as reasons for price differences. |
| Visual Insights | **Portal insights** | Four headline metrics and three charts lead the page. Select a verification outcome to inspect recent checks. Operational and 3D details expand below. Switch between this session and the fictional week; the charts identify their data sources. |
| Shipment and receiving breakdowns | **DEMO-1042 → Track shipment → Report received quantities** | Twelve siding units are assigned and eight remain unshipped. Reporting ten received produces two reported missing, independently of the eight unshipped. The receiving chart updates after submission; editing an input alone does not change the submitted report. |
| Price breakdown | **Configure & price → How your total adds up** | Select a bar for its explanation. Change quantities or delivery/pickup and check the result against the itemized quote. Invalid quantities remove the calculated chart. Pending design choices retain a clearly labeled breakdown of the accepted design. |

### A repeatable comparison

1. Start a quote in 3D. Name the initial panel/sand design **Sand entry** and save it. The default sample total is **$1,203.00** before tax.
2. Stay in the configurator and select **Load showroom example**, then save the Graphite/lap/wide design. Its 40 siding units, 10 trim boards, four fastener packs and pickup total **$1,100.10** before tax.
3. Select **Compare saved designs** to open the focused `#/quotes/compare` view. The newest quote is A, the preceding quote is B. B costs **$102.90 more** in this example; the table explains the different design, quantities, discount and fulfillment.
4. Try both themes and a narrow viewport. Changing an unsaved configuration must not change either saved comparison.

## Boundaries

- Geometry and textures are locally generated illustrations. They are not manufacturer CAD, installation guidance, measured dimensions or guaranteed color matches.
- Comparison reads existing account-scoped quotes; it does not submit orders or alter approval state. Reset/reload clears quotes as before.
- The price chart visualizes the existing C# pricing response. It does not maintain a second pricing engine. Prices remain fictional, before tax.
- Session quote/exception charts use their own scoped snapshots, independent of the feed filter. The fictional week uses its own delivery/support records; session data is never substituted into those charts. Downloads include the session overview snapshots when available.
- Shipping, shipment allocation, reported receipt and carrier delivery confirmation remain separate concepts. Bars retain exact text labels and do not combine different product units into a single total.
- No database, production identity, new external service or Fabric connection is added. The earlier release remains recoverable through the documented rollback.

Local verification passed **68 C# tests, six formatting tests and all 63 browser cases**. After adding the focused comparison route and updated guidance, the final Release build `local-594766517487` passed all **12 affected commerce, page-guide and visual cases**. Both themes and desktop/tablet/phone layouts were checked; the layout cases found no horizontal overflow or page errors. [Verification record](verification/visual-review.json).

GitHub independently passed the complete **68 C# / six formatting / 63 browser** suite, strict TypeScript and Release build for application commit `d293bb1`. The run completed successfully, uploaded both review artifacts and **skipped deployment**. The hosted preview artifact identifies its build as that full commit; the local preview and screenshots retain their local build identifier.

[House exterior](screenshots/visual-review/house-panel.png) · [Design comparison](screenshots/visual-review/comparison-panel.png) · [Price breakdown](screenshots/visual-review/price-panel.png) · [Insights](screenshots/visual-review/insights-panel.png) · [Shipment split](screenshots/visual-review/shipment-panel.png) · [Receiving](screenshots/visual-review/receiving-panel.png) · [Dark phone comparison](screenshots/visual-review/comparison-dark-phone.png).

These are review-branch captures. The earlier screenshots, published-release records and backup recordings retain their original provenance.
