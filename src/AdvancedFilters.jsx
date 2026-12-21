import React from 'react';
import { ChevronDown } from 'lucide-react';
import { budgets, popularity, rarities } from './commander-filters.mjs';
import { strategies } from './commander-strategies.mjs';

function Select({ label, name, value, onChange, empty, options }) {
  return <label>{label}
    <select name={name} value={value} onChange={onChange}>
      <option value="">{empty}</option>
      {Object.entries(options).map(([key, text]) => <option key={key} value={key}>{text}</option>)}
    </select>
  </label>;
}

export function AdvancedFilters({ filters, onChange, loading }) {
  const select = (name, label, empty, options) => <Select {...{ name, label, empty, options, onChange }} value={filters[name]}/>;
  return <details className="advanced-filters">
    <summary>Filtros avanzados <ChevronDown size={16} aria-hidden="true"/></summary>
    <fieldset className="advanced-grid" disabled={loading}>
      <legend className="generator-sr-only">Filtros avanzados</legend>
      {select('strategy', 'Estrategia', 'Cualquier estrategia', Object.fromEntries(Object.entries(strategies).map(([key, [label]]) => [key, label])))}
      {select('rarity', 'Rareza', 'Cualquier rareza', rarities)}
      {select('popularity', 'Popularidad', 'Cualquier comandante', popularity)}
      {select('budget', 'Presupuesto estimado', 'Sin límite', budgets)}
      <label>Valor de maná mínimo
        <input name="minMana" type="number" min="0" step="any" placeholder="Sin mínimo" value={filters.minMana} onChange={onChange}/>
      </label>
      <label>Valor de maná máximo
        <input name="maxMana" type="number" min="0" step="any" placeholder="Sin límite" value={filters.maxMana} onChange={onChange}/>
      </label>
      {filters.budget === 'custom' && <label>Presupuesto máximo en USD
        <input name="customBudget" type="number" min="0" step="0.01" placeholder="0.00" value={filters.customBudget} onChange={onChange}/>
      </label>}
      <label className="repeat-filter"><input name="avoidRepeats" type="checkbox" checked={filters.avoidRepeats} onChange={onChange}/> Evitar resultados repetidos en esta visita</label>
    </fieldset>
    <div className="filter-help">
      {filters.strategy && <p>{strategies[filters.strategy][1]}</p>}
      <p>En parejas, la identidad combina ambos comandantes. Rareza, valor de maná y rango de EDHREC se comprueban en cada carta. Basta que una carta cumpla la estrategia.</p>
      <p>Popularidad de la carta en EDHREC según Scryfall. Muy popular: 1–1000. Intermedia: 1001–5000. Poco utilizada: desde 5001.</p>
      <p>El presupuesto estima el precio de las cartas mostradas en USD. Para una pareja se suman ambos precios. Se requiere un precio por carta al aplicar un límite.</p>
    </div>
  </details>;
}
