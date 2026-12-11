# Interview presentation

[Download the PowerPoint](dealer-order-desk.pptx) · [Open the PDF backup](dealer-order-desk.pdf) · [Read the presenter notes](speaker-notes.md) · [Open the live demo](https://northwoodscode.github.io/dealer-order-desk/)

The deck has four core slides for a roughly three-minute introduction and one optional technical appendix. Use it to introduce the project, then open the working demo or code when the conversation calls for it. Speaker notes and source links are embedded in the PowerPoint; the Markdown notes provide the same material alongside the PDF.

| Slide | Purpose |
|---|---|
| 1. Dealer Order Desk | Introduce the fictional dealer question with an actual dark-theme shipment view. |
| 2. A failed refresh stays traceable | Connect the dealer's saved information to the matching recorded support attempt and recovery workflow. |
| 3. Real C# services run in the browser | Show React, .NET WebAssembly, the simulated source, and session memory within the browser boundary. |
| 4. Evidence for customer-platform development | Explain how the implemented behavior relates to dealer experience, troubleshooting, testing and delivery. |
| 5. Verification time is not shipment time | Explain source, verification and attempt timestamps using explicitly illustrative clock values. |

The red, black and white design follows the application's palette. The project is independent and AI-assisted; fictional data, simulated identities and the absence of production integrations are stated explicitly. The README's [detailed role mapping](../../README.md#alignment-with-the-customer-solutions-developer-role) covers the wider job description. The deck supports an interview discussion; it does not claim every qualification or a hiring outcome.

## Capture and verification record

Created December 10, 2026 (America/Chicago). The actual screenshots were captured from the local preview of the static Release artifact for application commit `24db4545f94eb678249fff9e6b5cd71773966d4b`, the same build identified in the existing deployment verification. See [capture evidence](capture-evidence.json) and [source screenshots](captures/).

The capture ran the existing dealer-to-support workflow through the real C# WebAssembly services, without mocked business responses. Assertions confirmed unchanged quantities and source time during outage/recovery, preserved last-verification time during the outage, a matching support reference, successful recovery and no page exceptions. This was a focused workflow rerun for the slides. The 20 C# and 16 browser test counts on slide 4 refer to the previously recorded [full application verification](../IMPLEMENTATION_STATUS.md) and [successful Actions run](https://github.com/NorthwoodsCode/dealer-order-desk/actions/runs/48689472738); those complete suites were not rerun for this documentation-only change.

The PowerPoint contains editable text, diagram shapes and an editable timestamp table; the three application captures remain raster images. All five slides have speaker notes. Structural package, slide size, text geometry, font declaration and native-table checks passed, and the exported deck successfully re-imported into the presentation authoring tool. The final PowerPoint was rendered to PDF with LibreOffice 24.2, and all five rendered slides were visually reviewed. The two links on slide 4 point to the live demo and the README's role mapping. The [file verification record](verification.json) includes checks and deliverable hashes.

The files have not been inspected in Microsoft PowerPoint or on a physical presentation tablet. Open the downloaded deck once on the device you will use; the PDF preserves the reviewed layout if its PowerPoint fonts render differently. The slides use Liberation Sans. The PDF contains five pages and does not include speaker notes. Both files work locally without the live site; following the external links requires a connection.

## Scope and maintenance

This deck records the GitHub Pages/WebAssembly application at commit `24db454`. The subsequently added [delivery tracking simulation](../TRACKING.md) is not shown in these slides; the deck's original test counts and screenshots remain a dated record. REST, SQL persistence, Optimizely, live ERP, EDI, CPQ and production authentication are not implemented. The support handoff belongs to one browser session, rather than a shared support database. Reload/reset clears business state; only the theme preference is remembered.

After application changes, refresh the screenshots, evidence, feature claims and test counts together. Keep slide 5's illustrative clock values labeled. Do not present these static captures as proof of a newer release. No application source or deployment configuration changed to create this deck.

The current app labels its controls **Presenter tools** and includes **Explore scenarios**. These later UI improvements are not shown in this archived deck. Use the [current customer journey guide](../CUSTOMER_JOURNEYS.md) for the live interface.
