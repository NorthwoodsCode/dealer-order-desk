# Dealer Order Desk

Open [Explore scenarios](https://northwoodscode.github.io/dealer-order-desk/#/scenarios) and choose **Before a dealer call → Open sales brief**. Review a reported shortage, set a callback, then correct the receipt and compare support contacts. [Walkthrough, screenshots and offline rehearsal](docs/SALES_BRIEF.md).

**Visual experience:** house exterior previews, saved-design comparisons, a visual Insights overview, shipment/receiving quantity bars and interactive price breakdowns. [Feature walkthrough](docs/VISUAL_REVIEW.md) · [Release status](docs/VISUAL_RELEASE.md) · [Restore the previous version](docs/ROLLBACK.md).

A dealer design-to-order proof of concept: configure a product in 3D, calculate fictional USD pricing, save a quote and create a simulated order. Quote approvals, shipment receiving reports, an exception inbox, order visibility, geographic delivery tracking, source-outage recovery, support diagnostics and Insights complete the customer story.

[Open the demo](https://northwoodscode.github.io/dealer-order-desk/) · [Technology stack](#technology-stack) · [Role alignment](#alignment-with-the-customer-solutions-developer-role) · [Build and run](#build-and-run) · [Build/deployment runs](https://github.com/NorthwoodsCode/dealer-order-desk/actions/workflows/pages.yml) · [Two-minute demo guide](docs/DEMO_GUIDE.md) · [Verification record](docs/IMPLEMENTATION_STATUS.md)

| Real implementation | Simulated or intentionally absent |
|---|---|
| React 19 / TypeScript interface; compiled C#/.NET 10 services executed in WebAssembly | Fictional orders, personas, timestamps and ERP-like source |
| Calculated sample pricing, saved quote snapshots and idempotent simulated order creation | Invented prices, quantities and discount rules; no payment, real inventory or external ordering |
| Validated snapshots, source timeout, account/role rules, diagnostics, reset, asynchronous request guards | No actual ERP integration, production authentication or shared support system |
| Release browser tests and GitHub Actions → Pages deployment | No ASP.NET backend on Pages; interop JSON is not REST |
| Tablet-responsive interface and backup screenshots/recording | Offline PWA and ASP.NET Core/SQLite host are optional and unimplemented |

The interface uses red, near-black and white, informed by [Wausau Supply’s public website](https://www.wausausupply.com/). Its red accent (`#EE3D42`) is paired with a darker action red (`#C42430`) for readable links and white button labels. Amber and green retain their warning/success meanings. This remains an independent demo with an original icon and fictional data. Use **Dark theme** in the header to switch appearances. The initial theme follows your device; a manual choice is remembered across visits. Switching themes preserves the current order and support session.

![Orders screen from the running application](docs/screenshots/orders.png)

**Interview slides:** [PowerPoint with speaker notes](docs/presentation/dealer-order-desk.pptx) · [PDF backup](docs/presentation/dealer-order-desk.pdf) · [Presenter notes and evidence](docs/presentation/README.md). Four core slides explain the dealer problem, outage/support workflow, browser architecture and role fit; a fifth technical appendix explains the timestamps. The deck uses actual application captures and distinguishes implemented features from future work.

[Dark orders](docs/screenshots/dark-orders.png) · [Dark support investigation](docs/screenshots/dark-support-investigation.png)

[Fresh order](docs/screenshots/fresh-order.png) · [Cached order](docs/screenshots/cached-order.png) · [Matching support investigation](docs/screenshots/support-investigation.png) · [Uncached outage](docs/screenshots/unavailable-order.png)

## Technology stack

| Area | Technology / configured version | Purpose in this project |
|---|---|---|
| Interface | React / React DOM **19.3.1**, TypeScript **5.9.3**, HTML and CSS | Typed customer and presenter views, responsive layouts, light/dark themes and accessible controls |
| Business rules | C# / **.NET 10**, SDK **10.0.405** | Configuration validation, sample pricing, quote/order workflows, tracking, diagnostics and metric calculations |
| Browser execution | .NET WebAssembly, `JSExport` and JSON interop | Executes the compiled C# services in the visitor's browser through a typed TypeScript client |
| 3D visualization | React Three Fiber **9.8.2**, Three.js **0.187.0** | Loads the illustrative house and product assembly on demand, with component selection, camera controls and a static fallback |
| Geographic map | Leaflet **1.9.4**, optional OpenStreetMap tiles | Displays simulated delivery checkpoints and positions; a local SVG diagram handles unavailable tiles |
| Frontend build | Vite **8.4.2** | Bundles the interface and lazy-loaded scenes for the `/dealer-order-desk/` deployment path |
| Development tooling | Node.js **24.24.0**, npm, .NET `wasm-tools` | Runs setup/build scripts, restores dependencies and assembles the static Release artifact |
| C# tests | xUnit **2.9.3**, Microsoft.NET.Test.Sdk **18.0.1** | Verifies business rules, source failures, account scope, cancellation and session integrity |
| Browser tests | Playwright **1.66.0**, Chromium | Exercises the compiled application, responsive/touch layouts, WebGL, screenshots and live deployment checks |
| Formatting tests | Node.js built-in `node:test` | Checks time formatting, daylight-saving transitions and freshness labels |
| Build and hosting | GitHub Actions → GitHub Pages | Builds and tests the Release artifact, deploys the verified files and checks the published build |
| Session state | C# in-memory storage; browser `localStorage` for appearance only | Keeps quotes, simulated orders, observations and diagnostics within one browser session; reset/reload clears business state |

The browser hosts both the interface and the C# services. There is no application server, database or external business API in this deployment. JSON crosses the JavaScript/.NET interop boundary; the optional map tiles are a separate external resource.

Versions come from [package.json](package.json), [.nvmrc](.nvmrc), [global.json](global.json), [the .NET target configuration](Directory.Build.props) and [the C# test project](tests/DealerOrderDesk.Core.Tests/DealerOrderDesk.Core.Tests.csproj). The SDK allows the latest installed patch within its configured feature band. See [architecture](docs/ARCHITECTURE.md) for runtime and storage details, [the code walkthrough](docs/CODE_WALKTHROUGH.md) for implementation entry points, and [the deployment workflow](.github/workflows/pages.yml) for build and release steps.

## Needs attention, approvals and receiving

The new **Needs attention** inbox links active source failures, stale tracking, changed arrival windows, quote approvals and reported shipment shortages to their next action. Repeated failed checks update one issue; verified recovery preserves its history. Each persona sees only its account scope.

Saved quotes can request approval from a separate demo approver; order creation is blocked until that quote is approved. Shipment receiving reports compare expected and received quantities per product: 12 shipped and 10 received means two reported missing, independently of eight still unshipped. Scoped support can review and record simulated resolutions. Version checks, duplicate-request handling and retained history protect each workflow.

Open **Needs attention → Try an inbox example** for repeatable approval, shortage and verification scenarios. These reset the current session. [Behavior and walkthrough](docs/EXCEPTION_INBOX.md) · [Implementation and publication status](docs/IMPLEMENTATION_STATUS.md#exception-inbox). The extension is published on the demo site, with earlier releases retained separately in the status record.

Published verification passed **68 C# tests, six formatting tests and all 57 browser checks**, strict TypeScript and the Release build. Hosted public-site checks passed the portal workflows, including approval and receiving; independent checks verified tracking navigation and responsive layouts. [Release results and screenshots](docs/verification/tracking-discovery-release.json).

## Contextual page guides

Hover over **Talking point** beside a page title or a speech-bubble icon beside a section heading to reveal a short line from the interview script. Keyboard focus also reveals it; tap/click pins it, and Escape, another tap or an outside click dismisses it. Pricing cues follow the displayed amount, and metric cues follow the selected data source. Hints stay out of printed quotes.

Choose **? Page guide** beside a page title for its audience, usage steps, potential Wausau value and a worked example. An optional interview talking point keeps the explanation close to the live feature. Guidance follows the current page, including saved quotes and newly created orders, and stays out of printed quotes. [Full presenter reference](docs/PAGE_HIGHLIGHTS.md).

## Guided customer journeys

Use **Explore scenarios** in the navigation to start the sales brief or choose one of four guided dealer situations: a partial shipment, an order-source outage with saved information, an unavailable order without saved information, or an incoming delivery. Each card explains **who, what, when and why**. **Start fresh scenario** resets this browser's fictional session and its references; **Dismiss guide** only hides the instructions. Guide progress follows actual C# results and the matching support record. Orders remains the default landing page.

**Presenter tools** consolidates persona selection, independent order/location simulation settings, reset and actual runtime evidence. It is collapsed by default. Customer information reports the result of actual reads; a normal simulator setting is not a claim that current data was retrieved. The shipment summary precedes the map, verification ages update without changing their timestamps, and arrival windows use readable Central Time ranges with precise details available on demand.

The earlier customer-interface update was deployed and verified: 40 C# tests, six time-formatting tests and 27 browser cases passed in GitHub Actions, and both hosted and independent live checks completed all four journeys. See [the journey and UI guide](docs/CUSTOMER_JOURNEYS.md) and [deployment evidence](docs/IMPLEMENTATION_STATUS.md#customer-interface-update-historical). The presentation deck remains a dated capture of the earlier interface.

## Portal insights and business value

Open [Portal insights](https://northwoodscode.github.io/dealer-order-desk/#/insights) to explore dealer adoption, answers found, lookup speed, search friction, successful verification, freshness, support demand, partial-shipment questions, arrival-estimate accuracy and observed feed recovery. Each metric explains its calculation, example and possible use by Wausau's customer-platform, support or operations teams.

**This demo session** measures actual interactions with simulated sources. **Fictional business example** calculates population/support/delivery metrics from inspectable example records: 60% adoption, 75% positive feedback, nine contacts per 100 orders and 80% arrival-estimate accuracy. These are fictional illustrations, not Wausau results or targets. Use the guided measurement walkthrough, feed/age filters and JSON evidence download to explain how a decision follows from the data. [Definitions, examples and walkthrough](docs/PORTAL_INSIGHTS.md).

The earlier Insights release passed **47 C# tests, six time-formatting tests and 30 browser tests** locally and in GitHub Actions. Hosted and independent live checks also passed the metrics walkthrough. [Deployment evidence](docs/IMPLEMENTATION_STATUS.md#portal-insights-historical).

## 3D product explorer

Open **DEMO-1042 → View products in 3D** to explore an illustrative Diamond Kote siding-and-trim assembly. Rotate or select components to connect them to the existing sample SKUs and order quantities. A separate configuration sandbox uses C# validation, retains the last accepted preview after rejection, and never changes the placed order. Product names come from linked manufacturer pages; the geometry, swatches, SKU assignments and trim constraint are explicitly illustrative.

**Portal insights → 3D experience** measures rendering, time until interactive, configuration acceptance and optional helpfulness, with raw evidence and a separate fictional dataset. The interface loads 3D on demand and provides a static fallback. [Sources, walkthrough, architecture and metric definitions](docs/PRODUCT_EXPLORER.md).

## Design, quote and order

Open [Design & quote](https://northwoodscode.github.io/dealer-order-desk/#/quotes) → **Start a quote in 3D**. Apply a design, adjust quantities, compare sample delivery/pickup pricing and save a quote. Review its line items, then create a separate simulated Processing order. Quote counts, sample quoted value and conversion update from session records. The original sample order remains unchanged. Color swatches, three camera presets and a showroom preset make the live demonstration easier to present. Price-change callouts explain the previous-total comparison, and saved/printed quotes include an illustration of their accepted design.

Prices are fictional USD examples, not Wausau or manufacturer prices. Tax, live inventory, payment and external submission are absent. Reset/reload clears quotes and newly created orders. [Worked example, role fit and verification](docs/DESIGN_QUOTE_ORDER.md).

Published and verified: **68 C# tests, six formatting tests and all 57 browser tests** passed in GitHub Actions. Hosted public checks completed design-to-order, quote approval, receiving, presentation shortcuts and existing portal scenarios; independent public checks passed the tracking navigation and layout cases. [Latest deployment evidence](docs/IMPLEMENTATION_STATUS.md#tracking-discovery).

## Delivery tracking example

Order pages now include a **Shipment tracking** section. DEMO-1045 explicitly explains why its Shipped status has no map, and eligible accounts can open the clearly labeled DEMO-1042 map example without resetting their session. **Order quantities** is a separate section.

Open **DEMO-1042 → Track shipment**. Follow a fictional vehicle on an illustrative map, advance its location, simulate a tracking outage, investigate its reference, then restore the tracking feed. The 12 shipped siding panels are assigned to SHIP-1042-A; the eight unshipped panels have no vehicle position or arrival estimate. C# produces the playback, timestamps and estimated arrival window. React displays the results, with automatic checks every 15 seconds while the tracking page is visible.

The **Delivery progress** panel pairs a pannable OpenStreetMap background with current/saved position, checkpoint progress, origin/destination, arrival estimate and verification age. Zoom, fit-route and center-on-vehicle controls support keyboard use. If geographic tiles fail, a local diagram preserves the route and shipment context; retrying the map does not change tracking data.

**This is simulated delivery tracking, not live GPS or a WSC/carrier integration.** The route and arrival window are fictional; vehicle position does not prove delivery. The route connects checkpoints directly rather than calculating a road itinerary. OpenStreetMap provides geographic tiles without API credentials or location permission. Order-source, tracking-feed and map-background failures are independent. See the [customer walkthrough, architecture and tests](docs/TRACKING.md).

[Delivery progress](docs/screenshots/delivery-progress.png) · [Saved position](docs/screenshots/delivery-progress-saved.png) · [Offline diagram](docs/screenshots/delivery-progress-offline.png) · [Dark delivery map](docs/screenshots/dark-delivery-progress.png)

## Alignment with the Customer Solutions Developer role

This independent portfolio project addresses the design, quote, order, visualization and support responsibilities in the supplied Wausau Supply Company Customer Solutions Developer posting. Its strongest evidence is the working dealer workflow: a validated 3D design feeds calculated prices, a saved quote becomes a simulated order, and the same portal supports order visibility and failure recovery. C# and React code, scoped session metrics and repeatable verification support that demonstration. The mapping below explains the relevance of the current implementation; it does not claim that the project implements WSC's platforms or establishes every qualification for the role.

### Responsibilities: what is demonstrated, how, and why

| Role responsibility | How the project addresses it and why it matters | Evidence and current boundary |
|---|---|---|
| **E-commerce development** — develop, test and deploy customer-facing enhancements | A selectable 3D design, calculated sample quote, saved quote review and simulated order creation demonstrate a B2B design-to-order workflow. Searchable, account-scoped order lists and shipment detail views cover post-order visibility. Last-verified timestamps, explicit outage states, responsive layouts, and light/dark themes help dealers understand the information available to them. | [React interface](src/dealer-order-desk-web/src/main.tsx), [order/support views](src/dealer-order-desk-web/src/views.tsx), and [browser tests](tests/e2e/application.spec.ts). The independent quote/order demonstration is implemented in the existing C# runtime. It is not an Optimizely extension or production checkout; there is no real payment, pricing service or enterprise submission. |
| **Integrations** — connect customer platforms to ERP, product, pricing and order systems | The `IOrderSource` boundary feeds shared C# validation and refresh logic. Timeouts, source failure classification, and preserved verified snapshots demonstrate how a customer interface can remain understandable during an upstream failure. | [Source contract](src/DealerOrderDesk.Core/Models.cs) and [application service](src/DealerOrderDesk.Core/OrderDeskService.cs). The source is simulated. There is no actual Infor M3, ION, Dynamics 365, PIM, pricing, middleware or external REST integration. |
| **Configurator, CPQ and visualization support** | A selectable Diamond Kote product illustration maps to sample order lines. A separate draft uses C# option validation and retains the last accepted configuration after rejection; structured specifications and visual state stay aligned. | [Product explorer](docs/PRODUCT_EXPLORER.md) and [product tests](tests/DealerOrderDesk.Core.Tests/ProductTests.cs). Configuration rules are explicitly fictional scene constraints. Calculated fictional prices, quote snapshots and simulated order conversion now connect the visualization to a commercial workflow. No EQ/CPQ integration, actual Wausau pricing, manufacturer CAD or production compatibility engine is implemented. |
| **EDI onboarding and maintenance** | Recorded failure references and repeatable troubleshooting scenarios provide a related support pattern for investigating failed exchanges. | No X12 transactions, partner onboarding, EDI mappings, acknowledgments or EDI transport are implemented. This project does not establish EDI experience. |
| **Customer-facing AI and automation** | The order/support workflow is a concrete customer task that can be explained and tested independently of an AI interface. | No customer-facing agent, LLM integration or AI automation is implemented. AI-assisted development of this repository is distinct from delivering a customer-facing AI feature. |
| **Production support and root-cause analysis** | Recorded source failures have references tied to the actual attempt, outcome, duration and snapshot use. Support can investigate it, restore the simulated source and verify recovery. This connects a dealer's symptom to inspectable technical evidence. | [Support view](src/dealer-order-desk-web/src/views.tsx), [review findings and fixes](docs/REVIEW.md), and [recovery tests](tests/e2e/application.spec.ts). Diagnostics are limited to the current browser session; this is not a shared production support system or evidence of production incident/on-call experience. |
| **Quality, security and release management** | Input validation, account/role rules, cancellation and stale-request guards protect the demonstrated workflow. Git, locked dependencies, Release tests, automated deployment and live checks make changes reviewable and reproducible. | [Core tests](tests/DealerOrderDesk.Core.Tests/WorkflowTests.cs), [review tests](tests/e2e/review.spec.ts), and [Pages workflow](.github/workflows/pages.yml). Browser persona checks are not production authentication or authorization. Independent code review, production load testing and adherence to WSC-specific standards require separate evidence. |
| **Agile delivery with product managers and the architect** | The small dealer-to-support scenario has observable acceptance conditions and a repeatable demo. It provides a concrete way to discuss customer priorities, failure behavior, tradeoffs and completion evidence with technical and non-technical stakeholders. | [Demo guide](docs/DEMO_GUIDE.md) and [verification status](docs/IMPLEMENTATION_STATUS.md). The repository does not establish participation in an actual sprint team, stakeholder-approved backlog or estimation process. |
| **Vendor and contract-developer collaboration** | A documented source boundary, typed result contracts, setup commands and failure evidence give another developer specific behavior to implement or investigate. This supports handoffs and technical discussions. | [Architecture](docs/ARCHITECTURE.md) and [code walkthrough](docs/CODE_WALKTHROUGH.md). Vendor engagement, contract-developer review and platform knowledge transfer require examples beyond this repository. |
| **Technical documentation** | Build instructions, architecture, a presenter walkthrough, recorded limitations and verification evidence explain how the application runs and how to reproduce its behavior. This makes the work easier to review and support. | [Architecture](docs/ARCHITECTURE.md), [demo guide](docs/DEMO_GUIDE.md), [review record](docs/REVIEW.md), and [implementation status](docs/IMPLEMENTATION_STATUS.md). These describe the actual application and distinguish simulated and optional capabilities. |
| **Occasional after-hours support and other assigned work** | A repeatable failure/recovery scenario, deployment evidence and backup presentation material support a discussion of preparation and troubleshooting discipline. | The project does not establish availability for a support rotation, operational response times or experience with additional duties. Those require separate discussion and examples. |

### Technical skills and remaining gaps

| Skill in the posting | Current evidence | What remains |
|---|---|---|
| **C#/.NET, JavaScript/TypeScript, HTML/CSS, React** | React 19 and TypeScript render the interface; actual .NET 10 services execute validation, quantities, snapshots and diagnostics through WebAssembly. | The present runtime is the browser. No ASP.NET Core server is implemented. |
| **Optimizely or comparable B2B commerce** | A working design-to-order scenario demonstrates configuration, calculated pricing, quote review and post-order visibility. | No Optimizely or other commercial B2B platform implementation is present. Identify the target product and version before studying its APIs and extension points; study alone is not hands-on experience. |
| **REST/JSON APIs and SQL** | Typed DTOs and serialized JSON cross the JavaScript/.NET interop boundary. | Interop is not HTTP. The proposed ASP.NET Core REST API and EF Core/SQLite mode are unimplemented, and business data is currently held in memory. |
| **Azure cloud services** | GitHub Actions builds the app and GitHub Pages hosts its static files. | This does not demonstrate Azure deployment, Azure identity or Azure integration services. |
| **M3/ION, Dynamics/Power Platform, EDI, configurators and AI/LLM tools** | Failure handling and explicit data contracts provide related integration concepts. The project is AI-assisted. | Actual platform integrations and customer-facing AI are absent. The independent 3D configuration example uses fictional rules; it is not an enterprise configurator integration. AI assistance does not establish experience delivering an AI product. |

The interview demo prioritizes the visible design, pricing and order workflow. An optional REST/SQLite host could later add real HTTP contracts and durable data access while reusing the existing C# rules. It should be described as implemented only after real HTTP, file-backed SQLite, restart, isolation and browser workflow checks pass. The published Pages demo must remain independently usable. Optimizely study can strengthen interview preparation, with sources and product/version distinctions, but should remain clearly identified as study.

### Professional capabilities and experience

| Capability in the posting | What this repository can help demonstrate |
|---|---|
| **Maintainable, tested code and ownership** | Separated C# rules, source simulation and React rendering; regression tests and documented fixes. The presenter should explain the design and make a small change or debug a failure. Production ownership requires additional experience. |
| **Analytical and problem-solving skills** | Distinguishing source failure from invalid data; preserving the last verified payload; separating business-event, verification and attempt timestamps; preventing older requests from overwriting newer state. |
| **Customer understanding and clear communication** | Dealer-readable status messages, explicit uncertainty, touch layouts, theme choice and a support handoff tied to a real diagnostic reference. Documentation serves both a technical reviewer and a demo audience. |
| **Independent prioritization, organization, flexibility and attention to detail** | A bounded workflow, explicit optional scope, repeatable commands, verification records and documented interface/review corrections provide concrete material for discussing these habits. They do not independently prove workplace performance. |
| **Learning new technologies** | The React/.NET WebAssembly integration and documented toolchain provide a specific learning topic to explain. The presenter should be candid about AI assistance and distinguish concepts understood from features merely observed working. |

Education, the posting's two years of related development experience with a qualifying degree or four years of equivalent experience, and prior e-commerce/web/integration employment must be supported by the candidate's résumé and examples. Git and automated delivery are visible here; agile-team experience, building-materials/manufacturing/distribution experience and collaboration history require separate evidence. Fictional dealer data supplies industry context, not industry employment experience.

The Schofield/Wausau location preference, possible on-site attendance equivalent to one week per month, occasional travel, after-hours availability and office/computer working demands are candidate-specific considerations. A software demonstration cannot establish those commitments. In a team discussion, frame this work around how a developer would clarify requirements with product managers and the architect, report evidence and limitations to the Customer Platform Technology Director, and follow the team's standards. Accurate claims and explicit limitations support the posting's emphasis on integrity.

### A focused interview demonstration

Lead with **Design & quote → Start a quote in 3D**: configure Graphite Lap Siding with Wide demo trim, set siding quantity to 40 and choose pickup. Show the **$1,100.10 before-tax sample total**, save the quote, create its simulated order and show session conversion. Then use the existing DEMO-1042 for a separate delivery/support example:

1. Open **DEMO-1042** and explain ordered, shipped and remaining quantities, plus the three timestamps.
2. Simulate a source outage and refresh. Explain why the saved payload and last-verification time remain unchanged.
3. Follow the generated reference into **Support investigation** and connect the dealer-facing message to the recorded failed attempt.
4. Restore the source and return to the order. Show that verification advances without inventing a shipment change. Use **Uncached outage** to show the separate case where no details can be presented.
5. Show the shared C# service, a relevant regression test and the deployment evidence. Explain the browser execution model and the boundaries of simulated identity and source data.

A concise introduction for the current implementation:

> This dealer portal connects product design, pricing, quotes and orders in one visible workflow. A 3D configuration feeds a calculated sample quote, which becomes a simulated order. Delivery information, support recovery and session metrics show how the portal could help dealers and Wausau teams follow what happens next. React provides the interface and C# runs the rules through WebAssembly. Prices, orders and enterprise sources are simulated; the workflow and its validation are executable.

Use the project alongside examples of prior work, collaboration, prioritization and support. Be prepared to explain and modify its code, including the parts produced with AI assistance. It is supporting evidence for the role, not a prediction of a hiring outcome.

## Build and run

Prerequisites: Node **24.24.0** (`.nvmrc`), .NET SDK **10.0.405** (`global.json`, `latestPatch`, prereleases disabled), npm and Git. The build uses the matching `wasm-tools` workload. These are development tools; the presentation tablet only needs a compatible browser and internet access.

```bash
npm run setup
npm run setup:e2e
npm run verify
npm run preview
```

Open `http://127.0.0.1:4173/dealer-order-desk/`. `setup` runs from Node built-ins before npm dependencies exist, restores the workload, runs `npm ci` and locked NuGet restore. On a Linux build machine missing browser OS libraries, run `npx playwright install --with-deps chromium` with the appropriate system privileges.

| Command | Result |
|---|---|
| `npm run build` | Release-publish .NET, typecheck/build React, assemble `artifacts/pages/` with a matching build ID |
| `npm run preview` | Serve only that artifact at the exact Pages prefix; missing assets return 404 |
| `npm run dev` | Build, then preview; stop/rebuild after C# or UI changes (no hot reload) |
| `npm run verify` | C# tests, time-formatting tests, strict TypeScript, one Release build, then Chromium tests against that same artifact |
| `npm run screenshots` | Actual 1180×820 screenshots and local WebM recording from the assembled artifact |
| `npm run smoke:live -- https://northwoodscode.github.io/dealer-order-desk/` | Isolated live-browser runtime/build check, complete workflow and direct-hash reload |

Lockfiles are committed. SDK patch changes that alter runtime dependencies require a deliberate lockfile update; do not bypass locked restore. The local build ID is a source-content hash; Actions uses the full commit SHA. See `build.json` in the artifact/live site and **Presenter tools → Runtime & build information**.

The uncompressed static artifact is approximately 9.4 MB. The 3D scene is a separate lazy-loaded JavaScript chunk (about 942 KB uncompressed / 246 KB gzip in the local verification build); it is not fetched on the Orders page. Actual runtime readiness is measured in the presenter panel; there is no guaranteed connection/device timing. The application code and .NET runtime load from the same deployment origin. The optional OpenStreetMap background falls back to a local diagram. Public site analytics are separate from simulated Portal insights and can be blocked without affecting the demo.

## Delivery and boundaries

The workflow builds/tests pull requests with read-only repository permissions. Only eligible `main` runs configure/upload/deploy Pages. Deployment receives the exact verified static directory, then checks the HTTPS site against the expected commit. Verification artifacts include C# results, browser results, screenshots, recording and live smoke JSON. Select a successful [Actions run](https://github.com/NorthwoodsCode/dealer-order-desk/actions) to download them; the video is not part of the website's startup download.

Each browser session owns its C# memory. Hash navigation keeps that state; reload/reset starts a new predictable session and clears support references. A reference cannot be resolved in another visitor's browser. Source recovery preserves historical diagnostics for the current run. No service worker or business-data persistence is used. Only the appearance choice is stored, under the isolated `dealer-order-desk:theme` key; blocked storage gracefully falls back to the device theme on reload. Other origin storage and the existing résumé repository/site are untouched.

Physical-tablet and locally saved backup checks remain separate from browser emulation. Use the [device checklist](docs/DEMO_GUIDE.md) before declaring presentation readiness.

Read the [architecture](docs/ARCHITECTURE.md) and [code walkthrough](docs/CODE_WALKTHROUGH.md) for the actual classes, tests and limitations. The implementation is AI-assisted. Orders and activity are simulated; product context is attributed to linked manufacturer sources.

## Public site analytics

The GitHub Pages site uses [Umami Cloud](https://umami.is/) for aggregate traffic. The shared portfolio dashboard groups this project under `order-desk`. On the live site, each eligible page load sends a pageview and a successful quote save sends `quote-saved`. The reports include browser, device and approximate location. No analytics cookies, replay, form data, query strings, URL fragments, or user identifiers supplied by the app. The browser sends normal connection metadata to Umami. The application does not require analytics to start or work.

Local builds, automated browsers, offline sessions and browsers signaling Global Privacy Control or Do Not Track are excluded. To opt out on this browser across the portfolio, set `localStorage.setItem('umami.disabled', '1')` on the Pages origin and reload. Remove that key to opt back in.

The locally served [Umami tracker](https://cloud.umami.is/script.js) is an unmodified MIT-licensed copy in `src/dealer-order-desk-web/public/umami/script.js` (SHA-256 `417a0b92f86899cb94acadcfabc431f1dbff2cb8d2b131f029580e3fd26713dd`). Review changes and rerun privacy checks before replacing it. Clear the public website ID in `src/dealer-order-desk-web/public/analytics.js` and redeploy to stop collection.
