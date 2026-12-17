# Before a dealer call

Choose **Explore scenarios → Before a dealer call → Open sales brief**. This replaces the current fictional session once the new records are ready. A failed start leaves the previous session intact. The browser switches to Sales Representative and opens `#/sales/brief/DEALER-A`. Orders remains the landing page.

## One-minute rehearsal

1. **Lead with the count.** Northwoods Supply Company ordered 20 siding panels. Shipment SHIP-1042-A carries 12, and the dealer reported receiving 10. Two were reported missing. Eight have yet to ship. The trim boards and fastener packs match their own shipped quantities.
2. **Decide what to ask.** Can the crew start with 10 panels? Maya Chen is reviewing the discrepancy with a noon check-in. The truck’s arrival estimate cannot tell the crew when the other eight panels will ship.
3. **Set 2 PM callback.** Check the dealer update, then copy, select or print it. Undo removes the callback from the draft. These controls send no message and create no calendar reminder. The West Ridge pickup quote is a separate conversation. Its fictional price is $1,118 before tax, with an estimated decision on December 22. That date has no bearing on quote expiration.
4. **Correct receipt** in Presenter tools. The presenter uses the dealer’s existing receiving workflow, then returns to Sales and rechecks the case. The count changes to 12 and the shortage clears. The eight unshipped panels and the callback remain. Open Receipt history to see all three events, then use Sales brief to return.
5. **Compare support contacts in Portal insights.** This opens the independent fictional week at `#/insights/support`. Partial orders generated 20.0 contacts per 100 orders versus 4.3 for other orders. All three open cases came from the other group. Start with service risk when planning the next call.

For the outage rehearsal, start the sales scenario again. Choose **Presenter tools → Case source unavailable**. The count remains visible and the draft says “I’ll check with Support.” Choose **Restore case source**. The status remains unknown until **Check case** succeeds. Expand Source checks & records to compare the last attempt with the last successful check.

## Evidence and boundaries

- [Before correction](screenshots/sales-before.png) · [After correction](screenshots/sales-after.png) · [Dark phone](screenshots/sales-phone-dark.png) · [Support comparison](screenshots/sales-comparison.png)
- [Offline rehearsal video](sales-rehearsal.webm) · [Offline callback](screenshots/sales-offline.png). The browser loads the app first, then Playwright disconnects the network. A cold start or reload still requires the app files.
- **Implemented.** C# stages the scenario, checks account and actor scope, calculates the price, ranks the reasons and derives the counts, case display, callback and draft. The original services handle the dealer report, Support review and correction. React formats Central time and currency. Only the dealer update prints from this view. Existing public analytics events are unchanged. Preparing a sample quote does not emit a quote-save event.
- **Simulated.** The rep has one assigned account. A saved December 10 visit supplies the comparison point. Opening the brief leaves it unchanged. The appointment clock stays at December 17, 2026, 9 AM Central. Source checks use actual session timestamps. The case check reads the version of the receiving review independently of order and location availability. Reset and reload clear all session records.
- **Future work.** Multiple accounts, visit completion, territory analysis, persistent reminders, authenticated CRM and operational sources require separate work. The 30-second goal requires a timed human exercise covering the quantities, follow-up and any incorrect promise. The result-ready timer measures software latency only.

## Verification

The December 17 local Release build `local-f80a400903df` used Node 24.24.0, .NET SDK 10.0.405 and Playwright 1.66.0. All 80 C# tests, eight UI tests and the strict TypeScript check passed. The WebAssembly build succeeded without optional native optimizations because the local SDK did not have the `wasm-tools` workload installed.

All **72 Chromium tests passed in one run** with no skips or retries. Port 4173 was occupied when `npm run verify` reached the browser step. The same Release build was served on a free loopback port, and `npm run test:e2e` ran with `LIVE_URL` set to that local preview.

The screenshots and recording come from `local-8a0829656440`, which passed all 71 original browser tests. An additional [order recovery test](../tests/e2e/insights.spec.ts) reproduced a blank page on that build. To exercise the fix, choose **Presenter tools → Uncached outage → Restore source**, then **Refresh status** without leaving the order. The order and feedback form should appear together. The test confirms that feedback links to the successful check for DEMO-1044.

The sales checks cover direct account and role denials, duplicate requests, recovery after a failed case check, copy and print contents, keyboard navigation, dark and light layouts from 320 to 1,180 CSS pixels, enlarged text and the offline rehearsal. The comparison uses the portal’s [nearest-rank median](PORTAL_INSIGHTS.md#support-contacts-and-unanswered-questions).

To repeat the checks after [repository setup](../README.md#build-and-run), run these commands at the repository root. Confirm that `node --version` prints `v24.24.0`. If an earlier Node installation takes precedence after `nvm use`, put the version from `.nvmrc` first on the shell path.

```bash
nvm use
node --version
SALES_CAPTURE=1 npm run verify
npm run preview
```

Open [Explore scenarios on the local preview](http://127.0.0.1:4173/dealer-order-desk/#/scenarios). The capture flag refreshes the screenshots and recording. Physical-device testing and a timed field study require a device and participants. The [GitHub Pages workflow](https://github.com/NorthwoodsCode/dealer-order-desk/actions/workflows/pages.yml) reports deployment and hosted test results separately.

See [sales workflow tests](../tests/DealerOrderDesk.Core.Tests/SalesTests.cs), [support comparison tests](../tests/DealerOrderDesk.Core.Tests/SupportComparisonTests.cs) and [browser rehearsal](../tests/e2e/sales.spec.ts). The entry in [JourneyCards](../src/dealer-order-desk-web/src/journeys.tsx) can be removed independently. The original guided examples still start from their own resets.
