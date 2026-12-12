/**
 * Small request/response helpers for talking to workers.
 *
 * Every request carries an id and gets exactly one reply: either the
 * handler's result or the error it threw. A request can therefore never hang
 * because its handler failed.
 */

interface TypedMessage {
  type: string;
}

interface RequestEnvelope {
  id: string;
  message: TypedMessage;
}

interface SuccessEnvelope {
  id: string;
  ok: true;
  value: unknown;
}

interface FailureEnvelope {
  id: string;
  ok: false;
  error: string;
}

type ResponseEnvelope = SuccessEnvelope | FailureEnvelope;

/** The parts of a dedicated worker's global scope used here. */
interface WorkerScope {
  addEventListener(
    type: 'message',
    listener: (event: MessageEvent) => void
  ): void;
  postMessage(message: unknown): void;
}

interface Pending {
  resolve: (value: unknown) => void;
  reject: (error: Error) => void;
}

// biome-ignore lint/suspicious/noExplicitAny: handlers are typed by callers.
type HandlerMap = Record<string, (data: any) => Promise<unknown>>;

function createId() {
  return typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random()}`;
}

function toErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : String(error);
}

/**
 * Creates a typed function that sends requests to a dedicated worker.
 *
 * A dedicated worker belongs to one tab, so (unlike a BroadcastChannel)
 * requests from other tabs never reach it and are never handled twice.
 */
export function connectWorker<Fn>(worker: Worker): Fn {
  const pending = new Map<string, Pending>();

  worker.addEventListener('message', (event: MessageEvent) => {
    const response = event.data as ResponseEnvelope;
    const handler = pending.get(response?.id);
    if (!handler) return;
    pending.delete(response.id);
    if (response.ok) handler.resolve(response.value);
    else handler.reject(new Error(response.error));
  });

  worker.addEventListener('error', (event) => {
    const error = new Error(event.message || 'The worker failed to load.');
    for (const handler of pending.values()) handler.reject(error);
    pending.clear();
  });

  const send = (message: TypedMessage) => {
    return new Promise((resolve, reject) => {
      const id = createId();
      pending.set(id, { resolve, reject });
      worker.postMessage({ id, message } satisfies RequestEnvelope);
    });
  };

  return send as Fn;
}

/** Answers requests sent with {@link connectWorker}, inside the worker. */
export function serveWorker(handlers: HandlerMap) {
  const scope = globalThis as unknown as WorkerScope;
  scope.addEventListener('message', async (event: MessageEvent) => {
    const request = event.data as RequestEnvelope;
    if (!request?.id || !request.message?.type) return;
    const handler = handlers[request.message.type];
    let response: ResponseEnvelope;
    if (!handler) {
      response = {
        id: request.id,
        ok: false,
        error: `Unknown request "${request.message.type}".`,
      };
    } else {
      try {
        response = { id: request.id, ok: true, value: await handler(request) };
      } catch (error) {
        console.error(error);
        response = { id: request.id, ok: false, error: toErrorMessage(error) };
      }
    }
    scope.postMessage(response);
  });
}

const READY = '__ready__';
const HELLO = '__hello__';

/**
 * Creates a typed sender for a receiver listening on a BroadcastChannel,
 * used for the notifications service worker, which a page cannot reach
 * with a dedicated worker. Requests are queued until the receiver answers
 * the handshake.
 */
export function channelSender<Fn>(name: string): Fn {
  const channel = new BroadcastChannel(name);
  const pending = new Map<string, Pending>();
  const queue: RequestEnvelope[] = [];
  let ready = false;

  channel.addEventListener('message', (event: MessageEvent) => {
    const data = event.data;
    if (data?.id === READY) {
      ready = true;
      for (const request of queue.splice(0)) channel.postMessage(request);
      return;
    }
    const response = data as ResponseEnvelope;
    const handler = pending.get(response?.id);
    if (!handler || !('ok' in response)) return;
    pending.delete(response.id);
    if (response.ok) handler.resolve(response.value);
    else handler.reject(new Error(response.error));
  });
  channel.postMessage({ id: HELLO });

  const send = (message: TypedMessage) => {
    return new Promise((resolve, reject) => {
      const request = { id: createId(), message };
      pending.set(request.id, { resolve, reject });
      if (ready) channel.postMessage(request);
      else queue.push(request);
    });
  };
  return send as Fn;
}

/** Answers requests sent with {@link channelSender}. */
export function channelReceiver(name: string, handlers: HandlerMap) {
  const channel = new BroadcastChannel(name);
  channel.addEventListener('message', async (event: MessageEvent) => {
    const data = event.data;
    if (data?.id === HELLO) {
      channel.postMessage({ id: READY });
      return;
    }
    const request = data as RequestEnvelope;
    if (!request?.message?.type) return;
    const handler = handlers[request.message.type];
    if (!handler) return;
    try {
      const value = await handler(request);
      channel.postMessage({ id: request.id, ok: true, value });
    } catch (error) {
      channel.postMessage({
        id: request.id,
        ok: false,
        error: toErrorMessage(error),
      });
    }
  });
  channel.postMessage({ id: READY });
}
