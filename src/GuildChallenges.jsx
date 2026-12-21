import React, { useEffect, useId, useRef, useState } from 'react';
import { BadgeCheck, CircleDot, Copy, Flame, ScrollText, Share2 } from 'lucide-react';
import { motion, useReducedMotion } from 'framer-motion';
import { brackets, constructionNotes } from './commander-brackets.mjs';
import { canChangeChallenge, challengeKey, challengeKind, challengeStatuses, challengeSummary, challengeTypes, generateChallenge, readChallenges, weeklyType, weekPeriod } from './commander-challenges.mjs';
import { formatPrice } from './CommanderResult.jsx';
import { formatColors, ManaSymbols } from './ManaSymbols.jsx';
import { useLocalCollection } from './useLocalCollection.jsx';

const dateFormat = new Intl.DateTimeFormat('es-MX', { dateStyle: 'medium', timeZone: 'America/Mexico_City' });

function ChallengeEntry({ entry, preview, save, change, symbols, celebrate }) {
  const type = challengeTypes[entry.type];
  const instructions = constructionNotes(entry.result.bracket);
  const [message, setMessage] = useState('');
  const [fallback, setFallback] = useState(false);
  const id = useId();
  const StatusIcon = entry.status === 'completed' ? BadgeCheck : entry.status === 'active' ? CircleDot : ScrollText;

  async function share(useShare) {
    const text = challengeSummary(entry);
    if (useShare && typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: 'Acomodando Cartón · ' + type.name, text });
        setMessage('Resumen compartido.');
        setFallback(false);
        return;
      } catch (error) {
        if (error?.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(text);
      setMessage('Resumen copiado.');
      setFallback(false);
    } catch {
      setFallback(true);
      setMessage('Selecciona el resumen para copiarlo manualmente.');
    }
  }

  return <article className="v6-panel challenge-entry" id={entry.period ? "desafio-semanal-" + entry.period.id : undefined}>
    <h3>{type.name}</h3>
    <p>{type.description}</p>
    <div className="quest-meta">
      <span className="quest-mark quest-status" data-status={preview ? "preview" : entry.status} data-celebrate={celebrate || undefined}>
        <StatusIcon size={15} aria-hidden="true"/> {preview ? 'Por guardar' : challengeStatuses[entry.status]}
      </span>
      <span className="quest-mark quest-difficulty" data-level={type.difficulty}>
        <span className="quest-difficulty-glyph" aria-hidden="true"><i/><i/><i/></span>
        Dificultad {type.difficulty.toLowerCase()}
      </span>
      <time dateTime={entry.createdAt}>{dateFormat.format(new Date(entry.createdAt))}</time>
    </div>
    {entry.period && <p>Periodo semanal: {entry.period.id} a {entry.period.end}</p>}
    <div className="v6-identity"><ManaSymbols letters={entry.result.identity || 'C'} catalog={symbols}/><span>{formatColors(entry.result.identity || 'C')}</span></div>
    <ul className="challenge-commanders">{entry.result.cards.map(card => <li key={card.id}>{card.scryfall ? <a href={card.scryfall} target="_blank" rel="noreferrer">{card.name}</a> : card.name}</li>)}</ul>
    <p><strong>Objetivo:</strong> {type.goal}</p>
    {entry.type === "merchant" && <p><strong>Precio estimado del comandante:</strong> {formatPrice(entry.result.cards[0].price)}</p>}
    <p><strong>Bracket objetivo:</strong> {entry.result.bracket} · {brackets[entry.result.bracket].name}</p>
    <details className="v6-disclosure">
      <summary>Restricciones de construcción</summary>
      <ul>{[...(type.conditions ?? []), ...instructions].map(note => <li key={note}>{note}</li>)}</ul>
      <p>Construye en la identidad indicada y verifica las restricciones con tu lista completa.</p>
    </details>
    <div className="v6-toolbar">
      {preview ? <>
        <button type="button" className="button button-gold" onClick={() => save(entry, 'active')}>Aceptar</button>
        <button type="button" className="button button-ghost" onClick={() => save(entry, 'generated')}>Guardar para después</button>
      </> : <>
        {canChangeChallenge(entry.status, 'active') && <button type="button" className="button button-gold" onClick={() => change(entry, 'active')}>{entry.status === 'abandoned' ? 'Retomar' : 'Aceptar'}</button>}
        {canChangeChallenge(entry.status, 'completed') && <button type="button" className="button button-gold" onClick={() => change(entry, 'completed')}>Completar</button>}
        {canChangeChallenge(entry.status, 'abandoned') && <button type="button" className="button button-ghost" onClick={() => change(entry, 'abandoned')}>Abandonar</button>}
      </>}
      <button type="button" className="button button-ghost" onClick={() => share(false)}><Copy size={15}/> Copiar</button>
      <button type="button" className="button button-ghost" onClick={() => share(true)}><Share2 size={15}/> Compartir</button>
    </div>
    {message && <p role="status">{message}</p>}
    {fallback && <div className="v6-field"><label htmlFor={id}>Resumen del desafío</label><textarea id={id} rows={8} readOnly value={challengeSummary(entry)} onFocus={event => event.target.select()}/></div>}
  </article>;
}

export default function GuildChallenges({ symbols }) {
  const collection = useLocalCollection(challengeKey, challengeKind, readChallenges);
  const [bracket, setBracket] = useState('2');
  const [type, setType] = useState('curse');
  const [draft, setDraft] = useState(null);
  const [completedId, setCompletedId] = useState(null);
  const [loading, setLoading] = useState('');
  const [error, setError] = useState('');
  const reduceMotion = useReducedMotion();
  const period = weekPeriod();
  const currentWeekly = collection.entries.find(entry => entry.period?.id === period.id);
  const weeklyDraft = draft?.period?.id === period.id;

  const pending = useRef(null);
  useEffect(() => () => pending.current?.abort(), []);

  async function generate(weekly) {
    if (pending.current) return;
    const controller = new AbortController();
    pending.current = controller;
    const date = new Date();
    setError('');
    setLoading('Consultando el catálogo…');
    try {
      const { getCommanderPool } = await import("./commander-catalog.mjs");
      const pool = await getCommanderPool((count, total) => setLoading('Cargando catálogo: ' + count + ' de ' + total + ' cartas'), { signal: controller.signal });
      if (controller.signal.aborted) return;
      const entry = generateChallenge(pool, { type, bracket, weekly, date });
      if (!entry) setError('No hay comandantes que cumplan este desafío en el bracket elegido.');
      else setDraft(entry);
    } catch (error) {
      if (!controller.signal.aborted) setError(error.message);
    } finally {
      pending.current = null;
      if (!controller.signal.aborted) setLoading('');
    }
  }

  function save(entry, status) {
    if (collection.update(previous => previous.some(item => item.id === entry.id) ? previous : [{ ...entry, status }, ...previous])) {
      setDraft(null);
    }
  }

  function change(entry, status) {
    const saved = collection.update(previous => previous.map(item => item.id === entry.id && canChangeChallenge(item.status, status) ? { ...item, status } : item));
    if (saved && status === 'completed') setCompletedId(entry.id);
  }

  return <section className="section-wrap quests-section v6-section" id="misiones">
    <div className="section-heading compact"><h2>El destino <em>del gremio</em></h2><p>Invoca un reto de construcción y guarda tu progreso en este navegador.</p></div>
    <div className="v6-challenge-controls">
      <div className="v6-panel">
        <h3><ScrollText size={19} aria-hidden="true"/> Generar desafío</h3>
        <div className="v6-filter-grid">
          <label>Desafío<select disabled={Boolean(loading)} value={type} onChange={event => setType(event.target.value)}>
            {Object.entries(challengeTypes).map(([key, option]) => <option key={key} value={key}>{option.name}</option>)}
          </select></label>
          <label>Bracket objetivo<select disabled={Boolean(loading)} value={bracket} onChange={event => setBracket(event.target.value)}>
            {Object.entries(brackets).map(([key, option]) => <option key={key} value={key}>{key} · {option.name}</option>)}
          </select></label>
        </div>
        <p>{challengeTypes[type].description}</p>
        <button type="button" className="button button-gold" disabled={Boolean(loading)} onClick={() => generate(false)}>Generar desafío</button>
      </div>
      <div className="v6-panel">
        <Flame size={22} aria-hidden="true"/>
        <h3>Desafío semanal</h3>
        <p>{challengeTypes[weeklyType(period)].name} · {period.id} a {period.end}</p>
        {currentWeekly ? <a className="text-link" href={"#desafio-semanal-" + currentWeekly.period.id}>Ver desafío guardado</a> : weeklyDraft
          ? <a className="text-link" href="#desafio-generado">Ver desafío generado</a>
          : <button type="button" className="button button-ghost" disabled={Boolean(loading)} onClick={() => generate(true)}>Generar desafío semanal</button>}
      </div>
    </div>
    {loading && <p role="status">{loading}</p>}
    {(error || collection.error) && <p className="v6-error" role="alert">{error || collection.error}</p>}
    {draft && <motion.div id="desafio-generado" key={draft.id} initial={reduceMotion ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
      <ChallengeEntry entry={draft} preview save={save} symbols={symbols}/>
    </motion.div>}
    <div id="desafios-guardados">
      <h3>Desafíos guardados</h3>
      {collection.entries.length ? <div className="v6-challenge-list">
        {collection.entries.map(entry => <ChallengeEntry key={entry.id} entry={entry} change={change} symbols={symbols} celebrate={completedId === entry.id}/>)}
      </div> : <p>Todavía no hay desafíos guardados.</p>}
    </div>
  </section>;
}
