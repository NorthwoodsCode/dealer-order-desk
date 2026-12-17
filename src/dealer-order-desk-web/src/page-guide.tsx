import './page-guide.css';

type Guide = {
  title: string;
  audience: string;
  steps: string[];
  value: string;
  example: string;
  say: string;
};

const guides = {
  attention: {
    title:'Needs attention',audience:'Dealers, quote approvers and support staff reviewing tasks within their account scope.',
    steps:['Filter active issues or review history. Each item shows its supporting evidence.','Open a saved quote to request or decide approval; open a shipment to report received quantities.','Use a successful source check, approval decision or receiving resolution to complete the relevant task.'],
    value:'Brings pending decisions and exceptions together so the team can act with context.',
    example:'Twelve siding units on a shipment and ten reported received means two missing; eight still unshipped remain separate.',
    say:'The inbox turns portal information into a work list. Each item explains what happened and links to the action that can move it forward.'
  },
  receiving: {
    title:'Receiving report',audience:'Dealers receiving a shipment and support staff investigating reported shortages.',
    steps:['Enter an explicit received quantity for every assigned product.','Review discrepancies and submit a dealer report. The receiving chart reflects submitted quantities; source order quantities stay separate.','Support records a response or simulated resolution; corrections preserve history.'],
    value:'Gives support the order, shipment and per-product discrepancy without requiring the dealer to repeat the details.',
    example:'DEMO-1042 has twelve siding units on this vehicle. Reporting ten received creates a two-unit shortage report.',
    say:'The received count belongs to this shipment. A reported shortage is different from items that have not shipped yet.'
  },
  orders: {
    title: 'Find the right order',
    audience: 'Dealer sales and service staff answering a customer’s order question.',
    steps: ['Search by order or purchase order, or filter by last verified status.', 'Open an order to check its source and see the product quantities.'],
    value: 'A common starting point for quoting and order service could help Wausau’s dealers find answers faster and reduce routine status inquiries.',
    example: 'Open DEMO-1042 to explore a partial shipment. List statuses describe saved verifications; opening an order checks again.',
    say: 'The dealer can find an order and see how recently its status was verified.'
  },
  workspace: {
    title: 'Follow a project from design to order',
    audience: 'Dealer sales staff preparing quotes and customer-success teams assessing use of the quoting workflow.',
    steps: ['Choose Start a quote in 3D to configure and price a design.', 'Save two options, then Compare saved designs. Match the appearance, quantities and fulfillment before comparing totals.'],
    value: 'Keeping the project and its commercial history together could simplify dealer follow-up. Conversion gives Wausau a way to assess use of the workflow.',
    example: 'One converted order from one saved quote shows 100% conversion for this small session. Quoted value is not revenue.',
    say: 'The same project moves from product selection to a saved quote and a separate order.'
  },
  configure: {
    title: 'See the design and understand its price',
    audience: 'Dealer sales staff explaining product choices and a sample estimate to a customer.',
    steps: ['Load showroom example, inspect the house exterior in Front, Angled or Detail view, or switch to Product assembly.', 'Choose a color or profile, apply the design, then select price-chart steps to inspect materials, discount and fulfillment.', 'Save the demo quote when the accepted design and price are ready for review.'],
    value: 'Connecting visual choices to an itemized price could make dealer conversations clearer and help Wausau identify configuration friction.',
    example: 'The Graphite showroom preset is $1,100.10 before tax. Apply White to see $1,024.10, a $76 decrease. Diamond Kote names are used with a custom illustration, approximate colors and fictional prices and rules.',
    say: 'The dealer can see the selected appearance and understand the price impact before saving.'
  },
  quote: {
    title: 'Review exactly what was quoted',
    audience: 'Dealer staff reviewing a project with a customer and preparing the order handoff.',
    steps: ['Compare the saved design thumbnail, products, quantities, fulfillment and before-tax total.', 'Print quote for a focused review, or create a simulated order from the saved lines.'],
    value: 'A consistent design and pricing snapshot could improve handoffs for Wausau’s dealers and reduce ambiguity about what the customer accepted.',
    example: 'Editing a later design does not change this saved quote. Conversion creates a separate Processing order; retrying the same conversion does not create duplicates.',
    say: 'The quote preserves the selected design and price, so the order begins from the same agreed information.'
  },
  detail: {
    title: 'Answer what shipped and what remains',
    audience: 'Dealer service staff and receiving teams responding to order and partial-shipment questions.',
    steps: ['Use Shipment tracking to open this order’s map, or read why no tracking is assigned. A separate example is labeled with its own order number.', 'Compare ordered, shipped and remaining quantities, then review the order history.', 'Check last verified and source-updated times. Refresh status to request a new verification.', 'Use the support reference if a check fails, and give feedback on whether the page answered your question.'],
    value: 'Clear quantities and freshness could reduce repeat questions for Wausau and help dealers give customers a more accurate answer.',
    example: 'DEMO-1042 has 20 siding units ordered, 12 shipped and eight remaining. During an outage, previously verified information keeps its timestamp.',
    say: 'This answers the customer’s quantity question and shows how current that answer is.'
  },
  createdOrder: {
    title: 'Connect the saved quote to its order',
    audience: 'Dealer sales and service staff following a newly submitted project.',
    steps: ['Review the new Processing order and its quoted quantities; nothing has shipped yet.', 'Use Review quote & pricing to return to the saved design and commercial breakdown.'],
    value: 'A visible link between quote and order could help Wausau’s dealers follow a project and resolve questions about what was submitted.',
    example: 'This simulated order has no assigned shipment. Use the existing DEMO-1042 example to demonstrate delivery tracking separately.',
    say: 'The quoted choices have become an order that the dealer can follow through the same portal.'
  },
  products: {
    title: 'Explain the products behind an order',
    audience: 'Dealer sales and service staff discussing the materials on a placed order or exploring a new design.',
    steps: ['Select siding, trim or fasteners to connect the illustration with order quantities and sample SKUs.', 'Use the camera presets to inspect the illustrative house or product assembly. Explore configuration starts a separate draft; Build a quote opens pricing.'],
    value: 'Visual context could make product conversations easier for Wausau’s dealers. A separate draft lets them explore another option while retaining the placed order’s record.',
    example: 'The Diamond Kote scene is a custom 3D illustration, not manufacturer CAD or a scale model. A static preview and component controls remain available if 3D rendering is unavailable.',
    say: 'The illustration makes the order’s product information easier to explain.'
  },
  tracking: {
    title: 'Connect delivery progress to the right materials',
    audience: 'Dealer receiving and service teams preparing for a delivery or answering an arrival question.',
    steps: ['Read the quantity bars before the map: assigned materials and items still unshipped are shown separately for each product.', 'Inspect the route, checkpoints, arrival estimate and last verified position. Use Check location for a new check.'],
    value: 'Shipment contents plus location and freshness could help Wausau’s dealers plan receiving and avoid assigning one vehicle’s arrival estimate to every item on an order.',
    example: 'The 12 shipped siding units belong to this example; the eight remaining units do not share its arrival estimate. Vehicle, route and estimates are simulated. Reaching the endpoint does not confirm delivery.',
    say: 'The useful answer is which materials are on the vehicle, where it was last verified and how current that information is.'
  },
  support: {
    title: 'Turn a failed check into useful evidence',
    audience: 'Customer-success support staff and portal developers investigating a dealer’s failed refresh.',
    steps: ['Match the reference to the account, order or shipment and exact failed attempt.', 'Review the outcome, duration, prior verification and use of saved information. Restore the source or feed in Presenter tools, then return to the dealer view to check recovery.'],
    value: 'A shared reference and diagnostic context could reduce repeated explanations and give Wausau support and developers a clearer starting point.',
    example: 'The reference records an actual failed attempt within this demo session. It does not create a ticket in an external support system.',
    say: 'The customer-visible failure leads to the evidence needed to investigate it.'
  },
  sales: {
    title: 'Prepare for a dealer call',
    audience: 'Sales representatives reviewing an assigned dealer before a visit.',
    steps: ['Check the reported count and Support’s last check. Ask if the crew can start.', 'Set the callback and read the dealer update. Only the callback time is a commitment.', 'Use Presenter tools to correct the receipt or interrupt the case check. Review the separate quote after the service issue.'],
    value: 'A rep can explain the shortfall, agree on follow-up and avoid promising an unconfirmed delivery.',
    example: 'Two panels were reported missing from a shipment of twelve. Eight additional panels have yet to ship.',
    say: 'I would start with the crew’s immediate needs, agree on a callback and then discuss the open quote.'
  },
  scenarios: {
    title: 'Start with a customer need',
    audience: 'Interviewers, customer-success teams and stakeholders reviewing who the portal helps and when.',
    steps: ['Choose a sales call, partial shipment, saved-information outage, no-saved-information outage or delivery scenario.', 'Follow the guide through the working application; progress reflects the results you actually reach.'],
    value: 'Repeatable customer stories could help Wausau align requirements, discuss expected behavior and review whether the portal answers a real dealer need.',
    example: 'Starting a fresh scenario resets quotes, new orders, references and measurements. Present saved projects first. Dismiss guide only hides the guidance.',
    say: 'Each scenario connects a customer need to a visible outcome in the portal.'
  },
  insights: {
    title: 'Use each metric to guide an improvement',
    audience: 'Wausau customer-success, operations and portal development teams assessing dealer experience and service reliability.',
    steps: ['Choose This demo session for observed interactions or Fictional business example for the larger illustrative dataset.', 'Select an outcome in the verification chart to inspect recent checks. Expand operational or 3D metrics for their calculations and next actions.', 'The session overview includes scoped quote activity and exception categories. The fictional week uses its own delivery and support records. Download evidence to inspect the source snapshots.'],
    value: 'These measures could help Wausau prioritize onboarding, clearer partial-shipment information, slow or failing feeds, and configuration improvements.',
    example: 'In the fictional dataset, 12 of 20 eligible dealers gives 60% adoption: a prompt to investigate onboarding. These are not Wausau results; positive feedback alone does not prove avoided calls.',
    say: 'Every number should point to a decision about the dealer experience.'
  }
} satisfies Record<string, Guide>;

export function guideForPage(route: string, createdOrder = false): Guide | undefined {
  if (route.startsWith('#/sales/brief/')) return guides.sales;
  if (route === '#/insights/support') return guides.insights;
  if (route === '#/orders') return guides.orders;
  if (route === '#/quotes' || route === '#/quotes/compare') return guides.workspace;
  if (/^#\/quotes\/[^/]+$/.test(route)) return guides.quote;
  if (route === '#/attention') return guides.attention;
  if (/^#\/orders\/[^/]+\/receiving$/.test(route)) return guides.receiving;
  if (/^#\/orders\/[^/]+\/products\/quote$/.test(route)) return guides.configure;
  if (/^#\/orders\/[^/]+\/products$/.test(route)) return guides.products;
  if (/^#\/orders\/[^/]+\/tracking$/.test(route)) return guides.tracking;
  if (/^#\/orders\/[^/]+$/.test(route)) return createdOrder ? guides.createdOrder : guides.detail;
  if (/^#\/support\/requests\/[^/]+$/.test(route)) return guides.support;
  if (route === '#/scenarios') return guides.scenarios;
  if (route === '#/insights') return guides.insights;
}

export function PageGuide({guide, open, close}:{guide:Guide;open:boolean;close:()=>void}) {
  return <aside id="page-guide" className="page-guide panel" aria-labelledby="page-guide-title" hidden={!open}>
    <div className="page-guide-header"><div><p className="eyebrow">PAGE HIGHLIGHTS & VALUE</p><h2 id="page-guide-title">{guide.title}</h2></div><button type="button" onClick={close} aria-label="Close page guide">Close <span aria-hidden="true">×</span></button></div>
    <div className="page-guide-grid">
      <section><h3>Who it helps</h3><p>{guide.audience}</p><h3>Value for Wausau</h3><p>{guide.value}</p></section>
      <section><h3>How to use this page</h3><ol>{guide.steps.map(step=><li key={step}>{step}</li>)}</ol></section>
      <section className="page-guide-example"><h3>Example & context</h3><p>{guide.example}</p></section>
    </div>
    <details className="page-guide-presenter"><summary>Interview talking point & demo controls</summary><blockquote>“{guide.say}”</blockquote><p>Use Presenter tools above the page to switch dealer/support personas or simulate a source failure. The theme toggle changes appearance. Reset or reload clears session quotes, new orders, references and measurements. All business data is simulated; the benefits described here are potential value for Wausau, not measured company results.</p></details>
  </aside>;
}
