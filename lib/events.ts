type SSEClient = {
  id: string;
  send: (evt: string, data: unknown) => void;
  close: () => void;
};

type GlobalWithBus = typeof globalThis & {
  __dd_clients?: Map<string, SSEClient>;
};

const g = globalThis as GlobalWithBus;
if (!g.__dd_clients) g.__dd_clients = new Map();

export function registerClient(c: SSEClient) {
  g.__dd_clients!.set(c.id, c);
}
export function unregisterClient(id: string) {
  g.__dd_clients!.delete(id);
}

export type DDEvent =
  | { type: 'run.created'; payload: any }
  | { type: 'run.updated'; payload: any }
  | { type: 'diagnosis.ready'; payload: any }
  | { type: 'fix.ready'; payload: any }
  | { type: 'pr.opened'; payload: any }
  | { type: 'rerun.success'; payload: any }
  | { type: 'notification'; payload: any };

export function broadcast(evt: DDEvent) {
  for (const c of g.__dd_clients!.values()) {
    try {
      c.send(evt.type, evt.payload);
    } catch {
      // ignore
    }
  }
}
