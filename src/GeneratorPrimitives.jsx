import React from 'react';
import { strategies } from './commander-strategies.mjs';

const manaPalette = {
  W: '231 200 126', U: '112 164 214', B: '173 136 201',
  R: '211 118 101', G: '128 169 112', C: '176 169 189'
};

export function manaAccent(letters) {
  return {
    '--mana-start': manaPalette[letters[0]] ?? manaPalette.C,
    '--mana-end': manaPalette[letters.at(-1)] ?? manaPalette.C
  };
}

export function SegmentedControl({ name, legend, options, value, onChange, disabled, className }) {
  return <fieldset className={'segmented-control ' + className} disabled={disabled}>
    <legend className="control-label">{legend}</legend>
    <div className="segment-options">
      {Object.entries(options).map(([key, label]) => <label key={key} className="segment-option">
        <input type="radio" name={name} value={key} checked={value === key} onChange={onChange}/>
        <span className="segment-label">{label}</span>
      </label>)}
    </div>
  </fieldset>;
}

export function StrategyTags({ values, fallback }) {
  return <div className="strategy-list">
    <strong>Estrategias sugeridas</strong>
    {values.length ? <ul className="strategy-tags">
      {values.map(key => <li key={key}>{strategies[key][0]}</li>)}
    </ul> : <p>{fallback}</p>}
  </div>;
}
