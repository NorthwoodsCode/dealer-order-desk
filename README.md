# Dealer Order Desk

A dealer order-status proof of concept: open an order, simulate a source outage, retain its last verified information, investigate the matching support reference, then restore the source and refresh.

[Open the demo](https://northwoodscode.github.io/dealer-order-desk/) · [Build/deployment runs](https://github.com/NorthwoodsCode/dealer-order-desk/actions/workflows/pages.yml) · [Two-minute demo guide](docs/DEMO_GUIDE.md) · [Verification record](docs/IMPLEMENTATION_STATUS.md)

| Real implementation | Simulated or intentionally absent |
|---|---|
| React 19 / TypeScript interface; compiled C#/.NET 10 services executed in WebAssembly | Fictional orders, personas, timestamps and ERP-like source |
| Validated snapshots, source timeout, account/role rules, diagnostics, reset, asynchronous request guards | No actual ERP integration, production authentication or shared support system |
| Release browser tests and GitHub Actions → Pages deployment | No ASP.NET backend on Pages; interop JSON is not REST |
| Tablet-responsive interface and backup screenshots/recording | Offline PWA and ASP.NET Core/SQLite host are optional and unimplemented |

The interface uses red, near-black and white, informed by [Wausau Supply’s public website](https://www.wausausupply.com/). Its red accent (`#EE3D42`) is paired with a darker action red (`#C42430`) for readable links and white button labels. Amber and green retain their warning/success meanings. This remains an independent demo with an original icon and fictional data. Use **Dark theme** in the header to switch appearances. The initial theme follows your device; a manual choice is remembered across visits. Switching themes preserves the current order and support session.

![Orders screen from the running application](docs/screenshots/orders.png)

[Dark orders](docs/screenshots/dark-orders.png) · [Dark support investigation](docs/screenshots/dark-support-investigation.png)

[Fresh order](docs/screenshots/fresh-order.png) · [Cached order](docs/screenshots/cached-order.png) · [Matching support investigation](docs/screenshots/support-investigation.png) · [Uncached outage](docs/screenshots/unavailable-order.png)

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
| `npm run verify` | C# tests, strict TypeScript, one Release build, then Chromium tests against that same artifact |
| `npm run screenshots` | Actual 1180×820 screenshots and local WebM recording from the assembled artifact |
| `npm run smoke:live -- https://northwoodscode.github.io/dealer-order-desk/` | Isolated live-browser runtime/build check, complete workflow and direct-hash reload |

Lockfiles are committed. SDK patch changes that alter runtime dependencies require a deliberate lockfile update; do not bypass locked restore. The local build ID is a source-content hash; Actions uses the full commit SHA. See `build.json` in the artifact/live site and **Demo controls → Runtime & build information**.

The uncompressed static artifact is approximately 8 MB. Actual runtime readiness is measured in the presenter panel; there is no guaranteed connection/device timing. The runtime and UI load from the same deployment origin without third-party fonts, APIs or CDNs.

## Delivery and boundaries

The workflow builds/tests pull requests with read-only repository permissions. Only eligible `main` runs configure/upload/deploy Pages. Deployment receives the exact verified static directory, then checks the HTTPS site against the expected commit. Verification artifacts include C# results, browser results, screenshots, recording and live smoke JSON. Select a successful [Actions run](https://github.com/NorthwoodsCode/dealer-order-desk/actions) to download them; the video is not part of the website's startup download.

Each browser session owns its C# memory. Hash navigation keeps that state; reload/reset starts a new predictable session and clears support references. A reference cannot be resolved in another visitor's browser. Source recovery preserves historical diagnostics for the current run. No service worker or business-data persistence is used. Only the appearance choice is stored, under the isolated `dealer-order-desk:theme` key; blocked storage gracefully falls back to the device theme on reload. Other origin storage and the existing résumé repository/site are untouched.

Physical-tablet and locally saved backup checks remain separate from browser emulation. Use the [device checklist](docs/DEMO_GUIDE.md) before declaring presentation readiness.

Read the [architecture](docs/ARCHITECTURE.md) and [code walkthrough](docs/CODE_WALKTHROUGH.md) for the actual classes, tests and limitations. The implementation is AI-assisted and uses only fictional data.
