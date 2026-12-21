import { requestScryfall } from './scryfall-request.mjs';

// Keep the textual symbols as an accessible fallback if the image CDN is unavailable.
export const manaLabels = {W:'maná blanco',U:'maná azul',B:'maná negro',R:'maná rojo',G:'maná verde',C:'maná incoloro',X:'X variable',Y:'Y variable',Z:'Z variable',S:'maná nevado',T:'girar',Q:'enderezar',P:'maná pirexiano'};
export function symbolLabel(token) {
  const raw = token.replace(/[{}]/g, '');
  if (/^\d+$/.test(raw)) return raw + ' de maná genérico';
  return raw.split('/').map(part => manaLabels[part] || (/^\d+$/.test(part) ? part + ' de maná genérico' : part)).join(' o ');
}
export function parseManaText(value) {
  return String(value ?? '').split(/(\{[^{}]+\})/g).filter(Boolean).map(text => ({
    kind: /^\{[^{}]+\}$/.test(text) ? 'symbol' : 'text', text
  }));
}
export function symbolUri(token, catalog = {}) {
  if (catalog[token]?.svg_uri) return catalog[token].svg_uri;
  // The common image filenames omit the braces and hybrid slashes.
  const name = token.replace(/[{}\/]/g, '');
  return /^[A-Z0-9]+$/.test(name) ? `https://svgs.scryfall.io/card-symbols/${name}.svg` : null;
}
const symbolUrl = 'https://api.scryfall.com/symbology';
const symbolAge = 7 * 24 * 60 * 60 * 1000;
let catalogPromise;

export function getSymbolCatalog() {
  if (!catalogPromise) catalogPromise = (async () => {
    let cache;
    try {
      cache = await globalThis.caches?.open('acomodando-carton-symbology-v1');
      const saved = await (await cache?.match(symbolUrl))?.json();
      if (saved?.catalog && Date.now() - saved.at < symbolAge) return saved.catalog;
    } catch {
      // The text and static SVG fallbacks remain available without the cache.
    }
    const response = await requestScryfall(symbolUrl);
    if (!response.ok) throw new Error('No se pudo obtener la simbología');
    const data = await response.json();
    const catalog = Object.fromEntries((data.data ?? []).filter(item => item.symbol && item.svg_uri)
      .map(item => [item.symbol, { svg_uri: item.svg_uri }]));
    try {
      await cache?.put(symbolUrl, new Response(JSON.stringify({ at: Date.now(), catalog })));
    } catch {
      // Keep the map in memory.
    }
    return catalog;
  })().catch(() => { catalogPromise = undefined; return {}; });
  return catalogPromise;
}
