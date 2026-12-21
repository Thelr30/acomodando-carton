import test from 'node:test';
import assert from 'node:assert/strict';
import { readCard } from './commander-cards.mjs';
import { appendHistory, readHistory, saveHistory } from './commander-history.mjs';
import { glossaryFor } from './commander-glossary.mjs';
import { createScryfallRequester } from './scryfall-request.mjs';
import { assembleSharedRoll, createSharedRollResolver, makeSharedUrl, parseSharedRoll, sharedParam } from './shared-commander.mjs';

const a = '6969a7e2-6866-4001-a139-24b3be13deae';
const b = '6bb7d0df-7a9f-4e17-8c31-7628c4b12356';
const pa = 'b2aeee90-7b8d-47a6-9167-cc21f7fbfd43';
const pb = 'c7aeee90-7b8d-47a6-9167-cc21f7fbfd44';
const base = 'https://example.org/site/?old=1#contenido';
const raw = (oracle_id, id, name, color, text) => ({
  oracle_id, id, name, type_line: 'Legendary Creature — Human', oracle_text: text,
  cmc: 3, power: '2', toughness: '4', games: ['paper'], color_identity: color,
  legalities: { commander: 'legal' }, scryfall_uri: 'https://scryfall.com/card/example'
});
const first = raw(a, pa, 'First', ['W'], 'Partner\nCreate a token.');
const second = raw(b, pb, 'Second', [], 'Partner\nIf Second is your commander, choose a color before the game begins.');
const descriptor = { bracket: '2', recommended: true, cards: [
  { kind: 'p', id: pa, color: '' }, { kind: 'p', id: pb, color: 'U' }
] };
const shared = assembleSharedRoll(descriptor, [readCard(first), readCard(second)]);
const extraction = value => new URL(value).searchParams.get(sharedParam);

test('share links preserve printing references, order, bracket, preference and choices', () => {
  const url = new URL(makeSharedUrl(shared, base));
  assert.equal(url.pathname, '/site/');
  assert.equal(url.hash, '#generador');
  assert.equal(url.searchParams.size, 1);
  assert.deepEqual(parseSharedRoll(extraction(url)), descriptor);
  const one = assembleSharedRoll({ bracket: '1', recommended: false, cards: [{ kind: 'o', id: a, color: '' }] }, [readCard({ ...first, id: undefined })]);
  assert.deepEqual(parseSharedRoll(extraction(makeSharedUrl(one, base))).cards, [{ kind: 'o', id: a, color: '' }]);
  assert.throws(() => parseSharedRoll('1~9~r~p' + pa + '.'), /enlace/);
  assert.throws(() => parseSharedRoll('1~2~r~p' + pa + '.~p' + pa + '.'), /enlace/);
  assert.throws(() => parseSharedRoll('1~2~r~p' + pa + '.C'), /enlace/);
});

test('shared recovery revalidates legality, pairing and color choices before presenting the result', () => {
  assert.equal(shared.identity, 'WU');
  assert.equal(shared.mechanic, 'partner');
  assert.ok(shared.recommendation);
  assert.throws(() => assembleSharedRoll(descriptor, [readCard(first), undefined]), /no está disponible/);
  assert.throws(() => assembleSharedRoll(descriptor, [readCard(first), readCard({ ...second, legalities: { commander: 'banned' } })]), /no es legal/);
  assert.throws(() => assembleSharedRoll(descriptor, [readCard(first), readCard({ ...second, oracle_text: 'Friends forever' })]), /válida/);
  assert.throws(() => assembleSharedRoll({ ...descriptor, cards: [{ kind: 'p', id: pa, color: 'G' }, descriptor.cards[1]] }, [readCard(first), readCard(second)]), /elección/);
});

test('recovering a pair uses one batch and restores the originating order even if the server reverses it', async () => {
  let requests = 0;
  let clock = 100;
  const resolve = createSharedRollResolver({ now: () => clock, request: async (url, options) => {
    requests++;
    assert.equal(new URL(url).pathname, '/cards/collection');
    assert.deepEqual(options.json.identifiers, [{ id: pa }, { id: pb }]);
    return Response.json({ data: [second, first] });
  }});
  assert.deepEqual((await resolve(descriptor)).cards.map(card => card.name), ['First', 'Second']);
  await resolve(descriptor);
  assert.equal(requests, 1);
  clock += 86400001;
  await resolve(descriptor);
  assert.equal(requests, 2);
});

test('history retains the latest ten rolls, combat stats and shares after reloading', () => {
  assert.ok(appendHistory([], shared)[0].id);
  let entries = [];
  for (let i = 0; i < 12; i++) entries = appendHistory(entries, shared, i, String(i));
  assert.deepEqual(entries.map(entry => entry.id), ['11', '10', '9', '8', '7', '6', '5', '4', '3', '2']);
  const data = new Map();
  const storage = { setItem: (key, value) => data.set(key, value), getItem: key => data.get(key) };
  assert.ok(saveHistory(entries, storage));
  const loaded = readHistory(storage);
  assert.equal(loaded[0].result.cards[0].faces[0].toughness, '4');
  assert.deepEqual(parseSharedRoll(extraction(makeSharedUrl(loaded[0].result, base))), descriptor);
  assert.equal(saveHistory(entries, { setItem() { throw Error('storage blocked'); } }), false);
  assert.deepEqual(readHistory({ getItem: () => '{broken' }), []);
});

test('Scryfall deduplicates pending calls, spaces new requests and observes Retry-After', async () => {
  const url = 'https://api.scryfall.com/symbology';
  let time = 0;
  const starts = [];
  const request = createScryfallRequester({
    now: () => time, wait: async ms => { time += ms; },
    fetchRequest: async target => {
      starts.push([target, time]);
      return target.endsWith('/cards/search')
        ? new Response(null, { status: 429, headers: { 'Retry-After': '60' } })
        : Response.json({ data: [1] });
    }
  });
  const [first, duplicate] = await Promise.all([request(url), request(url)]);
  assert.deepEqual(await first.json(), { data: [1] });
  assert.deepEqual(await duplicate.json(), { data: [1] });
  assert.equal(starts.length, 1);
  assert.equal((await request('https://api.scryfall.com/cards/search')).status, 429);
  assert.equal(starts[1][1] - starts[0][1], 125);
  await assert.rejects(request(url), /limitó/);
  time += 60001;
  await request(url);
  assert.equal(starts.length, 3);
  await assert.rejects(request('https://example.org'), /dirección/);
});

test('contextual glossary uses verified English terms without conflating pairing variants', () => {
  const terms = glossaryFor('Flying, first strike\nPartner with Tana (This creature can have a partner.)\nOther creatures have reach.');
  assert.ok(terms.some(entry => entry.term === 'flying' && entry.rule === '702.9'));
  assert.ok(terms.some(entry => entry.term === 'partner with' && entry.rule === '702.124j'));
  assert.ok(!terms.some(entry => entry.term === 'partner'));
  assert.equal(glossaryFor('Whenever this creature attacks, draw a card.').length, 0);
  assert.ok(glossaryFor('Partner—Friends forever').some(entry => entry.term === 'friends forever'));
  assert.equal(glossaryFor('Partner—Friends forever').some(entry => entry.term === 'partner'), false);
});
