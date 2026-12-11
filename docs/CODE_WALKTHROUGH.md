# Code walkthrough

| Topic | Implementation | Evidence |
|---|---|---|
| Application boundary | `src/DealerOrderDesk.Core/Models.cs`: `IOrderSource`, `ISessionStore`, `IDemoSeedFactory`, typed results | Core has no React, browser, ASP.NET or EF dependency |
| Composition / dependency injection | `src/DealerOrderDesk.Simulation/DemoSimulation.cs`: `DemoComposition.Create` | Constructor injection with explicit clock, source, seeds and storage |
| Fictional source | `DemoSeedFactory.Create`, `SimulatedOrderSource.GetOrderAsync` | Exact DEMO-1042 quantities; cancellation-aware fixed delay |
| Successful read | `OrderDeskService.GetOrderAsync`, `Valid` | `C1_ValidReadDerivesQuantitiesAndSavesOwnedSnapshot` |
| Last verified fallback and recovery | Same service, explicit unavailable/timeout branches | `C2_C4_OutagePreservesSnapshotAndRecoveryKeepsDiagnosticHistory` |
| No snapshot | `SetScenario("uncached")` and failure result | `C3_UncachedFailureHasOnlyDirectoryAndRealDiagnostic` |
| Access and list semantics | `ListOrders`, `GetSupportRequest`, scoped directory lookup | C5/C6 tests; no source fan-out in a list |
| Validation and error boundaries | `Valid`, narrowly classified catches | C7 invalid identity, quantity, duplicate, history, status, cancellation and timeout tests |
| Async integrity and reset | Captured session/revision/read sequence and short commit lock | C8 controlled `TaskCompletionSource` tests complete old reads after changes |
| Runtime boundary | `src/DealerOrderDesk.Wasm/Program.cs`: `Dispatch`, `BridgeJson` | Allowlisted operation switch; source-generated JSON, no reflection dispatch |
| Typed frontend client | `src/dealer-order-desk-web/src/client.ts` | Shared initialization promise, build-specific generated runtime import |
| Request generations | `main.tsx`: `load`, `change`, hash listener | B4/B5 navigation/persona/scenario/reset tests |
| Dealer/support rendering | `views.tsx`: `DetailView`, `SupportView`, `CopyReference` | B2/B3/B7 matching reference, no invented data, clipboard denial |
| Assembly and preview | `scripts/build.mjs`, `scripts/preview.mjs` | Exact prefix, strict missing-file 404 and WASM MIME type in B6 |
| Delivery | `.github/workflows/pages.yml` | Locked restore → core/typecheck → build once → browser tests → upload that artifact → Pages → live smoke |

Start with `GetOrderAsync`: it makes the core tradeoff visible. A source outage can preserve a verified read-only snapshot, but malformed data is a different failure. The diagnostic is created before its reference leaves C#, and recovery does not rewrite history.

Next read `WorkflowTests.cs`. The controlled source proves the difficult cases without relying on real enterprise systems. In particular, the older request is completed *after* reset/persona/scenario change or a newer request, and its result cannot commit.

Then run `npm run verify`. Playwright exercises the compiled Release artifact, not Vite's development server or intercepted business responses. Only static-file failure and clipboard denial are simulated by browser tests. The same workflow helper drives tests, screenshots and live verification.

The code is AI-assisted project work. It supplies demonstrable application behavior, not claims of prior professional platform integration. Real ERP adapters, production authentication, REST/SQL hosting and offline cold startup would each need additional implementation and evidence.

## Tracking extension

Start at `TrackingService.GetTrackingAsync` and `TrackingTests.T2_OutagePreservesLocationTimestampAndEstimateAndSupportResolvesActualAttempt`. The user-visible promise is that a failed tracking check cannot silently move a vehicle, refresh its verification time, or update its arrival estimate. `T6` proves older packets cannot move the marker backward; `T8`/`T9` cover state changes and overlapping reads. The TypeScript workflow in `tests/e2e/tracking-workflow.mjs` exercises those customer-visible behaviors through the real WebAssembly service and is reused for captures and live deployment verification.

`SimulatedTrackingSource` owns accelerated playback; `tracking.tsx` only projects and renders its coordinates. The code does not implement real GPS, a carrier API, road routing or delivery confirmation. See [tracking documentation](TRACKING.md).

## Guided customer experience

Start with `src/dealer-order-desk-web/src/journeys.tsx` to explain the four who/what/when/why scenarios. The observation reducer tracks actual C# results and the matching reference; it does not create business data. `main.tsx` starts scenarios through the existing typed client, using reset and the existing uncached shortcut, with generation guards for navigation. `presenter.tsx` groups simulation settings separately from customer information.

For the data-confidence story, follow `TrackingService.LocationFreshness` into `TrackingResult.LocationFreshUntil`, then the tracking view's aging warning. The service still validates source observations and preserves saved values. `time.ts` handles presentation only. Its six tests cover calendar boundaries, both DST transitions, and aging copy; browser cases prove that aging does not invent a new verification or change a saved estimate. The original C# and browser suites remain required.
