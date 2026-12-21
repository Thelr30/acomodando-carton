import assert from 'node:assert/strict';
import test from 'node:test';
import { buildPool, pairing, readCard } from './commander-cards.mjs';
import { catalogUrl, fetchPages } from './commander-catalog.mjs';
import { defaults, estimatedTotal, inputError, matchesIdentity, pickCommander, readPreferences, savePreferences } from './commander-filters.mjs';

function card(name, oracle_text = '', extra = {}) {
  return {
    oracle_id: name, name, oracle_text, type_line: 'Legendary Creature — Human',
    legalities: { commander: 'legal' }, games: ['paper'], color_identity: [],
    cmc: 2, rarity: 'rare', prices: { usd: '0.10' }, edhrec_rank: 1500, ...extra
  };
}

const paired = (a, b) => pairing(readCard(a), readCard(b));
const partner = (name, extra) => card(name, 'Partner (You can have two commanders if both have partner.)', extra);
const choose = (filters, pool, seen) => pickCommander(pool, { ...defaults, ...filters }, seen, () => 0);

test('supports exact colorless, proper subsets and order-independent color identities', () => {
  assert.equal(matchesIdentity('', 'C', 'exact'), true);
  assert.equal(matchesIdentity('U', 'C', 'within'), false);
  assert.equal(matchesIdentity('WU', 'UW', 'exact'), true);
  assert.equal(matchesIdentity('U', 'WU', 'within'), true);
  assert.equal(matchesIdentity('UR', 'WU', 'within'), false);
});

test('partner variants stay separate and named partners must be reciprocal', () => {
  assert.equal(paired(partner('Thrasios'), partner('Tymna')), 'partner');
  for (const [text, rule] of [
    ['Friends forever', 'friendsForever'], ['Partner — Character select', 'characterSelect'],
    ['Partner—Father & son', 'fatherSon'], ['Partner – Survivors', 'survivors']
  ]) {
    assert.equal(paired(card('First', text), card('Second', text)), rule);
    assert.equal(paired(card('First', text), partner('Second')), null);
  }
  assert.equal(paired(card('Pir', 'Partner with Toothy (Reminder)'), card('Toothy', 'Partner with Pir')), 'partnerWith');
  assert.equal(paired(card('Pir', 'Partner with Toothy'), card('Toothy', 'Partner with Someone else')), null);
  assert.equal(paired(card('One', 'When One enters, target creature gains partner.'), partner('Two')), null);
});

test('backgrounds and doctors require their exact compatible role', () => {
  const chooseBackground = card('Gale', 'Choose a Background');
  const background = card('Scion', '', { type_line: 'Legendary Enchantment — Background' });
  const companion = card('Clara Oswald', 'Doctor’s companion');
  const doctor = card('The Tenth Doctor', '', { type_line: 'Legendary Creature — Time Lord Doctor' });
  assert.equal(paired(chooseBackground, background), 'background');
  assert.equal(paired(chooseBackground, card('Another', 'Choose a Background')), null);
  assert.equal(paired(companion, doctor), 'doctor');
  assert.equal(paired(companion, { ...doctor, type_line: 'Legendary Creature — Time Lord Doctor Wizard' }), null);
  assert.equal(paired(companion, { ...doctor, oracle_text: 'Changeling' }), null);
  assert.equal(paired(chooseBackground, doctor), null);
  assert.equal(buildPool([background, chooseBackground]).singles.length, 1);
});

test('filters banned cards, repeated identities and back-face-only commanders', () => {
  const first = partner('First');
  assert.equal(paired(first, { ...first, oracle_id: 'alternate printing' }), null);
  assert.equal(paired(first, { ...first, name: 'Alternate display name' }), null);
  assert.equal(paired(first, partner('Banned', { legalities: { commander: 'banned' } })), null);
  const backOnly = card('Front // Back', '', { card_faces: [
    { name: 'Front', type_line: 'Instant' },
    { name: 'Back', type_line: 'Legendary Creature — Human', oracle_text: 'Partner' }
  ] });
  const vehicle = card('Ship', '', { type_line: 'Legendary Artifact — Vehicle' });
  const walker = card('Walker', 'Walker can be your commander.', { type_line: 'Legendary Planeswalker — Walker' });
  const pool = buildPool([first, first, backOnly, vehicle, walker]);
  assert.deepEqual(pool.singles.map(entry => entry.cards[0].name), ['First', 'Ship', 'Walker']);
  assert.equal(pool.doubles.length, 0);
});

test('uses combined colors, a per-card mana range, and chooses optional colors', () => {
  const clara = card('Clara Oswald', 'If Clara Oswald is your commander, choose a color before the game begins.\nDoctor’s companion', { cmc: 0 });
  const doctor = card('The Doctor', '', { type_line: 'Legendary Creature — Time Lord Doctor', color_identity: ['U'], cmc: 1 });
  const pool = buildPool([clara, doctor]);
  assert.equal(choose({ color: 'C', mode: 'either' }, pool).result, undefined);
  const outcome = choose({ color: 'UR', mode: 'double', minMana: '0', maxMana: '1' }, pool).result;
  assert.equal(outcome.identity, 'UR');
  assert.deepEqual(outcome.choices, ['R', '']);
  assert.equal(choose({ color: 'UR', mode: 'double', maxMana: '0' }, pool).result, undefined);
  assert.equal(choose({ color: 'R', mode: 'single', maxMana: '0' }, pool).result.cards[0].name, 'Clara Oswald');
});

test('uses both prices, both rarities/ranks, and at least one strategy for pairs', () => {
  const a = card('A', 'Partner\nCreate two Food tokens.', { prices: { usd: '0.10' }, edhrec_rank: 1001 });
  const b = partner('B', { prices: { usd_foil: '0.20' }, edhrec_rank: 5000 });
  const filters = { mode: 'double', strategy: 'tokens', rarity: 'rare', popularity: 'medium', budget: 'custom', customBudget: '0.30' };
  const result = choose(filters, buildPool([a, b])).result;
  assert.equal(estimatedTotal(result.cards), 30);
  assert.equal(choose({ ...filters, customBudget: '0.29' }, buildPool([a, b])).result, undefined);
  assert.equal(choose(filters, buildPool([a, { ...b, rarity: 'mythic' }])).result, undefined);
  assert.equal(choose(filters, buildPool([a, { ...b, edhrec_rank: null }])).result, undefined);
  assert.equal(choose(filters, buildPool([a, { ...b, edhrec_rank: 5001 }])).result, undefined);
  assert.equal(choose(filters, buildPool([a, { ...b, prices: {} }])).result, undefined);
  assert.equal(choose({ ...filters, budget: '' }, buildPool([a, { ...b, prices: {} }])).result.cards.length, 2);
});

test('does not repeat a chosen result when enabled and handles an exhausted pool', () => {
  const pool = buildPool([partner('A'), partner('B')]);
  const filters = { mode: 'double', avoidRepeats: true };
  const { result } = choose(filters, pool);
  assert.deepEqual(choose(filters, pool, new Set([result.id])), { exhausted: true });
  assert.deepEqual(choose({ ...filters, color: 'U' }, pool), { exhausted: false });
  assert.equal(choose({ mode: 'either', avoidRepeats: true }, pool, new Set(['A', 'B'])).result.id, result.id);
});

test('validates free-form values and restores preferences including zero', () => {
  const storage = new Map();
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value)
  } });
  try {
    assert.equal(readPreferences().mode, 'single');
    const preferences = { ...defaults, minMana: '0', maxMana: '0', color: 'C', budget: 'custom', customBudget: '0' };
    savePreferences(preferences);
    assert.deepEqual(readPreferences(), preferences);
    assert.equal(inputError(preferences), '');
    assert.ok(inputError({ ...preferences, minMana: '2' }));
    assert.ok(inputError({ ...preferences, minMana: '-1' }));
    assert.ok(inputError({ ...preferences, customBudget: '' }));
  } finally {
    if (descriptor) Object.defineProperty(globalThis, 'localStorage', descriptor);
    else delete globalThis.localStorage;
  }
});

test('follows Scryfall pagination sequentially and stops on a rate limit', async () => {
  const next = 'https://api.scryfall.com/cards/search?page=2';
  const calls = [];
  const fetchPage = async url => {
    calls.push(url);
    return url === catalogUrl
      ? Response.json({ data: [card('A')], total_cards: 2, has_more: true, next_page: next })
      : Response.json({ data: [card('B')], total_cards: 2, has_more: false });
  };
  const progress = [];
  const cards = await fetchPages({ fetchPage, pause: async ms => calls.push(ms), progress: (...args) => progress.push(args) });
  assert.deepEqual(calls, [catalogUrl, 125, next]);
  assert.deepEqual(progress, [[1, 2], [2, 2]]);
  assert.deepEqual(cards.map(item => item.name), ['A', 'B']);
  await assert.rejects(fetchPages({ fetchPage: async () => new Response(null, { status: 429 }) }), /limitó/);
});
