import { brackets, assessBracket } from './commander-brackets.mjs';
import { colors, identityOf, mechanics, cardImageUrl, scryfallCardUrl, edhrecCardUrl } from './commander-cards.mjs';
import { strategies } from './commander-strategies.mjs';

export const favoriteKey = 'acomodando-carton:v6:favorites';
export const favoriteKind = 'acomodando-carton:favorites';
const invalid = () => new Error('El archivo contiene información incompleta o un formato incompatible.');
const asText = (value, max = 1000) => typeof value === 'string' ? value.slice(0, max) : '';
const nullableNumber = value => typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : null;

export function snapshotResult(raw) {
  if (!Array.isArray(raw?.cards) || raw.cards.length < 1 || raw.cards.length > 2 || !Object.hasOwn(brackets, raw.bracket)) throw invalid();
  const cards = raw.cards.map(card => {
    if (typeof card?.id !== 'string' || !card.id.trim() || card.id.length > 200 || card.id.includes('|') ||
      !asText(card.name).trim() || !Array.isArray(card.faces) || !card.faces.length || card.faces.length > 8) throw invalid();
    const faces = card.faces.map(face => {
      if (!asText(face?.name).trim()) throw invalid();
      return {
        name: asText(face.name), type: asText(face.type), oracle: asText(face.oracle, 20000), mana: asText(face.mana),
        image: cardImageUrl(face.image)
      };
    });
    return {
      id: card.id, name: asText(card.name), names: [asText(card.name), faces[0].name],
      identity: identityOf(asText(card.identity)), faces,
      set: asText(card.set), rarity: asText(card.rarity), manaValue: nullableNumber(card.manaValue),
      price: nullableNumber(card.price), rank: nullableNumber(card.rank),
      scryfall: scryfallCardUrl(card.scryfall),
      edhrec: edhrecCardUrl(card.edhrec),
      strategies: Array.isArray(card.strategies) ? [...new Set(card.strategies.filter(key => Object.hasOwn(strategies, key)))] : []
    };
  });
  const mechanic = raw.cards.length === 2 && Object.hasOwn(mechanics, raw.mechanic) ? raw.mechanic : undefined;
  if (cards.length === 2 && (!mechanic || cards[0].id === cards[1].id)) throw invalid();
  const choices = cards.map((_, i) => [...colors].includes(raw.choices?.[i]) ? raw.choices[i] : '');
  const result = {
    id: cards.map(card => card.id).sort().join('|'), cards, choices, mechanic,
    identity: identityOf(...cards.map(card => card.identity), ...choices), bracket: String(raw.bracket)
  };
  if (raw.recommendation) result.recommendation = assessBracket(cards, result.bracket, { requireSignals: false }) ?? undefined;
  return result;
}

export const favoriteId = result => result.cards.map(card => card.id).sort().join('|');

export function favoriteEntry(result, date = new Date()) {
  const snapshot = snapshotResult(result);
  return { id: favoriteId(snapshot), result: snapshot, notes: '', savedAt: date.toISOString() };
}

export function mergeFavorites(current, incoming) {
  const entries = new Map(current.map(entry => [entry.id, entry]));
  for (const entry of incoming) if (!entries.has(entry.id)) entries.set(entry.id, entry);
  return [...entries.values()];
}

export function encodeCollection(kind, entries) {
  return JSON.stringify({ format: kind, version: 1, entries }, null, 2);
}

export function decodeCollection(kind, source) {
  const data = JSON.parse(source);
  if (data?.format !== kind || data.version !== 1 || !Array.isArray(data.entries)) throw invalid();
  return data.entries;
}

export function readFavorites(source) {
  return mergeFavorites([], decodeCollection(favoriteKind, source).map(raw => {
    const date = new Date(raw?.savedAt);
    if (typeof raw?.savedAt !== 'string' || !Number.isFinite(date.valueOf())) throw invalid();
    return { ...favoriteEntry(raw.result, date), notes: asText(raw.notes, 3000) };
  }));
}

export function loadLocal(storage, key, read) {
  const value = storage.getItem(key);
  return value === null ? [] : read(value);
}

export function saveLocal(storage, key, kind, entries) {
  storage.setItem(key, encodeCollection(kind, entries));
}
