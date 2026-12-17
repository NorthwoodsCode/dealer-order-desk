# Customer journeys and interface behavior

Open [Explore scenarios](https://northwoodscode.github.io/dealer-order-desk/#/scenarios). These are fictional dealer situations, not claims about WSC's internal processes. Each card explains who needs something, what they need, when the need arises, and why it matters.

| Journey | Starting state | Observed outcome |
|---|---|---|
| [Before a dealer call](SALES_BRIEF.md) | Prepare an order, dealer report, support review and separate quote in a new session | Record a callback, correct the count and verify case recovery |
| Understand a partial shipment | New Dealer A session; read DEMO-1042 | Validated quantities: 20 siding panels ordered, 12 shipped, 8 remaining |
| Continue during an order-source outage | New Dealer A session; verify DEMO-1042 | A later failed refresh preserves that payload and verification, resolves the matching support record, then recovers |
| Handle an order with no saved information | New session; uncached DEMO-1044 outage | Explicit unavailable result without invented details, matching diagnostic, then successful recovery |
| Prepare for an incoming delivery | New session; read DEMO-1042 tracking | Assigned/unassigned contents, preserved location during an outage, matching diagnostic, then new verification |

**Start fresh scenario** replaces the current fictional session and clears references. The notice beside the cards explains this before the action. **Dismiss guide** hides only guidance. Reset, reload or a manual persona selection removes the active guide; the intended demo-support handoff retains it. Another browser cannot resolve this browser's references. No guide progress is persisted.

The guides have no business-success “Next” button: their progress follows actual returned C# results for the expected order and run. An outage setting alone does not advance the saved-data journey. Repeated failed reads before investigation update the reference being followed; after matching support is observed, the original reference remains visible through recovery. Rapid navigation/startup is protected by the existing request generation guard. Direct scenario-route reload displays the chooser in a new session.

## Customer information

Shipment contents and the unshipped items appear before the map, without aggregating unlike products. The source is the existing C# shipment contract. The app shows observation time, verification time and attempt time as distinct facts. Verification ages update without advancing the timestamp or pretending a read occurred. Order information has no invented age-expiration policy.

Tracking uses the C# freshness cutoff for an aging displayed location. The primary arrival range is compact and formatted in Central Time. Exact times and coordinates are under **Location timing & coordinates**; product identifiers are under **Product codes**. Missing location means no vehicle marker or arrival estimate. A saved arrival window remains unchanged during an outage, and a past window receives an explicit message. No location state confirms delivery.

## Presenter tools

The collapsed **Presenter tools** panel contains persona selection, order-source simulation, location-feed simulation, reset, and actual runtime/build information. It uses a native details/summary disclosure with keyboard support and a responsive two-column/one-column layout. The theme control remains in the header.

Order normal/outage controls change only the simulator setting; the presenter then selects **Refresh status**. The uncached shortcut opens and reads DEMO-1044. Tracking controls act on an accessible tracking view and perform a location read after applying the scenario. Automatic location refresh is a customer-facing checkbox and remains outside the presenter panel.

The delivery guide starts with automatic checks off to preserve presentation timing and references. This pauses checks, not the simulated vehicle clock. The elapsed fictional route may be farther along when checked again. Reset or start a fresh scenario to restart it.

## Implementation and verification

- `src/dealer-order-desk-web/src/journeys.tsx`: narrative cards and result-driven guidance.
- `src/dealer-order-desk-web/src/presenter.tsx`: consolidated controls.
- `src/dealer-order-desk-web/src/tracking.tsx`: shipment summary, arrival and location display.
- `src/dealer-order-desk-web/src/time.ts`: shared Central Time and relative-age formatting.
- `src/DealerOrderDesk.Core/TrackingService.cs`: source validation and shared location freshness policy.
- `tests/ui/time.test.mjs`: midnight, non-today dates, both daylight-saving transitions and relative-age boundaries.
- `tests/e2e/journeys.spec.ts`: all four journeys through real Release WebAssembly, dismissal/reset, separate feed settings, responsive layout, theme, keyboard disclosure, and aging information without a new verification.

Run `npm run verify` for the required suite. `npm run screenshots` captures the actual guided states and presenter panel in addition to the order/tracking workflows. The live smoke also completes all four journeys. Current executed results and publication status are recorded in [implementation status](IMPLEMENTATION_STATUS.md); this document is not a physical-tablet sign-off.
