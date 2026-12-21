import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fetchMemberCommander, members } from '../src/community-members.mjs';

function rawCard(printing, changes = {}) {
  return {
    id: printing.id, name: printing.name, flavor_name: printing.title,
    set: printing.set, collector_number: printing.number, color_identity: [printing.identity],
    image_uris: { normal: printing.image }, scryfall_uri: printing.url,
    type_line: 'Legendary Creature', oracle_text: '', ...changes,
  };
}

test('uses the exact collectors and keeps both profile card images', async () => {
  for (const { printing } of members) {
    const card = await fetchMemberCommander(printing, async url => {
      assert.equal(url, 'https://api.scryfall.com/cards/' + printing.set + '/' + printing.number);
      return Response.json(rawCard(printing));
    });
    assert.equal(card.printingId, printing.id);
    assert.equal(card.identity, printing.identity);
    assert.equal(card.faces[0].image, printing.image);
  }
});

test('rejects a generic printing or a missing Post, Son of Rich title', async () => {
  const { printing } = members[0];
  for (const changes of [{ id: 'other' }, { flavor_name: undefined }, { collector_number: '1204' }]) {
    await assert.rejects(fetchMemberCommander(printing, async () => Response.json(rawCard(printing, changes))), /impresión distinta/);
  }
  await assert.rejects(fetchMemberCommander(printing, async () => new Response(null, { status: 503 })), /No se pudo consultar/);
});
