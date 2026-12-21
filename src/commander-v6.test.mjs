import assert from 'node:assert/strict';
import test from 'node:test';
import { assessBracket, brackets, checkGameChangers, constructionNotes, gameChangers } from './commander-brackets.mjs';
import { buildPool, readCard } from './commander-cards.mjs';
import { fetchPages } from './commander-catalog.mjs';
import { defaults, pickCommander } from './commander-filters.mjs';
import { challengeKey, challengeKind, canChangeChallenge, challengeSummary, challengeTypes, generateChallenge, readChallenges, weekPeriod, weeklyType } from './commander-challenges.mjs';
import { encodeCollection, favoriteEntry, favoriteKey, favoriteKind, loadLocal, mergeFavorites, readFavorites, saveLocal } from './commander-favorites.mjs';

const date = new Date('2026-12-14T19:00:00Z');
function card(name, oracle = '', extra = {}) {
  return {
    name, oracle_id: name, type_line: 'Legendary Creature — Human Wizard', oracle_text: oracle,
    cmc: 3, mana_cost: '{2}{W}', color_identity: ['W'], legalities: { commander: 'legal' },
    games: ['paper'], rarity: 'rare', prices: { usd: '1.20' }, edhrec_rank: 5001, ...extra
  };
}
const pool = buildPool([
  card('Alpha', 'Partner\nCreate a Food token.'),
  card('Beta', 'Partner\nOther Wizards you control get +1/+1.', { color_identity: ['U'] }),
  card('Gamma', 'Whenever a land enters under your control, draw a card.', { prices: { usd: '15.00' } })
]);
const zero = () => 0;
function select(filters, customPool = pool) {
  return pickCommander(customPool, { ...defaults, ...filters }, new Set(), zero);
}

test('the December release covers all five categories and exact bracket quotas', () => {
  assert.equal(gameChangers.size, 59);
  assert.equal(new Set([...gameChangers.values()].map(card => card.category)).size, 5);
  assert.equal(gameChangers.get('mox amber').category, 'Permanent Fast Mana');
  assert.equal(gameChangers.get('entomb').category, 'Tutors');
  assert.equal(gameChangers.get('griselbrand').category, 'Resource Advantage');
  assert.equal(gameChangers.has('sol ring'), false);
  assert.equal(gameChangers.has('consecrated sphinx'), false);
  const raw = names => names.map(name => readCard(card(name)));
  const fast = raw(['Ancient Tomb', 'Chrome Mox', "Gaea's Cradle", 'Mox Amber']);
  const regular = raw(['Demonic Tutor', 'Entomb', 'Griselbrand']);
  assert.equal(checkGameChangers(regular.slice(0, 1), '1').allowed, false);
  assert.equal(checkGameChangers(regular.slice(0, 1), '2').allowed, false);
  assert.equal(checkGameChangers(regular, '3').allowed, true);
  assert.equal(checkGameChangers([...regular, ...fast.slice(0, 1)], '3').allowed, false);
  assert.equal(checkGameChangers([...regular, ...fast.slice(0, 3)], '4').allowed, true);
  assert.equal(checkGameChangers(fast, '4').allowed, false);
  assert.equal(checkGameChangers([...regular, ...fast], '5').allowed, true);
  assert.equal(checkGameChangers([readCard(card('Tergrid, God of Fright // Tergrid’s Lantern', '', { card_faces: [{ name: 'Tergrid, God of Fright' }, { name: 'Tergrid’s Lantern' }] }))], '2').allowed, false);
  assert.equal(brackets[5].name, 'Unlimited');
  assert.ok(constructionNotes('3').some(note => note.includes('dos cartas')));
  assert.ok(constructionNotes('4').some(note => note.includes('negación masiva')));
});

test('recommendations co-exist with every advanced filter and consider the full legal pair', () => {
  const result = select({
    generation: 'recommended', mode: 'double', color: 'WU', rarity: 'rare', strategy: 'tokens',
    bracket: '2', minMana: '3', maxMana: '3', popularity: 'low', budget: 'custom', customBudget: '2.40'
  }).result;
  assert.equal(result.cards.length, 2);
  assert.equal(result.identity, 'WU');
  assert.ok(result.recommendation.strategies.includes('tokens'));
  assert.ok(result.recommendation.strategies.includes('kindred'));
  assert.equal(result.recommendation.date, '2026-12-14');
  assert.equal(select({ generation: 'recommended', strategy: 'tokens' }).result.cards.length, 1);
  for (const filters of [{ rarity: 'mythic' }, { budget: '1' }, { maxMana: '0' }, { popularity: 'high' }, { color: 'C' }]) {
    assert.equal(select({ generation: 'recommended', ...filters }).result, undefined);
  }
  const markedPair = buildPool([
    card('Griselbrand', 'Partner\nDraw two cards.'), card('Mox Amber', 'Partner\nDraw a card.')
  ]);
  assert.equal(select({ generation: 'recommended', mode: 'double', bracket: '3' }, markedPair).result, undefined);
  assert.equal(select({ generation: 'recommended', mode: 'double', bracket: '4' }, markedPair).result.recommendation.listed.length, 2);
});

test('heuristic mismatch does not relax criteria or affect random mode', () => {
  const plain = buildPool([card('Plain'), card('Earth', 'Destroy all lands. Draw a card.')]);
  assert.deepEqual(select({ generation: 'recommended', bracket: '1' }, plain), { exhausted: false });
  assert.ok(select({ generation: 'random', bracket: '1' }, plain).result);
  const denial = plain.singles[1].cards;
  assert.equal(assessBracket(denial, '4', { requireSignals: false }), null);
  assert.ok(assessBracket(denial, '5', { requireSignals: false }));
  const extraTurn = [readCard(card('Turn', 'Draw a card. Take an extra turn after this one.'))];
  assert.ok(assessBracket(extraTurn, '2').features.some(item => item.includes('turno adicional')));
});

function storage() {
  const data = new Map();
  return { getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) };
}

test('favorites persist and merge versioned exports without reversals or overwritten notes', () => {
  const result = select({ mode: 'double' }).result;
  const first = { ...favoriteEntry(result, date), notes: 'Ideas para una baraja' };
  const reversed = favoriteEntry({ ...result, cards: [...result.cards].reverse() }, date);
  const other = favoriteEntry(select({ mode: 'single' }).result, date);
  assert.equal(first.id, reversed.id);
  const reload = storage();
  saveLocal(reload, favoriteKey, favoriteKind, [first]);
  const afterReload = loadLocal(reload, favoriteKey, readFavorites);
  assert.deepEqual(afterReload, [first]);
  const imported = readFavorites(encodeCollection(favoriteKind, [reversed, other, reversed]));
  assert.deepEqual(mergeFavorites(afterReload, imported), [first, other]);
  assert.throws(() => readFavorites(JSON.stringify({ version: 2, format: favoriteKind, entries: [] })));
  assert.throws(() => readFavorites(encodeCollection(favoriteKind, [{ ...first, result: { ...result, cards: [] } }])));
  assert.throws(() => saveLocal({ setItem: () => { throw new Error('QuotaExceededError'); } }, favoriteKey, favoriteKind, [first]), /QuotaExceededError/);
});

test('import accepts safe card URLs and removes foreign or executable URLs', () => {
  const result = select({}).result;
  const original = { ...result.cards[0], scryfall: 'javascript:alert(1)', edhrec: 'https://edhrec.com/commanders' };
  original.faces = [{ ...original.faces[0], image: 'https://example.com/collect' }];
  const stored = favoriteEntry({ ...result, cards: [original] }, date).result.cards[0];
  assert.equal(stored.scryfall, '');
  assert.equal(stored.faces[0].image, '');
  assert.equal(stored.edhrec, 'https://edhrec.com/commanders');
});

test('all six challenge types honor their objectives and relevant bracket restrictions', () => {
  for (const type of Object.keys(challengeTypes)) {
    const entry = generateChallenge(pool, { type, bracket: '2', date, random: zero });
    assert.ok(entry, type);
    assert.equal(entry.status, 'generated');
    assert.equal(entry.result.bracket, '2');
    assert.ok(entry.result.recommendation);
    assert.match(challengeSummary(entry), /Acomodando Cartón/);
    if (type === 'merchant') assert.ok(entry.result.cards[0].price <= 500);
    if (type === 'alliance') assert.equal(entry.result.cards.length, 2);
    if (type === 'forgotten') assert.ok(entry.result.cards[0].rank >= 5001);
    if (type === 'clan') assert.ok(entry.result.cards[0].strategies.includes('kindred'));
    if (type === 'colors') assert.equal(entry.result.identity, entry.result.cards[0].identity);
  }
  const marked = buildPool([card('Griselbrand', 'Draw a card.')]);
  assert.equal(generateChallenge(marked, { type: 'curse', bracket: '2', date, random: zero }), null);
  const expensive = buildPool([card('Expensive', '', { prices: { usd: '10' } })]);
  assert.equal(generateChallenge(expensive, { type: 'merchant', bracket: '5', date, random: zero }), null);
});

test('weekly identity rolls over Monday in Mexico City and progress survives reload', () => {
  const sunday = weekPeriod(new Date('2026-12-14T05:59:00Z'));
  const monday = weekPeriod(new Date('2026-12-14T06:00:00Z'));
  assert.equal(sunday.end, '2026-12-13');
  assert.deepEqual(monday, { id: '2026-12-14', end: '2026-12-20' });
  const options = { type: 'curse', bracket: '2', weekly: true, date };
  const a = generateChallenge(pool, options);
  const b = generateChallenge(pool, { ...options, date: new Date('2026-12-16T19:00:00Z') });
  assert.equal(a.id, b.id);
  assert.equal(a.type, weeklyType(monday));
  assert.equal(a.result.id, b.result.id);
  assert.equal(canChangeChallenge('generated', 'active'), true);
  assert.equal(canChangeChallenge('active', 'abandoned'), true);
  assert.equal(canChangeChallenge('active', 'completed'), true);
  assert.equal(canChangeChallenge('completed', 'active'), false);
  const reload = storage();
  saveLocal(reload, challengeKey, challengeKind, [{ ...a, status: 'completed' }]);
  assert.equal(loadLocal(reload, challengeKey, readChallenges)[0].status, 'completed');
});

test('Scryfall surfaces connectivity, server and malformed response failures', async () => {
  await assert.rejects(fetchPages({ fetchPage: async () => { throw new Error('offline'); } }), /conectar/);
  await assert.rejects(fetchPages({ fetchPage: async () => new Response(null, { status: 503 }) }), /catálogo/);
  await assert.rejects(fetchPages({ fetchPage: async () => Response.json({ data: [], has_more: true }) }), /incompleto/);
  await assert.rejects(fetchPages({ fetchPage: async () => new Response('<html>') }), /respuesta inesperada/);
});
