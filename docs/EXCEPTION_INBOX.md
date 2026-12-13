# Needs attention: inbox, approvals and receiving

The exception inbox connects observed order/tracking problems, quote decisions and dealer-reported shortages to their next action. It runs through the existing C# WebAssembly services and browser session. No external notifications, production identity, shared database or Microsoft Fabric connection is added. See [implementation status](IMPLEMENTATION_STATUS.md#exception-inbox) for executed checks and publication status.

## Open the inbox

Select **Needs attention**. The navigation badge and page summary count active items in the current persona's account scope. Filter by quote approvals, receiving, order checks or tracking; switch to **History** to inspect completed items. Each item links to its quote, receiving report, order or shipment. Failed source checks also retain a support reference.

**Update list** reevaluates session records and time-based freshness; it does not call upstream sources. The coverage summary shows how many orders and shipment feeds have actually been checked. An empty list means no issues were detected in those recorded checks, not that every order was verified. History filters reset when switching personas.

Expand **Try an inbox example** for three repeatable scenarios. Each explicitly resets the session, clearing prior quotes, reports, decisions and references:

- **Start fresh approval example** prepares a $1,118.00 before-tax sample pickup quote and requests approval. It uses Panel / Sand / Standard, 20 siding units, 10 trim boards and four fastener packs. The separate showroom example still totals $1,100.10.
- **Start fresh shortage example** verifies the existing shipment and opens its receiving form. The dealer supplies the received quantities and confirms the report.
- **Start fresh verification example** successfully checks DEMO-1042, then records a failed refresh with saved information. Restore the source and open the order to demonstrate verified recovery.

## Quote approval

On an unordered saved quote, **Request approval** starts optional review of that exact immutable quote. Its design, price book and total remain fixed. Once requested, C# blocks order creation until approval, including calls made directly through the WASM bridge.

Switch **Presenter tools → Demo persona → Northwoods Supply Company · Approver**. Open the quote from Needs attention and choose **Approve quote** or **Request changes**. A changes request requires a comment. The dealer cannot self-approve, and support does not have approval permission. After approval, switch back to Northwoods Supply Company to create the order; the existing source-availability check and duplicate-order protection still apply.

For changes, save a new quote, return to the previous quote and select it as the replacement. **Link replacement & request approval** preserves the earlier decision and requests a separate approval for the replacement. The old quote stays blocked. A pending request can be withdrawn; the withdrawn quote stays blocked and may be replaced. Ordered quotes cannot enter approval. Activity history identifies actors, decisions and times.

## Receiving and shortage review

From **DEMO-1042 → Track shipment**, choose **Report received quantities**. Enter every shipped product's received quantity, inspect **Review received quantities**, then submit. This is a dealer observation of an assigned shipment, not carrier proof of delivery or a change to source order quantities.

For the standard example, enter **10 siding units, 10 trim boards and four fastener packs**. The shipment contains 12 siding units, so two are reported missing. Eight additional siding units remain unshipped and are shown separately. Unlike products are never summed into one shortage quantity.

A report with a shortage appears in the dealer and support inboxes. Switch to **Demo Support**, open the report, and record **Under review** with a response or a resolution with a required note. Resolution choices are **Quantity correction agreed**, **Replacement arranged (demo)** and **Credit arranged (demo)**. These record demonstration outcomes; they do not send replacements, issue credits or modify source orders.

The dealer can correct received quantities. Corrections create a new report version and preserve history. A changed shortage reopens review; a correction matching every expected quantity closes the discrepancy without claiming that a replacement occurred. Whole quantities must be between zero and the expected quantity. Over-delivery, damage classification, attachments and external claims integration are outside this version. Orders without assigned shipments cannot generate receiving reports.

## Source and arrival issues

Repeated failures for the same order or shipment feed update one active episode. A failed tracking check and its stale saved location share an item. Successful accepted verification resolves that feed's episode and leaves history; simply changing a simulator setting does not resolve it. Historical diagnostics and capped Insights observations are not the source of active inbox state.

Tracking locations become stale using the existing one-minute C# freshness rule. Order information has no new age-expiration policy. Ordinary partial shipments are not reported shortages. A map-background failure remains a map-rendering concern.

**Shift arrival later by 30 minutes**, in Presenter tools on tracking, changes the simulated estimate and checks the feed. A fresh window differing by at least 15 minutes in either endpoint from the first or last reviewed window creates an arrival-review item. This threshold is a fictional demo rule. Small changes accumulate against that baseline. **Mark arrival change reviewed** acknowledges the exact displayed version for the current persona; a newer material change needs review again. Saved estimates remain labeled during an outage. Neither arrival-window expiry nor reaching the route endpoint confirms a delivery.

## Implementation and verification

- [Workflow services](../src/DealerOrderDesk.Core/Workflows.cs) enforce approval, receiving, account/role rules, optimistic versions and duplicate-request handling.
- [Inbox service](../src/DealerOrderDesk.Core/InboxService.cs) combines current workflow records, source episodes and persona-specific arrival review.
- [Interface](../src/dealer-order-desk-web/src/attention.tsx) provides filters, evidence, review/report forms and history. All actions call the compiled C# services.
- [Core tests](../tests/DealerOrderDesk.Core.Tests/AttentionTests.cs) cover permissions, lifecycle, quantities, reset, stale versions, duplicate requests, freshness and independence from capped analytics.
- [Browser checks](../tests/e2e/attention.spec.ts) exercise the Release bridge and visible workflows, plus both themes and desktop/tablet/phone layouts. [Reusable workflow](../tests/e2e/attention-workflow.mjs) also extends future live smoke verification.

Session reset/reload clears the new records. Persona changes retain records but enforce scope. Source and arrival history retain up to 200 entries each; each approval/report retains up to 100 activity entries. Older history and request receipts can be trimmed with a visible notice, while current workflow records remain. The version guards prevent old mutations from being reapplied after receipt eviction. Physical-device rehearsal remains a separate check.

Release screenshots: [approval inbox](screenshots/attention-approval.png), [approved saved quote](screenshots/attention-approved-quote.png), [receiving report](screenshots/attention-receiving-report.png), [recorded resolution](screenshots/attention-shortage-resolved.png), and [dark phone inbox](screenshots/attention-dark-phone.png). These were generated from the tested release artifact. The release record identifies refreshed media and the older captures/deck that retain their prior provenance.
