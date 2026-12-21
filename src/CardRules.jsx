import React, { useEffect, useId, useRef, useState } from 'react';
import { BookOpen, Copy, ExternalLink, LoaderCircle } from 'lucide-react';
import { cardTranslations } from './card-translations.mjs';
import { ManaText } from './ManaSymbols.jsx';
import { CardGlossary } from './CommanderResources.jsx';

export function LanguageChoice({ label, accessibleLabel, value, onChange }) {
  return <label className="card-language-choice">
    <span>{label}</span>
    <select aria-label={accessibleLabel} value={value} onChange={event => onChange(event.target.value)}>
      <option value="en">English</option>
      <option value="es">Español</option>
    </select>
  </label>;
}

export default function CardRules({ card, faceIndex, language, symbols, onLanguageChange }) {
  const id = useId();
  const face = card.faces[faceIndex];
  const [translation, setTranslation] = useState({ kind: 'loading' });
  const [printError, setPrintError] = useState(false);
  const [progress, setProgress] = useState(null);
  const [copied, setCopied] = useState('');
  const [manualCopy, setManualCopy] = useState(false);
  const generation = useRef(0);
  const hasText = Boolean(face.oracle.trim());

  useEffect(() => {
    const request = ++generation.current;
    if (language === 'es' && hasText) {
      setTranslation({ kind: 'loading' });
      setPrintError(false);
      setProgress(null);
      (async () => {
        let printed;
        try {
          printed = await cardTranslations.findPrinted(card, faceIndex);
        } catch {
          if (generation.current === request) setPrintError(true);
        }
        if (generation.current !== request) return;
        const result = printed ?? await cardTranslations.translateLocal(card, faceIndex, {
          onProgress: percent => { if (generation.current === request) setProgress(percent); }
        });
        if (generation.current === request) setTranslation(result);
      })();
    }
    return () => { generation.current++; };
  }, [card, faceIndex, hasText, language]);

  function activateTranslation() {
    setProgress(null);
    setTranslation({ kind: 'loading' });
    const request = ++generation.current;
    cardTranslations.translateLocal(card, faceIndex, {
      interactive: true,
      onProgress: percent => { if (generation.current === request) setProgress(percent); }
    }).then(result => { if (generation.current === request) setTranslation(result); });
  }

  async function copyOracle() {
    try {
      await navigator.clipboard.writeText(face.oracle);
      setCopied('Texto Oracle copiado.');
    } catch {
      setManualCopy(true);
      setCopied('Selecciona el texto para copiarlo manualmente.');
    }
  }

  const spanish = language === 'es' && hasText;
  const translated = spanish && (translation.kind === 'printed' || translation.kind === 'machine');
  const original = <p lang={hasText ? "en" : undefined}><ManaText value={face.oracle || 'Texto de reglas no disponible.'} catalog={symbols} inline/></p>;
  return <section className="commander-oracle rules-translation" aria-labelledby={id}>
    <header className="rules-heading">
      <h4 id={id}><BookOpen size={16} aria-hidden="true"/> Habilidades de la carta</h4>
      {onLanguageChange && <LanguageChoice label="Idioma de esta carta" accessibleLabel={'Idioma de ' + face.name} value={language} onChange={onLanguageChange}/>}
    </header>
    {spanish && translation.kind === 'loading' && <p className="translation-status" role="status">
      <LoaderCircle size={17} className="spin" aria-hidden="true"/>
      {progress === null ? 'Buscando el texto en español…' : 'Preparando el traductor del navegador: ' + progress + '%'}
    </p>}
    {translated && <div className="translation-text">
      <span className="translation-badge">{translation.kind === 'printed' ? 'Texto oficial impreso en español' : 'Traducción automática del navegador'}</span>
      {translation.kind === 'printed' ? <>
        <p className="translation-note">Puede diferir del texto Oracle actualizado por correcciones posteriores.</p>
        {(translation.title || translation.set) && <p className="translation-edition">{[translation.title, translation.set].filter(Boolean).join(' · ')} {translation.url && <a href={translation.url} target="_blank" rel="noreferrer">Ver impresión <ExternalLink size={13} aria-hidden="true"/></a>}</p>}
        {translation.type && <p className="translation-edition" lang="es">{translation.type}</p>}
      </> : <p className="translation-note">Versión orientativa. Para consultas de reglas, usa el texto Oracle original.</p>}
      <div className="oracle-panel"><p lang="es"><ManaText value={translation.text} catalog={symbols} inline/></p></div>
    </div>}
    {spanish && (translation.kind === 'activation' || translation.kind === 'unavailable') && <div className="translation-fallback">
      <p>{printError ? 'No se pudo verificar la impresión en español.' : 'Scryfall no ofrece texto impreso en español para esta cara.'}</p>
      {translation.kind === 'activation' && <p>El navegador necesita iniciar la descarga del modelo de traducción.</p>}
      {translation.kind === 'unavailable' && <p>La traducción integrada no está disponible en este navegador o dispositivo.</p>}
      <div className="translation-actions">
        {translation.kind === 'activation' && <button type="button" className="button button-gold" onClick={activateTranslation}>Traducir en el navegador</button>}
        <button type="button" className="button button-ghost" onClick={copyOracle}><Copy size={15} aria-hidden="true"/> Copiar Oracle</button>
        <a className="button button-ghost" href={'https://translate.google.com/?' + new URLSearchParams({ sl: 'en', tl: 'es', text: face.oracle, op: 'translate' })}
          target="_blank" rel="noreferrer">Abrir traductor externo <ExternalLink size={14} aria-hidden="true"/></a>
      </div>
      {copied && <p role="status">{copied}</p>}
      {manualCopy && <label className="translation-copy">Texto para copiar<textarea readOnly value={face.oracle} rows={5} onFocus={event => event.target.select()}/></label>}
    </div>}
    {translated ? <details className="oracle-original">
      <summary>Ver texto Oracle original en inglés</summary>
      <div className="oracle-panel">{original}</div>
    </details> : <div className="oracle-panel oracle-original">
      <h5>Texto Oracle original</h5>{original}
    </div>}
    {hasText && <CardGlossary oracle={face.oracle}/>}
  </section>;
}
