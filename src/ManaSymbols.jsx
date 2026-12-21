import React, { useState } from 'react';
import { parseManaText, symbolUri, symbolLabel } from './mana.mjs';

export const colorNames = { W:'Blanco', U:'Azul', B:'Negro', R:'Rojo', G:'Verde', C:'Incolora' };
export const formatColors = letters => [...letters].map(letter => colorNames[letter] || letter).join(' · ');
function ManaIcon({token, catalog}) {
  const [failedUri, setFailedUri] = useState(null);
  const uri = symbolUri(token, catalog);
  const label = symbolLabel(token);
  return <span className="mana-icon" title={label}>
    {uri && failedUri!==uri ? <img src={uri} alt={label} width="30" height="30" onError={()=>setFailedUri(uri)}/> : <span className="mana-fallback" aria-label={label}>{token.slice(1,-1)}</span>}
  </span>;
}
export function ManaSymbols({letters, catalog}) {
  return <span className="combo-symbols">{[...letters].map(letter => <ManaIcon key={letter} token={`{${letter}}`} catalog={catalog}/>)}</span>;
}
export function ManaText({value, catalog, inline=false}) {
  return <span className={inline?'mana-inline':'mana-cost'}>{parseManaText(value).map((part,i) => part.kind==='symbol' ? <ManaIcon key={i} token={part.text} catalog={catalog}/> : <React.Fragment key={i}>{part.text}</React.Fragment>)}</span>;
}
