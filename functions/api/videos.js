import { editorialCatalog, officialShorts, officialVideos, videoCategory, youtubeChannelId } from '../../src/channel-videos.mjs';

const api = 'https://www.googleapis.com/youtube/v3/';
const idPattern = /^[\w-]{11}$/;
const channelPattern = /^UC[\w-]{22}$/;
const playlistPattern = /^[\w-]{12,80}$/;
const freshFor = 60 * 60 * 1000;
const keepFor = 24 * freshFor;
const retryAfter = 5 * 60 * 1000;
const pending = new Map();
const emptyCatalog = { videos: [], shorts: [], featured: null };

async function youtubeList(resource, params, key) {
  const url = new URL(resource, api);
  url.search = new URLSearchParams(params);
  const response = await fetch(url, { headers: { 'X-Goog-Api-Key': key }, signal: AbortSignal.timeout(5000) });
  if (!response.ok) throw new Error('YouTube no está disponible');
  return (await response.json()).items ?? [];
}

function thumbnailUrl(images) {
  return ['maxres', 'standard', 'high', 'medium', 'default']
    .map(size => images?.[size]?.url)
    .find(url => /^https:\/\/(?:i|i9)\.ytimg\.com\//.test(url ?? ''));
}

async function playlistVideoIds(playlistId, limit, key) {
  const entries = await youtubeList('playlistItems', {
    part: 'contentDetails', playlistId, maxResults: String(limit), fields: 'items(contentDetails(videoId))',
  }, key);
  return entries.map(entry => entry.contentDetails?.videoId).filter(id => idPattern.test(id ?? ''));
}

async function channelCatalog(channel, key, episodesPlaylist) {
  const isOfficial = channel === youtubeChannelId;
  const verifiedVideos = isOfficial ? officialVideos.map(video => video.id) : [];
  const shortThumbnails = new Map(isOfficial ? officialShorts.map(short => [short.id, short.thumbnail]) : []);
  const [recentIds, playlistIds] = await Promise.all([
    playlistVideoIds('UU' + channel.slice(2), 36, key),
    episodesPlaylist ? playlistVideoIds(episodesPlaylist, 24, key) : [],
  ]);
  const longIds = new Set([...verifiedVideos, ...playlistIds].filter(id => !shortThumbnails.has(id)));
  const ids = [...new Set([...recentIds, ...longIds, ...shortThumbnails.keys()])];
  const batches = [];
  for (let index = 0; index < ids.length; index += 50) {
    batches.push(youtubeList('videos', {
      part: 'snippet,status', id: ids.slice(index, index + 50).join(','),
      fields: 'items(id,status(privacyStatus),snippet(channelId,title,description,publishedAt,thumbnails,liveBroadcastContent))',
    }, key));
  }
  const uploads = (await Promise.all(batches)).flat();
  const publicVideos = new Map(uploads.flatMap(({ id, snippet, status }) => {
    const title = snippet?.title?.trim();
    const thumbnail = shortThumbnails.get(id) ?? thumbnailUrl(snippet?.thumbnails);
    if (!title || !thumbnail || snippet.channelId !== channel || status?.privacyStatus !== 'public') return [];
    if (snippet.liveBroadcastContent === 'upcoming' || snippet.liveBroadcastContent === 'live') return [];
    return [[id, { id, title, thumbnail, category: videoCategory(id, title), publishedAt: snippet.publishedAt,
      description: longIds.has(id) ? snippet.description : undefined }]];
  }));
  const videos = ids.filter(id => !shortThumbnails.has(id) && publicVideos.has(id)).map(id => publicVideos.get(id));
  const shorts = [...shortThumbnails.keys()].filter(id => publicVideos.has(id)).map(id => publicVideos.get(id));
  const featured = videos.filter(video => longIds.has(video.id))
    .sort((a, b) => (b.publishedAt ?? '').localeCompare(a.publishedAt ?? ''))[0] ?? null;
  return { videos: videos.map(({ description, ...video }) => video), shorts, featured };
}

async function refresh(cache, request, channel, key, current, episodesPlaylist) {
  const cacheData = async payload => {
    if (cache) {
      const response = Response.json(payload, { headers: { 'Cache-Control': 'max-age=' + keepFor / 1000 } });
      await cache.put(request, response).catch(() => {});
    }
    return payload;
  };
  try {
    return await cacheData({ catalog: await channelCatalog(channel, key, episodesPlaylist), savedAt: Date.now() });
  } catch {
    return cacheData({ ...current, retryAt: Date.now() + retryAfter });
  }
}

function json(catalog, source, seconds = 300) {
  return Response.json({ ...catalog, source }, {
    headers: { 'Cache-Control': 'public, max-age=' + seconds, 'X-Content-Type-Options': 'nosniff' },
  });
}

export async function onRequestGet({ request, env }) {
  const channel = env.YOUTUBE_CHANNEL_ID || youtubeChannelId;
  if (!channelPattern.test(channel)) return json(emptyCatalog, 'unconfigured');
  const fallback = channel === youtubeChannelId ? editorialCatalog : emptyCatalog;
  if (!env.YOUTUBE_API_KEY) return json(fallback, 'editorial');

  const episodesPlaylist = playlistPattern.test(env.YOUTUBE_EPISODES_PLAYLIST_ID ?? '') ? env.YOUTUBE_EPISODES_PLAYLIST_ID : '';
  const cache = globalThis.caches?.default;
  const cacheKey = new Request(new URL('/api/videos?catalog=v2&channel=' + channel + '&episodes=' + episodesPlaylist, request.url));
  const current = await cache?.match(cacheKey).then(response => response?.json()).catch(() => undefined);
  const now = Date.now();
  if (current?.savedAt && now - current.savedAt < freshFor) return json(current.catalog, 'api');
  if (current?.retryAt > now) {
    return json(current.savedAt && now - current.savedAt < keepFor ? current.catalog : fallback, 'fallback', 60);
  }
  if (!pending.has(cacheKey.url)) {
    pending.set(cacheKey.url, refresh(cache, cacheKey, channel, env.YOUTUBE_API_KEY, current, episodesPlaylist)
      .finally(() => pending.delete(cacheKey.url)));
  }
  const updated = await pending.get(cacheKey.url);
  if (updated.savedAt && now - updated.savedAt < keepFor) {
    return json(updated.catalog, updated.retryAt ? 'fallback' : 'api', updated.retryAt ? 60 : 300);
  }
  return json(fallback, 'fallback', 60);
}
