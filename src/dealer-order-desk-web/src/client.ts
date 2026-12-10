export interface Persona { id: string; name: string; role: 'DealerUser' | 'SupportAgent'; accounts: string[] }
export interface DemoStatus { persona: Persona; sourceAvailable: boolean; revision: number; runId: string; seedBaseAt: string }
export interface RuntimeInfo { dotnetVersion: string; applicationVersion: string; buildId: string; runId: string }
export interface DirectoryEntry { orderId: string; accountId: string; dealerName: string; purchaseOrder: string; placedAt: string }
export interface Summary { directory: DirectoryEntry; status: string; lastVerifiedAt: string | null }
export interface Order { orderId: string; accountId: string; status: string; sourceUpdatedAt: string; lines: {sku: string; description: string; ordered: number; shipped: number; remaining: number}[]; history: {status: string; at: string; description: string}[] }
export interface Detail { outcome: 'fresh'|'cached'|'unavailable'|'not_found'|'invalid_source_data'|'demo_state_changed'|'unexpected_error'; order: Order|null; directory: DirectoryEntry|null; lastVerifiedAt: string|null; lastAttemptedAt: string|null; supportReference: string|null; message: string; runId: string; revision: number }
export interface Diagnostic { reference: string; accountId: string; orderId: string; attemptedAt: string; durationMs: number; outcome: string; snapshotUsed: boolean; priorVerifiedAt: string|null; runId: string; revision: number; summary: string }
export interface Support { outcome: 'found'|'forbidden'|'not_found'; diagnostic: Diagnostic|null; message: string }
export interface OrderDeskClient {
  getRuntimeInfo(): Promise<RuntimeInfo>; getSession(): Promise<Persona>; getDemoStatus(): Promise<DemoStatus>;
  selectPersona(personaId: string): Promise<DemoStatus>; setScenario(action: 'normal'|'outage'|'uncached'): Promise<DemoStatus>;
  resetDemo(): Promise<DemoStatus>; listOrders(search: string, status: string): Promise<Summary[]>;
  getOrder(orderId: string): Promise<Detail>; getSupportRequest(reference: string): Promise<Support>;
}
type Envelope = { runtime?: RuntimeInfo; session?: Persona; demo?: DemoStatus; orders?: Summary[]; detail?: Detail; support?: Support; error?: string };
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
    return response[key]!;
  }
  getRuntimeInfo = () => this.call('getRuntimeInfo', 'runtime');
  getSession = () => this.call('getSession', 'session');
  getDemoStatus = () => this.call('getDemoStatus', 'demo');
  selectPersona = (personaId: string) => this.call('selectPersona', 'demo', {personaId});
  setScenario = (action: 'normal'|'outage'|'uncached') => this.call('setScenario', 'demo', {action});
  resetDemo = () => this.call('resetDemo', 'demo');
  listOrders = (search: string, status: string) => this.call('listOrders', 'orders', {search, status});
  getOrder = (orderId: string) => this.call('getOrder', 'detail', {orderId});
  getSupportRequest = (reference: string) => this.call('getSupportRequest', 'support', {reference});
}
export const client = new WasmOrderDeskClient();
