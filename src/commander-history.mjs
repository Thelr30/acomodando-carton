import { encodeCollection, decodeCollection, snapshotResult } from './commander-favorites.mjs';

const key = 'acomodando-carton:v6.5:history';
const format = 'acomodando-carton:commander-history';
export const historyLimit = 10;

function restoreSnapshot(raw) {
  const result = snapshotResult(raw);
  // Retain the display metadata that the favorite export predates.
  result.cards.forEach((card, index) => {
    const incoming = raw.cards[index];
    const optionalText = value => typeof value === 'string' ? value.slice(0, 100) : undefined;
    card.oracleId = optionalText(incoming.oracleId);
    card.printingId = optionalText(incoming.printingId);
    card.legal = true;
    card.faces.forEach((face, faceIndex) => {
      const stored = incoming.faces[faceIndex];
      face.oracleId = optionalText(stored.oracleId);
      face.power = optionalText(stored.power) ?? null;
      face.toughness = optionalText(stored.toughness) ?? null;
      face.loyalty = optionalText(stored.loyalty) ?? null;
      face.manaValue = typeof stored.manaValue === 'number' ? stored.manaValue : null;
    });
  });
  return result;
}

export function historyId(now = Date.now()) {
  const browserCrypto = globalThis.crypto;
  return typeof browserCrypto?.randomUUID === 'function' ? browserCrypto.randomUUID() : String(now) + ':' + Math.random();
}

export function appendHistory(history, result, now = Date.now(), id = historyId(now)) {
  const current = { id, at: now, result: restoreSnapshot(result) };
  return [current, ...history].slice(0, historyLimit);
}

export function readHistory(storage) {
  try {
    const value = (storage ?? globalThis.localStorage).getItem(key);
    if (!value) return [];
    return decodeCollection(format, value).slice(0, historyLimit).flatMap(item => {
      try {
        if (typeof item.id !== 'string' || !Number.isFinite(item.at)) return [];
        return [{ id: item.id, at: item.at, result: restoreSnapshot(item.result) }];
      } catch {
        return [];
      }
    });
  } catch {
    return [];
  }
}

export function saveHistory(history, storage) {
  try {
    (storage ?? globalThis.localStorage).setItem(key, encodeCollection(format, history.slice(0, historyLimit)));
    return true;
  } catch {
    return false;
  }
}
