# Implementation and verification status

Observed on December 10, 2026. This record distinguishes the compiled application, hosted deployment, browser emulation and physical device testing.

## Toolchain and artifacts

| Item | Observed version / location |
|---|---|
| .NET SDK / runtime | 10.0.405 / 10.0.16 |
| WASM workload | `wasm-tools`, manifest 10.0.116/10.0.100; runtime pack 10.0.16 |
| Node / npm | 24.24.0 / 11.21.3 |
| React / Vite / TypeScript | 19.3.1 / 8.4.2 / 5.9.3 |
| Playwright / Chromium | 1.66.0 / 160.0.8195.19 |
| Local final application build | `local-b443880bc9b9` |
| Deployable static directory | `artifacts/pages/` (only distributable files) |
| Core results | `artifacts/core-tests/core.trx` |
| Browser results | `artifacts/browser-results.json` |
| Screenshots and capture provenance | `docs/screenshots/`, including `evidence.json` |
| Automated recording | `artifacts/dealer-order-desk-walkthrough.webm` |
| Live result | `artifacts/live-smoke.json` after live verification |

Local build/test environment: Linux, isolated temporary .NET/Node/browser installations, static loopback server at `/dealer-order-desk/`. Restricted-environment MSBuild process communication required running the build outside the sandbox. No such workaround is required in the GitHub-hosted Ubuntu workflow.

## Gate and check results

| Gate / check | Result | Evidence |
|---|---|---|
| G0 / B1 foundation | **Passed** locally and on Pages | Commit `964b3bba32ef574e02c058d789d0762d2d3f990e`: React read DEMO-1042 through C#, toggled the actual C# source and received an unchanged saved fallback. Live Chromium observed .NET 10.0.16 and 14 WASM assets. [G0 workflow](https://github.com/NorthwoodsCode/dealer-order-desk/actions/runs/48651951316) |
| G1 / C1–C8 | **Passed** | 20 xUnit cases; `npm run test:core`. Includes exact fixtures, ownership, fallback/history, no invented uncached details, invalid inputs, cancellation/timeout, same-order sequencing, reset/persona/scenario invalidation |
| Strict TypeScript / Release assembly | **Passed** | `npm run verify`; source-generated serialization exercised after trimming |
| G2 / B1–B8 | **Passed** | `npm run verify`; 10 Playwright tests passed in 30.1 s against build `local-b443880bc9b9`, including four touch viewports |
| Screenshots / recording | **Passed** | `npm run screenshots`, actual workflow; cached/support references match in capture evidence |
| G3 / D1–D2 completed interface | Awaiting final push/live check | G0 is already deployed; final interface will use the same verified Pages workflow |
| D3 résumé preservation | **Passed** | Only the separate `NorthwoodsCode/dealer-order-desk` repository/environment was modified; no persistent origin storage or service worker operations |
| G4 / T1 physical tablet walkthrough | **Not run** | Candidate device required; browser emulation is not physical-device evidence |
| G4 / T2 local backup on tablet | **Not run** | Media exists locally; candidate must transfer and open it on the device |
| Offline PWA / separate ASP.NET Core–SQLite host | **Not applicable** | Unselected optional extensions, not implemented or claimed |

Tested layouts: 1180×820 and 1024×768 landscape, 768×1024 portrait, and 390×844 narrow; touch emulation, rotation, clipboard rejection, visible controls and no page-level overflow. Core tests use a manual UTC clock and controlled asynchronous sources; the bounded-timeout test also verifies actual timer cancellation. No business responses are intercepted in browser tests.

## Resolved issues and delivery decisions

- Installed the required .NET 10/Node 24 tools instead of substituting JavaScript for C#.
- Verified SDK runtime-pack defaults and retained globalization assets; no AOT or threading requirement.
- Corrected an interop input DTO issue caught by Release-browser startup tests. Mutable request properties preserve defaults with source generation; null/oversized inputs are rejected. The runtime handshake remains a required regression check.
- Created the separate repository as private initially. GitHub returned HTTP 422 because the account plan did not support Pages for it. The user authorized public source, and only this repository was changed to public. The private interview specification is ignored and absent from Git/Pages.
- GitHub initially created a Pages environment rule for `master`. Updated that new environment's rule to the intended `main` branch; the existing résumé environment was not touched. The G0 deployment then passed.
- Local development deliberately uses build-and-preview, not a development-only runtime loader. C# changes require another build.

## Remaining candidate action

Complete and sign the [physical-tablet and backup checklist](DEMO_GUIDE.md). Do not call the project physically tablet-verified or reliably offline-capable before the corresponding checks actually run.
