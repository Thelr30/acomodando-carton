import { buildPool } from './commander-cards.mjs';
import { requestScryfall } from './scryfall-request.mjs';

export const catalogUrl = 'https://api.scryfall.com/cards/search?' + new URLSearchParams({
  q: 'legal:commander game:paper (is:commander or t:background)',
  unique: 'cards'
});
const cacheName = 'acomodando-carton-commanders-v5';
const maxAge = 24 * 60 * 60 * 1000;
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));

export async function fetchPages({
  fetchPage = requestScryfall, pause = delay, progress = () => {}, signal
} = {}) {
  const cards = [];
  const visited = new Set();
  let next = catalogUrl;
  while (next) {
    signal?.throwIfAborted();
    if (visited.has(next)) throw new Error("Scryfall repitió una página del catálogo.");
    visited.add(next);
    const endpoint = new URL(next);
    if (endpoint.origin !== 'https://api.scryfall.com' || endpoint.pathname !== '/cards/search') {
      throw new Error('Scryfall devolvió una página de catálogo inesperada.');
    }
    let response;
    try {
      response = await fetchPage(next, {
        headers: { Accept: 'application/json;q=0.9,*/*;q=0.8' },
        signal
      });
    } catch (error) {
      signal?.throwIfAborted();
      if (error.message?.startsWith('Scryfall limitó')) throw error;
      throw new Error('No se pudo conectar con Scryfall. Vuelve a intentar la tirada.');
    }
    if (response.status === 429) throw new Error('Scryfall limitó temporalmente las consultas. Espera un momento antes de reintentar.');
    if (response.status === 404 && visited.size === 1) return [];
    if (!response.ok) throw new Error('Scryfall no pudo entregar el catálogo. Vuelve a intentar la tirada.');
    let page;
    try {
      page = await response.json();
    } catch {
      signal?.throwIfAborted();
      throw new Error("Scryfall devolvió una respuesta inesperada. Vuelve a intentar la tirada.");
    }
    if (!Array.isArray(page?.data) || (page.has_more && !page.next_page)) {
      throw new Error('Scryfall devolvió un catálogo incompleto. Vuelve a intentar la tirada.');
    }
    signal?.throwIfAborted();
    cards.push(...page.data);
    progress(cards.length, page.total_cards ?? cards.length);
    next = page.has_more ? page.next_page : null;
    if (next) await pause(125);
  }
  return cards;
}

async function openCache() {
  try {
    return await globalThis.caches?.open(cacheName);
  } catch {
    return undefined;
  }
}

// Only persist the fields consumed by readCard; all current filters use this same catalog.
const faceFields = ['name', 'oracle_id', 'power', 'toughness', 'loyalty', 'cmc', 'type_line', 'oracle_text', 'mana_cost'];
const cardFields = [...faceFields, 'id', 'color_identity', 'rarity', 'edhrec_rank', 'set_name', 'scryfall_uri', 'games'];
const pick = (source, fields) => Object.fromEntries(fields.filter(field => source[field] !== undefined).map(field => [field, source[field]]));

function projectCard(card) {
  const withImage = (source, fields) => ({
    ...pick(source, fields),
    image_uris: source.image_uris?.normal ? { normal: source.image_uris.normal } : undefined
  });
  return {
    ...withImage(card, cardFields),
    prices: card.prices ? pick(card.prices, ['usd', 'usd_foil', 'usd_etched']) : undefined,
    related_uris: card.related_uris?.edhrec ? { edhrec: card.related_uris.edhrec } : undefined,
    legalities: { commander: card.legalities?.commander },
    card_faces: card.card_faces?.map(face => withImage(face, faceFields))
  };
}

let activeJob;
let current;

function startCatalog() {
  const controller = new AbortController();
  const { signal } = controller;
  const job = { controller, subscribers: new Set(), progress: undefined, work: undefined };
  job.work = (async () => {
    const cache = await openCache();
    let saved;
    try {
      saved = await (await cache?.match(catalogUrl))?.json();
    } catch {
      // Rebuild unreadable data instead of treating it as a complete catalog.
    }
    signal.throwIfAborted();
    const fresh = Array.isArray(saved?.cards) && saved.cards.length > 0
      && Number.isFinite(saved.time) && Date.now() - saved.time < maxAge;
    if (!fresh || saved.version !== 1) {
      const cards = fresh ? saved.cards : await fetchPages({ signal, progress: (...update) => {
        job.progress = update;
        job.subscribers.forEach(subscriber => subscriber.progress?.(...update));
      }});
      signal.throwIfAborted();
      if (!cards.length) return buildPool(cards);
      saved = { version: 1, time: fresh ? saved.time : Date.now(), cards: cards.map(projectCard) };
      try {
        await cache?.put(catalogUrl, new Response(JSON.stringify(saved)));
      } catch {
        // The current catalog is still available in memory.
      }
    }
    signal.throwIfAborted();
    current = { time: saved.time, pool: buildPool(saved.cards) };
    return current.pool;
  })().finally(() => {
    if (activeJob === job) activeJob = undefined;
  });
  return job;
}

export async function getCommanderPool(progress, { signal } = {}) {
  signal?.throwIfAborted();
  if (current && Date.now() - current.time < maxAge) return current.pool;
  if (!activeJob || activeJob.controller.signal.aborted) activeJob = startCatalog();
  const job = activeJob;
  const subscriber = { progress };
  job.subscribers.add(subscriber);
  let abort;
  try {
    if (job.progress) progress?.(...job.progress);
    if (!signal) return await job.work;
    const cancelled = new Promise((_, reject) => {
      abort = () => reject(signal.reason);
      signal.addEventListener("abort", abort, { once: true });
      if (signal.aborted) abort();
    });
    return await Promise.race([job.work, cancelled]);
  } finally {
    if (abort) signal.removeEventListener("abort", abort);
    job.subscribers.delete(subscriber);
    if (activeJob === job && !job.subscribers.size) job.controller.abort();
  }
}
