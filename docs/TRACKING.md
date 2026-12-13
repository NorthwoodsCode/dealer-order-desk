# Simulated delivery tracking

Open **DEMO-1042 → Track shipment** in [Dealer Order Desk](https://northwoodscode.github.io/dealer-order-desk/). The same Release build executes the order and tracking services in C# WebAssembly. No application server, API credentials, location permission or fleet-provider account is needed. The street background loads OpenStreetMap tiles; a local route diagram remains available when those tiles fail or take more than eight seconds.

This is **not live GPS, a real WSC vehicle, a carrier integration, a road-navigation map or proof of delivery**. Coordinates, vehicle, route and arrival estimates are fictional. Real geography provides context, while the route connects C# checkpoints directly and does not follow verified roads. REST, SQL persistence, production authentication and actual enterprise integrations remain unimplemented.

## Finding tracking from an order

Every accessible order detail page has a **Shipment tracking** section above **Order quantities**. DEMO-1042 shows **Map example available** with **Track shipment**. Other sample orders show **No tracking assigned** with an explanation; a Shipped status alone does not establish that a vehicle location or arrival estimate is available.

For an account that can access Dealer A, **View DEMO-1042 map example** opens that explicitly identified, different order without resetting the session. It does not assign a map to the current order. The same shortcut appears on an untracked order's direct tracking page. It is hidden for accounts without access to the example and on inaccessible-order responses. Order-source outages do not hide an assigned tracking link because the feeds are independent.

## Delivery progress view

The map pairs an interactive geographic background with a shipment status panel. It shows dispatch and destination, the current or saved position, checkpoint progress, a simulated arrival window and verification age. **Fit route**, zoom and center-on-vehicle controls support keyboard use; the map supports pan and touch zoom. Scrolling over it does not unexpectedly zoom the map. No driver identity, traffic, stops, driving distance or proof of delivery is invented.

Progress is `routeIndex / (route.length - 1) × 100`, rounded to a whole percent. It represents the six-point simulation, not distance traveled, percentage of an order delivered or a delivery guarantee. The final checkpoint says **Endpoint reached · delivery unconfirmed**. Without a verified position, progress is **Unavailable** and no vehicle marker is rendered. Saved positions retain their checkpoint, coordinates and estimate, use amber styling and are explicitly labeled.

Leaflet 1.9.4 loads on demand on the tracking route. OpenStreetMap supplies only the geographic tile background; no order, account or shipment identifiers are sent to it. Tile requests expose the requested map area and normal browser network metadata. Visible attribution, the standard HTTPS tile URL, normal browser caching and referrer behavior follow the [OSM tile policy](https://operations.osmfoundation.org/policies/tiles/). No tile prefetch, bulk download or offline tile cache is implemented. The offline fallback is original SVG geometry, not a copy of map tiles. A production deployment should select a suitable map provider and service agreement.

A failed geographic background does not fail the tracking feed or alter verification. **Retry map** reloads only the background and does not perform a location check. The live verification records third-party tile responses separately from application assets, preserving strict checks on all application requests.

## Customer journey

A fictional dealer employee is preparing to receive materials and needs to explain what is on the incoming shipment and how current its position is.

| Step | What to do | What to explain |
|---|---|---|
| View the shipment | Open DEMO-1042, then **Track shipment**. | SHIP-1042-A carries 12 siding panels, 10 trim boards and 4 fastener packs. Eight siding panels remain unshipped and have no vehicle location or arrival estimate. |
| Follow its position | Use **Advance simulated location**, or leave **Auto-refresh every 15 seconds** enabled. | C# produces the location and estimated arrival window. Location controls are in **Presenter tools**. Playback is accelerated and estimates are illustrative, not delivery commitments. |
| Handle missing updates | Select **Simulate tracking outage**. | The marker, reported time, verification time and arrival estimate are preserved from the last verified response. The warning makes that uncertainty explicit. |
| Investigate and recover | Follow **Investigate as demo support**, inspect the matching tracking record, select **Return to shipment tracking**, then **Restore tracking feed**. | The reference identifies the actual failed tracking read. Recovery performs a new read. The order quantities and shipment status do not change. |

For a repeatable presentation, turn auto-refresh off before demonstrating the outage. Every failed check produces a new reference; auto-refresh is a real check every 15 seconds while the tracking page is visible. Use **Check location** for a manual read. Scenario buttons apply their action and immediately check location.

**Uncached tracking outage** removes the saved location and makes the feed unavailable. The planned fictional route and shipment contents remain visible, but there is no vehicle marker, verified timestamp or arrival estimate. It does not remove saved order information.

The existing **Presenter tools → Simulate source outage** affects the order source. The location controls in the same panel affect the tracking feed. One can work while the other is unavailable. **Reset demo** or a page reload resets both feeds, clears snapshots and diagnostics, and starts a new route. Another browser has its own session and cannot look up this browser's references.

## Implementation and behavior

- `TrackingService` uses `ITrackingSource` and the shared session store. Account scoping runs before source access. Snapshot keys contain both account and shipment identity.
- `DemoSeedFactory` assigns the shipped portions of DEMO-1042's line items to SHIP-1042-A and derives its unassigned contents from the remaining quantities. No allocation is invented for the eight unshipped panels.
- `SimulatedTrackingSource` advances one route point per 15 elapsed seconds, plus explicit advance actions. The route starts on first access and stops at its endpoint. Reaching that point does not mark an order delivered or create proof of delivery. Source time continues while the tracking feed is interrupted; the displayed marker stays at the last verified point until a successful read.
- `VehicleLocation` carries identity, sequence, route point, coordinates, observation time and an illustrative arrival window. The current fixture contract requires coordinates to match a point in its fictional route. A real provider adapter would require an appropriate real-world location/route validation policy.
- Reads have a two-second timeout. Location identity, coordinate bounds, finite values, route index, sequence, timestamp and estimate ordering are validated before acceptance.
- Locations more than one minute old are not accepted as current. A packet with an older sequence or observation time cannot replace a newer saved location. Availability failures, timeout, stale packets or out-of-order packets can retain the last verified snapshot with a warning. Invalid or unexpected responses do not return a saved location as successful fallback.
- A failure reference resolves through the existing support service. Its diagnostic includes `kind: tracking`, shipment identity, actual attempt time, duration, outcome, previous verification and whether a saved location was returned. Recovery preserves prior diagnostics for the session.
- Session, persona, scenario and read-sequence guards prevent outdated asynchronous reads from committing. Tracking scenario changes use their own revision, independently of the order-source control.
- React renders the C# results through Leaflet or the offline SVG diagram; it does not generate locations, arrival estimates, shipment quantities or diagnostic references. Polling pauses while the document is hidden and ends on navigation. On return to a visible tracking page, a new read checks the latest position. Turning auto-refresh off pauses checks, not the simulated vehicle's clock.
- The screen separately shows **Location reported**, **Location last verified**, and **Latest location check**. If a displayed location ages beyond one minute between checks, it is labeled as old even without a new source request. The saved estimate remains explicitly qualified.

The JSON dispatcher adds `getTracking` with `{ "orderId": "DEMO-1042" }` and `setTrackingScenario` with `{ "orderId": "DEMO-1042", "action": "outage" }`. Other allowed actions are `normal`, `advance` and `uncached`. These are JavaScript/.NET interop operations, **not HTTP endpoints**. Only seeded, account-accessible tracking examples can be controlled.

## Verification and running

Use the repository's documented Node/.NET prerequisites, then:

```bash
npm run setup
npm run setup:e2e
npm run verify
npm run preview
```

Open `http://127.0.0.1:4173/dealer-order-desk/`. `npm run verify` includes the C# tracking tests and browser tracking workflow against the real Release artifact. The browser integration does not mock business responses.

`tests/DealerOrderDesk.Core.Tests/TrackingTests.cs` covers shipped/unassigned contents, timed C# playback, cached/uncached failures, matching support records, recovery, feed independence, account rules, invalid/stale/out-of-order packets, overlapping reads, reset, independent sessions, timeout and cancellation. `tests/e2e/tracking.spec.ts` covers the complete customer/support workflow, actual automatic playback, missing locations, direct reload, account scoping, dark/light responsive touch layouts, map controls, checkpoint progress, endpoint semantics and tile failure/retry. Map behavior tests substitute a deterministic image response for tiles; C# business responses remain real. Separate visual/live checks exercise the actual geographic provider. The existing order workflow remains part of the required suite.

```bash
npm run screenshots
npm run smoke:live -- https://northwoodscode.github.io/dealer-order-desk/
```

Screenshots include tracking, outage, support and recovery in both appearances. The live smoke now exercises both order and tracking workflows and checks the published build and runtime assets. Physical tablet verification remains a separate candidate action; browser touch emulation does not establish it.

## Future genuine tracking

An authorized fleet/carrier feed would need a verified order → shipment → vehicle mapping, trusted server-side account authorization, private provider credentials, a location validation policy, and policies for location freshness and customer-visible precision. A GPS position alone does not establish a delivery commitment. A server adapter could supply real source observations; it would need separate integration and security tests. The standalone Pages mode should continue using fictional data without depending on that service.

## Summary, freshness and arrival display

Assigned and unassigned contents appear above the map. The location feed's simulator setting is labeled separately from the order source in **Presenter tools**. Customer status reflects the latest returned result, with absolute verification time and an updating age. `TrackingResult.locationFreshUntil` is computed from the same C# policy used to reject stale source locations; React uses that cutoff to label an aging displayed position without performing a read.

Arrival windows use `America/Chicago`, compact minute ranges, explicit dates for non-today/overnight ranges, and both zone abbreviations across daylight-saving transitions. **Location timing & coordinates** retains the exact observation, attempt and arrival timestamps. An expired window is labeled as past; formatting never changes its stored values. Fresh/cached/unavailable distinctions and C# validation remain unchanged.
