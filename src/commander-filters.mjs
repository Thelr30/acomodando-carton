import { colors, identityOf } from './commander-cards.mjs';
import { strategies } from './commander-strategies.mjs';
import { assessBracket } from './commander-brackets.mjs';

export const modalities = { single: 'Comandante individual', double: 'Comandantes dobles', either: 'Cualquiera de las modalidades' };
export const rarities = { common: 'Común', uncommon: 'Infrecuente', rare: 'Rara', mythic: 'Mítica' };
export const popularity = { high: 'Muy popular', medium: 'Popularidad intermedia', low: 'Poco utilizado' };
export const budgets = { 1: 'Hasta 1 USD', 5: 'Hasta 5 USD', 10: 'Hasta 10 USD', 20: 'Hasta 20 USD', 50: 'Hasta 50 USD', custom: 'Presupuesto personalizado' };

export const defaults = {
  bracket: '2', generation: 'random', color: 'any', colorMode: 'exact', mode: 'single', strategy: '',
  rarity: '', minMana: '', maxMana: '', popularity: '', budget: '', customBudget: '', avoidRepeats: false
};

const preferenceKey = 'acomodando-carton:v5:preferences';
const enumValue = (value, options, fallback = '') => Object.hasOwn(options, value) ? value : fallback;
const numberInput = value => typeof value === 'string' && value.trim() !== '' && Number.isFinite(Number(value)) && Number(value) >= 0 ? value : '';

export function readPreferences() {
  try {
    const saved = JSON.parse(globalThis.localStorage.getItem(preferenceKey)) ?? {};
    return {
      ...defaults,
      bracket: ['1','2','3','4','5'].includes(saved.bracket) ? saved.bracket : defaults.bracket,
      generation: saved.generation === 'recommended' ? 'recommended' : 'random',
      color: saved.color === 'C' ? 'C' : typeof saved.color === 'string' && /^[WUBRG]{1,5}$/.test(saved.color) ? saved.color : 'any',
      colorMode: saved.colorMode === 'within' ? 'within' : 'exact',
      mode: enumValue(saved.mode, modalities, defaults.mode),
      strategy: enumValue(saved.strategy, strategies),
      rarity: enumValue(saved.rarity, rarities),
      minMana: numberInput(saved.minMana),
      maxMana: numberInput(saved.maxMana),
      popularity: enumValue(saved.popularity, popularity),
      budget: enumValue(saved.budget, budgets),
      customBudget: numberInput(saved.customBudget),
      avoidRepeats: saved.avoidRepeats === true
    };
  } catch {
    return { ...defaults };
  }
}

export function savePreferences(filters) {
  try {
    globalThis.localStorage.setItem(preferenceKey, JSON.stringify(filters));
  } catch {
    // Preferences still work for the current page when storage is disabled.
  }
}

export function inputError(filters) {
  if ([filters.minMana, filters.maxMana].some(value => value !== '' && numberInput(value) === '')) {
    return 'Indica valores de maná de 0 o más, o deja los campos vacíos.';
  }
  if (filters.minMana !== '' && filters.maxMana !== '' && Number(filters.minMana) > Number(filters.maxMana)) {
    return 'El valor mínimo de maná debe ser menor o igual que el máximo.';
  }
  if (filters.budget === 'custom' && numberInput(filters.customBudget) === '') {
    return 'Indica un presupuesto personalizado de 0 USD o más.';
  }
  return '';
}

export function matchesIdentity(identity, selection, mode) {
  if (selection === 'any') return true;
  const allowed = identityOf(selection);
  return mode === 'within' ? [...identity].every(color => allowed.includes(color)) : identity === allowed;
}

function popularityTier(rank) {
  if (!Number.isInteger(rank) || rank <= 0) return null;
  if (rank <= 1000) return 'high';
  return rank <= 5000 ? 'medium' : 'low';
}

export function estimatedTotal(cards) {
  return cards.every(card => card.price !== null) ? cards.reduce((sum, card) => sum + card.price, 0) : null;
}

function identityOptions(cards, filters) {
  const options = cards.map(card => card.chooseColor ? [...colors] : ['']);
  const matches = [];
  for (const first of options[0]) {
    for (const second of options[1] ?? ['']) {
      const choices = [first, second].slice(0, cards.length);
      const identity = identityOf(...cards.map(card => card.identity), ...choices);
      if (matchesIdentity(identity, filters.color, filters.colorMode)) matches.push({ identity, choices });
    }
  }
  return matches;
}

function matchesCards(cards, filters) {
  if (filters.strategy && !cards.some(card => card.strategies.includes(filters.strategy))) return false;
  if (filters.rarity && !cards.every(card => card.rarity === filters.rarity)) return false;
  if (filters.popularity && !cards.every(card => popularityTier(card.rank) === filters.popularity)) return false;
  if (filters.minMana !== '' && !cards.every(card => card.manaValue !== null && card.manaValue >= Number(filters.minMana))) return false;
  if (filters.maxMana !== '' && !cards.every(card => card.manaValue !== null && card.manaValue <= Number(filters.maxMana))) return false;
  if (!filters.budget) return true;
  const total = estimatedTotal(cards);
  const limit = filters.budget === 'custom' ? filters.customBudget : filters.budget;
  return total !== null && total <= Math.round(Number(limit) * 100);
}

export function pickCommander(pool, filters, seen = new Set(), random = Math.random, assess) {
  const evaluate = assess ?? (filters.generation === 'recommended' ? cards => assessBracket(cards, filters.bracket) : undefined);
  const modes = filters.mode === 'either' ? [pool.singles, pool.doubles]
    : [filters.mode === 'double' ? pool.doubles : pool.singles];
  const groups = modes.map(entries => {
    const matches = [];
    for (const entry of entries) {
      const id = entry.cards.map(card => card.id).sort().join('|');
      if (!matchesCards(entry.cards, filters)) continue;
      const options = identityOptions(entry.cards, filters);
      if (!options.length) continue;
      const recommendation = evaluate?.(entry.cards);
      if (evaluate && !recommendation) continue;
      matches.push({ ...entry, id, options, ...(recommendation && { recommendation }) });
    }
    return matches;
  });
  const available = groups.map(group => group.filter(entry => !filters.avoidRepeats || !seen.has(entry.id))).filter(group => group.length);
  if (!available.length) return { exhausted: groups.some(group => group.length) };
  const sample = items => items.length === 1 ? items[0] : items[Math.floor(random() * items.length)];
  const { options, ...entry } = sample(sample(available));
  return { result: { ...entry, ...sample(options), bracket: filters.bracket } };
}
