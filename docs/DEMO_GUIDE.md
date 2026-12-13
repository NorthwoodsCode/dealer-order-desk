# Two-minute demonstration

Use **Talking point** beside page titles and the speech-bubble hints beside section headings for short spoken cues during the live walkthrough. Hover or focus to reveal; tap/click to pin; Escape or tap again to dismiss. The cue appears above its trigger when space permits, otherwise below, and is excluded from print.

Open **? Page guide** beside any page title for its audience, usage steps, Wausau value and an example. Expand **Interview talking point & demo controls** for a short speaking line. The guide closes on navigation and stays out of printed quotes.

For page-by-page highlights, business value and short interview speaking lines, use the [presenter highlights guide](PAGE_HIGHLIGHTS.md). For exact clicks and spoken narration, use the [six-minute interview script](INTERVIEW_SCRIPT.md), including a three-minute version and follow-up answers.

For the visual interview workflow, start with **Design & quote → Start a quote in 3D**. For a quick setup, select **Load showroom example**, then show Front/Angled/Detail views, the color swatches and the calculated price-change message. The preset prepares inputs; save and order remain explicit actions. Apply Lap Siding / Graphite / Wide demo width, set siding quantity to 40, switch to pickup and show the **$1,100.10 fictional total before tax**. Save the quote, review its price breakdown, create a simulated order and open it in Orders. Show the quote conversion counter, then use the existing delivery/support examples. [Complete pricing walkthrough and recovery variant](DESIGN_QUOTE_ORDER.md).

Open [Dealer Order Desk](https://northwoodscode.github.io/dealer-order-desk/) in a normal browser with internet access. No local server, SDK, login or installation is required on the presentation device. Wait for Orders, then open **Presenter tools → Reset demo**. Close the controls for a clear dealer view.

1. **Open DEMO-1042.** Show the partial shipment: 20 siding panels ordered, 12 shipped, 8 remaining. Explain the separate source-update and verification times.
2. **Simulate source outage**, then **Refresh status**. The last verified data stays unchanged. Show the warning and its new support reference.
3. **Investigate as demo support.** The same reference retrieves the actual failed attempt, including snapshot use, timing and duration.
4. **Restore source**, then **Return to dealer order**. A new read clears the warning; the diagnostic remains in this session's history.

Use **Presenter tools → Reset demo** to repeat. Source toggles alone never claim a fresh read. Reload starts a new default Dealer A session and clears references. The `Uncached outage` shortcut demonstrates DEMO-1044 without invented shipment details; it is disabled for Dealer B.

Accurate description: “A React/TypeScript dealer design-to-order proof of concept with real C# configuration, pricing and order services running through WebAssembly. The prices, orders, identities and upstream source are simulated. Static GitHub Pages hosting does not require an application server.”

## Actual-device checklist — Not run; candidate device required

- [ ] Record device, OS/browser version, date, connection and runtime build ID (Presenter tools → Runtime & build information).
- [ ] Load the live URL on that physical tablet and complete the four actions **twice** after reset.
- [ ] Rotate landscape/portrait, use touch, Browser Back, search/filter and refresh; confirm readable warnings and no horizontal page overflow.
- [ ] Reload a direct order hash route and confirm the documented new-session behavior.
- [ ] Bookmark the URL and test the intended connection or phone hotspot.
- [ ] Save the five screenshots and recording locally to the tablet; disable networking and verify those **backup files** open. This is not an offline website test.
- [ ] Charge the device, silence notifications, open/reset the tested build, and recheck after any later deployment.

Sign-off: device ______; OS/browser ______; build ______; connection ______; date ______; tester ______; result ______.

## Backup media

`docs/screenshots/` contains actual Orders, Fresh Order, Cached Order, Unavailable Order and Support Investigation captures. The cached/support captures use the same generated reference; `evidence.json` records it and their build. `npm run screenshots` recaptures from the current assembled artifact at 1180×820 and saves a WebM recording to `artifacts/dealer-order-desk-walkthrough.webm`.

Copy these files to the tablet using your normal file-transfer method and open them there. The recording is an automated workflow capture, not a narration or proof of physical-device testing. For a paced tablet recording, enable the device's screen recorder, perform the four steps above, stop recording, then save and open the video locally. In a backup presentation, identify the images/video as a recording of the working demo.

A local H.264 backup is also available at `artifacts/dealer-order-desk-walkthrough.mp4`. It shows the actual automated capture slowed 4×; it does not represent real-time interaction speed. It is separate from the site's download and the reproducible WebM capture command.

The current walkthrough WebM/MP4 and standard screenshots come from the tested talking-point deployment `0b16221`, including hover/touch speaking cues, contextual help, pricing/quotes/orders, geographic tracking, 3D/configuration, metrics, guided journeys and both appearances. Focused `talking-point-*.png` images show the public deployment; `node scripts/capture-talking-points.mjs` accepts a deployed base URL. Dedicated page-guide crops, commerce responsive/camera/print captures and map-panel images retain their recorded provenance. The MP4 was regenerated from the hosted recording and checked by decoding the complete 190.44-second file. This verifies the local media file; the actual-device checklist above still needs to be completed on the presentation tablet.

### Light and dark appearance

Use **Dark theme** in the header at any point, including while investigating a reference. The toggle is keyboard-accessible and does not reset the demo. Its pressed state means dark mode is on. The device theme is used until you select an appearance; your selection is remembered when browser storage is available. Check both appearances on the actual presentation tablet.

## Delivery tracking walkthrough

After the order walkthrough, open **DEMO-1042 → Track shipment**. This extra scenario is a customer preparing to receive a delivery. It is clearly labeled as fictional playback, not live GPS.

1. Show the shipment contents and explain why the eight unshipped siding panels have no vehicle location.
2. Use **Advance simulated location** to move the fictional vehicle, or wait for the next automatic check. Turn auto-refresh off for a controlled presentation.
3. Select **Simulate tracking outage**. The marker, timestamps and arrival estimate remain those of the saved update.
4. Follow **Investigate as demo support**, show the actual tracking failure reference, return to tracking, and select **Restore tracking feed**.

Use **Uncached tracking outage** to show the separate case with no known vehicle position. Reaching the route endpoint does not confirm delivery. The [tracking guide](TRACKING.md) includes the customer story, precise behavior, tests and future real-provider requirements.

In **Delivery progress**, show the real geographic context, **Fit route**, zoom and center-on-vehicle controls, then connect the marker to the checkpoint and arrival details beside it. Explain that percentage progress follows simulated checkpoints rather than driving distance. The fictional line does not follow a computed road itinerary. If map tiles are unavailable, use the offline diagram and its unchanged shipment information; **Retry map** affects only geographic rendering.

## Optional guided customer journeys

For a measurement-focused extension, open **Portal insights → Start fresh metrics walkthrough**. Complete the saved-information outage journey, answer the optional order feedback, and return to Insights. Then switch to the fictional business example to discuss adoption, support demand and delivery estimates. [Worked examples and measurement boundaries](PORTAL_INSIGHTS.md).

Open **Explore scenarios** for the who/what/when/why of each task, then **Start fresh scenario**. This resets the session and clears previous references; the guide remains visible through its dealer/support transitions. Follow its instructions using the existing customer actions and **Presenter tools**. The observed result advances only when the corresponding service response is received. Dismissing the guide keeps the current business state.

The delivery guide starts with automatic checks off for a controlled walkthrough. The fictional route clock still advances. Use **Check location** or the tracking actions in **Presenter tools** for a new read. Reload resets the browser session and dismisses the active guide.

## Product visualization walkthrough

Open **DEMO-1042 → View products in 3D**. Select a component and connect it to the sample order quantities. In **Explore configuration**, validate Lap Siding with Standard demo width to show the fictional constraint, then choose Wide demo width and validate successfully. Return to **Explore order products** to show the preserved order context. Submit optional preview feedback and open **Portal insights → 3D experience**. [Detailed walkthrough and product-source boundaries](PRODUCT_EXPLORER.md).

On the physical presentation device, check drag/pinch, camera buttons, component selection, draft validation and both appearances. The static fallback must remain useful if graphics support is unavailable. Rendering performance in browser automation is not a physical-device guarantee.


## Exception inbox walkthrough

The extension is published on the [demo site](https://northwoodscode.github.io/dealer-order-desk/#/attention). [Release verification](IMPLEMENTATION_STATUS.md#exception-inbox). Open **Needs attention → Try an inbox example**. Each launcher clears the existing session, so use it after the main saved-quote demonstration.

1. **Approval:** Start fresh approval example. Switch to Northwoods Supply Company · Approver in Presenter tools, open the pending quote, review and approve it. Switch back to Northwoods Supply Company and create the order.
2. **Receiving:** Start fresh shortage example. Enter 10, 10 and 4 received units, review and submit. Show two missing siding units separately from eight unshipped. Use the support persona to review the report and record a demo resolution.
3. **Recovery:** Start fresh verification example. Show the failed-check item, restore the order source, then open the order to verify it. Return to Needs attention and inspect History.

[Complete rules and evidence](EXCEPTION_INBOX.md). Test these controls and both themes on the actual presentation device. Approval personas and support outcomes remain simulated; no replacement or credit is submitted externally.
