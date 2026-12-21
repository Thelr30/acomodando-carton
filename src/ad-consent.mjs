const listeners = new Set();
let decision = 'pending';
let disconnect = () => {};

function publish(next) {
  if (decision === next) return;
  decision = next;
  for (const listener of listeners) listener();
}

export const getAdConsent = () => decision;

export function subscribeAdConsent(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function connectAdConsent(source) {
  disconnect();
  let active = true;
  let unsubscribe;

  function sync() {
    if (!active || typeof unsubscribe !== 'function') return;
    try {
      const value = source.getSnapshot();
      publish(value === 'allowed' || value === 'denied' ? value : 'pending');
    } catch {
      publish('pending');
    }
  }

  disconnect = () => {
    if (!active) return;
    active = false;
    try {
      unsubscribe?.();
    } catch {
      // A failed unsubscribe must never keep the previous consent in effect.
    } finally {
      publish('pending');
    }
  };

  try {
    unsubscribe = source.subscribe(sync);
    if (typeof unsubscribe !== 'function') unsubscribe = undefined;
    if (unsubscribe) sync();
    else disconnect();
  } catch {
    disconnect();
  }
  return disconnect;
}
