import assert from 'node:assert/strict';
import { test } from 'node:test';
import { onRequestGet } from '../functions/api/videos.js';
import { editorialCatalog, officialShorts, officialVideos, youtubeChannelId } from '../src/channel-videos.mjs';

const key = 'server-test-key';
const request = new Request('https://example.test/api/videos');
const env = { YOUTUBE_API_KEY: key };
const validId = 'A5k3IFU91Q8';

function mockCache(t, initial) {
  const before = Object.getOwnPropertyDescriptor(globalThis, 'caches');
  const entries = new Map();
  if (initial) entries.set(request.url + '?catalog=v2&channel=' + youtubeChannelId + '&episodes=', Response.json(initial));
  Object.defineProperty(globalThis, 'caches', { configurable: true, value: { default: {
    match: async cacheKey => entries.get(cacheKey.url)?.clone(),
    put: async (cacheKey, response) => entries.set(cacheKey.url, response.clone()),
  } } });
  t.after(() => {
    if (before) Object.defineProperty(globalThis, 'caches', before);
    else delete globalThis.caches;
  });
}

test('uses the verified public catalog when no server key is configured', async t => {
  const upstream = t.mock.method(globalThis, 'fetch', () => assert.fail('unexpected API request'));
  const result = await onRequestGet({ request, env: {} });
  const body = await result.json();
  assert.equal(upstream.mock.callCount(), 0);
  assert.equal(body.source, 'editorial');
  assert.deepEqual(body, { ...editorialCatalog, source: 'editorial' });
});

test('confirms video ownership and visibility, caches results and keeps the key in the server header', async t => {
  mockCache(t);
  const foreignId = '0123456789A';
  const items = [validId, foreignId].map(videoId => ({ contentDetails: { videoId } }));
  const upstream = t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(new URL(url).hostname, 'www.googleapis.com');
    assert.equal(new URL(url).searchParams.has('key'), false);
    assert.equal(options.headers['X-Goog-Api-Key'], key);
    if (new URL(url).pathname.endsWith('/playlistItems')) return Response.json({ items });
    const video = { id: validId, status: { privacyStatus: 'public' }, snippet: {
      channelId: youtubeChannelId, title: 'Título de prueba',
      thumbnails: { high: { url: 'https://i.ytimg.com/vi/' + validId + '/hqdefault.jpg' } },
    } };
    return Response.json({ items: [video, { ...video, id: foreignId, snippet: { ...video.snippet, channelId: 'external' } }] });
  });

  const responses = await Promise.all([
    onRequestGet({ request, env }),
    onRequestGet({ request: new Request(request.url + '?channel=external'), env }),
  ]);
  const [body, duplicate] = await Promise.all(responses.map(response => response.json()));
  assert.deepEqual(body, duplicate);
  assert.deepEqual(body.videos.map(video => video.id), [validId]);
  assert.equal(body.videos[0].category, 'desacomodando');
  assert.ok(!JSON.stringify(body).includes(key));
  await onRequestGet({ request, env });
  assert.equal(upstream.mock.callCount(), 2);
});

test('serves the last catalog and briefly backs off after an upstream error', async t => {
  mockCache(t, { catalog: { videos: [officialVideos[0]], featured: null, shorts: [] }, savedAt: Date.now() - 2 * 60 * 60 * 1000 });
  const upstream = t.mock.method(globalThis, 'fetch', async () => new Response('', { status: 403 }));
  const first = await (await onRequestGet({ request, env })).json();
  const second = await (await onRequestGet({ request, env })).json();
  assert.deepEqual(first, { videos: [officialVideos[0]], featured: null, shorts: [], source: 'fallback' });
  assert.deepEqual(first, second);
  assert.equal(upstream.mock.callCount(), 1);
});

test('chooses the newest verified long video and keeps verified Shorts in a separate rail', async t => {
  mockCache(t);
  const [short] = officialShorts;
  const other = '0123456789A';
  const configured = '0123456789B';
  const playlist = 'PLverifiedEpisodes';
  t.mock.method(globalThis, 'fetch', async url => {
    if (url.pathname.endsWith('/playlistItems')) {
      const ids = url.searchParams.get('playlistId') === playlist ? [configured] : [short.id, other, validId];
      return Response.json({ items: ids.map(videoId => ({ contentDetails: { videoId } })) });
    }
    const dateById = new Map([[validId, '2026-01-01'], [configured, '2026-02-01'], [short.id, '2026-03-01'], [other, '2026-04-01']]);
    return Response.json({ items: [...dateById].map(([id, publishedAt]) => ({
      id, status: { privacyStatus: 'public' },
      snippet: { channelId: youtubeChannelId, title: id, description: 'Official description', publishedAt,
        thumbnails: { high: { url: 'https://i.ytimg.com/vi/' + id + '/hqdefault.jpg' } } },
    })) });
  });
  const response = await onRequestGet({ request, env: { ...env, YOUTUBE_EPISODES_PLAYLIST_ID: playlist } });
  const body = await response.json();
  assert.equal(body.featured.id, configured);
  assert.equal(body.featured.description, 'Official description');
  assert.deepEqual(body.shorts.map(video => video.id), [short.id]);
  assert.equal(body.shorts[0].thumbnail, short.thumbnail);
  assert.ok(!body.videos.some(video => video.id === short.id));
});
