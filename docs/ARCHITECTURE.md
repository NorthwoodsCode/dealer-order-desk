# Architecture

The [Portal insights extension](PORTAL_INSIGHTS.md) adds a C# observation store and calculation service in the existing browser session. Accepted order/tracking reads create scoped observations after revision checks; React reports result-ready timing and optional feedback. Example business metrics are calculated from an independent deterministic record set. Portal insights keeps these observations in memory. The separate [public site analytics](../README.md#public-site-analytics) send only pageviews and successful quote save events to Umami, without the observations or quote details.

```mermaid
flowchart LR
  Pages[GitHub Pages static files] --> React[React / TypeScript]
  React --> Client[WasmOrderDeskClient]
  Client --> Bridge[JSExport JSON dispatcher]
  Bridge --> Core[OrderDeskService]
  Core --> Source[IOrderSource]
  Source --> Simulator[SimulatedOrderSource]
  Core --> Store[ISessionStore / in-memory snapshots and diagnostics]
  Core --> Clock[TimeProvider]
```

GitHub Actions compiles the application; Pages serves the resulting files. The visitor's .NET WebAssembly runtime executes the C# services. There is no runtime server and no `/api` dependency. JSON across JavaScript/.NET interop is not a REST API.

`Core` contains the rules and immutable result records. `Simulation` supplies the fictional fixtures, a cancellation-aware 200 ms source adapter, and memory storage. `Wasm` is the composition root and allowlisted dispatcher. React consumes one typed client and handles rendering, navigation, interaction, generation guards, and Central Time formatting. It does not calculate remaining quantities or create support references.

## Refresh and failure

1. C# verifies directory ownership before accessing the source or a snapshot.
2. It captures session, revision, and the order's read sequence; the source is awaited without holding a lock, with a two-second timeout.
3. A successful response is validated for identity, statuses, quantities, unique line IDs, and coherent history before the snapshot is committed.
4. Only declared source unavailability or a classified timeout can use a saved snapshot. Its payload, source timestamp, and verification time are retained unchanged.
5. Every returned failure reference already identifies a diagnostic containing the actual attempt time, measured duration, outcome, snapshot use, and prior verification. Invalid data and unexpected failures do not masquerade as successful fallback.

`sourceUpdatedAt` is the business event time; `lastVerifiedAt` is the last accepted retrieval; `lastAttemptedAt` belongs to the current attempt. Recovery changes verification, not the source's shipment information.

## State and access

The allowlisted personas are Dealer A, Dealer B, the Northwoods Supply Company approver for Dealer A, and Support. A reference is not authorization. Dealer access to diagnostics is rejected in C#, and support is scoped to the two seeded accounts. These checks are executable behavior, **not a production security boundary**: the browser receives all fictional data and code.

`DemoDealers.NorthwoodsName` supplies the company display name for personas, order directory entries, shipment destinations and commerce messages. Demo status includes the allowlisted personas so React can populate the selector from C#; the commerce workspace also supplies its dealer label. Display-name changes do not change persona IDs, account IDs or access rules. [Naming and layout verification](verification/northwoods-company-name.json).

Reset creates a new run, fixture dates and seed snapshots, returns to Dealer A, and clears diagnostics. Persona/scenario changes advance revision while preserving history. An obsolete request cannot commit snapshots or diagnostics; older same-order reads cannot overwrite newer ones. React also discards results from obsolete navigation generations and clears protected content on persona switches.

Hash navigation preserves the session. Reload creates a new runtime and a clean default Dealer A session, then resolves the requested route. Independent tabs have independent memory. Business state is not persisted. Only the isolated appearance preference uses localStorage; no IndexedDB, service worker, origin-wide cache cleanup, or résumé configuration is used.

## Build boundary

The browser host uses the SDK's supported `JSExport` and `dotnet.create()` APIs with source-generated JSON metadata. It is single-threaded and interpreted, with no AOT requirement. The published runtime subtree is copied into `runtime/{buildId}/`; Vite uses `/dealer-order-desk/`. The UI compares the running C# build ID to its own build ID at startup. A failed runtime load displays a reload action; there is no JavaScript data substitute.

`WasmBuildNative=false` uses the ordinary runtime pack. The .NET 10.0.405 SDK requires leaving `RunAOTCompilation` unset for that configuration; explicitly setting it to `false` caused a relinking conflict. Globalization assets are retained. Compressed duplicate files and PDBs are excluded; required uncompressed runtime assets are preserved.

The optional ASP.NET Core/SQLite host and offline PWA are not implemented. A future server can compose the same services with server-enforced identity and durable storage, but that would need separate HTTP, persistence, concurrency and security verification.

References: [Microsoft .NET browser interop](https://learn.microsoft.com/en-us/aspnet/core/client-side/dotnet-interop/wasm-browser-app?view=aspnetcore-10.0), [GitHub Pages custom workflows](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages).

## Appearance preference

The header’s accessible **Dark theme** toggle switches the CSS theme without rebuilding the React application or restarting C# services. The HTML applies the saved/device preference before the application loads, including startup/error states. With no manual selection, device-theme changes are followed. Only `dealer-order-desk:theme` (`light` or `dark`) is written to localStorage; storage denial is handled, and no business data or other project’s keys are read, changed or cleared. The dark palette includes form controls, tables, cached/unavailable notices and support diagnostics.

## Delivery tracking extension

The user-authorized tracking extension adds a fourth hash route, `#/orders/DEMO-1042/tracking`, without introducing a backend dependency. `DemoComposition.CreateSession` composes the order and tracking services with the same C# session store and clock. Tracking has its own source availability, scenario revision, read sequences and account/shipment-keyed snapshots. Reset creates a new shared session, invalidating pending reads in both services. Support diagnostics identify their kind and shipment so the support view can return to the correct workflow.

`ShipmentMap` dynamically imports Leaflet for geographic context and renders C# route points and the accepted position as overlays. The only third-party runtime dependency is the optional OpenStreetMap tile background. Failure or an eight-second loading timeout switches to local SVG geometry; map retries never invoke a tracking read. An effect disposes the map, resize observer and loading timer on route/run changes or navigation. The side panel derives checkpoint playback progress from the accepted route index and preserves saved/unknown states. [Map behavior and provider attribution](TRACKING.md#delivery-progress-view).

The route, vehicle, coordinates and arrival window are fictional. The map overlays and fallback diagram project the C# coordinates; C# generates and validates location updates and derives shipped/unassigned contents. See [the tracking design and verification](TRACKING.md) for freshness, failure, playback, account-scoping and production integration boundaries.

## Customer journeys and presentation state

`journeys.tsx` defines four static fictional customer narratives and an observation reducer. `#/scenarios` is an optional route; the default is still `#/orders`. Starting a journey invokes existing client reset/scenario operations and navigates to the actual order or tracking view. It does not inject snapshots, diagnostics or business outcomes. The unavailable journey uses the existing uncached DEMO-1044 action. Other guides begin with a normal source read. Startup commands are serialized and guarded against obsolete navigation.

Guide state is React memory tied to the C# run ID, expected order and relevant response type. A preserved snapshot, matching support diagnostic and later successful verification advance the guide. The original reference stays visible after recovery. Explicit persona selection, reset or reload clears guidance; the intentional support handoff retains it. Dismissing guidance does not mutate C# state. No guide preferences or business state are persisted.

`PresenterTools` consolidates simulation controls and runtime evidence. Source booleans describe simulation settings, not the health of a real service or freshness of displayed data. `TrackingResult.LocationFreshUntil` exposes the C# one-minute location policy without duplicating its threshold in React. `time.ts` formats Central Time and age; it never changes a source estimate or verification. Important status transitions use live messages, while the ticking ages remain ordinary text.

## Product visualization extension

The [Design, quote and order extension](DESIGN_QUOTE_ORDER.md) adds `CommerceService` and run-scoped quote records to the existing runtime. Accepted configurations feed decimal price calculations. Quote saves retain immutable price snapshots; conversion adds a separate Processing order to the in-memory simulated source and directory, and a verified snapshot of that accepted local write. No existing seeded order is changed. Normal source reads, failures and account rules continue to apply. Request IDs, per-quote order IDs and run/revision checks prevent duplicate or obsolete mutations. No backend or external commerce platform was added.

`ProductExplorerService` reuses `OrderDeskService` for accepted order results, then provides explicit catalog mappings and an independent session draft. C# validates proposed configurations and records scoped rendering/submission/feedback observations. `ProductInsights` calculates separate metrics included in the existing report and JSON export. Drafts and product records use the shared run/revision/account boundaries and clear on reset.

The lightweight React product interface uses a dynamically imported React Three Fiber scene. Procedural geometry, on-demand rendering and a static SVG fallback support the presentation workflow without an external model service. The model and accepted specification consume the same C# configuration. [Full design and sources](PRODUCT_EXPLORER.md).


## Exception inbox and action workflows

`WorkflowState` in the C# session owns approval requests, versioned receiving reports, current source observations, failure episodes and arrival-review evidence. `ApprovalService` and `ReceivingService` enforce scope, roles, versions and request identity. `CommerceService.Submit` independently enforces requested approval. `InboxService` projects these records into account-scoped active/history items; it does not infer current failures from historical diagnostics or the capped analytics collections.

Order/tracking services record outcomes only after their existing run, revision and sequence guards pass. Reading the inbox can recognize a passed location-freshness deadline without making a source request or recording a verification. Arrival review is bound to a displayed version and persona. Source success, approval decisions and receiving resolutions have separate completion rules.

The WASM bridge exposes allowlisted workflow reads/actions and source-generated DTOs. React adds `#/attention` and `#/orders/:id/receiving`, uses the same runtime, and refreshes inbox state locally on changes and while visible. Quote approval stays on the saved-quote screen. Fresh examples drive actual service calls after an explicitly disclosed session reset. [Behavior, limits and verification](EXCEPTION_INBOX.md).
