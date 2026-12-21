import { assessBracket } from './commander-brackets.mjs';
import { colors, identityOf, pairing, readCard } from './commander-cards.mjs';
import { requestScryfall } from './scryfall-request.mjs';

export const sharedParam = 'tirada';
const uuid = /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i;
const invalid = () => new Error('El enlace de la tirada está incompleto o usa un formato desconocido.');
const collectionUrl = 'https://api.scryfall.com/cards/collection';
const ttl = 24 * 60 * 60 * 1000;
const keyOf = ref => ref.kind + ref.id;

export function shareDescriptor(result) {
  return {
    bracket: String(result.bracket), recommended: Boolean(result.recommendation),
    cards: result.cards.map((card, index) => ({
      kind: uuid.test(card.printingId ?? '') || !card.oracleId ? 'p' : 'o',
      id: (uuid.test(card.printingId ?? '') ? card.printingId : card.oracleId || card.id).toLowerCase(),
      color: result.choices[index] || ''
    }))
  };
}

export function parseSharedRoll(value) {
  if (typeof value !== 'string' || value.length > 100) throw invalid();
  const [version, bracket, rule, ...cards] = value.split('~');
  if (version !== '1' || !/^[1-5]$/.test(bracket) || !/^[ra]$/.test(rule) || ![1, 2].includes(cards.length)) throw invalid();
  const refs = cards.map(card => {
    const [identifier, color, ...extra] = card.split('.');
    const kind = identifier[0];
    const id = identifier.slice(1).toLowerCase();
    if (!['o', 'p'].includes(kind) || !uuid.test(id) || typeof color !== 'string' || extra.length ||
      (color !== '' && !/^[WUBRG]$/.test(color))) throw invalid();
    return { kind, id, color };
  });
  if (new Set(refs.map(keyOf)).size !== refs.length) throw invalid();
  return { bracket, recommended: rule === 'r', cards: refs };
}

export function makeSharedUrl(result, locationHref = globalThis.location.href) {
  const descriptor = shareDescriptor(result);
  const token = ['1', descriptor.bracket, descriptor.recommended ? 'r' : 'a',
    ...descriptor.cards.map(ref => ref.kind + ref.id + '.' + ref.color)].join('~');
  parseSharedRoll(token);
  const url = new URL(locationHref);
  if (!['http:', 'https:'].includes(url.protocol)) throw new Error('Abre el sitio en una dirección web para compartir esta tirada.');
  url.search = '';
  url.searchParams.set(sharedParam, token);
  url.hash = 'generador';
  return url.href;
}

export function assembleSharedRoll(descriptor, cards) {
  if (cards.some(card => !card?.legal)) throw new Error('Una carta del enlace ya no está disponible o no es legal en Commander.');
  const mechanic = cards.length === 2 ? pairing(...cards) : undefined;
  if (cards.length === 2 ? !mechanic : !cards[0]?.standard) {
    throw new Error('Las cartas de este enlace ya no forman una selección válida de comandantes.');
  }
  const choices = descriptor.cards.map((ref, index) => {
    const card = cards[index];
    if (Boolean(ref.color) !== card.chooseColor || (ref.color && !colors.includes(ref.color))) {
      throw new Error('La elección de color del enlace es incompatible con las reglas de la carta.');
    }
    return ref.color;
  });
  const recommendation = descriptor.recommended ? assessBracket(cards, descriptor.bracket) : undefined;
  return {
    id: cards.map(card => card.id).sort().join('|'), cards, choices, mechanic,
    identity: identityOf(...cards.map(card => card.identity), ...choices),
    bracket: descriptor.bracket, recommendation, shared: true
  };
}

export function createSharedRollResolver({ request = requestScryfall, now = Date.now } = {}) {
  const cache = new Map();
  return async (descriptor, { signal } = {}) => {
    signal?.throwIfAborted();
    const missing = descriptor.cards.filter(ref => {
      const saved = cache.get(keyOf(ref));
      return !saved || now() - saved.at >= ttl;
    }).sort((a, b) => keyOf(a).localeCompare(keyOf(b)));
    if (missing.length) {
      const json = { identifiers: missing.map(({ kind, id }) => kind === 'o' ? { oracle_id: id } : { id }) };
      let response;
      try {
        response = await request(collectionUrl, { json, signal });
      } catch (error) {
        signal?.throwIfAborted();
        if (error.message?.startsWith('Scryfall limitó')) throw error;
        throw new Error('No se pudo conectar con Scryfall para abrir la tirada.');
      }
      if (response.status === 404) throw new Error("Scryfall no encontró las cartas del enlace.");
      if (response.status === 429) throw new Error('Scryfall limitó temporalmente las consultas. Espera antes de abrir otra vez el enlace.');
      if (!response.ok) throw new Error('Scryfall no pudo recuperar las cartas del enlace.');
      const page = await response.json().catch(() => null);
      if (!Array.isArray(page?.data)) throw new Error('Scryfall devolvió una respuesta inesperada al recuperar la tirada.');
      signal?.throwIfAborted();
      const at = now();
      for (const ref of missing) {
        const raw = page.data.find(card => (ref.kind === 'o' ? card.oracle_id : card.id)?.toLowerCase() === ref.id);
        const key = keyOf(ref);
        cache.delete(key);
        if (raw) cache.set(key, { at, card: readCard(raw) });
      }
      while (cache.size > 48) cache.delete(cache.keys().next().value);
    }
    return assembleSharedRoll(descriptor, descriptor.cards.map(ref => cache.get(keyOf(ref))?.card));
  };
}

export const resolveSharedRoll = createSharedRollResolver();
