import { createScryfallRequester, requestScryfall } from './scryfall-request.mjs';

const languageKey = 'acomodando-carton:v6.4:card-language';
const cacheKey = 'acomodando-carton:v6.4:translations';
const spanish = { sourceLanguage: 'en', targetLanguage: 'es' };
const oneDay = 24 * 60 * 60 * 1000;
const searchEndpoint = 'https://api.scryfall.com/cards/search';
const uuid = /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i;

export function readCardLanguage(storage) {
  try {
    return (storage ?? globalThis.localStorage).getItem(languageKey) === 'es' ? 'es' : 'en';
  } catch {
    return 'en';
  }
}

export function saveCardLanguage(language, storage) {
  try {
    (storage ?? globalThis.localStorage).setItem(languageKey, language === 'es' ? 'es' : 'en');
  } catch {
    // The language selection remains usable in the current view.
  }
}

const isId = value => typeof value === 'string' && uuid.test(value);
const fingerprint = card => JSON.stringify(card.faces.map(face => [face.name, face.oracleId, face.oracle]));
const cacheId = card => card.oracleId || card.faces.map(face => face.oracleId).filter(isId).join('/') || card.id;

function printQuery(card) {
  const ids = [card.oracleId, ...card.faces.map(face => face.oracleId)].filter(isId);
  if (!ids.length) return '';
  const clauses = [...new Set(ids)].map(id => 'oracleid:' + id);
  return searchEndpoint + '?' + new URLSearchParams({
    q: '(' + clauses.join(' OR ') + ') lang:es',
    unique: 'prints', include_multilingual: 'true', order: 'released', dir: 'desc'
  });
}

function officialLink(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && url.hostname === 'scryfall.com' && !url.username && !url.password ? url.href : '';
  } catch {
    return '';
  }
}

function printedFaces(card, printing, output) {
  if (printing.lang !== 'es') return;
  const sameCard = isId(card.oracleId) && printing.oracle_id === card.oracleId;
  const faces = printing.card_faces?.length ? printing.card_faces : [printing];
  card.faces.forEach((face, index) => {
    if (output[index] || !face.oracle.trim()) return;
    const localized = sameCard
      ? faces.find(candidate => candidate.name === face.name) ?? (faces.length === card.faces.length ? faces[index] : undefined)
      : isId(face.oracleId) ? faces.find(candidate => candidate.oracle_id === face.oracleId) : undefined;
    if (typeof localized?.printed_text !== 'string' || !localized.printed_text.trim()) return;
    output[index] = {
      kind: 'printed', text: localized.printed_text, title: localized.printed_name,
      type: localized.printed_type_line, set: printing.set_name, url: officialLink(printing.scryfall_uri)
    };
  });
}

// Keep symbols, counters, signed quantities, and ability line boundaries outside the model's control.
const protectedText = /(\{[^{}\r\n]+\}|[+−-]?(?:\d+(?:[.,]\d+)*|[XYZ](?=\/))%?(?:\/[+−-]?(?:\d+|[XYZ]))?|\b[XYZ]\b)/g;

async function translateLine(translator, line) {
  if (!line.trim()) return line;
  const parts = line.split(protectedText);
  if (!parts.some((part, index) => index % 2 === 0 && /\p{L}/u.test(part))) return line;

  async function translate(text) {
    if (!text.trim()) return text;
    if (typeof translator.measureInputUsage === 'function' && Number.isFinite(translator.inputQuota) &&
      await translator.measureInputUsage(text) > translator.inputQuota) throw new Error('El texto supera el límite del traductor local.');
    const output = await translator.translate(text);
    if (typeof output !== 'string' || !output.trim()) throw new Error('El traductor no devolvió texto.');
    return output.trim().replace(/\s*[\r\n]+\s*/g, ' ');
  }

  const marker = index => '⟦MTG' + index + '⟧';
  const prepared = parts.map((part, index) => index % 2 === 1 ? marker(index) : part).join('');
  const translated = await translate(prepared);
  const markers = translated.match(/⟦MTG\d+⟧/g) ?? [];
  const expected = parts.flatMap((_, index) => index % 2 === 1 ? [marker(index)] : []);
  const outside = translated.replace(/⟦MTG\d+⟧/g, '');
  if (markers.join() === expected.join() && !/[⟦⟧{}]/.test(outside) && !/\d/.test(outside)) {
    return line.match(/^\s*/)[0] + translated.replace(/⟦MTG(\d+)⟧/g, (_, index) => parts[Number(index)]) + line.match(/\s*$/)[0];
  }

  // Some models change placeholders. Translate only the surrounding fragments in that case.
  const assembled = [];
  for (const [index, part] of parts.entries()) {
    if (index % 2 === 1 || !/\p{L}/u.test(part)) assembled.push(part);
    else {
      const result = await translate(part);
      if (/\d|[⟦⟧{}]/.test(result)) throw new Error('No se pudo verificar que la traducción conserve las cantidades.');
      assembled.push(part.match(/^\s*/)[0] + result + part.match(/\s*$/)[0]);
    }
  }
  return assembled.join('');
}

export async function translateOracleText(translator, source) {
  const lines = source.split(/(\r\n|\n|\r)/);
  for (let index = 0; index < lines.length; index += 2) {
    lines[index] = await translateLine(translator, lines[index]);
  }
  return lines.join('');
}

export function createTranslationService({
  fetchCard,
  storage = () => globalThis.localStorage,
  browserTranslator = () => globalThis.Translator,
  now = Date.now,
  spacing = 125
} = {}) {
  let records;
  const apiRequest = fetchCard ? createScryfallRequester({ fetchRequest: fetchCard, now, spacing }) : requestScryfall;
  const printRequests = new Map();
  const machineRequests = new Map();
  const listeners = new Set();
  let translatorWork;

  function entryFor(card) {
    if (!records) {
      try {
        records = new Map(JSON.parse(storage().getItem(cacheKey) || '[]'));
      } catch {
        records = new Map();
      }
    }
    const key = cacheId(card);
    const version = fingerprint(card);
    if (records.get(key)?.version !== version || !records.get(key)?.machine) records.set(key, { version, machine: {} });
    const entry = records.get(key);
    records.delete(key);
    records.set(key, entry);
    return entry;
  }

  function persist() {
    while (records.size > 70) records.delete(records.keys().next().value);
    try {
      storage().setItem(cacheKey, JSON.stringify([...records]));
    } catch {
      // Continue with the in-memory cache.
    }
  }

  function request(url) {
    const target = new URL(url);
    if (target.origin !== 'https://api.scryfall.com' || target.pathname !== '/cards/search') {
      throw new Error('Scryfall devolvió una página de impresiones inesperada.');
    }
    return apiRequest(url, { timeout: 12000 });
  }

  async function findPrinted(card, faceIndex) {
    const entry = entryFor(card);
    if (entry.printed && now() - entry.printed.at < oneDay) return entry.printed.faces[faceIndex] ?? null;
    const key = cacheId(card) + ':' + entry.version;
    if (!printRequests.has(key)) {
      const work = (async () => {
        const faces = card.faces.map(() => null);
        let next = printQuery(card);
        const visited = new Set();
        while (next) {
          if (visited.has(next)) throw new Error('Scryfall repitió una página de impresiones.');
          visited.add(next);
          const response = await request(next);
          if (response.status === 404) break;
          if (!response.ok) throw new Error('No se pudo consultar la impresión en español.');
          const page = await response.json();
          if (!Array.isArray(page?.data) || (page.has_more && !page.next_page)) {
            throw new Error('Scryfall devolvió una lista de impresiones incompleta.');
          }
          for (const print of page.data) printedFaces(card, print, faces);
          if (faces.every((face, index) => face || !card.faces[index].oracle.trim())) break;
          next = page.has_more ? page.next_page : '';
        }
        entry.printed = { at: now(), faces };
        persist();
        return faces;
      })().finally(() => printRequests.delete(key));
      printRequests.set(key, work);
    }
    return (await printRequests.get(key))[faceIndex] ?? null;
  }

  function startTranslator(api) {
    if (!translatorWork) {
      translatorWork = Promise.resolve(api.create({
        ...spanish,
        monitor(monitor) {
          monitor.addEventListener('downloadprogress', event => {
            if (Number.isFinite(event.loaded)) listeners.forEach(listener => listener(Math.round(event.loaded * 100)));
          });
        }
      })).catch(error => {
        translatorWork = undefined;
        throw error;
      });
    }
    return translatorWork;
  }

  async function translateLocal(card, faceIndex, { interactive = false, onProgress } = {}) {
    const entry = entryFor(card);
    if (entry.machine?.[faceIndex]) return entry.machine[faceIndex];
    const api = browserTranslator();
    if (typeof api?.availability !== 'function' || typeof api?.create !== 'function') return { kind: 'unavailable' };
    const key = cacheId(card) + ':' + entry.version + ':' + faceIndex;
    if (onProgress) listeners.add(onProgress);
    try {
      if (!machineRequests.has(key)) {
        // In interactive mode call create before awaiting anything to retain user activation.
        if (!interactive && !translatorWork) {
          const availability = await api.availability(spanish);
          if (availability === 'downloadable' || availability === 'downloading') return { kind: 'activation' };
          if (availability !== 'available') return { kind: 'unavailable' };
        }
        if (entry.machine[faceIndex]) return entry.machine[faceIndex];
        if (!machineRequests.has(key)) {
          const work = startTranslator(api).then(async translator => {
            const text = await translateOracleText(translator, card.faces[faceIndex].oracle);
            const translation = { kind: 'machine', text };
            entry.machine[faceIndex] = translation;
            persist();
            return translation;
          }).finally(() => machineRequests.delete(key));
          machineRequests.set(key, work);
        }
      }
      return await machineRequests.get(key);
    } catch (error) {
      if (!interactive && error.name === 'NotAllowedError') return { kind: 'activation' };
      return { kind: 'unavailable' };
    } finally {
      if (onProgress) listeners.delete(onProgress);
    }
  }

  return { findPrinted, translateLocal };
}

export const cardTranslations = createTranslationService();
