# Specification re-review

Re-reviewed December 10, 2026 (Central Time), after the initial delivery. This audit compares the implemented code and delivery commands with the supplied v3 requirements rather than treating the earlier green test run as sufficient evidence.

## Findings corrected

1. **Stale clipboard confirmation.** A second failed refresh creates a new C# diagnostic reference, but React previously retained the prior reference's “Reference copied” feedback. A regression test reproduced the issue against the deployed artifact. Keying the reference component by its actual reference now resets that feedback when the reference changes, in both dealer and support views.
2. **Push-trigger coverage.** The workflow previously tested pushes only to `main` plus pull requests. It now builds/tests every pushed branch; configure/upload/deploy steps remain restricted to eligible `main` runs. This aligns the trigger with the specification's distinction between testing pushes and publishing the default branch.

## Verification

`npm run setup` and `npm run verify` were executed in `/tmp/dod-rereview-clean`, copied from source without `node_modules`, `bin`, `obj`, prior artifacts or private specification files. Locked npm/NuGet restoration, Release publishing and strict TypeScript checking passed. npm reported zero dependency vulnerabilities at setup time.

**20 C# tests and 13 Chromium browser tests passed** against `local-f0413fbdc70b`. The browser suite includes the original ten tests plus three focused review tests. These call the actual trimmed C# exports, never substitute business responses.

| Requirement area | Review evidence / disposition |
|---|---|
| G0: real React → C# WebAssembly at the Pages subpath | Initial local and live proof retained; every final browser run checks the C# handshake and build ID |
| Exact fixtures, quantities and seed/reset state | Source and C1/C8 tests checked against the specified six orders; remaining quantities computed in C# |
| Fresh/cached/unavailable behavior and timestamp preservation | C1–C4 plus repeated complete browser workflows; no invented unavailable details |
| Actual diagnostic lookup, history and access rules | C2/C3/C5; new direct-export checks reject out-of-scope reads and dealer diagnostic access |
| Input validation and error classification | C7 plus new Release-interop tests for null, wrong-type, oversized, malformed and unknown inputs; no session mutations from rejected requests |
| Async integrity, revision and same-order sequence guards | C8 controlled source tests; B5 navigation/persona/scenario/reset browser checks |
| Search, saved-status filters, Back/Forward and direct routes | B4 plus new explicit Forward-navigation and support-reference reload checks |
| Session isolation and references after reset/reload | New independent-browser check confirms isolated runs/source state and rejects another session's reference |
| Tablet presentation, touch and clipboard behavior | Four automated viewport sizes, rotation, overflow checks, copy denial and new successful-copy/repeated-refresh regression |
| Startup failure and static asset delivery | B6/B8: real WASM/JS/CSS URLs, MIME types, no `/api` or development-loader dependency, failed-runtime recovery |
| Build and deployment pipeline | Clean setup/verify passed; build once then upload that tested artifact; publication only from `main` with separate permissions |
| Screenshots, recording and documentation | All five required screenshot states, matching cached/support reference, actual recording, architecture/code/demo/status docs present |
| Résumé and private material preservation | No résumé changes or origin storage cleanup; private specification/configuration absent from tracked source and static output |
| Physical tablet and opening backup files on that device | **Not run — candidate device required**; these remain the only required readiness checks without device evidence |
| Offline PWA and ASP.NET Core/SQLite | **Not applicable — optional and unimplemented**; no expanded claims |

The corrected application was deployed as `2135c2160be9b536f2cf8b7521779b3e1765b0cd` by [successful workflow 48683373548](https://github.com/NorthwoodsCode/dealer-order-desk/actions/runs/48683373548). That workflow passed the 20 C# tests, all 13 browser tests, screenshot capture and live smoke verification. All three targeted review tests also passed directly against the public HTTPS site in independent browser contexts. See [browser results](verification/review-browser-summary.json), [live smoke evidence](verification/review-actions-live-smoke.json), and `IMPLEMENTATION_STATUS.md`. No additional missing required software feature was identified in this review. This is evidence-based verification, not a guarantee against every possible browser/device defect.

## Subsequent palette correction

The user requested Wausau Supply’s red/black/white palette after this review. That visual update is deployed as `07ca60d2db908717bbe715755ead3a3f49cdc92a`. All 20 C# and 13 browser tests passed again, along with live workflow and rendered-color checks. Current screenshots, artifact and evidence are documented in [implementation status](IMPLEMENTATION_STATUS.md#palette-update); the review results above describe the earlier audit.

The later dark-theme addition is deployed as `24db4545f94eb678249fff9e6b5cd71773966d4b`, with 20 C# and 16 browser cases passing locally and in Actions. Current appearance behavior and independent live verification, including a cold-start test timeout and successful rerun, are recorded in [implementation status](IMPLEMENTATION_STATUS.md#dark-theme).
