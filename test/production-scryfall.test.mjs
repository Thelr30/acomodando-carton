import test from 'node:test';
import assert from 'node:assert/strict';
import { fetchPages, getCommanderPool } from '../src/commander-catalog.mjs';
import { createScryfallRequester } from '../src/scryfall-request.mjs';

test('spaces searches by endpoint and skips a cancelled queued request', async () => {
  let time = 0;
  const starts = [];
  const request = createScryfallRequester({
    now: () => time, wait: async ms => { time += ms; },
    fetchRequest: async url => { starts.push([url, time]); return Response.json({}); }
  });
  const base = 'https://api.scryfall.com/cards/search?q=';
  await request(base + 'first');
  const controller = new AbortController();
  const queued = request(base + 'cancelled', { signal: controller.signal });
  controller.abort();
  await assert.rejects(queued, { name: 'AbortError' });
  await request(base + 'second');
  assert.deepEqual(starts, [[base + 'first', 0], [base + 'second', 500]]);
});

test('maps a first page HTTP 404 to an empty catalog, and rejects aborted work', async () => {
  assert.deepEqual(await fetchPages({ fetchPage: async () => new Response(null, { status: 404 }) }), []);
  const controller = new AbortController();
  controller.abort();
  await assert.rejects(fetchPages({ signal: controller.signal, fetchPage: () => assert.fail() }),
    { name: 'AbortError' });
});

test('keeps shared catalog work active until the last subscriber cancels', async t => {
  const original = globalThis.fetch;
  t.after(() => { globalThis.fetch = original; });
  let networkAbort, calls = 0;
  const arrived = new Promise(resolve => {
    globalThis.fetch = (_url, { signal }) => {
      calls++;
      return new Promise((_, reject) => {
        signal.addEventListener('abort', () => reject(signal.reason), { once: true });
        networkAbort = signal;
        resolve();
      });
    };
  });
  const first = new AbortController();
  const last = new AbortController();
  const a = getCommanderPool(undefined, { signal: first.signal });
  const b = getCommanderPool(undefined, { signal: last.signal });
  await arrived;
  first.abort();
  await assert.rejects(a, { name: 'AbortError' });
  assert.equal(networkAbort.aborted, false);
  last.abort();
  await assert.rejects(b, { name: 'AbortError' });
  assert.equal(networkAbort.aborted, true);
  assert.equal(calls, 1);
});
