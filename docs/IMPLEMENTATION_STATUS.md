# Implementation and verification status

The follow-up [specification re-review](REVIEW.md) records the corrected clipboard feedback, expanded push-trigger coverage, clean setup verification, and additional browser cases. The latest saved-quote navigation fix is recorded first; previous published extension records and original gates remain below.

This record distinguishes the compiled application, hosted deployment, browser emulation and physical device testing.

## Saved-quote navigation

Published build `7ef854b7f2c13fca562c56702429a9ed9d4ba4b6` fixes a same-tab navigation bug: opening a saved quote retained the configurator's scroll position, leaving the quote heading above the viewport. Quote links now reveal the selected panel and focus its heading, including reselecting the current quote and returning from a created order. Unavailable-quote explanations are also brought into view. Quote persistence remains session-only.

All six local commerce cases passed. [Workflow 49069406298](https://github.com/NorthwoodsCode/dealer-order-desk/actions/runs/49069406298) passed **68 C# tests, six formatting tests, strict TypeScript, Release compilation and all 65 browser cases**, then deployed and passed public-site checks. Both new desktop/phone regressions independently passed on the public site, asserting viewport visibility and keyboard focus. A live capture showed the heading approximately 73 pixels below the viewport top, compared with 724 pixels above it before the fix. [Verification and reproduction record](verification/quote-navigation.json).

The [rollback procedure](ROLLBACK.md) now reverses this follow-up before the visual merge. That complete sequence was rehearsed successfully in an isolated checkout and restored the prior source, tests and workflow without conflicts. Reverting only the merge now conflicts because both changes edit the quote component.

## Visual experience

The five reviewed enhancements are merged and published: illustrative house exterior, saved-design comparison, visual Insights, shipment/receiving breakdowns and interactive pricing. Build `0d95df3763b5e358f8f11be6f5edd7380354edc5` passed **68 C# tests, six formatting tests and all 63 browser cases**, strict TypeScript and Release compilation. GitHub's live checks and all six independent public visual cases passed; responsive coverage included light/dark tablet and phone layouts.

The previous release is retained as `rollback/pre-visual-experience`. Reverting merge `a571fac03e85f0650c9395f57c5315989b3e42a1` was rehearsed without conflicts in an isolated checkout. [Release, artifact and verification details](VISUAL_RELEASE.md) · [Feature walkthrough](VISUAL_REVIEW.md) · [Exact rollback procedure](ROLLBACK.md).

## Tracking discovery

Order pages now provide a consistent **Shipment tracking** section. DEMO-1042 exposes its assigned map through **Track shipment**. DEMO-1045 and other untracked orders explain the missing route, even when their last verified status is Shipped. Eligible accounts can choose **View DEMO-1042 map example**, explicitly labeled as a different order; navigation preserves the current session. Unsupported accounts and inaccessible-order responses do not expose the shortcut. Direct untracked routes provide the same next step. **Order quantities** now names the separate quantities table.

Local Release build `local-c5aabe4b229b` passed strict TypeScript and the six existing tracking browser cases. Both new navigation/layout cases passed after correcting an exact-text test selector. Light/dark desktop, tablet and phone layouts had no horizontal overflow or page errors; selected captures were visually inspected. [Local verification](verification/tracking-discovery-local.json) · [Desktop](screenshots/tracking-discovery-light-desktop.png) · [Phone](screenshots/tracking-discovery-dark-phone.png).

[Workflow 49046128668](https://github.com/NorthwoodsCode/dealer-order-desk/actions/runs/49046128668) built and deployed commit `46ae8ced19446db819bc7b1fe14dee9e6ae8cfe6` on its first attempt and passed **68 C# tests, six formatting tests and all 57 browser cases**, strict TypeScript and Release compilation. The hosted browser suite took 172.4 seconds with no failed, skipped or flaky cases.

The tested 27-file Pages artifact is retained in `artifacts/tracking-discovery-deployed-pages/`; the refreshed ZIP was compared byte for byte. Generated screenshots and the WebM were refreshed from Actions. The 197.07-second H.264 backup plays at 4× slower speed and decoded fully without errors. The preceding release's ZIP and recordings remain under the `attention-` backup names. The six local tracking captures remain in `artifacts/tracking-discovery-local-screenshots/`. [Release evidence](verification/tracking-discovery-release.json).

**Published and verified:** the public build identifies the commit above. [Hosted live verification](verification/tracking-discovery-actions-live-smoke.json) passed the portal workflows, runtime and asset checks with no application errors. Both independent tracking navigation/layout cases also passed against the public site; the six focused screenshots now show that build. The build took 5 minutes 17 seconds, then the deployment waited 26 minutes 44 seconds for a runner with no pending environment approval. Deployment and live checks completed in 1 minute 13 seconds, finishing at 01:04:57 UTC on December 13 (7:04:57 PM Central on December 12). A documentation-only follow-up records the release without changing the deployed build.

## Exception inbox

Implemented and published: **Needs attention** combines observed order/tracking failures, stale locations, changed arrival windows, quote approvals and dealer-reported shortages. Items link to the relevant action and retain history. C# enforces account scope, roles, exact versions and duplicate-request handling. A separate approver decides requested quote approvals; support reviews receiving discrepancies. Twelve siding units assigned to a shipment and ten reported received produce two missing, independently of eight still unshipped. [Behavior and rehearsal guide](EXCEPTION_INBOX.md) · [Interview script](INTERVIEW_SCRIPT.md).

Three fresh examples prepare approval, receiving and source-recovery demonstrations. Inbox reads use session records and local freshness evaluation; they do not perform upstream checks. Actual successful source reads resolve verification issues. Reload/reset clears the records. The extension adds no shared database, production identity, external claims/credit/order submission or Microsoft Fabric integration.

Release build `local-20b445eef3ca` is in `artifacts/pages/`. Strict TypeScript, Release compilation, **68 C# cases** and **six time-formatting cases** passed. The local environment lacks the optional `wasm-tools` native optimization workload; the Release trimmed assemblies and source-generated bridge are exercised by the browser checks. The existing lazy 3D bundle size warning remains.

All **55 browser cases passed**, with no failed, skipped or flaky cases, in four sequential groups against that same Release artifact (253.7 seconds combined). Seven new cases cover approval/order conversion, receiving/correction/support resolution, source deduplication and recovery, persona-specific arrival review, direct bridge permissions, responsive layouts and fresh example launchers. Two initial test setup assumptions were corrected; interrupted longer runs were replaced by complete shorter groups. [Build, test and capture record](verification/attention-browser-summary.json).

Initial local screenshots covered workflow states plus inbox/receiving in light and dark themes at 1180×820, 768×1024 and 390×844 viewports. The layout check found no horizontal overflow or page errors. Selected desktop/tablet/phone captures were visually inspected; the image links now show refreshed release captures. [Approval](screenshots/attention-approval.png) · [Receiving report](screenshots/attention-receiving-report.png) · [Dark phone inbox](screenshots/attention-dark-phone.png). These are browser checks, not physical-device or production-load evidence.

[Workflow 49039462957](https://github.com/NorthwoodsCode/dealer-order-desk/actions/runs/49039462957) built and deployed commit `2400a55dfc9b3609f511d31fc4d126bcc1fc9aac` on its first attempt. Hosted verification passed **68 C# tests, six formatting tests and all 55 browser cases**, strict TypeScript and Release compilation. The complete hosted browser suite took 164.3 seconds with no failed, skipped or flaky cases.

Both [Actions live verification](verification/attention-actions-live-smoke.json) and the [independent public-site check](verification/attention-independent-live-smoke.json) passed the new approval/order and receiving/support-resolution workflows, as well as existing portal workflows. Both confirmed the expected build ID, real .NET runtime and asset MIME checks, with no application errors. Each observed 28 WebAssembly asset responses across initial load and reload.

The tested 27-file Pages artifact is retained in `artifacts/attention-deployed-pages/` and repackaged as `artifacts/dealer-order-desk-deployed.zip`; ZIP contents were compared byte for byte with the downloaded artifact. Test/recorder screenshots and the WebM were refreshed from Actions, including approval and shortage examples. The refreshed 196.73-second H.264 backup plays at 4× slower speed and decoded completely without errors. Dedicated older crops, other captures not regenerated by this release, and the slide deck retain their prior provenance. Local pre-release inbox screenshots are retained under `artifacts/attention-local-screenshots/`. [Complete release and media record](verification/attention-release-summary.json).

**Publication:** the extension is live at [Needs attention](https://northwoodscode.github.io/dealer-order-desk/#/attention). The preceding public build and historical results remain below. A documentation-only follow-up commit records this release without changing the deployed application build. Physical-device rehearsal remains separate.

## Inline talking points

Short spoken cues now appear beside page titles and the headings for product preview, configuration, pricing, quote activity/review, order freshness and quantities, feedback, support evidence, shipment contents/arrival, delivery progress and each metric. The existing page guide retains its longer explanation. [Full rehearsal script](INTERVIEW_SCRIPT.md).

Hover or keyboard focus reveals a cue; click/tap pins it. Escape, a second click/tap, outside interaction or page navigation dismisses it. Only one cue is shown at a time. The text can be hovered without disappearing, and the overlay stays inside the viewport, above its trigger when space permits. Scrolling keeps it aligned while the trigger is visible; moving the trigger out of view dismisses it. Printed quotes exclude the hints. Pricing narration follows the current total and previous-price comparison; metric narration distinguishes measured session activity, unavailable measurements and fictional examples.

Local verification passed strict TypeScript, Release compilation and nine affected browser cases. Visual capture exposed a tablet auto-scroll dismissal issue, which was corrected. Final build `local-05765754e680` passed all three targeted hint cases, including touch/scrolling and print, plus twelve pricing/metrics layout combinations across both themes and desktop/tablet/phone sizes with no overflow or page errors. [Browser record](verification/talking-points-local-browser.json) · [Visual record](verification/talking-points-local-visual.json).

[Workflow 48928111748](https://github.com/NorthwoodsCode/dealer-order-desk/actions/runs/48928111748) built and deployed `0b1622115fdb82c7982d533b900293136ebfd25c` on its first attempt. Hosted verification passed **60 C# tests, six formatting tests and all 48 browser tests**, strict TypeScript and Release compilation. The browser suite took 154.5 seconds, with no failed, skipped or flaky cases.

Both [Actions live verification](verification/talking-points-actions-live-smoke.json) and the [independent public-site check](verification/talking-points-independent-live-smoke.json) passed existing workflows and the new cues. The [public visual check](verification/talking-points-live-visual-check.json) passed twelve pricing/metrics combinations across both themes and desktop/tablet/phone widths, without page errors or horizontal overflow. [Price cue in the live demo](screenshots/talking-point-pricing.png).

The 27-file published artifact and refreshed ZIP were verified byte for byte. The preceding artifact remains in `artifacts/page-guide-deployed-backup.zip`. Standard screenshots and the WebM were refreshed from Actions; focused talking-point screenshots show the public build. The refreshed H.264 backup is 190.44 seconds at 4× slower playback and decoded fully without errors. Dedicated page-guide crops, commerce responsive/camera/print captures, map-panel images and the slide deck retain their prior provenance. [Complete verification and media record](verification/talking-points-browser-summary.json).

## Contextual page guides

**? Page guide** beside each page title explains who the page helps, how to use it, potential value for Wausau and a concrete example. Eleven contexts cover orders, design/quote workspace, configuration/pricing, saved quotes, existing and newly created order details, products, tracking, support, scenarios and Insights. Optional interview talking points and shared demo-control guidance remain inside the disclosure. [Complete presenter reference](PAGE_HIGHLIGHTS.md).

The guide starts closed and closes on navigation/reset. Its button exposes expanded state, keyboard activation works, Close restores focus, and open guidance does not alter quote inputs or prices. Saved quote printing excludes both the guide and its launcher. The content distinguishes potential company benefits from measured results, simulated business information from actual session interactions, and illustrative products from manufacturer models.

Local Release build `local-80374d5dad05` passed strict TypeScript and compilation. All **six affected browser cases** passed, covering the two new guide cases and four existing commerce workflows; the time-formatting suite also passed. [Local browser record](verification/page-guide-local-browser.json). [Local visual checks](verification/page-guide-local-visual.json) passed light/dark desktop, tablet and phone layouts without page errors or horizontal overflow. [Workflow 48919897364](https://github.com/NorthwoodsCode/dealer-order-desk/actions/runs/48919897364) built and deployed `1951fe81dae070cdb0fe1efd6341a6235900bdd5` on its first attempt. Hosted verification passed **60 C# tests, six formatting tests and all 45 browser tests**, plus strict TypeScript and Release compilation. The browser suite took 116.0 seconds, with no failed, skipped or flaky cases.

Both [Actions live verification](verification/page-guide-actions-live-smoke.json) and the [independent public check](verification/page-guide-independent-live-smoke.json) passed existing workflows and contextual guidance. The [public visual check](verification/page-guide-live-visual-check.json) confirmed keyboard navigation, focus restoration, both themes and desktop/tablet/phone layouts without horizontal overflow or page errors. [Guide in the live interface](screenshots/page-guide-in-context.png).

The 27-file published artifact was downloaded and its ZIP verified byte for byte; the preceding version is retained in `artifacts/presentation-deployed-backup.zip`. Standard screenshots and the WebM recording were refreshed from Actions; focused `page-guide-*.png` images show the public site. The refreshed H.264 MP4 is 150.12 seconds at 4× slower playback and decoded completely without errors. Earlier focused commerce, camera/print and map captures and the archived slide deck retain their recorded provenance. [Complete verification record](verification/page-guide-browser-summary.json).

## Presentation refinements

Five small additions improve the interview workflow: selectable approximate color swatches, Front/Angled/Detail camera framing, a saved-design illustration on reviewed and printed quotes, changes relative to the previous calculated price, and **Load showroom example**. The preset validates the design before preparing the known $1,100.10 pickup example; save and order creation remain separate actions. Saved illustrations use the saved configuration and the same C# catalog swatches as the explorer. [Behavior and presenter shortcuts](DESIGN_QUOTE_ORDER.md#presentation-shortcuts).

Local Release build `local-a1f70d8a0616` passed strict TypeScript, compilation, **60 C# tests and six formatting tests**. The first full browser run passed 40 of 43 cases. Three test assumptions were corrected: deterministic uncached-outage setup, an explicit cold-start readiness allowance, and distinct camera-view comparisons instead of byte-identical return-to-initial rendering. Those three cases then passed against the same artifact, verifying all **43 unique browser cases**. [Local verification record](verification/presentation-browser-summary.json). Final build `local-e14471792e1d` adds a print-only correction found during visual review; all five affected quote/camera browser cases passed again after compilation and strict TypeScript. Light/dark desktop, tablet and phone captures had no page errors or horizontal overflow. [Visual record](verification/presentation-local-visual-check.json).

[Presentation workflow 48916493397](https://github.com/NorthwoodsCode/dealer-order-desk/actions/runs/48916493397) built and deployed commit `08bd8037e76374d1eb88d168df8aab4f064b1f3f` on its first attempt. All **60 C# tests, six formatting tests and 43 browser cases** passed together in hosted verification, along with strict TypeScript and compilation. The browser suite took 116.5 seconds with no failed, skipped or flaky cases.

Both [Actions live verification](verification/presentation-actions-live-smoke.json) and the [independent public-browser check](verification/presentation-independent-live-smoke.json) passed the existing portal workflows and the presentation additions, including the showroom preset. [Public visual capture](verification/presentation-live-visual-check.json) confirmed light/dark workflows and tablet/phone layouts without page errors or horizontal overflow. [Direct-link, camera and print evidence](verification/presentation-public-print.json) checks the published configurator route and the saved design in print, with navigation hidden.

The 27-file Pages artifact and refreshed ZIP were verified byte for byte; the preceding commerce ZIP remains in `artifacts/commerce-deployed-backup.zip`. Standard screenshots and the WebM recording were refreshed from Actions; commerce, camera and print captures show the public build. The H.264 MP4 was regenerated at 4× slower playback, is 143.24 seconds long and decoded completely without errors. [Complete verification and artifact record](verification/presentation-browser-summary.json). The earlier map-panel images and archived slide deck retain their historical provenance.

## Design, quote and order

The new **Design & quote** workspace connects the existing 3D product configuration to C#-calculated sample pricing, saved quote review/printing and separate simulated orders. Accepted designs, quantities, a sample volume discount and delivery/pickup update the visible price. Saved quotes retain their original prices; duplicate submissions return the same order. A source outage preserves the quote and blocks the order until a successful retry. Scoped quote counts, quoted value and conversion show actual session activity. [Worked example and role alignment](DESIGN_QUOTE_ORDER.md).

This presents the Customer Solutions Developer role's design, quote and order workflow with executable configuration and pricing rules. Prices, compatibility constraints and new orders are fictional demo data. No production ERP, commerce platform, payment, tax, inventory reservation or external order submission is claimed.

Final local Release build `local-4c0b9b201095` passed strict TypeScript, compilation, **60 C# tests, six formatting tests and all 42 browser cases** in one complete browser run. No cases failed, skipped or were flaky. The browser suite took 174.1 seconds. [Verification summary](verification/commerce-browser-summary.json).

The complete workflow was captured in both themes, including the **$1,100.10 before-tax** pickup example, retained quote during a source outage and the new order with zero shipped units. Desktop 1180×820, portrait tablet 768×1024 and phone 390×844 layouts had no page errors or horizontal overflow. [Local visual record](verification/commerce-local-visual-check.json). Browser emulation does not establish physical-tablet sign-off.

[Design-to-order workflow 48906834280](https://github.com/NorthwoodsCode/dealer-order-desk/actions/runs/48906834280) built, tested and deployed commit `f2267ec1e9355035466494ec2cc9e5394dc8c510` on its first attempt. Hosted verification passed **60 C# tests, six formatting tests and all 42 browser cases**, strict TypeScript and Release compilation. The browser suite took 116.3 seconds, with no failed, skipped or flaky cases.

Both [Actions live verification](verification/commerce-actions-live-smoke.json) and the [independent public-browser check](verification/commerce-independent-live-smoke.json) passed the existing order, tracking, scenario, Insights and actual WebGL workflows plus the complete pricing/quote/order example. They confirmed the expected deployed build and runtime assets with zero application errors. The [focused public capture](verification/commerce-live-visual-check.json) also passed the workflow in both themes and tablet/phone layout checks with no overflow. The commerce screenshots show this public build.

The exact 27-file Pages artifact was downloaded and its refreshed ZIP verified byte for byte. The prior map artifact remains in `artifacts/delivery-map-deployed-backup.zip`. Standard screenshots and the WebM recording were refreshed from Actions; the H.264 MP4 was regenerated, slowed 4× to 134.20 seconds, and fully decoded without errors. Prior map-panel captures and the archived slide deck retain their earlier provenance. [Artifact, media and verification summary](verification/commerce-browser-summary.json).

## Delivery progress map

The revised tracking view combines a real geographic background with a clear origin/destination route, compact position marker, checkpoint progress, arrival estimate and verification details. Leaflet loads only on the tracking route. Zoom, fit-route and center-on-vehicle controls support keyboard use. Light/dark desktop, portrait-tablet and phone layouts were inspected with no horizontal overflow. The simulation, road-route and proof-of-delivery boundaries remain explicit. [Behavior and provider details](TRACKING.md#delivery-progress-view).

OpenStreetMap tiles are optional. A failed tile or eight-second timeout switches to an original local SVG diagram. Retrying the background preserves the tracking response and timestamps. Map-provider failure remains separate from order-source and location-feed failures; absent verified positions never receive a marker or percentage.

Local Release build `local-ce4f9df23874` passed strict TypeScript, compilation, 54 C# tests and six formatting tests. The complete browser run passed 38 cases and found an extra advance in the new endpoint test, which tried to click the correctly disabled control after reaching the endpoint. That test now waits for progress and stops at 100%; the corrected case passed against the same artifact, validating all 39 unique browser cases. [Local verification record](verification/delivery-map-browser-summary.json).

The actual geographic provider returned successful tiles during local and deployed visual captures. Desktop 1180×820, tablet 768×1024 and phone 390×844 layouts, both themes, saved positions and forced map failure were checked with no page errors or horizontal overflow. [Deployed visual evidence](verification/delivery-map-live-visual-check.json) and [map screenshot](screenshots/delivery-progress.png). Browser emulation does not establish physical-device sign-off.

[Delivery-map workflow 48892678869](https://github.com/NorthwoodsCode/dealer-order-desk/actions/runs/48892678869) built and deployed commit `220d7c741c289e520ea6d8e1f96798407cd21778` on its first attempt. The hosted run passed **54 C# tests, six formatting tests and all 39 browser cases** in one complete verification, plus strict TypeScript, compilation and screenshot capture. The browser suite took 96.0 seconds with no skipped, failed or flaky cases.

Both [Actions live verification](verification/delivery-map-actions-live-smoke.json) and the [independent public-browser check](verification/delivery-map-independent-live-smoke.json) passed the order, tracking, journey, Insights and actual WebGL/configuration workflows, exact deployed build, runtime assets and direct-route reload. There were no application errors or failed tile responses. The independent map capture additionally checked real geographic rendering, responsive themes and a deliberately failed background on the published site.

The downloaded Pages artifact contains 27 files, repackaged and verified byte for byte in `artifacts/dealer-order-desk-deployed.zip`. The preceding product-explorer ZIP is preserved as `artifacts/products-deployed-backup.zip`. Hosted screenshots and the WebM recording were refreshed. The separate map-panel screenshots show the final local build; the public visual check independently confirmed the same layouts. The H.264 MP4 backup was regenerated from the hosted WebM, slowed 4× to 99.80 seconds, and decoded completely without errors. [Verification and artifact summary](verification/delivery-map-browser-summary.json).

## Product explorer

The **DEMO-1042 → View products in 3D** route adds an interactive Diamond Kote product illustration, selectable components linked to existing order quantities, and a separate C#-validated configuration draft. Product names and color names have linked manufacturer sources; geometry, swatches, sample SKUs and the trim constraint are explicitly illustrative. The placed order is preserved. [Product sources, walkthrough and design](PRODUCT_EXPLORER.md).

React Three Fiber renders the locally constructed assembly on demand. The scene loads only when the explorer opens; keyboard/touch controls, component selection and a static fallback remain available. Pending/failed/ready/interrupted attempts, later context loss, deduplicated configuration submissions and optional feedback feed a separate Insights group and its evidence export. Account/run/revision checks, reset/reload and observation caps are covered in C# and real Release WebAssembly checks.

The C# and formatting suites passed **54 and six tests** respectively. Strict TypeScript and Release compilation passed for final build `local-59cd195efa86`, including a final neutral-selection-highlight adjustment. Longer local commands ended with signal 143 after 25 and 18 browser passes, leaving preview servers that were stopped. All **37 browser cases passed** in three smaller groups (13 + 14 + 10), with no skipped or flaky cases, against the final artifact. [Recorded local results](verification/products-browser-summary.json). The earlier product-only test run found two exact form-label selectors that did not match; the corrected tests use the controls' accessible roles/names.

Desktop, portrait-tablet and dark phone layouts were visually inspected at 1180×820, 768×1024 and 390×844, with no page-level overflow or browser errors. An initial screenshot capture timed out during runtime startup while multiple browser jobs ran concurrently; the subsequent capture completed with the normal assertion budget after those jobs finished. Full light/dark product and configuration workflows are included in the screenshots and recording.

The local scene chunk is 941,527 bytes uncompressed / 245,663 bytes gzip; the main JavaScript chunk is 300,198 / 91,127 bytes. The complete static artifact is 9,398,790 bytes. The larger scene triggers Vite's default chunk-size advisory; it is already dynamically imported, and the browser tests verify that Orders does not fetch it. Browser rendering and timings are not physical-tablet sign-off.

[Product-explorer workflow 48859349821](https://github.com/NorthwoodsCode/dealer-order-desk/actions/runs/48859349821) built, tested, captured and deployed commit `a79c0478f8d898b4b0a42984c8113b1506d15671` on its first attempt. The full hosted verification passed **54 C# tests, six time-formatting tests and all 37 browser cases**, strict TypeScript and Release compilation. The hosted browser run took 96.6 seconds with no skipped or flaky cases.

Both the [Actions live check](verification/products-actions-live-smoke.json) and the [independent public-browser check](verification/products-independent-live-smoke.json) passed the existing order/tracking workflows, all four guided journeys, metrics walkthrough and actual WebGL product/configuration workflow. They verified the deployed build ID, real .NET runtime, direct-order reload and asset MIME types, with zero console/request errors. Single-run startup-to-Orders observations were 997 ms hosted and 4,214 ms independently; product opening-to-interactive observations were 454.5 ms and 907 ms. These are environment-specific observations, not performance guarantees.

The exact deployed artifact and ZIP contain 26 files, verified byte for byte. The previous Insights ZIP is retained at `artifacts/insights-deployed-backup.zip`, alongside its earlier extracted directory. Screenshots and the WebM recording match the hosted capture. The refreshed H.264 MP4 is 103.16 seconds at 1180×820, slowed 4× for presentation, and fully decoded without errors. The checksums, media details and verification results are in the [product verification summary](verification/products-browser-summary.json). The archived slide deck does not show this extension.

## Portal insights (historical)

The new **Portal insights** route demonstrates ten related measures across dealer adoption, answers found, lookup speed, search friction, verification, freshness, support demand, partial-shipment questions, arrival estimates and observed recovery. Each card explains its calculation, a worked example, its possible value to Wausau Supply Company and a next action. [Definitions and walkthrough](PORTAL_INSIGHTS.md).

**This demo session** uses accepted C# observations plus validated browser timing and optional feedback. **Fictional business example** calculates population/support/delivery measures from inspectable records. The two sources are clearly labeled; neither claims real Wausau results. Account scope, empty denominators, feedback updates, automatic checks, reset/reload and the 2,000-observation limits are explicit. Reports are passive; filters never change operational timestamps or source behavior. Evidence can be downloaded as JSON.

Final local build `local-4a9af123dc23` passed **47 C# tests, six time-formatting tests and all 30 browser cases**, strict TypeScript and Release compilation through one complete `npm run verify`. No browser cases were skipped or flaky. The new cases cover arithmetic, account scope, cancellation, observed recovery, the full metrics walkthrough, download, filters, settled searches, reset/reload, keyboard use and responsive themes. [Recorded results](verification/insights-browser-summary.json).

Light/dark session and example screenshots were captured from that build. Desktop (1180×820), portrait tablet (768×1024) and narrow phone (390×844) views were visually inspected with no page-level horizontal overflow. These are browser checks, not physical-device sign-off.

[Insights workflow 48840304284](https://github.com/NorthwoodsCode/dealer-order-desk/actions/runs/48840304284) successfully built, tested, captured and deployed commit `153a0677e93c910d3068e5d18da551d0ce8bed88` on its first attempt. Hosted verification passed **47 C# tests, six time-formatting tests and all 30 browser cases**, strict TypeScript and Release compilation. The browser suite took 74.3 seconds, with no skipped or flaky cases.

Both the [Actions live check](verification/insights-actions-live-smoke.json) and [independent public-browser check](verification/insights-independent-live-smoke.json) passed order/tracking workflows, all four guided journeys, the session metrics walkthrough and calculated business examples, expected build ID, real .NET runtime, direct-order reload and asset MIME checks, with zero console/request errors. Each observed 28 WebAssembly asset responses across initial load and reload.

The downloaded Pages artifact, extracted directory and deployable ZIP contain the same 25 files, verified byte for byte. Light/dark screenshots and the WebM recording match the hosted capture. The 84.76-second H.264 MP4 backup was refreshed from that recording, slowed 4×, and fully decoded without errors. The backup media and artifact checksum are recorded in the [verification summary](verification/insights-browser-summary.json). The slide deck remains an archived earlier interface.

## Customer-interface update (historical)

The five requested enhancements are implemented: shipment contents before the map; observed freshness distinct from simulator settings; four optional who/what/when/why journeys; consolidated, collapsed **Presenter tools**; and compact Central Time arrival windows with exact details available. [Behavior and walkthrough](CUSTOMER_JOURNEYS.md).

The C# tracking result now carries the freshness cutoff from its existing policy. React formats ages and ranges without advancing verification or moving an estimate. Guide progress observes actual C# results, the expected order/run and matching support reference. It follows a newer successful verification when the dealer reopens an order before an outage. The default Orders route, existing workflow, account scoping, reset behavior, red/black/white palette and dark theme are retained.

Final local build `local-1cc37ef47b65` passed **40 C# tests**, **six time-formatting tests**, strict TypeScript and Release compilation. A combined process ended with signal 143 after reporting 26 passing browser cases, leaving its preview server on the test port. After that process was stopped, a complete standalone run passed 26 browser cases and found one exact-name test locator missing the Back link’s arrow. The corrected navigation test passed separately against the same artifact; no application change was needed. The preceding complete build had passed all 27 browser cases. [Local results, targeted rerun and hosted results](verification/ux-browser-summary.json).

[Customer-interface workflow 48717563705](https://github.com/NorthwoodsCode/dealer-order-desk/actions/runs/48717563705) successfully built, tested, captured and deployed commit `5048dbccfbb2b72bf01109c0e433cb4940783fff`. Its successful rerun passed **40 C# tests, six time-formatting tests and all 27 browser cases**, strict TypeScript and Release compilation. The hosted browser suite took 74.7 seconds, with no skipped or flaky cases. The first attempt stopped during browser dependency installation when the Microsoft package mirror returned HTTP 403; the unchanged rerun completed successfully.

Both the [Actions live check](verification/ux-actions-live-smoke.json) and the [independent public-browser check](verification/ux-independent-live-smoke.json) passed the order and tracking workflows, all four guided journeys, expected build ID, real .NET runtime, direct-order reload and asset MIME checks, with zero console/request errors. Both used the normal smoke script and assertion budget. Single-run startup-to-Orders observations were 1,475 ms on the GitHub runner and 2,751 ms independently; these are environment-specific observations, not performance guarantees. Each check recorded 28 WebAssembly asset responses across initial load and reload. The public build ID was reconfirmed December 11.

The downloaded Pages artifact, extracted directory and deployable ZIP contain the same 25 files, verified byte for byte. Light/dark screenshots and the WebM recording match the hosted capture; the H.264 MP4 backup was refreshed and fully decoded without errors. Its playback is slowed 4× for presentation. The ZIP checksum and media details are in the [verification summary](verification/ux-browser-summary.json).

Desktop, portrait-tablet and narrow-phone captures were visually inspected in light/dark themes. Selected dark scenario text passed 4.5:1 contrast checks with no horizontal page overflow. These are browser/visual checks, not a complete accessibility audit or physical-device sign-off. New screenshots include [scenario cards](screenshots/scenarios.png), [guided recovery](screenshots/journey-saved-complete.png), and [presenter tools](screenshots/presenter-tools.png). The slide deck remains an archived earlier capture.

## Delivery tracking extension (historical)

The user authorized a fictional delivery-tracking extension after the original v3 gates. It adds shipment assignment, a schematic vehicle map, C# playback and illustrative arrival windows, independent tracking-feed failures, saved-location fallback, matching support diagnostics, and recovery. It does not add live GPS, a real fleet integration, delivery confirmation, REST, SQL or production authentication. See [tracking behavior and walkthrough](TRACKING.md).

Local Release build `local-a929d83353b3` passed **40 C# tests and 20 browser tests** with `npm run verify`. This includes the existing order and theme cases and the new tracking cases. The browser tests execute the real trimmed C# WebAssembly service. The first automatic-playback check exposed a polling/start-time boundary; polling now starts after the initial tracking result, and the final suite passed. [Recorded local results](verification/tracking-browser-summary.json).

Light/dark tracking, outage, support and recovery screenshots were refreshed. The final map precedes scenario controls, and manual tracking changes preserve the displayed page. The 768×1024 portrait and 390×844 narrow layouts were visually inspected; selected dark tracking text passed 4.5:1 contrast checks with no page-level horizontal overflow. These checks are not a complete accessibility audit or physical-device test.

[Tracking workflow 48708400516](https://github.com/NorthwoodsCode/dealer-order-desk/actions/runs/48708400516) successfully built, tested, captured and deployed commit `8a53dfbe155668a8ccd4d918e8023b10b10925f9`. All **40 C# and 20 browser cases passed in Actions**, with no skipped or flaky browser cases. The hosted browser suite took 61.3 seconds. Both the [Actions live check](verification/tracking-actions-live-smoke.json) and the [independent public-browser check](verification/tracking-independent-live-smoke.json) passed the complete order and tracking workflows, expected build ID, real .NET runtime, direct-order reload and asset MIME checks with zero console/request errors. Both used the normal smoke script without an increased assertion budget.

Single-run startup-to-Orders observations were 1,209 ms on the GitHub runner and 5,964 ms independently. These are environment-specific measurements, not performance guarantees. Each check recorded 28 WebAssembly asset responses across initial load and reload. The exact tested Pages artifact was downloaded and packaged as the ZIP below; its checksum is recorded in the [verification summary](verification/tracking-browser-summary.json). Light/dark screenshots and WebM/MP4 backups were refreshed from that run. The existing presentation is archived at its original build and does not claim to show tracking or the expanded test counts.

## Toolchain and artifacts

This table records the preceding published talking-points release. The current local exception inbox build and its verification are recorded above.

| Item | Observed version / location |
|---|---|
| .NET SDK / runtime | 10.0.405 / 10.0.16 |
| WASM workload | `wasm-tools`, manifest 10.0.116/10.0.100; runtime pack 10.0.16 |
| Node / npm | 24.24.0 / 11.21.3 |
| React / Vite / TypeScript | 19.3.1 / 8.4.2 / 5.9.3 |
| React Three Fiber / Three.js | 9.8.2 / 0.187.0 |
| Leaflet / TypeScript definitions | 1.9.4 / 1.9.21 |
| Playwright / Chromium | 1.66.0 / 160.0.8195.19 |
| Local application build | `local-05765754e680` — strict TypeScript, compilation and three final targeted hint cases passed; nine affected cases passed before the scrolling refinement |
| Deployed application commit | `0b1622115fdb82c7982d533b900293136ebfd25c` |
| Deployable static directory | `artifacts/talking-points-deployed-pages/` — exact tested/uploaded Pages artifact; `artifacts/pages/` retains the local build |
| Deployable ZIP | `artifacts/dealer-order-desk-deployed.zip` with adjacent SHA-256 file |
| Core results | Hosted: `artifacts/talking-points-actions/verification-evidence/artifacts/core-tests/core.trx` |
| Browser results | Local focused run: `artifacts/browser-results.json`; hosted full run: `artifacts/talking-points-actions/verification-evidence/artifacts/browser-results.json` |
| Screenshots and capture provenance | `docs/screenshots/`, including `evidence.json` (light) and `dark-evidence.json` (dark) |
| Automated recording | `artifacts/dealer-order-desk-walkthrough.webm`; local H.264 MP4 backup also prepared, slowed 4× for easier viewing |
| Live results | `docs/verification/talking-points-actions-live-smoke.json`, `talking-points-independent-live-smoke.json`, `talking-points-live-visual-check.json` and `talking-points-browser-summary.json`; earlier records retained separately |

Local build/test environment: Linux, isolated temporary .NET/Node/browser installations, static loopback server at `/dealer-order-desk/`. Restricted-environment MSBuild process communication required running the build outside the sandbox. No such workaround is required in the GitHub-hosted Ubuntu workflow.

## Original gate and check results (historical)

| Gate / check | Result | Evidence |
|---|---|---|
| G0 / B1 foundation | **Passed** locally and on Pages | Commit `964b3bba32ef574e02c058d789d0762d2d3f990e`: React read DEMO-1042 through C#, toggled the actual C# source and received an unchanged saved fallback. Live Chromium observed .NET 10.0.16 and 14 WASM assets. [G0 workflow](https://github.com/NorthwoodsCode/dealer-order-desk/actions/runs/48651951316) |
| G1 / C1–C8 | **Passed** | 20 xUnit cases; `npm run test:core`. Includes exact fixtures, ownership, fallback/history, no invented uncached details, invalid inputs, cancellation/timeout, same-order sequencing, reset/persona/scenario invalidation |
| Strict TypeScript / Release assembly | **Passed** | `npm run verify`; source-generated serialization exercised after trimming |
| G2 / B1–B8 | **Passed** | `npm run verify`; 16 Playwright tests passed in 53.4 s locally against build `local-769dde4f724e`, including four touch viewports |
| Screenshots / recording | **Passed** | `npm run screenshots`, actual workflow; cached/support references match in capture evidence |
| G3 / D1–D2 completed interface | **Passed** | [Dark-theme workflow 48689472738](https://github.com/NorthwoodsCode/dealer-order-desk/actions/runs/48689472738) built, tested, captured, uploaded and deployed commit `24db454`. Its live smoke passed at 01:24 UTC Dec 11 (Dec 10 Central Time), including matching build, full C# workflow, direct-route reload and correct asset MIME types, with zero console/request errors |
| D3 résumé preservation | **Passed** | Only the separate `NorthwoodsCode/dealer-order-desk` repository/environment was modified; only the isolated appearance key `dealer-order-desk:theme` is persisted; no other origin storage or service worker operations |
| G4 / T1 physical tablet walkthrough | **Not run** | Candidate device required; browser emulation is not physical-device evidence |
| G4 / T2 local backup on tablet | **Not run** | Media exists locally; candidate must transfer and open it on the device |
| Offline PWA / separate ASP.NET Core–SQLite host | **Not applicable** | Unselected optional extensions, not implemented or claimed |

Tested layouts: 1180×820 and 1024×768 landscape, 768×1024 portrait, and 390×844 narrow; touch emulation, rotation, clipboard rejection, visible controls and no page-level overflow. All five landscape captures and additional portrait/narrow captures were visually inspected. Light screenshots were refreshed from the successful Actions artifact; dark screenshots were captured from the public HTTPS application. Both capture records identify the deployed commit. Core tests use a manual UTC clock and controlled asynchronous sources; the bounded-timeout test also verifies actual timer cancellation. No business responses are intercepted in browser tests.

Original delivery single-run timing: local C# handshake 666 ms; live startup-to-Orders 844 ms on the GitHub runner and 4,444 ms from the independent local browser. These are environment-specific observations, not device or network guarantees. Live smoke loaded 14 WASM assets per startup (28 across its initial navigation and reload). The palette deployment startup-to-Orders took 1,407 ms on its GitHub runner and 3,010 ms in the independent browser check. The dark-theme deployment measured 1,287 ms on its GitHub runner.

Live URL: **https://northwoodscode.github.io/dealer-order-desk/**. Repository: **https://github.com/NorthwoodsCode/dealer-order-desk**. The subsequent evidence/documentation-only commit does not change the deployed application; its CI skip preserves the verified application build ID above.

## Resolved issues and delivery decisions

- Installed the required .NET 10/Node 24 tools instead of substituting JavaScript for C#.
- Verified SDK runtime-pack defaults and retained globalization assets; no AOT or threading requirement.
- Corrected an interop input DTO issue caught by Release-browser startup tests. Mutable request properties preserve defaults with source generation; null/oversized inputs are rejected. The runtime handshake remains a required regression check.
- Created the separate repository as private initially. GitHub returned HTTP 422 because the account plan did not support Pages for it. The user authorized public source, and only this repository was changed to public. The private interview specification is ignored and absent from Git/Pages.
- GitHub initially created a Pages environment rule for `master`. Updated that new environment's rule to the intended `main` branch; the existing résumé environment was not touched. The G0 deployment then passed.
- Local development deliberately uses build-and-preview, not a development-only runtime loader. C# changes require another build.

## Palette update

At the user’s request, the interface now uses red, near-black and white informed by [Wausau Supply’s public website](https://www.wausausupply.com/), observed December 10, 2026. The site’s CSS uses `#EE3D42`, `#0F0F0F`, and white; this is an observed website palette, not a claimed official brand standard. The application uses `#EE3D42` for accents and `#C42430` for action buttons/links (5.77:1 contrast against white). Neutral surfaces replace the previous blue tints. Amber warnings and green success states retain their meanings. The original demo icon remains; no company logo was copied.

The header, active navigation, buttons, links, focus rings, timeline, favicon and browser theme color were updated. All 20 C# and 13 browser tests passed locally and in Actions; all five screenshot states plus portrait/narrow layouts were inspected. Published computed colors and the matching build ID were independently checked. Screenshots, WebM/MP4 backups and the deployable ZIP were refreshed from the successful Actions artifact. See [browser results](verification/palette-browser-summary.json) and [live palette evidence](verification/palette-live.json).

## Remaining candidate action

Complete and sign the [physical-tablet and backup checklist](DEMO_GUIDE.md). Do not call the project physically tablet-verified or reliably offline-capable before the corresponding checks actually run.

## Dark theme

The header now includes a keyboard-accessible **Dark theme** toggle with an announced pressed state. It follows the device preference until a manual selection, then remembers that choice across reloads. The preference is applied before app rendering, and switching appearances leaves the C# session, saved verification and diagnostic reference intact. If storage is blocked, the toggle still works and reload uses the device setting. The preference key is isolated from other projects.

The dark palette covers tables, fields, native controls, notices, status badges, diagnostics, loading and startup errors. Three additional browser tests cover system changes, keyboard interaction, persistence, unrelated-storage preservation, denied storage/runtime failure, the full dark workflow, text contrast and touch layouts. Local and Actions verification passed all 20 C# and 16 browser cases. Dark screenshots include [orders](screenshots/dark-orders.png), [cached order](screenshots/dark-cached-order.png), and [support investigation](screenshots/dark-support-investigation.png).

All three theme tests also passed directly against the public HTTPS deployment. The first independent run passed two cases but hit the local five-second assertion deadline on runtime recovery; the trace recorded successful runtime responses and the recovered Orders screen. The live rerun used a 20-second assertion allowance for cold WebAssembly startup and passed all three cases in 23.2 seconds. This changes only the independent verification budget, not the published app. See [theme browser evidence](verification/theme-browser-summary.json). The five dark captures were then regenerated from the exact live build; the deployable ZIP and light walkthrough backups were refreshed from Actions.
