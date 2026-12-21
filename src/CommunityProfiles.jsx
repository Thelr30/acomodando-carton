import React, { useEffect, useId, useRef, useState } from 'react';
import { BookOpen, ExternalLink, ImageOff, ScrollText, Sparkles, X } from 'lucide-react';
import { formatColors, ManaSymbols } from './ManaSymbols.jsx';
import { CardDetails } from './CommanderResult.jsx';
import { readCardLanguage } from './card-translations.mjs';
import { fetchMemberCommander, members } from './community-members.mjs';

function MemberProfile({ member, symbols }) {
  const { printing } = member;
  const article = useRef(null);
  const dialog = useRef(null);
  const trigger = useRef(null);
  const titleId = useId();
  const [enabled, setEnabled] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState({ state: 'loading' });
  const [open, setOpen] = useState(false);
  const [language, setLanguage] = useState(readCardLanguage);
  const [failedImage, setFailedImage] = useState(null);
  const image = result.card?.faces[0]?.image || printing.image;

  useEffect(() => {
    if (!('IntersectionObserver' in window)) {
      setEnabled(true);
      return;
    }
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        setEnabled(true);
        observer.disconnect();
      }
    }, { rootMargin: '320px' });
    observer.observe(article.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    fetchMemberCommander(printing).then(card => {
      if (active) setResult({ state: 'ready', card });
    }).catch(() => {
      if (active) setResult({ state: 'error' });
    });
    return () => { active = false; };
  }, [attempt, enabled, printing]);

  function openCommander() {
    setEnabled(true);
    setOpen(true);
    dialog.current.showModal();
  }

  function retry() {
    setResult({ state: 'loading' });
    setAttempt(current => current + 1);
  }

  return <article className={'member-profile member-' + member.id} ref={article}>
    <header className="member-heading">
      <h3>{member.name}</h3>
      <span className="member-color"><ManaSymbols letters={printing.identity} catalog={symbols}/>{formatColors(printing.identity)}</span>
    </header>
    <div className="member-media">
      <img className="member-portrait" src={member.photo} alt={member.alt} width="600" height="800" loading="lazy" decoding="async"/>
      <figure className="member-card">
        {failedImage === image ? <div className="member-image-fallback">
          <ImageOff size={24} aria-hidden="true"/><span>Imagen no disponible</span>
        </div> : <img src={image} alt={'Carta ' + (printing.title ?? printing.name)} width="488" height="680"
          loading="lazy" decoding="async" onError={() => setFailedImage(image)}/>}
        <figcaption>
          <span>Comandante favorito</span>
          <strong>{printing.title ?? printing.name}</strong>
          {printing.title && <small>{printing.name}</small>}
          <small>{printing.edition}</small>
        </figcaption>
      </figure>
    </div>
    <blockquote>«{member.quote}»</blockquote>
    <button type="button" className="button button-gold member-card-trigger" aria-haspopup="dialog"
      ref={trigger} onClick={openCommander}>
      <BookOpen size={18} aria-hidden="true"/> Ver comandante
    </button>
    <dialog className="member-card-dialog" aria-labelledby={titleId} ref={dialog} onClose={() => {
      setOpen(false);
      trigger.current?.focus();
    }}>
      <header className="member-dialog-header">
        <div><h3 id={titleId}>{printing.title ?? printing.name}</h3><p>{printing.edition}</p></div>
        <button type="button" className="icon-button" aria-label="Cerrar ficha" onClick={() => dialog.current.close()}><X size={20}/></button>
      </header>
      {open && (result.card ? <div className="member-card-details">
        <CardDetails card={result.card} choice="" symbols={symbols} inlineDetails language={language} onLanguageChange={setLanguage}/>
      </div> : <div className="member-dialog-status">
        <p role="status">{result.state === 'error' ? 'No se pudo cargar la ficha de Scryfall.' : 'Consultando la impresión en Scryfall…'}</p>
        {result.state === 'error' && <button type="button" className="button button-ghost" onClick={retry}>Reintentar</button>}
        <a className="button button-ghost" href={printing.url} target="_blank" rel="noreferrer">
          Ver impresión en Scryfall <ExternalLink size={15} aria-hidden="true"/>
        </a>
      </div>)}
    </dialog>
  </article>;
}

export function MemberProfiles({ symbols }) {
  return <section className="member-section" aria-labelledby="responsables">
    <h2 id="responsables">Los responsables <em>del desacomodo</em></h2>
    <div className="member-grid">{members.map(member => <MemberProfile key={member.id} member={member} symbols={symbols}/>)}</div>
  </section>;
}

export function ChannelStory() {
  return <section className="channel-story" aria-labelledby="historia">
    <div className="channel-story-crest" aria-hidden="true"><ScrollText size={24}/><Sparkles size={14}/></div>
    <h2 id="historia">Todo comenzó <em>acomodando cartón</em></h2>
    <div className="channel-story-text">
      <p>Acomodando Cartón nació de una simple frase y de una amistad que se formó gracias a Magic: The Gathering.</p>
      <p>Lo que en un principio sería un podcast en el que dos amigos hablarían sobre su pasión por las cartas, poco a poco se convirtió en algo más. Entre partidas, aperturas, anécdotas, jugadas cuestionables y momentos que probablemente nunca debieron salir de la mesa, fuimos construyendo lo que hoy conocemos como Acomodando Cartón.</p>
      <p>Desde el comienzo, nuestro objetivo ha sido el mismo: divertirnos y hacer que quienes nos acompañan también se diviertan. No importa si eres un jugador experimentado, alguien que acaba de descubrir Magic o simplemente disfrutas ver cómo dos amigos intentan sobrevivir a una partida de Commander.</p>
      <p>Aquí siempre habrá un lugar para ti en la mesa.</p>
      <p>Porque al final del día, el cartón nos ha reunido... aunque terminemos desacomodándolo todo.</p>
    </div>
  </section>;
}
