import React, { useEffect, useId, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, ExternalLink, Play } from 'lucide-react';
import { desacomodandoLogo } from './EditorialArtwork.jsx';
import { officialSeries, shortsPage, videoUrl } from './channel-videos.mjs';
import { tavernAnnouncement } from './tavern-announcement.mjs';

export function LatestEpisode({ video }) {
  if (!video) return null;
  const description = video.description?.trim();
  const preview = description?.split(/\n\s*\n/, 1)[0];
  const hasMore = description && (description !== preview || description.length > 270);
  const excerpt = preview?.length > 270 ? preview.slice(0, 270).replace(/\s+\S*$/, '') + '…' : preview;
  return <section className="media-block latest-episode" aria-labelledby="ultimo-episodio">
    <a className="episode-art" href={videoUrl(video.id)} target="_blank" rel="noreferrer" aria-label={'Reproducir ' + video.title + ' en YouTube'}>
      <img src={video.thumbnail} alt="" width="640" height="360" loading="lazy" decoding="async"/>
      <span className="media-play" aria-hidden="true"><Play size={23} fill="currentColor"/></span>
    </a>
    <div className="episode-copy">
      <h3 id="ultimo-episodio">Último episodio</h3>
      <h4>{video.title}</h4>
      {excerpt && <p>{excerpt}</p>}
      {hasMore && <details className="episode-description">
        <summary>Descripción completa</summary>
        <p>{description}</p>
      </details>}
      <a className="guild-summon" href={videoUrl(video.id)} target="_blank" rel="noreferrer">
        Ver episodio <ExternalLink size={16} aria-hidden="true"/>
      </a>
    </div>
  </section>;
}

export function ChannelShorts({ shorts }) {
  const rail = useRef(null);
  const railId = useId();
  const [edges, setEdges] = useState({ back: false, ahead: false });

  useEffect(() => {
    const element = rail.current;
    if (!element) return;
    function update() {
      const back = element.scrollLeft > 1;
      const ahead = element.scrollLeft + element.clientWidth < element.scrollWidth - 1;
      setEdges(previous => previous.back === back && previous.ahead === ahead ? previous : { back, ahead });
    }
    const resize = new ResizeObserver(update);
    resize.observe(element);
    element.addEventListener('scroll', update, { passive: true });
    update();
    return () => {
      resize.disconnect();
      element.removeEventListener('scroll', update);
    };
  }, [shorts.length]);

  function move(direction) {
    const element = rail.current;
    const card = element.firstElementChild;
    const step = card?.nextElementSibling ? card.nextElementSibling.offsetLeft - card.offsetLeft : element.clientWidth;
    element.scrollBy({ left: direction * Math.max(step, 1) });
  }

  if (!shorts.length) return <div className="media-block"><a className="text-link" href={shortsPage} target="_blank" rel="noreferrer">
    Ver Shorts oficiales <ExternalLink size={15} aria-hidden="true"/>
  </a></div>;

  return <section className="media-block" aria-labelledby="carton-en-corto">
    <header className="media-section-heading">
      <h3 id="carton-en-corto">Cartón en corto</h3>
      <div className="shorts-controls" role="group" aria-label="Controles de Cartón en corto">
        <button type="button" className="icon-button" aria-label="Shorts anteriores" aria-controls={railId}
          disabled={!edges.back} onClick={() => move(-1)}><ChevronLeft size={22} aria-hidden="true"/></button>
        <button type="button" className="icon-button" aria-label="Shorts siguientes" aria-controls={railId}
          disabled={!edges.ahead} onClick={() => move(1)}><ChevronRight size={22} aria-hidden="true"/></button>
      </div>
    </header>
    <ul id={railId} ref={rail} className="shorts-rail" tabIndex={0} aria-label="Shorts del canal"
      onKeyDown={event => {
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
          event.preventDefault();
          move(event.key === 'ArrowLeft' ? -1 : 1);
        }
      }}>
      {shorts.map(short => <li key={short.id}>
        <a href={'https://www.youtube.com/shorts/' + short.id} target="_blank" rel="noreferrer">
          <div className="short-cover">
            <img src={short.thumbnail} alt="" width="405" height="720" loading="lazy" decoding="async"/>
            <span className="media-play" aria-hidden="true"><Play size={19} fill="currentColor"/></span>
          </div>
          <h4>{short.title}</h4>
        </a>
      </li>)}
    </ul>
    <a className="text-link media-more" href={shortsPage} target="_blank" rel="noreferrer">Ver todos los Shorts <ExternalLink size={15} aria-hidden="true"/></a>
  </section>;
}

export function OfficialSeries() {
  return <section className="media-block" aria-labelledby="series-oficiales">
    <h3 id="series-oficiales">Series oficiales</h3>
    <div className="official-series-grid">{officialSeries.map(series => <a className={'official-series series-tint-' + series.theme}
      key={series.id} href={'https://www.youtube.com/playlist?list=' + series.id} target="_blank" rel="noreferrer">
      <img className="series-cover" src={series.thumbnail} alt="" width="480" height="270" loading="lazy" decoding="async"/>
      <div className="series-caption">
        {series.theme === 'desacomodando' && <img src={desacomodandoLogo} width="35" height="35" alt="" loading="lazy" decoding="async"/>}
        <h4>{series.name}</h4><ExternalLink size={16} aria-hidden="true"/>
      </div>
    </a>)}</div>
  </section>;
}

const announcementDate = new Intl.DateTimeFormat('es-MX', { dateStyle: 'long', timeZone: 'UTC' });

export function TavernAnnouncement() {
  if (!tavernAnnouncement || tavernAnnouncement.active === false) return null;
  const { title, image, description, date, url } = tavernAnnouncement;
  const dateValue = new Date(date ?? "");
  return <section className="media-block tavern-announcement" aria-labelledby="proximamente">
    {image && <img src={image} alt="" loading="lazy" decoding="async"/>}
    <div>
      <h3 id="proximamente">Próximamente en la taberna</h3>
      <h4>{title}</h4>
      {Number.isFinite(dateValue.getTime()) && <time dateTime={date}>{announcementDate.format(dateValue)}</time>}
      <p>{description}</p>
      {url && <a className="text-link" href={url}>Más información <ExternalLink size={15} aria-hidden="true"/></a>}
    </div>
  </section>;
}
