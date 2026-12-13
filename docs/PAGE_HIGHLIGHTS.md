**Dealer Order Desk — page highlights and interview talking points**

A concise version is available inside the demo through **? Page guide** beside each page title. Use the [interview script](INTERVIEW_SCRIPT.md) for a timed walkthrough with exact clicks and narration. [Open the portal](https://northwoodscode.github.io/dealer-order-desk/).

Opening line: “This portal demonstrates a dealer journey from product choice and pricing to order visibility and support. Each page helps the dealer make a decision, while the measurements show where the experience could improve.”

The business value below describes potential benefits for Wausau Supply Company and its dealers, not measured Wausau results. Prices, orders, identities, source systems and the business-example dataset are simulated. The 3D scene is a custom illustration using Diamond Kote product names, approximate swatches and demonstration rules; it does not use manufacturer CAD or verified dimensions. Quotes, new orders, references and measurements clear on reset or reload.

**1. Design & quote — the commercial workspace**

[Open Design & quote](https://northwoodscode.github.io/dealer-order-desk/#/quotes).

- **Highlight:** The three-step product-to-order story, Start a quote in 3D, saved projects, quoted value, simulated orders and quote conversion.
- **Why it matters:** Gives dealer sales staff one place to begin a project and return to its saved quote. The activity cards demonstrate how Wausau could assess use of the quoting workflow once production measurement exists.
- **Show:** Begin with the empty workspace, then return after saving and converting a quote. One converted quote out of one saved quote produces 100% conversion for that small demo session. Quoted value is not revenue.
- **Role connection:** Customer-facing commerce workflow and useful business measurement.
- **Say:** “This connects product selection, a saved quote and the resulting order, so the dealer can follow the same project through each step.”

**2. Configure & price — the main visual demonstration**

[Open the configurator](https://northwoodscode.github.io/dealer-order-desk/#/orders/DEMO-1042/products/quote).

| Section | Highlight | Why it matters |
|---|---|---|
| Interactive preview | Front, Angled and Detail views; selectable siding, trim and fastener components; fine camera controls | Makes the sample assembly easier to inspect and explain during a product conversation. |
| Product choices | Profile, named color, clickable swatches and demo trim width | Makes choices visible and understandable. Swatches and the dropdown remain synchronized. |
| Apply design & update price | Accepted options update the preview and price together; rejected choices retain the prior accepted design | Demonstrates configuration validation and consistency between the visual selection and the quote. The compatibility rule is fictional. |
| Sample quote | Quantities, unit prices, line totals, volume discount, delivery/pickup and before-tax total | Explains how the price was calculated and lets the dealer see the effect of a choice. |
| Price-change message | Increase or decrease relative to the previous successfully calculated total, with the baseline displayed | Makes the impact of a change immediately visible without asking the dealer to do the subtraction. |
| Load showroom example | Prepares the demonstration inputs in one click | Reduces presentation setup and provides a repeatable example; it does not save or order automatically. |

**Show:** Load showroom example for Graphite lap siding, wide demo trim, 40 siding units, 10 trim boards, four fastener packs and pickup: **$1,100.10 before tax**. Select White and apply it to show **$1,024.10**, a **$76.00 decrease**. Use the preset again if you want to return to the Graphite example.

**Role connection:** Visualization, configurable commerce, product-option validation and pricing accuracy within the demonstration.

**Say:** “The dealer can see the chosen appearance and understand its sample price before saving a quote.”

**3. Saved quote review and print — a clear decision point**

Open a saved quote from Design & quote, or choose Review quote & create order after saving.

- **Highlight:** The saved-design thumbnail, project name, accepted products, quantities, unit prices, discount, fulfillment method and total.
- **Highlight:** Print quote keeps the design and commercial breakdown together in a focused print view.
- **Highlight:** Later changes in the builder do not alter the saved quote. Create simulated order carries its saved lines into a new order; repeated conversion does not create duplicates.
- **Why it matters:** Gives dealer staff a consistent review document and demonstrates a reliable handoff from selection to ordering. The thumbnail helps connect the quoted configuration with its visual explanation.
- **Show:** Save the Graphite example, review its $1,100.10 total, then create the order. For a support variation, simulate a source outage before conversion: the quote remains available, and restoring the source allows a retry.
- **Role connection:** Quote review, consistent product/pricing data and dependable order submission behavior.
- **Say:** “This preserves exactly what was quoted, including the selected design and price, before it becomes an order.”

**4. Orders — the dealer's day-to-day starting point**

[Open Orders](https://northwoodscode.github.io/dealer-order-desk/#/orders).

- **Highlight:** Search by order or purchase order, filter by last verified status, and see which records still need verification.
- **Highlight:** The new simulated order appears in the same list as the existing examples. The project-planning prompt leads back to design and quoting.
- **Why it matters:** Helps dealer staff locate the right order quickly and gives quoting and post-order work a common home. Status labels communicate what was last verified rather than implying every row is continuously current.
- **Role connection:** B2B self-service, account-scoped information and practical customer-interface design.
- **Say:** “A dealer can find the order they need and see when its status was last checked.”

**5. Order details — answer what shipped and what remains**

[Open DEMO-1042](https://northwoodscode.github.io/dealer-order-desk/#/orders/DEMO-1042). Open the newly created order from its quote confirmation to demonstrate the conversion result.

| Section | Highlight | Why it matters |
|---|---|---|
| Verification and status | Last verified, source last updated and latest refresh attempt are separate | Helps the dealer distinguish a business change from a successful check or a failed attempt. |
| Order quantities | Ordered, shipped and remaining quantities for each product | Answers the specific customer question without hiding a partial shipment inside a single status label. |
| Shipment tracking | Available map action, or an explicit explanation and scoped link to a separate example | Avoids leaving dealers guessing when a shipped order has no tracking route. |
| Order history | The recorded sequence of business events | Adds context when a customer asks what has happened to the order. |
| Outage state | Previously verified data remains clearly labeled; no saved data produces an explicit unavailable state | Keeps useful information available while making uncertainty visible. |
| Feedback | “Did you find the information you needed?” | Measures whether the page answered the dealer's question, beyond whether it loaded. |

**Show:** DEMO-1042 has **20 siding units ordered, 12 shipped and eight remaining**. A newly converted quote creates a separate Processing order with its quoted quantities, **zero shipped**, and a link back to the quote. It has no assigned shipment.

**Role connection:** Customer support, understandable order data and reliable behavior around source-system failures.

**Say:** “This answers what the customer ordered, what has shipped and what is still outstanding, with clear information about how current that answer is.”

**6. 3D product explorer — explain products already associated with an order**

[Open the product explorer](https://northwoodscode.github.io/dealer-order-desk/#/orders/DEMO-1042/products).

- **Highlight:** Explore order products links the selectable illustration to sample SKUs and ordered/shipped/remaining quantities.
- **Highlight:** Explore configuration allows a separate draft; Build a quote carries an accepted design into the quoting workflow.
- **Highlight:** The static fallback and equivalent component buttons keep the information usable when interactive rendering is unavailable. Optional feedback feeds the 3D experience metrics.
- **Why it matters:** Helps dealer staff explain the product context and explore another option while retaining the placed order's original quantities and history.
- **Role connection:** Product visualization, configuration support and device-aware interface design.
- **Say:** “This connects the illustration to the order's product information, while keeping new design experiments separate from the placed order.”

**7. Shipment tracking — connect a location to the materials it represents**

[Open shipment tracking](https://northwoodscode.github.io/dealer-order-desk/#/orders/DEMO-1042/tracking).

| Section | Highlight | Why it matters |
|---|---|---|
| On this shipment | Assigned materials appear before the map; unshipped materials are listed separately | Helps receiving staff understand what this vehicle's location actually applies to. |
| Location & arrival | Illustrative arrival window, last verification and exact timing on demand | Demonstrates the information receiving teams could use to prepare, together with its freshness. |
| Delivery progress | Geographic background, route, checkpoints, position and map controls | Gives the shipment a readable geographic context. |
| Failure handling | Saved positions retain their timestamps; missing positions show no invented marker; unavailable map tiles use a local diagram | Demonstrates useful behavior when an external dependency fails. |

**Show:** Connect the 12 shipped siding units to the delivery example and explain that the eight unshipped units do not have that vehicle's position or arrival estimate.

**Role connection:** Customer-platform integration, operational visibility and graceful handling of unavailable data.

**Say:** “The useful question is which materials are on this shipment, where its last verified position is, and how current that information is.”

This is a separate seeded delivery example, not the new quote's shipment. Its route, vehicle and arrival estimates are fictional; reaching the route endpoint does not confirm delivery.

**8. Support investigation — turn a customer-visible failure into evidence**

Use Investigate as demo support from an order or tracking failure. The reference is generated for that session; it is not a permanent bookmark or a submitted support ticket.

- **Highlight:** The exact reference matches the recorded failed attempt, account, order and, where applicable, shipment.
- **Highlight:** Outcome, attempt time, prior verification, duration and whether a saved snapshot was used.
- **Highlight:** The return path lets the presenter restore the source/feed and verify recovery. Recovery retains the diagnostic record for the session.
- **Why it matters:** Gives support and developers a concrete starting point for investigation instead of asking the customer to reconstruct the entire incident. It illustrates a useful handoff between the customer-facing portal and support work.
- **Role connection:** Troubleshooting, production-support concepts and traceable integration failures.
- **Say:** “The dealer's error message leads to the exact failed attempt, with enough context to investigate and then verify recovery.”

**9. Explore scenarios — explain who the portal helps and when**

[Open Explore scenarios](https://northwoodscode.github.io/dealer-order-desk/#/scenarios).

- **Highlight:** Four situations: understanding a partial shipment, continuing during an outage, handling an order with no saved information, and preparing for a delivery.
- **Highlight:** Each card explains who, what, when and why. Guide progress follows actual application results.
- **Why it matters:** Makes the portal understandable to nontechnical stakeholders and provides repeatable customer stories for demonstrations and acceptance discussions.
- **Role connection:** Customer understanding, requirements communication and testable workflows.
- **Say:** “These scenarios show the customer need behind the feature and what a successful outcome looks like.”

Starting a fresh scenario resets the current session. Show the saved quotes and quote activity before starting one. Dismiss guide hides guidance without resetting the session.

**10. Portal insights — connect usage to an improvement decision**

[Open Portal insights](https://northwoodscode.github.io/dealer-order-desk/#/insights).

- **Highlight:** This demo session contains observed interactions with simulated sources. Fictional business example supplies the population, support and delivery records that a single browser session cannot establish.
- **Highlight:** Each metric explains its calculation, example and possible next action. Feed/age filters adjust analysis; they do not change operational order data.
- **Highlight:** Source-record inspection and JSON download make the figures inspectable. Design-to-order activity links to the quote metrics workspace, and 3D experience measures the preview separately.
- **Why it matters:** Demonstrates how Wausau's customer-platform, support and operations teams could prioritize improvements using evidence, rather than treating page visits as proof of value.
- **Role connection:** Measurable customer experience, reliability monitoring and prioritization.
- **Say:** “This connects each number to a decision: where dealers struggle, which feeds fail, and which parts of the experience deserve attention.”

| Metric | Highlight or example | Why it could help Wausau |
|---|---|---|
| Dealer adoption | Fictional example: 12 of 20 eligible dealers = 60% | Identify dealers who may need access, onboarding or a more useful experience. |
| Answers found | 24 positive responses out of 32 = 75%; examine response coverage | Find customer questions the portal still does not answer. |
| Time to useful information | Example median 1,760 ms; p95 7,200 ms | Investigate the slower interactions that averages can obscure. |
| Searches with no results | 10 of 50 = 20% | Review search matching and guidance; some no-match searches are legitimate. |
| Successful verification | 80 fresh checks out of 100; 15 saved and five unavailable | Distinguish current-data availability from useful fallback during failures. |
| Information beyond age threshold | Example: 15 of 95 usable observations = 15.8% | Discuss freshness expectations and investigate delayed updates. |
| Support demand | 18 contacts across 200 orders = nine per 100 orders | Compare support workload across comparable customer/order cohorts. |
| Partial-shipment questions | 20 contacts per 100 partial orders versus 4.3 per 100 other orders | Identify whether partial-shipment explanations need improvement. |
| Arrival-estimate accuracy | 16 of 20 confirmed example deliveries = 80% | Evaluate estimates using confirmed delivery events and a preserved estimate baseline. |
| Observed feed recovery | Time from a failed check to the next fresh result | Examine how failures return to usable verified information; this is not ticket-resolution time or uptime. |
| 3D experience | Rendering success, time until interactive, accepted configurations and optional helpfulness | Separate technical rendering success from usability and configuration friction. |
| Quote activity | Saved quotes, before-tax quoted value, converted orders and conversion | Follow use of the design-to-order workflow; quoted value is not revenue and conversion here is session-only. |

The numbered business examples are fictional calculations, not Wausau results or targets. Positive feedback does not by itself prove avoided calls or fewer ordering errors.

**11. Shared controls and help — keep the demonstration clear and repeatable**

- **Presenter tools:** Dealer/support personas, independent source/feed controls and reset let you demonstrate account scope and recovery. Keep the panel collapsed during normal customer tasks. Personas demonstrate rules, not production authentication.
- **Runtime & build information:** The actual C# connection and build identifier provide a concise technical proof point if asked. The running implementation is React/TypeScript with C# WebAssembly and in-memory demo state.
- **Dark theme and responsive layouts:** Show the same task in another appearance or viewport to demonstrate attention to usability. Browser checks do not substitute for testing the physical interview device.
- **How-to, audience and value explanations:** Expand these when the interviewer asks who uses the feature or why it belongs in the portal. They provide context without crowding the normal workflow.
- **Say:** “The customer experience stays focused, and I can reveal the failure controls or implementation details when they help explain a particular behavior.”

**Suggested interview sequence**

Design & quote → Configure & price → Saved quote → New order → quote activity → existing DEMO-1042 details/tracking → one outage and support investigation → Portal insights. Use Explore scenarios as an optional explanatory view; start a fresh scenario only after showing the session information you want to preserve.

For a short demonstration, emphasize the visual configuration and price change, the saved quote becoming an order, and one clear example of delivery or support value. Keep the wider metrics reference available for questions.

Closing line: “This demonstrates how I would connect dealer needs, product and pricing rules, order visibility, support evidence and measurable improvement in a customer portal.”


## Needs attention and receiving reports

**Who it helps:** Dealers, a scoped quote approver and support staff working through outstanding decisions and discrepancies.

**Show:** Request approval of a saved quote, make the decision as the approver, and return to the dealer to order. On DEMO-1042, report ten of twelve siding units received and show the two missing units independently of eight still unshipped. Follow the resulting support task and its history.

**Why it matters:** Connects an issue to evidence and an action. Repeated failures are grouped; completion follows verified recovery or a specific workflow decision. The page also states the limited coverage of this browser session.

**Speaking line:** “This is a work list built from the portal's records. It helps the team decide what needs attention and keeps the evidence attached to the action.”

[Detailed walkthrough](EXCEPTION_INBOX.md) · [Verification and publication status](IMPLEMENTATION_STATUS.md#exception-inbox). These additions are published on the demo site; the linked record identifies the verified release.
