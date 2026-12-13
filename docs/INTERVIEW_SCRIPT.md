**Dealer Order Desk — interview demonstration script**

[Open the demo](https://northwoodscode.github.io/dealer-order-desk/#/quotes). The approved public application build is `46ae8ced19446db819bc7b1fe14dee9e6ae8cfe6`. The five visual additions on `feat/visual-experience-review` are available only in the [branch preview](VISUAL_REVIEW.md) until reviewed and merged.

Key speaking lines also appear directly in the demo: hover over **Talking point** beside a page title or the speech-bubble icon beside a section heading. Keyboard focus and touch are supported. Pricing and metric cues follow the current displayed values and data source.

Allow approximately **six minutes**, including clicks and brief pauses. The times are rehearsal targets, not a measured presentation duration. Read the quoted lines aloud; the action notes are for you. Use your own voice and stop for interviewer questions.

**Optional visual segment · review branch only**

Use the branch preview for these additions. Allow another two minutes if demonstrating all of them; this is a rehearsal allowance, not a timed result.

- **House exterior:** show the front and angled views, then switch to Product assembly. Say: “The same accepted siding and trim choices can be explored in an illustrative house context or a focused product view.”
- **Price breakdown:** select Discount and Before tax after loading the showroom example. Say: “Each step is backed by the C# quote calculation. The dealer can see how materials, the sample discount and fulfillment produce the total.”
- **Compare saved designs:** save the initial $1,203.00 Sand entry option, then the $1,100.10 showroom option. Open comparison and toggle Show differences only. Say: “The two saved options retain their own appearance and price. This table makes the design, quantity and fulfillment tradeoffs explicit.” Follow the [repeatable comparison](VISUAL_REVIEW.md#a-repeatable-comparison) before the presentation rather than adding unscripted setup.
- **Shipment breakdown:** show 12 assigned siding units and eight still unshipped. After reporting ten received, show the two reported missing. Say: “The shipment split and the dealer’s receiving observation answer different questions. A location marker does not confirm receipt.”
- **Visual Insights:** switch between session and fictional data, select a verification outcome and expand a metric. Say: “The overview makes the main findings visible, while the supporting records remain available. The fictional week is kept separate from the activity measured in this session.”

**Before you begin**

- Rehearse on the actual presentation device and connection. Load the site and wait for Orders before the interview begins.
- Open **Presenter tools → Reset demo**, close Presenter tools, then open **Design & quote**. Confirm the persona is **Northwoods Demo · Dealer A** and there are no saved quotes.
- Keep the [backup video](../artifacts/dealer-order-desk-walkthrough.mp4) downloaded and tested on your presentation device. This repository-relative link works in the local checkout; the ignored artifact is not a GitHub-hosted download.
- Reset only before starting. During the presentation, use the app’s navigation. Reload, Reset demo, **Start fresh scenario**, and **Start fresh metrics walkthrough** clear the current session’s quotes, orders and observations. Opening **Portal insights** or choosing **Fictional business example** does not reset it.
- Keep Presenter tools and Page guide collapsed except when you use them. Scroll to the feature you are discussing before speaking.

**0:00–0:30 · Introduce the customer problem**

**On screen:** Design & quote.

**Say:**

> “I put together this proof of concept around a dealer’s everyday questions: What product should I choose, what would it cost, and what happens after I order?
>
> “I’ll follow one project through design, pricing and order creation, then show a separate delivery and support example. The business data and prices are fictional. The interactions and calculations work.”

**0:30–1:50 · Make the product and price tangible**

**Do:** Select **Start a quote in 3D**. Wait for **Interactive 3D**. Scroll to **Load showroom example** and select it. The preset prepares Graphite Lap Siding, Wide demo trim, 40 siding units, 10 trim boards, four fastener packs and pickup. It does not save a quote automatically.

**Do:** Show **Front view**, **Detail view**, then **Angled view**. Select a component if useful; do not spend the whole segment rotating the model.

**Say:**

> “The dealer can inspect the sample assembly and explain the product choices visually. This uses Diamond Kote product names with a custom illustration and approximate colors.
>
> “The same configuration feeds an itemized sample quote. This example is $1,100.10 before tax, including the demonstration volume discount and pickup.”

**Do:** Choose the **White** color swatch, then **Apply design & update price**. Wait for the total to become **$1,024.10** and the message showing a **$76.00 decrease**. Point to the new total and comparison.

**Say:**

> “Changing the color updates both the accepted design and its price. The dealer can see the $76 difference immediately. That could make a customer conversation clearer and help them compare options.”

**Do:** Select **Load showroom example** again to restore Graphite and **$1,100.10**. Wait for that total before continuing. The project name is **Showroom refresh**.

**1:50–2:50 · Turn the design into a saved quote and order**

**Do:** Select **Save demo quote**, then **Review quote & create order**. Show the saved thumbnail, line items and **$1,100.10** total. Point to **Print quote** without opening the print dialog during the main walkthrough.

**Say:**

> “The saved quote keeps the selected design, quantities and price together. It can be reviewed or printed, and later edits in the builder do not silently change this saved version.”

**Do:** Select **Create simulated order** and wait for confirmation. Show the activity cards: one saved quote, one simulated order and 100% conversion. Then select **Open simulated order**.

**Say:**

> “That quote now becomes a separate Processing order. The workspace records one conversion from one quote in this session; that is demonstration activity, not a sales-performance claim.
>
> “Nothing has shipped yet. The order links back to the saved quote, so the dealer can follow the same project.”

**Expected after a fresh reset:** `QUOTE-001` and `DEMO-3001`. If you created additional examples during rehearsal, use the references shown on screen; do not announce an unseen reference.

**2:50–3:40 · Explain an existing shipment**

**Do:** Select **Orders → DEMO-1042**. Show its product quantities, then select **Track shipment**. Turn off **Auto-refresh every 15 seconds** for a steadier presentation. This pauses checks, not the simulated vehicle’s clock. Read **On this shipment** before showing the map. Use **Fit route** if helpful.

**Say:**

> “For delivery, I’m switching to an existing sample order with a shipment assigned. It has 20 siding units ordered, 12 shipped and eight remaining.
>
> “The map belongs to the assigned shipment. Its arrival estimate does not apply to the eight units still waiting to ship. Combining contents, location and verification time could help a dealer prepare for receiving and answer a customer’s question more accurately.”

**Presenter note:** The route, vehicle and estimates are simulated. Do not promise a specific current position or move the vehicle unless the interviewer asks. Reaching the route endpoint does not establish delivery confirmation.

**3:40–4:40 · Show what happens when the source fails**

**Do:** Select **Back to order** and wait for a successful verification. Open **Presenter tools → Simulate source outage**, close Presenter tools, then select **Refresh status**. Wait for **Showing last verified information**.

**Say:**

> “A portal also needs to explain uncertainty. When the source is unavailable, the dealer keeps the last verified information and can see that it could not be refreshed. The application preserves the original verification time.”

**Do:** Select **Investigate as demo support**. Point to the matching reference, failed attempt and saved-information details. Open **Presenter tools → Restore source**, close the tools, then select **Return to dealer order**. Wait for successful verification.

**Say:**

> “The same reference leads support to the actual failed attempt in this demo. That gives support and developers a concrete starting point. After restoring the source, I can verify recovery through the dealer’s view.”

**Do:** On the recovered order, select **Yes, I found it** in the feedback section. This supplies an actual session response for the next page.

**4:40–5:30 · Connect the experience to an improvement decision**

**Do:** Select **Portal insights**. Stay in **This demo session** first and show the feedback or verification results. Do **not** select Start fresh metrics walkthrough. The earlier clicks determine these session values, so read what is displayed rather than memorizing a reliability percentage.

**Say:**

> “This view records what happened during our session, including whether the order page answered my question and whether source checks succeeded.
>
> “For Wausau, I would use those signals to identify where dealers struggle, then check whether a change improves their experience.”

**Do:** Choose **Fictional business example**. Find the dealer-adoption card showing **60%** and expand its **Calculation, example & next action** disclosure.

**Say:**

> “The larger example is explicitly fictional: 12 active dealers out of 20 eligible dealers gives 60% adoption. That would prompt an onboarding conversation. For service value, I would also compare support contacts per 100 orders with whether dealers found their answers.”

**5:30–6:00 · Close on the role and invite discussion**

**Do:** Optionally open **? Page guide** beside the title, briefly point to **Who it helps** and **Value for Wausau**, then close it. Skip this action if time is short.

**Say:**

> “Each page also explains who it helps and how to use it. That makes the experience easier to introduce to a new user.
>
> “This is how I would approach a customer portal: understand the dealer’s task, connect product and order information, handle failures clearly, and measure whether the experience helps.
>
> “Which part of this journey would be most valuable for your team to improve first?”

Pause and let them answer. Follow their interest instead of continuing through every remaining feature.

**Three-minute version**

Use the same initial reset and Design & quote starting point. Skip delivery and the outage demonstration unless asked.

1. **0:00–0:20 — Introduce:** “This prototype follows a dealer from choosing a product to understanding the price and creating an order. It uses fictional business data with working interactions and calculations.”
2. **0:20–1:20 — Configure:** Open Start a quote in 3D and Load showroom example. Show two camera presets. Say: “The preview and sample quote describe the same accepted design.” Apply White and point to **$1,024.10**, down **$76**. Restore the showroom preset to **$1,100.10**.
3. **1:20–2:10 — Quote and order:** Save, review and create the order. Say: “The saved design and pricing are preserved, and the resulting order links back to that quote.” Show conversion before opening the order. Say: “That is one conversion in this demo session.”
4. **2:10–2:45 — Value:** Open Portal insights → Fictional business example. Show adoption and its explanation. Say: “The value comes from helping dealers complete useful tasks. These example metrics show how Wausau could assess adoption and decide what to improve.”
5. **2:45–3:00 — Close:** “I also have delivery and failure-recovery examples available. Which part would you like to explore?”

**Optional exception inbox demonstration**

This segment is available on the [public demo](https://northwoodscode.github.io/dealer-order-desk/#/attention). It is separate from the six-minute sequence. Each fresh example resets quotes, reports and earlier activity. [Release verification](IMPLEMENTATION_STATUS.md#exception-inbox).

**Say:**

> “The inbox brings the next action to the dealer or support team. Each item shows the issue, the supporting evidence and the workflow that can resolve it.”

**Approval:** Open **Needs attention → Try an inbox example → Start fresh approval example**. Explain the pending quote. Switch Presenter tools to **Northwoods approver**, open **Review quote**, and approve. Switch back to **Northwoods Demo** and create the order.

> “Approval belongs to this saved design and price. Once requested, it blocks ordering until the separate approver decides. A revised quote needs its own approval.”

**Receiving:** Return to Needs attention and start the fresh shortage example. Enter **10 siding units, 10 trim boards and four fastener packs**, review and submit. Show the report and inbox item. Switch to **Demo Support** to record a response or simulated resolution.

> “Twelve siding units were assigned to this shipment, and the dealer reports receiving ten. That leaves two reported missing. The eight units that have not shipped remain a separate fact. Support starts with the shipment, quantities and history already attached.”

**Recovery:** Start the fresh verification example. Show its inbox item, restore the order source, open the order and return to History.

> “Repeated failures stay together as one issue. Restoring a simulator setting does not resolve it; the successful check does. These workflows run in the browser session today. A production version would need persistent shared records and real identity.”

**Answers to likely follow-up questions**

Use the answer that matches the question, then pause. These optional answers are separate from the six-minute walkthrough. The quoted lines are spoken answers; presenter notes and references are preparation material. Production architecture and operating practices below are proposals, not implemented features or claims about Wausau's current systems.

**“What is the overall potential of this solution?”**

> “The potential is to connect the dealer's journey from choosing a product and preparing a quote through ordering, delivery and support. That could reduce repeated data entry, catch configuration mistakes earlier and make routine order questions easier to answer.
>
> “I would pilot one high-value workflow with a small dealer group and compare quote preparation time, successful task completion, order corrections and support contacts against a baseline. The demo shows the working experience; a pilot would establish whether it delivers those benefits.”

**“Is this connected to our systems?”**

> “It uses simulated sources. The code separates the source interface from the business rules, so there is a defined place to connect approved systems. Real integration would require the team’s contracts, identity model and validation.”

**“Does it integrate with Microsoft Fabric today?”**

> “No. The portal's Insights and workflow history use this browser session; there is no Fabric connection or data pipeline. A useful future step would be to define durable events for quote approvals, receiving discrepancies and source recovery, then work with the data team on an approved ingestion design. That could support analysis of approval turnaround, recurring shortages and recovery times. Operational decisions would still belong to the portal's authoritative services.”

**“What actually runs behind it?”**

> “React and TypeScript render the interface. C#/.NET runs the demo’s business services through WebAssembly in the browser. GitHub Pages hosts the files. The current business state is in memory.”

**“What would you do first for production?”**

> “I would confirm the highest-priority dealer task and the authoritative systems with the product and architecture teams. Then I would implement a narrow end-to-end path with server-enforced identity and account access, persistent records, approved pricing and order integration, and operational monitoring.”

**“How would it scale to more dealers and orders?”**

> “I would separate delivering the interface from handling shared business transactions. Today, static files are delivered to each browser, and each browser runs its own C# session. That does not establish production transaction capacity.
>
> “For production, I would introduce authenticated APIs and persistent records. Parts of the C# rules and tests could be reused, while session storage and simulated order submission would need redesign. I would establish expected traffic and performance targets, then test realistic workloads before claiming a supported scale.”

**If they want implementation detail:**

- Enforce account access, authoritative pricing and order validation on the server. Browser validation can still provide immediate feedback. [Client-side authorization limits](https://learn.microsoft.com/en-us/aspnet/core/blazor/security/webassembly/?view=aspnetcore-10.0).
- Keep shared records outside individual API instances so requests can run across multiple instances. Use indexed queries and pagination as data grows. A single application with clearly separated responsibilities can scale horizontally. [Architecture guidance](https://learn.microsoft.com/en-us/dotnet/architecture/modern-web-apps-azure/common-web-application-architectures).
- Use database transactions and persistent request identifiers to prevent duplicate orders across retries and server restarts. Distinguish a queued submission from an order accepted by the authoritative system.
- Measure response times, error rates, database pressure, upstream limits and operating cost under expected peaks and failures. Check startup and 3D performance on representative devices too. Functional test counts do not establish concurrent-user capacity.

**“Can you give a concrete scaling example?”**

> “Tracking checks every 15 seconds inside the current browser simulation. If 1,000 active tracking screens each called a real upstream system at that frequency, that would be about 67 requests per second before retries. I would investigate sharing refreshed tracking data across authorized viewers and coordinating updates, so customer traffic doesn't translate directly into ERP or carrier traffic. The interface would still show when the information was last verified.”

**Presenter note:** This is illustrative request arithmetic, not a measured load-test result. Shared caches would need appropriate account scoping and freshness rules. The current simulation makes no ERP or carrier requests.

**“How is this hosted and deployed today?”**

> “GitHub Pages hosts the static files. React renders the interface, and the compiled C# services run through WebAssembly in the browser, so the demo doesn't require an application server.
>
> “GitHub Actions restores locked dependencies, runs the C# and formatting tests, checks TypeScript and builds the Release application. Browser tests exercise that build. Eligible main-branch runs deploy the same verified artifact, then an automated check exercises the public site and confirms the expected build ID.”

**Evidence:** [Deployment workflow](../.github/workflows/pages.yml), [build scripts and commands](../README.md#build-and-run), and [recorded release verification](IMPLEMENTATION_STATUS.md#inline-talking-points). Pull requests are verified without deploying to Pages. The current workflow checks the deployed site but does not automatically roll back a failed release.

**“Where would you host a production version?”**

> “I would first confirm the company's hosting, identity, networking and support standards. If Azure fits those standards, one initial design would be an ASP.NET Core application on Azure App Service serving the React interface and authenticated APIs, with a managed SQL database for persistent records. We could separate frontend delivery later if there is a clear need. Hosting, availability and cost choices would follow the pilot's requirements.”

**Presenter note:** App Service supports .NET applications and APIs; this is a proposed deployment, not Azure experience demonstrated by the current repository. GitHub Pages remains the portfolio host; its usage rules exclude production commercial transaction sites. [App Service overview](https://learn.microsoft.com/en-us/azure/app-service/overview) · [GitHub Pages limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits).

**“How would you release changes safely?”**

> “I would use reviewed changes and automated checks to produce a versioned release artifact. I would validate it in staging with separate test data and integration endpoints, checking login, account isolation, quoting, ordering and recovery. Then I would promote the same artifact through the team's release approval process, keeping environment configuration separate. After release, I would check availability, errors and business operations, with the previous version available for recovery.”

**Presenter note:** Deployment slots can support staging validation and swapping back on eligible App Service plans. They do not by themselves create isolated databases or integration environments; those must be configured deliberately. [Staging slots and supported tiers](https://learn.microsoft.com/en-us/azure/app-service/deploy-staging-slots).

**“What if a deployment fails?”**

> “I would have clear failure thresholds and a rehearsed recovery procedure. We could redeploy the previous application artifact or swap back where supported. Database changes should remain compatible with the previous version where possible. An application rollback doesn't undo database changes or submitted orders, so those need a separate recovery plan. After recovery, I would verify the customer workflow and investigate the failed release.”

**“What else would you plan for operating it?”**

> “I would configure HTTPS, health checks, useful alerts, database backups and tested restoration. Credentials would stay outside source code and browser files, using managed identities where supported and a secret store where credentials are still needed. Infrastructure would be defined in version control so environments can be recreated. I would also agree who handles incidents and how support can trace a failed customer request.”

**Reference:** [Managed identities and Key Vault for App Service](https://learn.microsoft.com/en-us/azure/app-service/tutorial-connect-msi-key-vault).

**“What would it cost?”**

> “I would estimate from expected traffic, data volume, availability requirements and the company's existing services. Hosting, database capacity, monitoring, backups, maps and integrations all contribute. I would start with a costed pilot, track its usage and support effort, and update the estimate before expanding. The portfolio demo's hosting cost would not be a reliable estimate for production.”

**“How much of that is implemented already?”**

> “The working demo has automated builds, tests, deployment and public-site verification. Its business data is simulated and stays in the browser session. Production identity, persistent storage, enterprise integrations, staging promotion, operational monitoring and automated rollback would be additional work.”

**“Is that an official Diamond Kote model or price?”**

> “The names give the illustration relevant product context. The geometry, colors, compatibility rule and price book are demonstration examples. Production would need approved product assets, specifications and commercial data.”

**“Does the map show a real truck?”**

> “It shows real geographic context with a simulated vehicle, route and arrival estimate. The useful behavior here is associating the location with the correct shipment and making the age of the information clear.”

**“How would you prove the portal is valuable?”**

> “I would establish a baseline for comparable dealer and order groups, then assess adoption, answers found and support contacts per 100 orders. I would look at feedback coverage and failure rates too. Page visits or positive feedback alone would not establish savings.”

**“Why did you include failure handling?”**

> “Dealers still need an understandable answer when an upstream system fails. Preserving clearly labeled verified information and providing a matching diagnostic reference helps the customer and support team continue the conversation.”

**“How did you verify it?”**

> “The published build passed 68 C# tests, six formatting tests and 57 browser checks, followed by hosted portal checks and independent tracking checks on the public site. Those include approval permissions, reported shortages, source recovery, map navigation and both themes at desktop, tablet and phone widths. The actual interview device still needs its own rehearsal.”

[Verification record](IMPLEMENTATION_STATUS.md#exception-inbox).

**“Did you use AI?”**

> “Yes, this is AI-assisted project work. I can distinguish the assistance from my own contributions and explain the parts I understand.”

Before the interview, replace that final answer with specifics you can support: what you directed, reviewed, changed or debugged. Rehearse one concrete code path, such as configuration validation or preserved information during a failed refresh. Avoid claiming personal platform experience from the prototype alone.

**If the live demonstration stalls**

| Situation | Action and speaking line |
|---|---|
| Initial load is slow | Wait for the runtime before clicking. “The application is loading its runtime. I also have a recording of the working flow available.” |
| Interactive 3D is unavailable | Use the static preview and component controls; use the video to show rotation if needed. “The product information remains usable through the fallback view.” |
| Map background is unavailable | Use the local diagram and shipment information. “The geographic background has a fallback; the shipment details and their verification times remain available.” |
| The page was reloaded or session reset | Return to Design & quote and Load showroom example. Save a new quote if needed. “Reload starts a fresh demonstration session, so I’ll recreate the example.” |
| A control behaves unexpectedly | Pause once to inspect the message, then use the recording if necessary. “I’ll use the captured walkthrough to keep the customer story moving.” Do not describe the recording as live. |
| Time is cut short | Finish the current action and use the closing lines. Keep delivery, support, and deeper metrics available for questions. |

**One-line rehearsal cue**

Design & quote → showroom preset → camera views → White / $76 decrease → restore Graphite → save quote → create order / show conversion → open new order → Orders / DEMO-1042 → tracking → back to order → source outage / refresh → support / restore / return → feedback → Insights / fictional adoption example → close.

**Reference material**

[Technology stack](../README.md#technology-stack) · [Page highlights](PAGE_HIGHLIGHTS.md) · [Device rehearsal checklist](DEMO_GUIDE.md) · [Architecture](ARCHITECTURE.md) · [Code walkthrough](CODE_WALKTHROUGH.md) · [Published verification](IMPLEMENTATION_STATUS.md#tracking-discovery).
