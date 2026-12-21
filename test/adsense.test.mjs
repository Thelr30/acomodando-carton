import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { adConfig, adMode } from '../src/ad-config.mjs';
import { connectAdConsent, getAdConsent, subscribeAdConsent } from '../src/ad-consent.mjs';
import { requestAdSlot } from '../src/adsense-runtime.mjs';
import { officialSiteOrigin } from '../src/site-metadata.mjs';

test('the publisher matches verification and ads.txt, with all real slots pending', () => {
  assert.equal(adConfig.enabled, false);
  assert.ok(Object.values(adConfig.placements).every(placement => placement.slotId === ''));
  assert.equal(adConfig.placements.afterVideos.enabled, false);
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const ads = readFileSync(new URL('../public/ads.txt', import.meta.url), 'utf8');
  assert.ok(html.includes('name="google-adsense-account" content="' + adConfig.publisherId + '"'));
  assert.equal(ads.trim(), 'google.com, ' + adConfig.publisherId.slice(3) + ', DIRECT, f08c47fec0942fa0');
});

test('local markers opt in and never select live mode on a development host', () => {
  const args = { location: 'beforeGenerator', placement: adConfig.placements.beforeGenerator, development: true, origin: 'http://localhost:5173' };
  assert.equal(adMode(args), 'off');
  assert.equal(adMode({ ...args, search: '?vista-publicidad=1' }), 'preview');
  const third = { ...args, location: 'afterVideos', placement: adConfig.placements.afterVideos };
  assert.equal(adMode({ ...third, search: '?vista-publicidad=1' }), 'off');
  assert.equal(adMode({ ...third, search: '?vista-publicidad=todas' }), 'preview');
  assert.equal(adMode({ ...args, enabled: true, origin: officialSiteOrigin, placement: { enabled: true, slotId: '1' } }), 'off');
});

test('a live slot requires explicit activation, the official origin and a numeric identifier', () => {
  const args = { location: 'beforeGenerator', placement: { enabled: true, slotId: '1' }, origin: officialSiteOrigin, development: false, search: '?vista-publicidad=todas' };
  assert.equal(adMode(args), 'off');
  assert.equal(adMode({ ...args, enabled: true }), 'live');
  assert.equal(adMode({ ...args, enabled: true, placement: { enabled: true, slotId: '' } }), 'off');
  assert.equal(adMode({ ...args, enabled: true, placement: { enabled: false, slotId: '1' } }), 'off');
  assert.equal(adMode({ ...args, enabled: true, origin: 'http://127.0.0.1:4173' }), 'off');
  assert.equal(adMode({ ...args, enabled: true, location: 'unregistered' }), 'off');
});

test('consent starts pending, accepts confirmed updates and discards stale ones', () => {
  assert.equal(getAdConsent(), 'pending');
  const calls = [];
  const unsubscribe = subscribeAdConsent(() => calls.push(getAdConsent()));
  let status = 'pending';
  let update;
  const disconnect = connectAdConsent({
    getSnapshot: () => status,
    subscribe(listener) { update = listener; return () => {}; },
  });
  status = 'allowed'; update();
  status = true; update();
  status = 'denied'; update();
  disconnect();
  status = 'allowed'; update();
  unsubscribe();
  assert.deepEqual(calls, ['allowed', 'pending', 'denied', 'pending']);
  assert.equal(getAdConsent(), 'pending');
});

function fakeDocument({ existing = false } = {}) {
  const scripts = [];
  const callbacks = {};
  const doc = {
    defaultView: {},
    querySelector: () => existing ? {} : null,
    createElement: tag => ({ tag, style: {}, dataset: {}, addEventListener(event, fn) { callbacks[event] = fn; } }),
    head: { append(script) { scripts.push(script); } },
  };
  const units = [];
  return { element: { ownerDocument: doc, isConnected: true, clientWidth: 400, append(unit) { units.push(unit); } }, doc, callbacks, scripts, units };
}

test('one script and one initial request per location across concurrent effects and remounts', async () => {
  const { element, doc, callbacks, scripts, units } = fakeDocument();
  const config = { element, location: 'beforeGenerator', publisherId: adConfig.publisherId, slotId: '1', format: 'horizontal', canRequest: () => true };
  const first = requestAdSlot(config);
  const duplicate = requestAdSlot(config);
  const second = requestAdSlot({ ...config, location: 'afterGenerator' });
  assert.equal(scripts.length, 1);
  assert.equal(scripts[0].async, true);
  assert.equal(scripts[0].crossOrigin, 'anonymous');
  assert.equal(doc.defaultView.adsbygoogle, undefined);
  assert.equal(units.length, 0);
  callbacks.load();
  const result = await Promise.all([first, duplicate, second]);
  assert.deepEqual(result, [units[0], false, units[1]]);
  assert.equal(units[0].tag, 'ins');
  assert.equal(units[0].dataset.adSlot, '1');
  assert.equal(await requestAdSlot(config), false);
  assert.deepEqual(doc.defaultView.adsbygoogle, [{}, {}]);
});

test('denial, revoked consent, invisible targets and script errors prevent requests', async () => {
  const { element, doc, callbacks, scripts } = fakeDocument();
  let allowed = false;
  const config = { element, location: 'beforeGenerator', publisherId: adConfig.publisherId, canRequest: () => allowed };
  assert.equal(await requestAdSlot(config), false);
  assert.equal(scripts.length, 0);
  allowed = true;
  assert.equal(await requestAdSlot({ ...config, element: { ...element, clientWidth: 0 } }), false);
  const waiting = requestAdSlot(config);
  allowed = false;
  callbacks.load();
  assert.equal(await waiting, false);
  assert.equal(doc.defaultView.adsbygoogle, undefined);

  const failed = fakeDocument();
  allowed = true;
  const failure = requestAdSlot({ ...config, element: failed.element });
  failed.callbacks.error();
  await assert.rejects(failure, /no se pudo cargar/);
  await assert.rejects(requestAdSlot({ ...config, element: failed.element }), /no se pudo cargar/);
  assert.equal(failed.scripts.length, 1);

  const existing = fakeDocument({ existing: true });
  await assert.rejects(requestAdSlot({ ...config, element: existing.element }), /otro script/);
  assert.equal(existing.scripts.length, 0);
});
