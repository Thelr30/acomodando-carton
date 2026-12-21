import React from 'react';
import { Compass, ExternalLink } from 'lucide-react';
import { StrategyTags } from './GeneratorPrimitives.jsx';
import { brackets } from './commander-brackets.mjs';
import { strategies } from './commander-strategies.mjs';

export default function BracketRecommendation({ bracket, recommendation, decorated }) {
  const { reason, strategies: suggested, features, warnings, win, listed, source } = recommendation;
  return <section className="bracket-recommendation" aria-label="Recomendación por bracket">
    {decorated && <p className="recommendation-label">Recomendación de construcción</p>}
    <h3>{decorated && <Compass size={21} aria-hidden="true"/>}Bracket {bracket} · {brackets[bracket].name}</h3>
    <p>El bracket depende del mazo completo y de cómo piensas jugarlo.</p>
    <div className="bracket-recommendation-grid">
      <div>
        <h4>Heurísticas del texto Oracle</h4>
        <p>{reason}</p>
        {features.length > 0 && <ul>{features.map(feature => <li key={feature}>{feature}</li>)}</ul>}
        {decorated ? <StrategyTags values={suggested} fallback="Puedes partir de las habilidades que mejor encajen con tu idea de mazo."/>
          : <p><strong>Estrategias sugeridas:</strong> {suggested.length ? suggested.map(key => strategies[key][0]).join(' · ') : 'Sin coincidencias en las heurísticas de estrategia.'}</p>}
        <p><strong>Condición de victoria sugerida:</strong> {win}</p>
      </div>
      <div>
        <h4>Expectativas oficiales y revisión del mazo</h4>
        <p><strong>Game Changers en la zona de mando:</strong> {listed.length ? listed.map(card => card.name + ' (' + card.category + ')').join(' · ') : 'Ninguno en la lista vigente.'}</p>
        <ul>{warnings.map(warning => <li key={warning}>{warning}</li>)}</ul>
        <a className="text-link" href={source} target="_blank" rel="noreferrer">Wizards · <time dateTime={recommendation.date}>14 de diciembre de 2026</time> <ExternalLink size={14}/></a>
      </div>
    </div>
  </section>;
}
