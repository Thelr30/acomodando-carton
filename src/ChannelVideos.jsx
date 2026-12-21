import React, { useEffect, useRef, useState } from 'react';
import { ExternalLink, Youtube } from 'lucide-react';
import { desacomodandoLogo } from './EditorialArtwork.jsx';
import { editorialCatalog, videoCategories, videoUrl } from './channel-videos.mjs';
import { ChannelShorts, LatestEpisode, OfficialSeries, TavernAnnouncement } from './ChannelMultimedia.jsx';

export default function ChannelVideos() {
  const [category, setCategory] = useState('todos');
  const [catalog, setCatalog] = useState(editorialCatalog);
  const container = useRef(null);

  useEffect(() => {
    const controller = new AbortController();
    async function loadCatalog() {
      try {
        const response = await fetch('/api/videos', { signal: controller.signal, headers: { Accept: 'application/json' } });
        if (!response.ok || !response.headers.get('content-type')?.includes('application/json')) return;
        const catalog = await response.json();
        if (Array.isArray(catalog.videos) && Array.isArray(catalog.shorts)
          && (catalog.source === 'api' || catalog.videos.length || catalog.shorts.length || catalog.featured)) setCatalog(catalog);
      } catch {
        // The verified catalog is also available on static hosts and offline.
      }
    }
    const observer = typeof IntersectionObserver === 'function' ? new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        observer.disconnect();
        loadCatalog();
      }
    }, { rootMargin: '360px' }) : null;
    if (observer) observer.observe(container.current);
    else loadCatalog();
    return () => {
      observer?.disconnect();
      controller.abort();
    };
  }, []);

  const visible = catalog.videos.filter(video => video.id !== catalog.featured?.id
    && (category === 'todos' || video.category === category));
  return <div className="channel-videos" ref={container}>
    <LatestEpisode video={catalog.featured}/>
    <TavernAnnouncement/>
    <ChannelShorts shorts={catalog.shorts}/>
    <OfficialSeries/>
    <section className="media-block episode-catalog" aria-labelledby="catalogo-videos">
      <h3 id="catalogo-videos">Catálogo de videos</h3>
      <div className="video-filters" role="group" aria-label="Categorías de videos">
        {Object.entries(videoCategories).map(([id, name]) => <button key={id} type="button"
          aria-pressed={category === id} onClick={() => setCategory(id)}>{name}</button>)}
      </div>
      <p className={visible.length ? 'generator-sr-only' : 'video-empty'} role="status">
        {visible.length ? visible.length + (visible.length === 1 ? ' video' : ' videos') : 'Todavía no hay videos en esta categoría.'}
      </p>
      {visible.length > 0 && <div className="channel-video-grid">
        {visible.map(video => <article key={video.id} className={'channel-video video-category-' + video.category}>
          <a href={videoUrl(video.id)} target="_blank" rel="noreferrer">
            <div className="channel-thumbnail">
              <img src={video.thumbnail} alt="" width="640" height="360" loading="lazy" decoding="async"/>
              <span className="channel-play" aria-hidden="true"><Youtube size={23}/></span>
            </div>
            <div className="channel-video-copy">
              <span className="channel-video-category">
                {video.category === 'desacomodando' && <img src={desacomodandoLogo} width="24" height="24" alt="" loading="lazy" decoding="async"/>}
                {videoCategories[video.category]}
              </span>
              <h3>{video.title}</h3>
              <ExternalLink size={17} aria-hidden="true"/>
            </div>
          </a>
        </article>)}
      </div>}
    </section>
  </div>;
}
