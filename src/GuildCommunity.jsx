import React, { useEffect, useRef, useState } from 'react';
import { ExternalLink, Instagram, Youtube } from 'lucide-react';
import { readCard } from './commander-cards.mjs';
import { requestScryfall } from './scryfall-request.mjs';
import { members } from './community-members.mjs';
import { tavernDecklists, weeklyCommander } from './community-config.mjs';
import { mediaLinks } from './channel-videos.mjs';
import { formatColors, ManaSymbols } from './ManaSymbols.jsx';

function safeDeckUrl(value) {
  if (!value) return null;
  try {
    const url = new URL(value);
    return (url.protocol === 'https:' || url.protocol === 'http:') && !url.username && !url.password ? url.href : null;
  } catch {
    return null;
  }
}

function CardIdentity({ identity, symbols }) {
  const colors = identity || 'C';
  return <span className="tavern-card-identity"><ManaSymbols letters={colors} catalog={symbols}/>{formatColors(colors)}</span>;
}

const editor = members.find(member => member.id === weeklyCommander?.recommendedBy);
const weeklyPrintingId = weeklyCommander?.scryfallId;
const weeklyConfigured = editor && typeof weeklyPrintingId === 'string' &&
  /^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i.test(weeklyPrintingId);

function WeeklyCommander({ symbols }) {
  const section = useRef(null);
  const [visible, setVisible] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState({ phase: 'loading' });

  useEffect(() => {
    if (!weeklyConfigured) return;
    if (typeof IntersectionObserver !== 'function') {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        setVisible(true);
        observer.disconnect();
      }
    }, { rootMargin: '260px' });
    observer.observe(section.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!visible) return;
    let active = true;
    async function load() {
      try {
        const response = await requestScryfall('https://api.scryfall.com/cards/' + weeklyPrintingId);
        if (!response.ok) throw new Error('Scryfall no respondió');
        const raw = await response.json();
        if (raw.id?.toLowerCase() !== weeklyPrintingId.toLowerCase()) throw new Error('Impresión inesperada');
        const card = readCard(raw);
        if (!card.legal || !card.standard) throw new Error('Carta no elegible como comandante');
        if (active) setResult({ phase: 'ready', card, name: raw.flavor_name || card.name });
      } catch {
        if (active) setResult({ phase: 'error' });
      }
    }
    load();
    return () => { active = false; };
  }, [visible, attempt]);

  function retry() {
    setResult({ phase: 'loading' });
    setAttempt(previous => previous + 1);
  }

  const card = result.card;
  return <section className="guild-community-block guild-weekly" ref={section} aria-labelledby="comandante-de-la-semana">
    <h2 id="comandante-de-la-semana">Comandante <em>de la semana</em></h2>
    {!weeklyConfigured ? <p className="guild-community-empty">Aún no hay un comandante recomendado para esta semana.</p>
      : <article className="guild-weekly-card">
        {card?.faces[0]?.image && <img src={card.faces[0].image} alt={'Carta ' + result.name} width="488" height="680" loading="lazy" decoding="async"/>}
        <div className="guild-weekly-copy">
          {card ? <>
            <p className="guild-weekly-by">Recomendado por {editor.name}</p>
            <h3>{result.name}</h3>
            <CardIdentity identity={card.identity} symbols={symbols}/>
            {weeklyCommander.description && <p>{weeklyCommander.description}</p>}
            {weeklyCommander.strategy && <p><strong>Estrategia</strong> {weeklyCommander.strategy}</p>}
            {Array.isArray(weeklyCommander.recommendations) && weeklyCommander.recommendations.length > 0 && <ul>{weeklyCommander.recommendations.map((tip, index) => <li key={index}>{tip}</li>)}</ul>}
            {card.scryfall && <a className="text-link" href={card.scryfall} target="_blank" rel="noreferrer">Ver en Scryfall <ExternalLink size={15} aria-hidden="true"/></a>}
          </> : <>
            <p role="status">{result.phase === 'error' ? 'No se pudo consultar el comandante en Scryfall.' : 'Consultando el comandante en Scryfall…'}</p>
            {result.phase === 'error' && <button type="button" className="button button-ghost" onClick={retry}>Reintentar</button>}
          </>}
        </div>
      </article>}
  </section>;
}

function TavernDecks({ symbols }) {
  return <section className="guild-community-block" aria-labelledby="mazos-de-la-taberna">
    <h2 id="mazos-de-la-taberna">Los mazos <em>de la taberna</em></h2>
    <div className="guild-deck-grid">
      {members.map(({ id, name, printing }) => {
        const url = safeDeckUrl(tavernDecklists[id]);
        return <article className={'guild-deck guild-deck-' + id} key={id}>
          <img src={printing.image} alt={'Carta ' + (printing.title ?? printing.name)} width="488" height="680" loading="lazy" decoding="async"/>
          <div className="guild-deck-copy">
            <h3>{name}</h3>
            <p>{printing.title ?? printing.name}</p>
            <CardIdentity identity={printing.identity} symbols={symbols}/>
            {url ? <a className="button button-gold" href={url} target="_blank" rel="noreferrer">
              Consultar mazo <ExternalLink size={15} aria-hidden="true"/>
            </a> : <small>Enlace al mazo pendiente.</small>}
          </div>
        </article>;
      })}
    </div>
  </section>;
}

function GuildVoice() {
  return <section className="guild-community-block" aria-labelledby="voz-del-gremio">
    <h2 id="voz-del-gremio">La voz <em>del gremio</em></h2>
    <div className="guild-voice-actions">
      <a href={mediaLinks.youtube + '/posts'} className="guild-summon" target="_blank" rel="noreferrer">
        <Youtube size={19} aria-hidden="true"/> Participar en encuestas
      </a>
      <a href={mediaLinks.instagram} className="button button-ghost" target="_blank" rel="noreferrer">
        <Instagram size={18} aria-hidden="true"/> Sugerir retos, comandantes o episodios
      </a>
    </div>
  </section>;
}

export default function GuildCommunity({ symbols }) {
  return <>
    <WeeklyCommander symbols={symbols}/>
    <TavernDecks symbols={symbols}/>
    <GuildVoice/>
  </>;
}
