import test from 'node:test';
import assert from 'node:assert/strict';
import { createTranslationService, readCardLanguage, saveCardLanguage, translateOracleText } from './card-translations.mjs';
import { readCard } from './commander-cards.mjs';

const oracleId = '6969a7e2-6866-4001-a139-24b3be13deae';
const otherId = '6bb7d0df-7a9f-4e17-8c31-7628c4b12356';
const a = { name: 'Alesha, Who Smiles at Death', oracle: 'First strike.\n{2}{W}: Create two 1/1 tokens.' };
const b = { name: 'Otra cara', oracle: 'Take -2 and add {C}.' };
const card = { id: oracleId, oracleId, faces: [a] };

function memoryStorage() {
  const data = new Map();
  return { getItem: key => data.get(key), setItem: (key, value) => data.set(key, value) };
}

const print = (extra = {}) => ({
  name: a.name, oracle_id: oracleId, lang: 'es', printed_name: 'Alesha, la que sonríe a la muerte',
  printed_text: 'Daña primero.\n{2}{W}: Crea dos fichas 1/1.',
  printed_type_line: 'Criatura legendaria — Guerrero humano',
  set_name: 'Destino reescrito', scryfall_uri: 'https://scryfall.com/card/frf/90/es/test',
  ...extra
});
const page = (data, extra = {}) => Response.json({ data, has_more: false, ...extra });

test('asks Scryfall by verified identity and uses localized print fields only', async () => {
  const service = createTranslationService({ spacing: 0, fetchCard: async url => {
    const params = new URL(url).searchParams;
    assert.equal(params.get('q'), '(' + 'oracleid:' + oracleId + ') lang:es');
    assert.equal(params.get('include_multilingual'), 'true');
    assert.equal(params.get('order'), 'released');
    return page([print({ oracle_id: otherId }), print({ lang: 'en' }), print()]);
  } });
  const result = await service.findPrinted(card, 0);
  assert.equal(result.kind, 'printed');
  assert.equal(result.text, print().printed_text);
  assert.equal(result.type, print().printed_type_line);
  assert.match(result.url, /^https:\/\/scryfall\.com/);
});

test('matches both faces, shares the request, paginates missing faces and preserves face-level identities', async () => {
  const faces = [{ ...a, oracleId }, { ...b, oracleId: otherId }];
  const reversible = { id: 'reversible', faces };
  const next = 'https://api.scryfall.com/cards/search?page=2';
  let calls = 0;
  const service = createTranslationService({ spacing: 0, fetchCard: async url => {
    calls++;
    if (url === next) {
      return page([{ ...print({ name: b.name, oracle_id: otherId, printed_text: 'Anverso equivocado.' }) }]);
    }
    assert.match(new URL(url).searchParams.get('q'), / OR /);
    return page([print({
      oracle_id: undefined, card_faces: [
        { oracle_id: otherId, name: b.name, printed_text: 'Paga -2 y agrega {C}.' },
        { oracle_id: oracleId, name: a.name }
      ]
    }), print({ lang: 'en' })], { has_more: true, next_page: next });
  } });
  const [front, back] = await Promise.all([service.findPrinted(reversible, 0), service.findPrinted(reversible, 1)]);
  assert.equal(front, null);
  assert.equal(back.text, 'Paga -2 y agrega {C}.');
  assert.equal(calls, 2);

  const double = { ...card, faces: [a, b] };
  const otherService = createTranslationService({ spacing: 0, fetchCard: async () => page([print({
    printed_text: undefined, card_faces: [
      { name: a.name, printed_text: 'Daña primero.' },
      { name: b.name, printed_text: 'Paga -2.' }
    ]
  })]) });
  assert.equal((await otherService.findPrinted(double, 1)).text, 'Paga -2.');
});

test('keeps a bounded persistent print cache and invalidates on Oracle changes or expiry', async () => {
  const storage = memoryStorage();
  let clock = 10000;
  let requests = 0;
  const options = { spacing: 0, now: () => clock, storage: () => storage, fetchCard: async () => {
    requests++;
    return page([print()]);
  } };
  await createTranslationService(options).findPrinted(card, 0);
  await createTranslationService(options).findPrinted(card, 0);
  assert.equal(requests, 1);
  const revised = { ...card, faces: [{ ...a, oracle: 'New Oracle text: ' + a.oracle }] };
  await createTranslationService(options).findPrinted(revised, 0);
  assert.equal(requests, 2);
  clock += 86400001;
  await createTranslationService(options).findPrinted(revised, 0);
  assert.equal(requests, 3);
  saveCardLanguage('es', storage);
  assert.equal(readCardLanguage(storage), 'es');
  saveCardLanguage('en', storage);
  assert.equal(readCardLanguage(storage), 'en');
});

test('caches missing printings but retries transient errors without confusing them with no printing', async () => {
  let requests = 0;
  const absent = createTranslationService({ spacing: 0, fetchCard: async () => {
    requests++;
    return new Response(null, { status: 404 });
  } });
  assert.equal(await absent.findPrinted(card, 0), null);
  assert.equal(await absent.findPrinted(card, 0), null);
  assert.equal(requests, 1);

  const faulty = createTranslationService({ spacing: 0, fetchCard: async () => {
    if (++requests === 2) return new Response(null, { status: 503 });
    return page([print()]);
  } });
  await assert.rejects(faulty.findPrinted(card, 0), /consultar/);
  assert.equal((await faulty.findPrinted(card, 0)).kind, 'printed');
});

test('preserves line breaks, mana, signed quantities, power and variable values in automatic text', async () => {
  const text = '  {2}{U/B}: Add +2 and grant +1/+1.\r\n\r\nPay −3 and spend X life.';
  const translator = { translate: async line => line.replace('Add', 'Agrega').replace('and grant', 'y otorga').replace('Pay', 'Paga').replace('and spend', 'y gasta').replace('life', 'vidas') };
  const translated = await translateOracleText(translator, text);
  assert.equal(translated, '  {2}{U/B}: Agrega +2 y otorga +1/+1.\r\n\r\nPaga −3 y gasta X vidas.');
});

test('recovers from changed placeholders and rejects a translation that changes numerical structure', async () => {
  const draft = '{W}: Add 2 counters.\nThen add {C}.';
  const translator = {
    translate: async line => line.includes('⟦') ? 'Se perdieron los marcadores' : line.replace('Add', 'Agrega').replace('counters', 'contadores').replace('Then add', 'Luego agrega')
  };
  assert.equal(await translateOracleText(translator, draft), '{W}: Agrega 2 contadores.\nLuego agrega {C}.');
  await assert.rejects(translateOracleText({ translate: async () => 'texto 999' }, 'Add 2.'), /cantidades/);
});

test('uses a gesture for downloadable translators and shares a persistent automatic cache', async () => {
  const storage = memoryStorage();
  const model = {
    availability: async () => 'downloadable',
    create: () => {
      creates++;
      return Promise.resolve({ translate: async line => line.replace('First strike', 'Daña primero') });
    }
  };
  let creates = 0;
  const options = { storage: () => storage, browserTranslator: () => model };
  const service = createTranslationService(options);
  assert.deepEqual(await service.translateLocal(card, 0), { kind: 'activation' });
  const run = service.translateLocal(card, 0, { interactive: true });
  assert.equal(creates, 1, 'create is called before the event handler yields');
  const [first, second] = await Promise.all([run, service.translateLocal(card, 0, { interactive: true })]);
  assert.equal(first.kind, 'machine');
  assert.deepEqual(second, first);
  assert.deepEqual(await createTranslationService({ ...options, browserTranslator: () => undefined }).translateLocal(card, 0), first);
  const revised = { ...card, faces: [{ ...a, oracle: 'A new Oracle version with the same card ID.' }] };
  assert.deepEqual(await createTranslationService({ ...options, browserTranslator: () => undefined }).translateLocal(revised, 0), { kind: 'unavailable' });
});

test('Oracle metadata and combat statistics are carried per face without changing the card identifier', () => {
  const enriched = readCard({
    id: otherId, oracle_id: oracleId, name: 'Hero // Wizard', color_identity: ['W'],
    card_faces: [
      { name: 'Hero', type_line: 'Legendary Creature — Human', power: '0', toughness: '3' },
      { name: 'Wizard', type_line: 'Legendary Planeswalker — Wizard', loyalty: '4' }
    ]
  });
  assert.equal(enriched.id, oracleId);
  assert.equal(enriched.oracleId, oracleId);
  assert.deepEqual(enriched.faces.map(face => [face.power, face.toughness, face.loyalty]), [['0', '3', null], [null, null, '4']]);
});
