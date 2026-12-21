const accept = 'application/json;q=0.9,*/*;q=0.8';
const sleep = delay => new Promise(resolve => setTimeout(resolve, delay));
const endpointSpacing = new Map([
  ['/cards/search', 500], ['/cards/named', 500], ['/cards/random', 500], ['/cards/collection', 500],
  ['/cards/manifest', 6000]
]);

export function createScryfallRequester({
  fetchRequest = (...args) => globalThis.fetch(...args),
  wait = sleep, now = Date.now, spacing = 125
} = {}) {
  let ready = Promise.resolve();
  let lastStart = -Infinity;
  const lastEndpointStart = new Map();
  let cooldown = 0;
  const inFlight = new Map();

  return function requestScryfall(url, { json, timeout = 20000, signal } = {}) {
    const target = new URL(url);
    if (target.origin !== 'https://api.scryfall.com' || target.username || target.password) {
      return Promise.reject(new Error('La dirección de Scryfall no es válida.'));
    }
    const body = json === undefined ? undefined : JSON.stringify(json);
    if (signal?.aborted) return Promise.reject(signal.reason);
    // Cancellable work is shared by the catalog's subscribers, not by unrelated callers.
    const key = signal ? Symbol() : JSON.stringify([target.href, body]);
    if (!inFlight.has(key)) {
      const slot = ready.then(async () => {
        const path = target.pathname;
        const started = now();
        const endpointDelay = (endpointSpacing.get(path) ?? 0) - (started - (lastEndpointStart.get(path) ?? -Infinity));
        const pause = Math.max(spacing - (started - lastStart), endpointDelay);
        if (pause > 0) await wait(pause);
        signal?.throwIfAborted();
        if (now() < cooldown) throw new Error('Scryfall limitó temporalmente las consultas. Espera un momento antes de reintentar.');
        lastStart = now();
        if (endpointSpacing.has(path)) lastEndpointStart.set(path, lastStart);
      });
      ready = slot.catch(() => {});
      const work = slot.then(async () => {
        const deadline = AbortSignal.timeout(timeout);
        const requestSignal = signal && AbortSignal.any ? AbortSignal.any([signal, deadline]) : signal ?? deadline;
        const response = await fetchRequest(target.href, {
          method: body ? 'POST' : 'GET',
          headers: body ? { Accept: accept, 'Content-Type': 'application/json' } : { Accept: accept },
          body,
          signal: requestSignal
        });
        if (response.status === 429) {
          const retry = response.headers.get('Retry-After');
          const delay = retry && /^\d+$/.test(retry) ? Number(retry) * 1000 : Date.parse(retry) - now();
          cooldown = Math.max(cooldown, now() + Math.max(30000, Number.isFinite(delay) ? delay : 0));
        }
        return response;
      }).finally(() => inFlight.delete(key));
      inFlight.set(key, work);
    }
    return inFlight.get(key).then(response => response.clone());
  };
}

export const requestScryfall = createScryfallRequester();
