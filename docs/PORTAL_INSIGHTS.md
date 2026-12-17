# Portal insights: measurement, examples and value

Open **Portal insights** in the main navigation, or use [the direct route](https://northwoodscode.github.io/dealer-order-desk/#/insights). This view is for demonstrating how customer-platform, support and operations teams could use measurements to identify dealer friction and prioritize improvements. It is aligned with the Wausau Supply Company Customer Solutions Developer role; the examples are not Wausau operational data, targets or measured benefits.

## Two explicit data sources

**This demo session** measures actual interactions with the simulated application. C# records accepted source checks, failures, saved-information use, searches and diagnostic investigations. React reports elapsed time when the current requested result is ready and accepts optional order feedback. The C# service validates the run and account before recording that feedback or timing. The page displays the current persona's permitted accounts. Reset, reload or starting a fresh journey clears the observations. Switching personas retains the session but changes its visible scope.

**Fictional business example** uses a deterministic set of raw records for the half-open UTC interval November 23–30, 2026. It includes 20 eligible dealers, 200 orders, 100 checks, 50 searches, 32 feedback responses, 18 contacts/tickets and 22 shipment estimates. C# calculates the headline metrics from those records. Opening the example never adds records to the active demo or changes an order. It demonstrates metrics that a single browser cannot establish, such as population adoption and confirmed delivery performance.

The feed selector affects check speed, successful verification, freshness and recovery. Other metrics describe their full cohort. The analysis threshold changes only the insights calculation; it does not change source availability, accepted order data, the tracking freshness rule or any displayed business timestamp.

## Metrics and worked examples

| Metric | Definition and fictional example | Decision it could support |
|---|---|---|
| Dealer adoption | 12 distinct active eligible accounts / 20 eligible accounts = **60%** during the example week. Multiple visits count once. | Investigate access, awareness and usefulness with nonadopting dealers. Real measurement needs an eligible population and cross-session history. |
| Answers found | 24 positive responses / 32 submitted responses = **75%**. There are 40 distinct usable order views, so response coverage is **80%**. | Investigate unanswered customer questions. Respondent sentiment is not proof of avoided calls. |
| Time to useful information | 40 nonautomatic usable result-ready timings yield a **1,760 ms median** and **7,200 ms p95**. | Investigate slow interactions. Timings include source and interop response time, not reading time, cold startup or end-to-end human task completion. |
| Searches with no results | 10 zero-result searches / 50 completed nonempty searches = **20%**. | Review search matching and guidance. A legitimate no-match is possible; this rate alone does not establish a defect. |
| Successful verification | 80 fresh / 100 completed checks = **80%**; another 15 checks returned saved information and five returned no usable information. Of 20 failed checks, 15 retained useful information. | Prioritize feed failures by customer impact. Saved results are not fresh verifications. |
| Information beyond age threshold | At a 15-minute illustrative order threshold and the existing 60-second tracking policy, 15 / 95 usable observations exceed their threshold = **15.8%**. | Agree on appropriate freshness expectations and investigate feed delays. There is no claimed Wausau order-expiration policy. |
| Support demand | 18 contacts / 200 orders × 100 = **9 per 100 orders**. Fifteen example tickets are resolved with a **45-minute median**; three remain open and are excluded from that median. | Compare comparable cohorts with linked support records. Portal visits and simulated investigation clicks are not customer contacts. |
| Partial-shipment questions | 12 contacts / 60 partial orders = **20 per 100**, compared with 6 / 140 other orders = **4.3 per 100**. | Investigate shipment explanations and the actual questions. Association does not establish cause or prove that partial shipment is a failure. |
| Arrival-estimate accuracy | 16 / 20 confirmed deliveries are within the estimate recorded at dispatch = **80%**. Two unconfirmed shipments are excluded and disclosed. | Assess estimate usefulness for receiving staff. The baseline is preserved; this is not a contractual on-time-delivery SLA. |
| Observed feed recovery | First failed check to the next fresh result for the same account, order and feed; repeated failures belong to one open episode. | Demonstrate verified recovery. Report completed-episode median, sample count and open episodes; this is not uptime or ticket-resolution time. |

Percentiles use the nearest-rank method. Empty denominators produce **Not measured**, never 0% or a fabricated success. Small samples remain visible. Age is evaluated at each recorded check; `sourceUpdatedAt` describes a business change and is not used as a freshness/transport-lag proxy. Location age uses the reported location timestamp. Missing information is excluded from age calculations and remains visible in outcome counts.

The fictional dataset intentionally supplies simple arithmetic examples. It is not a before/after experiment or an estimate of savings. Establish a baseline, comparable groups/periods and linked outcomes before claiming production business impact.

## Support contacts and unanswered questions

The [sales brief](SALES_BRIEF.md) links to the comparison at `#/insights/support`. The example uses the 200 eligible orders already in the November 23–30 UTC cohort. Count distinct ticket IDs opened within that week. Additional contacts for the same order count as repeats. Unmatched tickets stay separate. A ticket resolved at or after the exclusive cutoff was open at the end of the period. The comparison uses the same fictional week for all eligible orders. A production follow-up window would require agreement with the owners of the order and support records.

Partial orders have 12 contacts across 60 orders. Other orders have 6 across 140. Dividing the unrounded rates gives 4.67×. Zero partial-order tickets and three other tickets were open. For consistency with the rest of Insights, the 12 resolved partial-order tickets use a **35-minute nearest-rank median**. Averaging the two central observations would yield the plan’s 37.5 minutes. The three resolved other tickets have a 75-minute median under either method.

The response analysis joins on check, account and order. All 32 example responses followed fresh partial-order checks. Eight were negative. Seven have illustrative reason codes and one skipped the question. For a session example, open an order as a dealer, choose **Not yet** and optionally select a reason. The latest answer replaces the previous one, including the reason. The selector accepts predefined categories only. It sends no public analytics event. Raw evidence remains available in the JSON download. Feed filters affect check metrics independently.

## Demonstrate it in about two minutes

1. Open **Portal insights → This demo session**. Explain why adoption, contacts and confirmed deliveries are not measured in a single simulated browser session.
2. Select **Start fresh metrics walkthrough**. The adjacent notice explains that this resets the current session.
3. Follow the existing saved-information journey: verify DEMO-1042, simulate an order-source outage, refresh, investigate the matching reference, restore the source and return to the order.
4. Select **Yes, I found it** under the order. One response per order is retained; answering again updates that response.
5. Return to **Portal insights**. This sequence produces three checks (two fresh, one saved), **66.7% successful verification**, one investigated reference, one completed journey, one positive feedback response and an observed recovery interval.
6. Switch to **Fictional business example**. Open a metric's calculation/example/action disclosure. Expand **Filter by feed & information age** and select the location feed: successful verification becomes **70%** (28 / 40); order-feed verification is **86.7%** (52 / 60).
7. Select both feeds and change the illustrative order-age threshold from 15 to 30 minutes. The excessive-age share becomes **9.5%** (9 / 95). Explain that this is sensitivity analysis, not a business-state change.
8. Open **Inspect the source records**, choose a record type, and download the JSON. The download contains all rows in the report's account scope and both feeds, with the chosen filter metadata, so calculations can be independently reproduced.

The earlier scenario cards remain optional and Orders is still the landing page. The existing slide deck is an archived earlier interface and does not show this feature.

## 3D experience measures

The product explorer adds rendering success, time until interactive, configuration acceptance and optional helpfulness. These appear as a separate group, use the same session/example source selection, and include raw preview/submission/feedback records in the evidence download. Feed and order-age filters do not affect them. [Definitions, examples and product walkthrough](PRODUCT_EXPLORER.md).

## Measurement boundaries and implementation

- `Insights.cs` owns the observation contracts, calculated reports and deterministic example records. `OrderDeskService` and `TrackingService` record checks only after existing revision and sequencing guards accept the result. Denied, canceled, unknown and superseded reads do not count as upstream failures.
- Manual/navigation checks and automatic tracking polls are labeled separately. Automatic checks contribute to feed reliability but not user result-ready timing. Changing a simulator setting does not itself count as a check or verified recovery.
- Search executes after 400 ms without typing. Nonempty completed dealer searches count once per execution; changing a filter can create another search. Empty filters, support-persona searches and raw search text are excluded. Search abandonment/reformulation and cross-session return rates would need additional event definitions; they are not inferred from these counts.
- Feedback is optional and is stored once per order per run. The latest answer replaces the earlier answer. Result-ready timing is reported only for the active route's returned observation, once per check. This is browser instrumentation, not trusted production telemetry.
- Investigation counts are deduplicated by diagnostic reference. Completed-journey observations are accepted only when the required order/feed result and, for failure journeys, a matching investigated failure and later recovery exist in the current run.
- Check and search collections stop at 2,000 observations each. A visible incomplete-data notice prevents presenting capped totals as complete. Portal insights observations stay in memory. The separate [public site analytics](../README.md#public-site-analytics) count pageviews and successful quote saves without sending these observations. An explicit download creates a local evidence file.
- A production design would need authenticated context, a shared telemetry store, stable identifiers, agreed reporting windows, an eligible-dealer registry, support-system records, and authoritative delivery confirmations. The existing browser persona rules are still simulated identity.

`InsightsTests.cs` covers calculations, denominators, percentiles, thresholds, account scope, feedback updates, resets, invalid input, passive reporting, automatic checks, canceled/superseded reads and capacity. `insights.spec.ts` exercises real Release WebAssembly, the full metrics walkthrough, raw evidence download, filters, feedback, settled searches, scope/reset/reload, keyboard use and responsive dark layouts. Screenshot capture and live smoke include the new walkthrough.

Executed results and deployment status are recorded in [implementation status](IMPLEMENTATION_STATUS.md).
