import React, { useEffect, useId, useRef, useState } from 'react';
import { AnimatePresence, motion, useAnimationControls, useReducedMotion } from 'framer-motion';
import { CheckCircle2, ChevronDown, CircleAlert, Copy, Dices, ExternalLink, Heart, LoaderCircle, Maximize2, RefreshCw, ScrollText, Share2, Sparkles, Star, WandSparkles, X } from 'lucide-react';
import BracketRecommendation from './BracketRecommendation.jsx';
import CardRules, { LanguageChoice } from './CardRules.jsx';
import { DeckResources, ResultBadges } from './CommanderResources.jsx';
import { makeSharedUrl } from './shared-commander.mjs';
import { readCardLanguage, saveCardLanguage } from './card-translations.mjs';
import { manaAccent, StrategyTags } from './GeneratorPrimitives.jsx';
import { brackets } from './commander-brackets.mjs';
import { identityOf, mechanics } from './commander-cards.mjs';
import { estimatedTotal, rarities } from './commander-filters.mjs';
import { strategies } from './commander-strategies.mjs';
import { colorNames, formatColors, ManaSymbols, ManaText } from './ManaSymbols.jsx';

const currency = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'USD', currencyDisplay: 'code' });
export const formatPrice = cents => currency.format(cents / 100);

function ResultDrawer({ title, children, className = '' }) {
  return <details className={'generator-drawer ' + className}>
    <summary>{title} <ChevronDown size={16} aria-hidden="true"/></summary>
    <div className="drawer-content">{children}</div>
  </details>;
}

function CardArtwork({ face }) {
  const viewer = useRef(null);
  const trigger = useRef(null);
  const [imageFailed, setImageFailed] = useState(false);
  const title = useId();
  const alt = 'Carta ' + face.name;
  if (!face.image || imageFailed) {
    return <div className="result-emblem" role="img" aria-label="Imagen no disponible"><WandSparkles size={35} aria-hidden="true"/></div>;
  }
  return <>
    <button type="button" ref={trigger} className="commander-image-link card-zoom-trigger"
      aria-label={'Ampliar imagen de ' + face.name} aria-haspopup="dialog" onClick={() => viewer.current.showModal()}>
      <img className="commander-image" src={face.image} alt={alt} width="488" height="680" decoding="async" onError={() => setImageFailed(true)}/>
      <span className="card-zoom-icon" aria-hidden="true"><Maximize2 size={16}/></span>
    </button>
    <dialog ref={viewer} className="card-viewer" aria-labelledby={title} onClose={() => trigger.current?.focus({ preventScroll: true })}>
      <header><h4 id={title}>{face.name}</h4>
        <button type="button" className="icon-button" aria-label="Cerrar imagen" onClick={() => viewer.current.close()}><X size={20}/></button>
      </header>
      <img src={face.image} alt={alt} loading="lazy"/>
    </dialog>
  </>;
}

function InvocationSparkles({ result }) {
  const animation = useAnimationControls();
  useEffect(() => {
    animation.set({ opacity: 0, x: -4, y: 3 });
    animation.start({ opacity: [0, .82, .35, 0], x: 4, y: -5, transition: { duration: .55, ease: "easeOut" } });
    return () => animation.stop();
  }, [animation, result]);
  return <motion.span className="invocation-sparks" aria-hidden="true" initial={{ opacity: 0 }} animate={animation}>
    <Sparkles size={19}/><Star size={8}/><Star size={6}/>
  </motion.span>;
}

function DossierStats({ card, face, identity, symbols }) {
  const rarity = ['common', 'uncommon', 'rare', 'mythic', 'special', 'bonus'].includes(card.rarity) ? card.rarity : undefined;
  const rarityLabel = rarities[card.rarity] ?? ({ special: 'Especial', bonus: 'Adicional' })[card.rarity] ?? 'No disponible';
  return <section className="dossier-stats">
    <h4><ScrollText size={16} aria-hidden="true"/> Datos de la carta</h4>
    <dl>
      <div className="dossier-identity"><dt>Identidad de color</dt><dd><ManaSymbols letters={identity} catalog={symbols}/><strong>{formatColors(identity)}</strong></dd></div>
      <div><dt>Coste de maná</dt><dd><ManaText value={face.mana || 'Sin coste indicado'} catalog={symbols}/></dd></div>
      <div><dt>Valor de maná</dt><dd>{face.manaValue ?? card.manaValue ?? 'No disponible'}</dd></div>
      {face.power != null && face.toughness != null && <div><dt>Fuerza / resistencia</dt><dd>{face.power}/{face.toughness}</dd></div>}
      {face.loyalty != null && <div><dt>Lealtad</dt><dd>{face.loyalty}</dd></div>}
      <div><dt>Rareza</dt><dd><span className="dossier-rarity" data-rarity={rarity}>{rarityLabel}</span></dd></div>
      <div><dt>Edición</dt><dd>{card.set || 'No disponible'}</dd></div>
      <div><dt>Precio estimado</dt><dd>{card.price === null ? 'No disponible' : formatPrice(card.price)}</dd></div>
      {card.rank != null && <div><dt>Rango EDHREC</dt><dd>{card.rank}</dd></div>}
    </dl>
    <p className="result-explanation">Estimación de Scryfall para la edición mostrada.</p>
  </section>;
}

export function CardDetails({ card, choice, symbols, inlineDetails, toolbar, bracket, historical, language, onLanguageChange }) {
  const [selectedFace, setSelectedFace] = useState(0);
  const face = card.faces[selectedFace];
  const identity = identityOf(card.identity, choice) || 'C';
  const additional = <>
    <dl className="commander-details commander-extra-details">
      <div className="commander-card-type"><dt>Tipo de carta</dt><dd>{face.type || 'No disponible'}</dd></div>
      <div><dt>Rareza</dt><dd>{rarities[card.rarity] ?? card.rarity ?? 'No disponible'}</dd></div>
      <div><dt>Edición</dt><dd>{card.set || 'No disponible'}</dd></div>
      <div><dt>Precio estimado</dt><dd>{card.price === null ? 'No disponible' : formatPrice(card.price)}</dd></div>
      <div><dt>Rango EDHREC</dt><dd>{card.rank ?? 'No disponible'}</dd></div>
    </dl>
    <p className="result-explanation">Estimación de Scryfall para la edición mostrada.</p>
    <p className="result-explanation"><strong>Estrategias sugeridas:</strong> {card.strategies.length
      ? card.strategies.map(key => strategies[key][0]).join(' · ') : 'Todavía no hay una estrategia sugerida para esta carta.'}</p>
  </>;
  const oracle = <div className="oracle-panel"><p><ManaText value={face.oracle || 'Texto de reglas no disponible.'} catalog={symbols} inline/></p></div>;
  return <article className="v5-card" style={inlineDetails ? manaAccent(identity) : undefined}>
    <header className="commander-card-heading">
      {toolbar}
      <h3>{card.name}</h3>
      {inlineDetails && <div className="dossier-heading-meta">
        {face.type && <p>{face.type}</p>}
        {toolbar && <ResultBadges bracket={bracket} historical={historical}/>}
      </div>}
      {card.faces.length > 1 && <fieldset className="face-switch">
        <legend>Caras de la carta</legend>
        {card.faces.map((item, index) => <button type="button" key={index} className="button button-ghost"
          aria-pressed={selectedFace === index} aria-label={'Cara ' + (index + 1) + ': ' + item.name} title={item.name}
          onClick={() => setSelectedFace(index)}>Cara {index + 1}</button>)}
      </fieldset>}
    </header>
    <div className="commander-card-media"><CardArtwork key={face.image || face.name} face={face}/></div>
    <div className="commander-card-body">
      {inlineDetails ? <DossierStats card={card} face={face} identity={identity} symbols={symbols}/>
        : <dl className="commander-details commander-key-details">
        <div className="identity-detail"><dt>Identidad de color</dt><dd><ManaSymbols letters={identity} catalog={symbols}/><strong>{formatColors(identity)}</strong></dd></div>
        <div><dt>Coste de maná</dt><dd><ManaText value={face.mana || 'Sin coste indicado'} catalog={symbols}/></dd></div>
        <div><dt>Valor de maná</dt><dd>{card.manaValue ?? 'No disponible'}</dd></div>
      </dl>}
      {choice && <p className="result-explanation">Color elegido antes de la partida: {colorNames[choice]}.</p>}
      <div className="v5-card-links">
        {card.scryfall && <a className="text-link result-source" href={card.scryfall} target="_blank" rel="noreferrer">Scryfall <ExternalLink size={13}/></a>}
        <a className="text-link result-source" href={card.edhrec || 'https://edhrec.com/commanders'} target="_blank" rel="noreferrer">{card.edhrec ? 'EDHREC' : 'Explorar EDHREC'} <ExternalLink size={13}/></a>
      </div>
      {inlineDetails ? <StrategyTags values={card.strategies} fallback="Todavía no hay una estrategia sugerida. Puedes empezar por la habilidad que más te interese."/>
        : <div className="commander-drawers">
        <ResultDrawer title="Texto Oracle">{oracle}</ResultDrawer>
        <ResultDrawer title="Información adicional">{additional}</ResultDrawer>
      </div>}
    </div>
    {inlineDetails && <CardRules key={selectedFace} card={card} faceIndex={selectedFace} language={language}
      symbols={symbols} onLanguageChange={onLanguageChange}/>}
  </article>;
}

export function CommanderResult({ areaRef, result, symbols, inlineDetails, loading, status, hasError, backdrop, invocation, onRoll, isFavorite, onFavorite, favoriteError, onConsultForge }) {
  const reduceMotion = useReducedMotion();
  const [feedback, setFeedback] = useState(null);
  const [language, setLanguage] = useState(readCardLanguage);
  const [cardLanguage, setCardLanguage] = useState({});
  function changeLanguage(value) {
    setLanguage(value);
    setCardLanguage({});
    saveCardLanguage(value);
  }
  const pair = result?.mechanic && mechanics[result.mechanic];
  const total = result && estimatedTotal(result.cards);
  const names = result?.cards.map(card => card.name).join(' + ');
  function confirm(message, manual) { setFeedback({ result, message, manual }); }
  async function copyNames() {
    try {
      await navigator.clipboard.writeText(names);
      confirm(pair ? 'Nombres copiados.' : 'Nombre copiado.');
    } catch {
      confirm('Selecciona los nombres para copiarlos.', names);
    }
  }

  async function shareRoll() {
    let url;
    try {
      url = makeSharedUrl(result);
      if (typeof navigator.share === 'function') {
        await navigator.share({ title: names + ' · Acomodando Cartón', url });
        confirm('Enlace compartido.');
      } else {
        await navigator.clipboard.writeText(url);
        confirm('Enlace de la tirada copiado.');
      }
    } catch (error) {
      if (error.name === 'AbortError') return;
      if (url) confirm('Copia este enlace para compartir la tirada.', url);
      else confirm(error.message || 'No se pudo crear un enlace para esta tirada.');
    }
  }

  function saveFavorite() {
    if (onFavorite(result)) confirm(isFavorite ? 'Quitado de Mi grimorio.' : 'Guardado en Mi grimorio.');
  }

  const toolbar = result && <div className="commander-result-toolbar">
    <div className="result-kicker"><span className="status-dot"/>{pair ? 'Comandantes invocados' : 'Comandante invocado'}
      {inlineDetails && !reduceMotion && <InvocationSparkles result={result}/>}
    </div>
    {inlineDetails && <div className="dossier-language"><LanguageChoice label="Idioma de las habilidades" value={language} onChange={changeLanguage}/></div>}
    <div className="result-actions">
      {onRoll && <button type="button" className="button button-gold" onClick={onRoll} disabled={loading}><RefreshCw size={15}/> Otro destino</button>}
      {onFavorite && <button type="button" className="icon-button favorite-toggle" aria-pressed={Boolean(isFavorite)}
        aria-label="Favorito en Mi grimorio" title={isFavorite ? 'Quitar de Mi grimorio' : 'Guardar en Mi grimorio'}
        onClick={saveFavorite}>
        <motion.span key={isFavorite ? "saved" : "unsaved"} initial={reduceMotion ? false : { scale: 1 }}
          animate={reduceMotion ? { scale: 1 } : { scale: isFavorite ? [1, 1.22, 1] : [1, .88, 1] }} transition={{ duration: reduceMotion ? 0 : .2 }}>
          <Heart size={18} fill={isFavorite ? 'currentColor' : 'none'}/>
        </motion.span>
      </button>}
      {inlineDetails && <button type="button" className="icon-button share-roll" aria-label="Compartir tirada" title="Compartir tirada" onClick={shareRoll}><Share2 size={17}/></button>}
      <button type="button" className="icon-button" onClick={copyNames} aria-label={pair ? 'Copiar ambos nombres' : 'Copiar nombre'}><Copy size={16}/></button>
      {onConsultForge && <button type="button" className="button button-ghost forge-quote-link" onClick={() => onConsultForge(names)}>Consultar en la Forja</button>}
    </div>
  </div>;
  const recommendation = result?.recommendation &&
    <BracketRecommendation bracket={result.bracket} recommendation={result.recommendation} decorated={inlineDetails}/>;
  const resultState = result ? "revealed" : hasError ? "error" : loading ? "casting" : "idle";
  const showInvocation = inlineDetails && !reduceMotion && !hasError && (loading || result);
  return <div ref={areaRef} className={'result-area' + (result ? '' : ' result-area-idle') + (backdrop ? ' result-area-sanctuary' : '')}
    data-result-state={resultState} style={backdrop ? { '--sanctuary-artwork': `url("${backdrop.src}")` } : undefined}>
    {backdrop && <small className="sanctuary-credit">{backdrop.credit}</small>}
    <span className="generator-sr-only" role="status">{loading ? status : result ? result.cards.map(card => card.name).join(' y ') : ''}</span>
    {showInvocation && <span key={loading ? "casting-" + invocation : result.id + "-" + invocation}
      className={loading ? "invocation-energy invocation-energy-casting" : "invocation-energy invocation-energy-result"} aria-hidden="true"/>}
    <div className="v5-result-inner" aria-busy={loading}>
      <AnimatePresence mode="wait">
        {result ? <motion.div key={result.id} className={pair ? 'commander-result commander-pair-result' : 'commander-result commander-single-result'}
          initial={reduceMotion ? false : { opacity: 0, y: inlineDetails ? 8 : 10 }} animate={{ opacity: 1, y: 0 }}
          exit={reduceMotion ? { opacity: 1 } : { opacity: 0, y: -6 }} transition={{ duration: reduceMotion ? 0 : .24, ease: inlineDetails ? "easeOut" : undefined }}>
          {(!inlineDetails || pair) && toolbar}
          {favoriteError && <p className="v6-error" role="alert">{favoriteError}</p>}
          <div className="roll-feedback" role="status">
            {feedback?.result === result && <p><CheckCircle2 size={15} aria-hidden="true"/>{feedback.message}</p>}
          </div>
          {feedback?.result === result && feedback.manual && <label className="roll-copy-field">
            Texto para copiar<input readOnly value={feedback.manual} onFocus={event => event.target.select()}/>
          </label>}
          {pair ? <dl className="pair-overview">
            <div className="pair-mechanic"><dt>Mecánica de asociación</dt><dd><strong>{pair[0]}</strong><p>{pair[1]}</p></dd></div>
            <div><dt>Identidad conjunta</dt><dd className="pair-identity"><ManaSymbols letters={result.identity || 'C'} catalog={symbols}/><strong>{formatColors(result.identity || 'C')}</strong></dd></div>
            <div className="pair-legality"><dt>Legalidad</dt><dd>{result.historical ? "Legal al registrar la tirada" : "Legal en Commander"}</dd></div>
            <div className="pair-bracket"><dt>Bracket objetivo</dt><dd>Bracket {result.bracket} · {brackets[result.bracket].name}</dd></div>
            <div><dt>Precio total estimado</dt><dd>{total === null ? 'No disponible' : formatPrice(total)}</dd></div>
          </dl> : !inlineDetails && <p className="result-bracket">Legal en Commander · Bracket {result.bracket} · {brackets[result.bracket].name}</p>}
          {!inlineDetails && recommendation && <ResultDrawer title="Recomendación por bracket" className="bracket-drawer">{recommendation}</ResultDrawer>}
          <div className={'v5-card-grid' + (pair ? ' v5-pair' : '')}>
            {result.cards.map((card, index) => <CardDetails key={card.id} card={card} choice={result.choices[index]} symbols={symbols} inlineDetails={inlineDetails}
              toolbar={inlineDetails && !pair ? toolbar : undefined} bracket={result.bracket} historical={result.historical}
              language={cardLanguage[card.id] ?? language}
              onLanguageChange={pair ? value => setCardLanguage(previous => ({ ...previous, [card.id]: value })) : undefined}/>)}
          </div>
          {inlineDetails && <DeckResources/>}
          {inlineDetails && recommendation}
        </motion.div> : <motion.div className="empty-result" key="empty"
          exit={reduceMotion ? undefined : { opacity: 0 }} transition={{ duration: reduceMotion ? 0 : .14 }}>
          {loading ? <LoaderCircle className="spin" size={30} aria-hidden="true"/>
            : hasError ? <CircleAlert size={30} aria-hidden="true"/>
              : <span className="summoning-dice" aria-hidden="true"><Dices size={64} strokeWidth={1.5}/></span>}
          <h3>{loading ? status : hasError ? 'Tirada sin resultado' : 'Tu comandante aparecerá aquí'}</h3>
          {!loading && !hasError && <p>Lanza los dados con los filtros seleccionados.</p>}
        </motion.div>}
      </AnimatePresence>
    </div>
  </div>;
}
