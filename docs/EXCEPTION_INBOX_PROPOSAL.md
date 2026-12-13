# Exception inbox proposal

Status: accepted design, implemented and published. See [the implementation guide](EXCEPTION_INBOX.md) and [verification status](IMPLEMENTATION_STATUS.md#exception-inbox) for final behavior and executed checks. Scope includes order/tracking exceptions, quote approvals and shortage reporting, as requested. This first version uses the existing C# WebAssembly runtime and in-memory session state. Production identity, persistent shared records and external notifications remain separate work.

## Customer experience

Add **Needs attention** to the navigation, linking to `#/attention`. The page answers: what happened, which project/order/shipment it affects, what evidence supports it, and what the current user can do next.

Show an active-item count, category filters, and Active/History views. Each row contains a plain-language issue, its entity reference, first detected/latest updated times, verification or reporting evidence, and a specific action. Use text and icons as well as color. Desktop rows become cards on phones; keyboard navigation, both themes, contextual page guidance and talking points follow the existing interface.

Illustrative items after their corresponding demo actions:

| Issue | Evidence shown | Action |
|---|---|---|
| Quote needs approval · QUOTE-001 | Showroom refresh, $1,100.10, requester and request time | Approver: Review quote; requester: View approval |
| Two siding units reported missing · DEMO-1042 | SHIP-1042-A: 12 expected, 10 reported received | Dealer: View report; support: Review shortage |
| Order status could not be verified · DEMO-1044 | Failed check time, no saved details, support reference | Check order; investigate through the existing support handoff |
| Arrival window changed · DEMO-1042 | Previously reviewed window and newly verified window | Review arrival change |

Opening an item does not itself approve a quote, confirm a delivery, resolve a shortage or verify a source. Domain actions determine those outcomes. The page identifies its coverage as information observed in this demo session; an empty inbox does not establish that every account order was checked.

## Rules for order and tracking issues

| Condition | Trigger | Completion |
|---|---|---|
| Order verification failed | An actual, current order read returns a source failure, timeout, invalid data or unexpected error | A later accepted successful order read resolves the episode |
| Tracking verification failed | An actual, current tracking read fails; show whether a saved position is available | A later accepted successful tracking read resolves the episode |
| Location needs verification | A previously accepted location passes the existing C# one-minute freshness deadline | A newly accepted location with a current reported timestamp clears the condition |
| Arrival window changed | A fresh accepted tracking result materially differs from the retained comparison window | Explicit review acknowledges the displayed change; a newer material change requires review again |

Repeated failures update one active episode for the same account/entity/feed, retaining its first occurrence, attempt count and diagnostic references. A tracking failure and its stale saved location are presented as one item with both facts. Order and tracking failures remain separate because their sources and recovery are independent. A new failure after successful recovery starts a new episode.

Simulator toggles alone do not create or resolve issues. Old diagnostics remain historical after recovery. Canceled, denied or superseded operations do not create source-failure alerts. A map-tile failure remains a local map-rendering message unless there is a separate shipment-information problem.

Do not label an ordinary partial shipment as a shortage. Do not introduce an order-age expiration rule from the Insights filter: the current application has no such operational policy. Unchecked orders remain unknown rather than failed.

For arrival changes, retain the first accepted window and the last window reviewed by each persona. Compare only fresh accepted results. A proposed demonstration threshold is a change of at least 15 minutes in either endpoint, including accumulated changes since review; label this as a fictional demo rule. Add a deterministic **Shift arrival later by 30 minutes** scenario so the result is easy to demonstrate. The present simulator recalculates estimates during normal playback, so small updates must not create an alert on every check. During an outage, retain a pending arrival-change item but identify its estimate as saved information. A passed estimate or route endpoint never establishes delivery or a confirmed late delivery.

## Quote approval workflow

Add an optional **Request approval** action to an immutable saved quote. This is an explicit review workflow, not a claim about Wausau's purchasing policy or a new automatic spending threshold. A saved quote without a request is not an exception.

1. The dealer saves and reviews a quote, then requests approval.
2. Record the request against that exact quote snapshot, including its price book and total. Block order conversion while that request is pending or changes have been requested.
3. Add a **Northwoods Supply Company · Approver** demo persona with access to Dealer A. The requester cannot approve their own request; the existing support persona does not gain approval permission.
4. The approver opens the inbox item, sees the saved design and price breakdown, and chooses **Approve** or **Request changes**, with a required comment for changes.
5. Approval enables conversion of that quote for its authorized dealer requester. The existing source-availability checks and duplicate-order protection still apply.
6. A changes-requested decision becomes an item for the requester. A revised design is saved as a new quote and linked as the replacement; it requires its own approval request. The old quote and decision remain readable.

Keep the state explicit: Not requested → Pending → Approved, Changes requested or Withdrawn. An explicit withdrawal can close a pending review, but the withdrawn quote remains unavailable for conversion; a revised quote can follow a new review. Linking a replacement closes the old changes-requested task without implying approval of the replacement. Converted quotes cannot enter approval, and decided requests cannot be silently overwritten. Duplicate requests or decisions are idempotent; stale decisions cannot affect a newer request.

An approver's decision, actor and timestamp belong in history. Pending requests appear to the approver as actions and to the requester as waiting items. Approval history remains separate from whether an order was actually created. Quotes never inherit another quote's approval.

## Shortage reporting workflow

Add **Report received quantities** to a shipment with known line quantities. Use the assigned shipment lines as the expected quantities, not the full order or a map position. The user explicitly reports a receipt; tracking never generates a receiving report automatically.

1. Present the expected quantity for each shipped SKU and require an explicit received quantity, plus an optional note. For the first version, support whole quantities from zero through the expected quantity; over-delivery and damage classification can follow separately.
2. Show the calculated discrepancy for review before submission. For DEMO-1042, 12 siding units expected and 10 reported received yields two reported missing. The eight units not assigned to this shipment remain separately unshipped.
3. Submit a versioned receiving report with the reporting persona and timestamp. Describe it as a dealer report; it does not overwrite source order quantities or become carrier proof of delivery. An exact receipt creates a report without a shortage item.
4. An unresolved shortage appears in the dealer's inbox and the scoped support inbox. Support can move it to **Under review**, add a response, and record a simulated resolution with a reason.
5. Preserve the report, corrections, responses and resolution in history. A correction that changes the missing quantity requires renewed review; if it removes the discrepancy, record that as a correction, not a completed replacement.

Use one active receiving report per shipment, with explicit versions for corrections and request identifiers for duplicate submissions. Quantities are checked per SKU; unlike products are never combined into one shortage total. New orders without an assigned shipment cannot produce a shipment shortage report.

Suggested resolution choices are **Quantity correction agreed**, **Replacement arranged (demo)** and **Credit arranged (demo)**. Require a note and identify these as recorded demonstration outcomes. Closing the report does not create a real replacement, issue a credit, change the order source or establish a financial transaction. Photos, external claims and actual replacement/credit integrations are later additions.

## Inbox state and access

- Source conditions resolve from successful verification. Arrival changes close from review of a specific observed version. Approval and shortage tasks follow their own workflow states; there is no generic button that marks all issue types resolved.
- Acknowledge/review actions must identify the item version shown. They cannot silently dismiss a newer update. Arrival review is persona-specific so support viewing a change does not erase the dealer's review task.
- Filter records and permitted actions in C# by the active persona's accounts and role, including direct bridge calls. Show account labels in the support view. This extends executable demo rules; browser personas remain simulated identity.
- Reset/reload clears the inbox, requests and reports along with the existing session. Switching personas changes access without discarding the shared demonstration records. Cross-browser collaboration requires the later backend/persistence work.
- Reading the inbox does not poll every source, invent fresh data or count as source verification. Explicit **Check order/location** actions call the existing services. Time-based freshness is reevaluated locally while visible, with no upstream request.
- A zero-active state says **No issues detected in the checks recorded this session**, with coverage information. After reset, explain how to run an inbox scenario instead of presenting an unqualified all-clear.

## Implementation shape

The existing separation between C# rules, simulation and React rendering supports this addition. The main work is new workflow state and lifecycle rules, rather than just another list view.

| Area | Proposed change |
|---|---|
| Core records and services | Add approval requests/decisions, versioned receiving reports/resolutions, current order/tracking observations and exception episodes to session state. Add dedicated approval, receiving and inbox services. |
| Existing order/tracking services | Record current outcomes only after their run, revision and request-order checks pass. Retain the arrival comparison evidence before replacing a tracking snapshot. |
| Commerce service | Enforce requested-approval state inside order conversion; preserve immutable quotes and existing duplicate prevention. Link replacement quotes explicitly. |
| Inbox projection | Derive approval/shortage tasks from their authoritative workflow records and combine them with source episodes. Do not reconstruct active state from historical diagnostics or the capped Insights observation list. |
| WASM bridge and typed client | Add allowlisted reads/actions, source-generated DTOs and TypeScript contracts. Carry run, revision, item version and request identifiers on mutations. |
| React interface | Add `#/attention`, an active count, category/status filters, role-appropriate actions, approval review and receiving/report views. Reuse existing order/tracking/support links and navigation guards. |
| Demo controls | Add the scoped approver persona, an explicit arrival-change scenario and repeatable approval/shortage scenarios with clear reset behavior. |
| Documentation and evidence | Extend page guides, spoken cues, interview follow-ups, screenshots, live smoke and implementation status after verification. |

Keep current workflow state independent of capped analytics so reaching an observation limit cannot hide an active problem or prevent its resolution. Bound history separately with a visible truncation notice while retaining active records. Define typed business events for later Insights/Fabric work, but do not make inbox behavior depend on an analytics pipeline or claim a Fabric connection.

## Implementation sequence and verification

1. Define approval/receiving states, access rules and idempotency; implement and test the C# workflows and conversion guard.
2. Record source episodes and arrival evidence; implement inbox aggregation, account scope, deduplication and condition-specific completion.
3. Add the inbox and actionable review/report screens, then the repeatable demo scenarios and narration.
4. Run core/formatting tests, strict TypeScript, a Release build and browser checks against that same artifact. Review both themes and desktop/tablet/phone layouts; refresh deployment evidence only when a release is made.

Required cases include: requester cannot self-approve; a pending/changes-requested/withdrawn request blocks conversion even through direct bridge calls; a replacement needs its own approval; duplicate decisions and receipts are safe; 12 expected/10 received produces two missing independently of eight unshipped; exact receipts do not create alerts; corrected reports preserve history; account switches/reset/late results do not leak or mutate obsolete data; repeated failures do not duplicate inbox items; source toggles do not imply recovery; stale tracking is detected without fabricating a check; unchanged/small arrival updates do not flood the list; and recovery still works after Insights reaches its observation cap.

## Interview demonstration

Use separate repeatable scenarios so unrelated source outages do not obstruct quote conversion:

1. **Approval:** Save the showroom quote → request approval → open Needs attention as the approver → inspect and approve → return to the dealer → create the order.
2. **Shortage:** Open DEMO-1042's shipment → report 10 of 12 siding units received, with the other lines accounted for → show the two missing units separately from eight unshipped → review and record a demo resolution as support.
3. **Information quality:** Verify an order → simulate and observe a failed refresh → follow its inbox action → restore and verify the source → show the resolved episode in history.

Suggested spoken line: “The inbox turns the information in the portal into a work list. A dealer can see what needs attention and why, then follow the correct action. Approval, receiving reports and verification each have their own evidence and completion rules.”
