# Diamond Kote product explorer

Open **DEMO-1042 → View products in 3D**, or [the direct route](https://northwoodscode.github.io/dealer-order-desk/#/orders/DEMO-1042/products). This independent example connects a selectable product illustration to the existing simulated order, a separate configuration draft and inspectable measurements.

## Product context and limits

Manufacturer names were reviewed December 11, 2026: [Diamond Kote Panel Siding](https://diamondkotesiding.com/siding/panel/), [Lap Siding](https://diamondkotesiding.com/siding/lap-siding/), and Traditional Trim listed on [Diamond Kote's website](https://diamondkotesiding.com/). Sand, Graphite and White appear on the siding pages. The catalog version is `DK-ILLUSTRATION-2026-12-11`.

The model is a locally constructed illustration, not manufacturer CAD or a scaled installation. Its geometry, widths, layout, color values and fictional SKU assignments are explicit demonstration choices. No product imagery, logo, CAD, external textures or measured manufacturer dimensions are used. The sample fastener pack is generic and makes no fastening specification claim. Use manufacturer resources and physical samples for actual specification or color decisions.

`SAMPLE-SID-01`, `SAMPLE-TRM-01` and `SAMPLE-FST-01` retain their existing fictional order identities. The product explorer adds an explicit illustrative mapping; these are not manufacturer part numbers. The scene shows an assembly sample, not the number of pieces ordered, packed or installed. Quantities appear separately from the model.

## Customer use and value

Dealer staff can select a model component or use the equivalent component buttons to identify its sample SKU and order quantities. Receiving staff can see 20 siding units ordered, 12 shipped and eight remaining. The data comes from accepted C# order results. Saved information retains its original verification time and warning, with access to its diagnostic reference.

Front, Angled and Detail camera presets frame the scene immediately. Incremental rotate, tilt, zoom and reset controls are available under **More camera controls**, alongside drag and pinch interactions. The scene does not automatically rotate. A static illustration and the component/specification controls remain usable when rendering is unavailable or a graphics context is lost.

The separate **Explore configuration** mode offers Panel/Lap profiles, Sand/Graphite/White color names with approximate swatches, and Standard/Wide demo trim widths. Clickable approximate color swatches and the named color dropdown stay synchronized. Selecting options prepares a proposal. **Validate & preview** asks C# to validate it; only an accepted proposal changes the draft preview and its specification. Rejected choices leave the last accepted preview visible.

**Fictional scene constraint:** the lap preview requires Wide demo width. This rule demonstrates validation and is not a Diamond Kote compatibility or installation requirement. C# also rejects unlisted options. **Build a quote** now prices the accepted configuration using an explicitly fictional USD price book, saves a quote and can create a separate simulated order. No real stock check, payment, external order submission or enterprise configurator integration is present. [Pricing and order walkthrough](DESIGN_QUOTE_ORDER.md).

Returning to **Explore order products** shows the base illustration. Drafts remain in the current browser session across navigation and persona changes, visible only to permitted accounts. Reset and reload clear drafts, quotes and observations. The original placed order and its shipment quantities remain unchanged; quote conversion creates a new simulated order.

## Two-minute walkthrough

1. Open the explorer and rotate the siding-and-trim sample. Select Trim, then Siding. Connect the selection to the sample SKU and 20/12/8 quantities.
2. Open **Explore configuration**, choose Lap Siding with Standard demo width, and validate. Explain the clearly labeled demo constraint and retained base preview.
3. Choose Wide demo width and Graphite, then validate again. Show the accepted specification and changed geometry/color.
4. Return to **Explore order products**. The base illustration and original quantities remain available.
5. Answer **Yes, it helped**, then open **Portal insights → 3D experience**. One rendered preview, two submissions and one positive response yield 100% rendering success, 50% configuration acceptance and 100% positive feedback among respondents. The timing is measured, not a fixed example value.
6. Switch to **Fictional business example** and inspect the record types `previewAttempts`, `configurations` and `previewFeedback`, or download the full JSON.

This demonstrates product mapping, configuration validation, customer communication and measurement relevant to the Customer Solutions Developer role. It does not claim real Wausau outcomes or experience integrating its production platforms.

## Measurement definitions

| Measure | Calculation | Deterministic fictional example |
|---|---|---|
| Preview rendering success | Ready attempts / (ready + failed) × 100. Pending and interrupted attempts are disclosed separately. | 18 / 20 = 90%; two additional attempts are interrupted. |
| Time until interactive | Nearest-rank median/p95, from opening the route through the order read, scene download and first rendered frame with available controls. Successful attempts only. | 18 durations from 600 to 2,300 ms: median 1,400 ms, p95 2,300 ms. |
| Configuration acceptance | Accepted explicit submissions / completed submissions × 100. | 12 / 15 = 80%; three rejected submissions identify `demo_trim_constraint`. |
| Preview helpfulness | Positive / submitted feedback × 100, with response coverage. | 9 / 12 = 75%; 12 responses across 18 rendered previews. |

An attempt is created once when the explorer opens; component selection, rotation, theme changes and configuration submissions do not create more attempts. A refresh/revisit creates a new attempt. A terminal rendering outcome is accepted once. Navigation before completion records interruption; late completion cannot rewrite it. A later context loss is a separate flag and does not retroactively change initialization success. Optional feedback is accepted only for a rendered preview, once per attempt, and may be updated.

Records carry account/order identity, attempt/submission identity, catalog version and timestamps. Run/revision/account checks reject obsolete or out-of-scope writes. Renderer timing is browser instrumentation, not trusted production telemetry. Attempts and submissions each have a 2,000-record cap, with a visible incomplete-data notice. Empty denominators produce **Not measured**. The feed and order-age filters do not affect product-experience metrics. Report reads are passive and no analytics leave the browser; explicit evidence download creates a local JSON file.

These outcomes distinguish technical success from user benefit. Configuration acceptance is not task comprehension, conversion or purchase completion. Compare equivalent tasks and cohorts before attributing improved accuracy or reduced support demand to the feature.

## Implementation and verification

`Products.cs` contains the catalog mapping, configuration rules, session draft store, lifecycle records and calculations. `ProductExplorerService.GetAsync` reuses the accepted C# order workflow and its sequencing/cancellation guards. The source-generated WebAssembly bridge exposes typed product operations. React shows the returned data; it does not invent quantities or accept configuration combinations independently.

`products.tsx` provides the accessible interface and static SVG fallback. Its dynamic import loads `product-scene.tsx` only when a supported explorer opens. React Three Fiber and Three.js build the geometry locally. Rendering is on demand, pixel ratio is capped at 1.5, and controls/resources are disposed on unmount. Rendering readiness requires an actual rendered frame. An unsupported renderer, failed scene load or 15-second initialization timeout activates the fallback.

C# tests cover mapping, saved results, rule validation, preserved order data, deduplication, feedback updates, scoping, reset, cancellation, capacity and exact example calculations. Browser tests exercise actual WebGL rendering and pointer selection, pixel changes after camera controls, lazy loading, invalid/valid drafts, fallback, context loss, interrupted loading, responsive themes, account boundaries and reload. Screenshot capture and live smoke include the full product walkthrough. Browser checks do not establish physical-tablet performance.

See [implementation status](IMPLEMENTATION_STATUS.md) for executed verification and publication evidence.
