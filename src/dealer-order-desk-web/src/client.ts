export interface Persona { id: string; name: string; role: 'DealerUser' | 'SupportAgent' | 'DealerApprover' | 'SalesRepresentative'; accounts: string[] }
export interface DemoStatus { salesAccountId:string|null; persona: Persona; personas: Persona[]; sourceAvailable: boolean; revision: number; runId: string; seedBaseAt: string; trackingAvailable: boolean }
export interface RuntimeInfo { dotnetVersion: string; applicationVersion: string; buildId: string; runId: string }
export interface DirectoryEntry { orderId: string; accountId: string; dealerName: string; purchaseOrder: string; placedAt: string }
export interface Summary { directory: DirectoryEntry; status: string; lastVerifiedAt: string | null }
export interface Order { orderId: string; accountId: string; status: string; sourceUpdatedAt: string; lines: {sku: string; description: string; ordered: number; shipped: number; remaining: number}[]; history: {status: string; at: string; description: string}[] }
export type CheckTrigger = 'navigation'|'manual'|'automatic'|'scenario';
export interface Detail { observationId:string|null; outcome: 'fresh'|'cached'|'unavailable'|'not_found'|'invalid_source_data'|'demo_state_changed'|'unexpected_error'; order: Order|null; directory: DirectoryEntry|null; lastVerifiedAt: string|null; lastAttemptedAt: string|null; supportReference: string|null; message: string; runId: string; revision: number; hasTrackingExample: boolean }
export interface Diagnostic { reference: string; accountId: string; orderId: string; attemptedAt: string; durationMs: number; outcome: string; snapshotUsed: boolean; priorVerifiedAt: string|null; runId: string; revision: number; summary: string; kind: 'order'|'tracking'; shipmentId: string|null }
export interface Support { outcome: 'found'|'forbidden'|'not_found'; diagnostic: Diagnostic|null; message: string }
export interface GeoPoint { latitude:number; longitude:number }
export interface ShipmentLine { sku:string; description:string; quantity:number }
export interface Shipment { shipmentId:string; orderId:string; accountId:string; vehicleLabel:string; originLabel:string; destinationLabel:string; route:GeoPoint[]; lines:ShipmentLine[]; unassignedLines:ShipmentLine[] }
export interface VehicleLocation { shipmentId:string; accountId:string; sequence:number; routeIndex:number; position:GeoPoint; reportedAt:string; arrivalWindowStart:string; arrivalWindowEnd:string }
export interface Tracking { observationId:string|null; locationFreshUntil:string|null; outcome:'fresh'|'cached'|'unavailable'|'not_found'|'not_tracked'|'invalid_source_data'|'demo_state_changed'|'unexpected_error'; shipment:Shipment|null; location:VehicleLocation|null; lastVerifiedAt:string|null; lastAttemptedAt:string|null; supportReference:string|null; message:string; runId:string; revision:number }
export type TrackingAction = 'normal'|'outage'|'advance'|'uncached'|'delay';
export interface OrderDeskClient {
  getRuntimeInfo(): Promise<RuntimeInfo>; getSession(): Promise<Persona>; getDemoStatus(): Promise<DemoStatus>;
  selectPersona(personaId: string): Promise<DemoStatus>; setScenario(action: 'normal'|'outage'|'uncached'): Promise<DemoStatus>;
  resetDemo(): Promise<DemoStatus>; listOrders(search: string, status: string, recordSearch?:boolean): Promise<Summary[]>;
  getTracking(orderId:string,trigger?:CheckTrigger): Promise<Tracking>; setTrackingScenario(orderId:string,action:TrackingAction): Promise<DemoStatus>;
  getOrder(orderId: string,trigger?:CheckTrigger): Promise<Detail>; getSupportRequest(reference: string): Promise<Support>;
}
export interface InsightCheck {id:string;accountId:string;orderId:string;kind:string;trigger:string;outcome:string;at:string;verifiedAt:string|null;reportedAt:string|null;durationMs:number;reference:string|null;partial:boolean;resultReadyMs:number|null}
export interface InsightMetric {id:string;value:number|null;unit:string;numerator:number|null;denominator:number|null;detail:string}
export interface ProductOption { id:string; label:string; color:string; sourceUrl:string }
export interface ProductConfiguration { profile:string; finish:string; trim:string }
export interface ProductComponent { id:string; productName:string; description:string; sourceUrl:string; line:Order['lines'][number] }
export interface ProductExplorer { detail:Detail; components:ProductComponent[]; baseConfiguration:ProductConfiguration; draft:ProductConfiguration|null; profiles:ProductOption[]; finishes:ProductOption[]; trims:ProductOption[]; catalogVersion:string }
export interface PreviewAttempt { id:string; accountId:string; orderId:string; productId:string; catalogVersion:string; revision:number; openedAt:string; outcome:string; readyMs:number|null; reason:string; contextLost:boolean }
export interface ConfigurationResult { accepted:boolean; message:string; configuration:ProductConfiguration|null }
export interface QuoteQuantities { siding:number; trim:number; fasteners:number }
export interface QuotePricing {configuration:ProductConfiguration;quantities:QuoteQuantities;fulfillment:'delivery'|'pickup';lines:{sku:string;description:string;unit:string;quantity:number;unitPrice:number;lineTotal:number}[];subtotal:number;discount:number;freight:number;total:number;priceBook:string}
export interface DemoQuote {approval:ApprovalRequest|null;id:string;requestId:string;accountId:string;project:string;createdAt:string;pricing:QuotePricing;orderId:string|null;orderedAt:string|null}
export interface CommerceResult {success:boolean;message:string;pricing:QuotePricing|null;quote:DemoQuote|null}
export interface CommerceWorkspace {personaId:string;role:Persona['role'];dealerName:string;runId:string;revision:number;canCreate:boolean;quotes:DemoQuote[];quoteCount:number;orderCount:number;quotedValue:number;conversionPercent:number|null;finishes:ProductOption[]}
export interface ProductInsights { attempts:PreviewAttempt[]; submissions:{id:string;attemptId:string;accountId:string;orderId:string;at:string;proposed:ProductConfiguration;accepted:boolean;reason:string}[]; feedback:{attemptId:string;accountId:string;helpful:boolean}[]; metrics:InsightMetric[] }
export type FeedbackCode = ''|'ship-date'|'stock'|'location'|'shortage'|'invoice'|'warranty'|'other';
export interface SupportGroup {
  orders:number; contacts:number; repeatContacts:number; open:number; resolved:number;
  perHundred:number|null; medianMinutes:number|null;
}
export interface SupportComparison {
  partial:SupportGroup; other:SupportGroup; rateRatio:number|null; unmatched:number;
  eligibleViews:number; responses:number; freshPartial:number; freshPartialNegative:number; unanswered:number;
  withReason:number; reasons:{code:Exclude<FeedbackCode,''>;count:number}[];
}
export interface InsightsReport {comparison:SupportComparison;productExperience:ProductInsights;source:'session'|'example';runId:string;from:string;to:string;scope:string;feed:string;orderAgeMinutes:number;capped:boolean;metrics:InsightMetric[];checks:InsightCheck[];searches:{id:string;accountId:string;at:string;results:number}[];feedback:{checkId:string;accountId:string;orderId:string;answered:boolean;reason:FeedbackCode}[];investigations:{reference:string;accountId:string;orderId:string;at:string}[];journeys:{id:string;accountId:string}[];dealers:{id:string;visits:string[]}[];orders:{id:string;partial:boolean}[];tickets:{id:string;orderId:string;openedAt:string;resolvedAt:string|null}[];deliveries:{id:string;estimateRecordedAt:string;windowStart:string;windowEnd:string;deliveredAt:string|null}[]}
export interface WorkflowEvent {at:string;actor:string;action:string;note:string}
export interface ApprovalRequest {quoteId:string;accountId:string;requester:string;status:'pending'|'approved'|'changes_requested'|'withdrawn';version:number;requestedAt:string;updatedAt:string;replacementId:string|null;history:WorkflowEvent[]}
export interface WorkflowResult {success:boolean;message:string}
export interface ReceivedLine {sku:string;description:string;expected:number;received:number;missing:number}
export interface ReceivingReport {orderId:string;shipmentId:string;accountId:string;status:'reported'|'under_review'|'resolved'|'complete';version:number;reportedAt:string;updatedAt:string;lines:ReceivedLine[];history:WorkflowEvent[]}
export interface ReceivingWorkspace {runId:string;revision:number;shipment:Shipment;report:ReceivingReport|null;canReport:boolean;canResolve:boolean}
export interface InboxItem {id:string;category:'orders'|'tracking'|'approvals'|'receiving';accountId:string;entityId:string;title:string;evidence:string;path:string;state:string;version:number;firstSeen:string;updatedAt:string;reference:string|null;action:string|null;lastVerifiedAt:string|null;lastAttemptedAt:string|null;priorWindowStart:string|null;priorWindowEnd:string|null;currentWindowStart:string|null;currentWindowEnd:string|null}
export interface InboxReport {runId:string;revision:number;items:InboxItem[];activeCount:number;ordersChecked:number;ordersInScope:number;shipmentsChecked:number;historyTruncated:boolean}
export type SalesAction = 'set'|'undo'|'outage'|'restore'|'check';
export interface SalesBrief {
  runId:string; revision:number; accountId:string; repId:string; dealerName:string; asOf:string;
  lastVisit:string|null; changes:string[]; reasons:{id:string;rank:number;dueAt:string|null;explanation:string}[];
  sources:{kind:string;id:string;path:string;attemptedAt:string|null;verifiedAt:string|null;available:boolean;
    freshness:'confirmed'|'unknown'|'empty'|'stale';explanation:string;freshUntil:string|null}[];
  orderId:string; shipmentId:string; receiptVersion:number;
  lines:{sku:string;description:string;ordered:number;shipped:number;onShipment:number;received:number|null;missing:number|null;unshipped:number}[];
  issue:string; counts:string; question:string; caseId:string; caseStatus:string; caseOwner:string|null;
  checkIn:string|null; caseAvailable:boolean; caseVersion:number;
  quote:{id:string;accountId:string;quoteId:string;project:string;amount:number;currency:string;status:string;
    decisionAt:string;owner:string;fulfillment:string};
  callback:{accountId:string;repId:string;issueId:string;dueAt:string;status:'active'|'canceled';
    createdAt:string;completedAt:string|null;requestId:string;version:number}|null;
  callbackAt:string; draft:{counts:string;support:string;callbackAt:string|null};
}
type Envelope = {brief?:SalesBrief;inbox?:InboxReport;workflow?:WorkflowResult;receiving?:ReceivingWorkspace;commerce?:CommerceWorkspace;quoteResult?:CommerceResult;products?:ProductExplorer; attempt?:PreviewAttempt; configuration?:ConfigurationResult; insights?:InsightsReport; recorded?:boolean; runtime?: RuntimeInfo; session?: Persona; demo?: DemoStatus; orders?: Summary[]; detail?: Detail; support?: Support; tracking?: Tracking; error?: string };
type Dispatcher = (operation: string, input: string) => Promise<string>;
let initialized: Promise<Dispatcher> | undefined;
function initialize(): Promise<Dispatcher> {
  return initialized ??= (async () => {
    const url = `${import.meta.env.BASE_URL}runtime/${import.meta.env.VITE_BUILD_ID}/_framework/dotnet.js`;
    const { dotnet } = await import(/* @vite-ignore */ url);
    const runtime = await dotnet.create();
    await runtime.runMain();
    const exports = await runtime.getAssemblyExports(runtime.getConfig().mainAssemblyName);
    return exports.DealerOrderDesk.Wasm.Program.Dispatch as Dispatcher;
  })();
}
export class WasmOrderDeskClient implements OrderDeskClient {
  private async call<K extends keyof Envelope>(operation: string, key: K, input = {}): Promise<NonNullable<Envelope[K]>> {
    const dispatch = await initialize();
    const response: Envelope = JSON.parse(await dispatch(operation, JSON.stringify(input)));
    if (response.error || response[key] == null) throw new Error(response.error || 'Invalid C# response.');
    if (['approvalAction','receivingAction','reviewArrival','getOrder','getTracking','getProductExplorer','submitQuote','resetDemo','selectPersona','startSalesScenario'].includes(operation))
      window.dispatchEvent(new Event('attention-changed'));
    return response[key]!;
  }
  private observations:Promise<unknown> = Promise.resolve();
  recordInsight(runId:string, action:'result'|'feedback'|'journey', observationId:string, durationMs=0, answered=false,reason:FeedbackCode='',revision?:number) {
    const result=this.observations.then(()=>this.call('recordInsight','recorded',{runId,action,observationId,durationMs,answered,reason,revision}));
    this.observations=result.catch(()=>undefined);
    return result;
  }
  async getInsights(source:'session'|'example'='session',feed='all',orderAgeMinutes=15) {
    await this.observations;
    return this.call('getInsights','insights',{source,feed,orderAgeMinutes});
  }
  startSalesScenario = ({runId,revision}:DemoStatus) => this.call('startSalesScenario','demo',{runId,revision});
  getSalesBrief = (accountId:string) => this.call('getSalesBrief','brief',{accountId});
  salesAction = ({runId,revision,accountId,caseVersion,callback}:SalesBrief,action:SalesAction) =>
    this.call('salesAction','workflow',{runId,revision,accountId,action,submissionId:crypto.randomUUID(),
      version:action==='set'||action==='undo'?callback?.version??0:caseVersion});
  // This presenter shortcut explicitly changes actor for the duration of the ordinary dealer operation.
  async correctAsDealer(brief:SalesBrief) {
    const dealer=await this.selectPersona('dealer-a',brief);
    try {
      const counts=brief.lines.map(line=>({sku:line.sku,quantity:line.onShipment}));
      const result=await this.receivingAction(dealer.runId,dealer.revision,brief.orderId,brief.receiptVersion,'report',counts);
      if(!result.success) throw new Error(result.message);
    } finally {
      await this.selectPersona(brief.repId,dealer);
    }
  }
  getInbox = () => this.call('getInbox','inbox');
  getReceiving = (orderId:string) => this.call('getReceiving','receiving',{orderId});
  approvalAction = (runId:string,revision:number,quoteId:string,version:number,action:string,note='',replacementId='',submissionId=crypto.randomUUID()) =>
    this.call('approvalAction','workflow',{runId,revision,quoteId,version,action,note,replacementId,submissionId});
  receivingAction = (runId:string,revision:number,orderId:string,version:number,action:string,quantities:{sku:string;quantity:number}[],note='',submissionId=crypto.randomUUID()) =>
    this.call('receivingAction','workflow',{runId,revision,orderId,version,action,quantities,note,submissionId});
  reviewArrival = (runId:string,revision:number,orderId:string,version:number,submissionId=crypto.randomUUID()) =>
    this.call('reviewArrival','workflow',{runId,revision,orderId,version,submissionId});
  getProductExplorer = (orderId:string,trigger:CheckTrigger='navigation') => this.call('getProductExplorer','products',{orderId,trigger});
  getCommerce = () => this.call('getCommerce','commerce');
  priceQuote = (runId:string,revision:number,configuration:ProductConfiguration,quantities:QuoteQuantities,fulfillment:string) =>
    this.call('priceQuote','quoteResult',{runId,revision,...configuration,sidingQuantity:quantities.siding,trimQuantity:quantities.trim,fastenerQuantity:quantities.fasteners,fulfillment});
  saveQuote = (runId:string,revision:number,submissionId:string,project:string,configuration:ProductConfiguration,quantities:QuoteQuantities,fulfillment:string) =>
    this.call('saveQuote','quoteResult',{runId,revision,submissionId,project,...configuration,sidingQuantity:quantities.siding,trimQuantity:quantities.trim,fastenerQuantity:quantities.fasteners,fulfillment});
  submitQuote = (runId:string,revision:number,quoteId:string) => this.call('submitQuote','quoteResult',{runId,revision,quoteId});
  beginPreview = (runId:string,revision:number,orderId:string,attemptId:string) => this.call('beginPreview','attempt',{runId,revision,orderId,attemptId});
  recordPreview(runId:string,revision:number,attemptId:string,action:string,durationMs=0,reason='',answered=false) {
    const result=this.observations.then(()=>this.call('recordPreview','recorded',{runId,revision,attemptId,action,durationMs,reason,answered}));
    this.observations=result.catch(()=>undefined);return result;
  }
  validateConfiguration = (runId:string,revision:number,attemptId:string,submissionId:string,proposed:ProductConfiguration) =>
    this.call('validateConfiguration','configuration',{runId,revision,attemptId,submissionId,...proposed});
  getRuntimeInfo = () => this.call('getRuntimeInfo', 'runtime');
  getSession = () => this.call('getSession', 'session');
  getDemoStatus = () => this.call('getDemoStatus', 'demo');
  selectPersona = (personaId: string,current?:Pick<DemoStatus,'runId'|'revision'>) => this.call('selectPersona', 'demo', {personaId,runId:current?.runId,revision:current?.revision});
  setScenario = (action: 'normal'|'outage'|'uncached') => this.call('setScenario', 'demo', {action});
  resetDemo = () => this.call('resetDemo', 'demo');
  listOrders = (search: string, status: string, recordSearch=false) => this.call('listOrders', 'orders', {search, status, recordSearch});
  getTracking = (orderId:string,trigger:CheckTrigger='navigation') => this.call('getTracking','tracking',{orderId,trigger});
  setTrackingScenario = (orderId:string,action:TrackingAction) => this.call('setTrackingScenario','demo',{orderId,action});
  getOrder = (orderId: string,trigger:CheckTrigger='navigation') => this.call('getOrder', 'detail', {orderId,trigger});
  getSupportRequest = (reference: string) => this.call('getSupportRequest', 'support', {reference});
}
export const client = new WasmOrderDeskClient();
