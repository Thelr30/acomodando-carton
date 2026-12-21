import React from 'react';
import { BookOpen, Compass, ExternalLink, ShieldCheck } from 'lucide-react';
import { brackets } from './commander-brackets.mjs';
import { glossaryFor, glossarySource } from './commander-glossary.mjs';

export function ResultBadges({ bracket, historical }) {
  return <div className="result-badges">
    <span className="result-badge legality-badge"><ShieldCheck size={15} aria-hidden="true"/>{historical ? 'Legal al registrar la tirada' : 'Legal en Commander'}</span>
    <span className="result-badge bracket-badge-text"><Compass size={15} aria-hidden="true"/>Bracket objetivo {bracket} · {brackets[bracket].name}</span>
  </div>;
}

export function CardGlossary({ oracle }) {
  const terms = glossaryFor(oracle);
  if (!terms.length) return null;
  return <details className="card-glossary">
    <summary><BookOpen size={15} aria-hidden="true"/> Glosario de esta cara</summary>
    <dl>{terms.map(({ term, name, rule, text }) => <div key={term}>
      <dt>{name} <span lang="en">{term}</span></dt>
      <dd>{text} <small>Regla {rule}</small></dd>
    </div>)}</dl>
    <a className="text-link" href={glossarySource} target="_blank" rel="noreferrer">Reglas completas de Wizards <ExternalLink size={13} aria-hidden="true"/></a>
  </details>;
}

export function DeckResources() {
  return <div className="deck-resources">
    <strong>Construir un mazo</strong>
    <a className="text-link" href="https://archidekt.com/sandbox" target="_blank" rel="noreferrer">Editor de Archidekt <ExternalLink size={13} aria-hidden="true"/></a>
    <a className="text-link" href="https://moxfield.com/decks/public" target="_blank" rel="noreferrer">Explorar mazos en Moxfield <ExternalLink size={13} aria-hidden="true"/></a>
  </div>;
}
