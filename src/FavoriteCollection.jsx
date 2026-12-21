import React, { useRef, useState } from 'react';
import { BookOpen, Download, LibraryBig, Trash2, Upload } from 'lucide-react';
import { useReducedMotion, motion } from 'framer-motion';
import { brackets } from './commander-brackets.mjs';
import { favoriteKind, encodeCollection, mergeFavorites, readFavorites } from './commander-favorites.mjs';
import { colorNames, formatColors, ManaSymbols } from './ManaSymbols.jsx';
import { CommanderResult } from './CommanderResult.jsx';
import { strategies } from './commander-strategies.mjs';

const entryName = entry => entry.result.cards.map(card => card.name).join(' + ');
const dateFormat = new Intl.DateTimeFormat('es-MX', { dateStyle: 'medium' });

function Notes({ entry, onSave }) {
  const [notes, setNotes] = useState(entry.notes);
  return <div className="v6-field">
    <label>Notas personales
      <textarea rows={3} maxLength={3000} placeholder="Ideas para el mazo" value={notes} onChange={event => setNotes(event.target.value)}/>
    </label>
    <button type="button" className="button button-ghost" disabled={notes === entry.notes} onClick={() => onSave(notes)}>Guardar notas</button>
  </div>;
}

export default function FavoriteCollection({ collection, symbols, toggleFavorite, onConsultForge }) {
  const { entries, error, update } = collection;
  const [query, setQuery] = useState('');
  const [color, setColor] = useState('');
  const [strategy, setStrategy] = useState('');
  const [bracket, setBracket] = useState('');
  const [sort, setSort] = useState('date');
  const [selected, setSelected] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);
  const [message, setMessage] = useState('');
  const [fileError, setFileError] = useState('');
  const picker = useRef(null);
  const reduceMotion = useReducedMotion();
  const current = entries.find(entry => entry.id === selected);
  const needle = query.trim().toLocaleLowerCase('es-MX');
  const visible = entries.filter(({ result }) => (
    (!needle || result.cards.some(card => card.name.toLocaleLowerCase('es-MX').includes(needle))) &&
    (!color || (color === 'C' ? !result.identity : result.identity.includes(color))) &&
    (!strategy || result.cards.some(card => card.strategies.includes(strategy))) &&
    (!bracket || result.bracket === bracket)
  )).sort((a, b) => sort === 'name' ? entryName(a).localeCompare(entryName(b), 'es-MX') : b.savedAt.localeCompare(a.savedAt));

  function exportFavorites() {
    const url = URL.createObjectURL(new Blob([encodeCollection(favoriteKind, entries)], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'acomodando-carton-favoritos.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setFileError('');
    setMessage('Exportación preparada.');
  }

  async function importFavorites({ target }) {
    const [file] = target.files;
    target.value = '';
    if (!file) return;
    setMessage('');
    try {
      if (file.size > 5000000) throw new Error('El archivo supera los 5 MB.');
      const incoming = readFavorites(await file.text());
      if (update(previous => mergeFavorites(previous, incoming))) {
        setFileError('');
        setMessage('Importación completada. Se conservaron los favoritos y las notas existentes.');
      }
    } catch (failure) {
      setFileError(failure instanceof SyntaxError ? 'El archivo no es un JSON válido.' : failure.message);
    }
  }

  function clearFavorites() {
    if (update(() => [], { replaceUnreadable: true })) {
      setSelected('');
      setConfirmClear(false);
      setFileError('');
      setMessage('Colección borrada.');
    }
  }

  return <section className="section-wrap v6-section" id="grimorio">
    <div className="section-heading compact"><h2>Mi <em>grimorio</em></h2><p>Guarda tus comandantes y las ideas que quieras llevar a la mesa.</p></div>
    <div className="v6-toolbar">
      <button type="button" className="button button-ghost" onClick={() => picker.current?.click()}><Upload size={16}/> Importar JSON</button>
      <input type="file" accept=".json,application/json" ref={picker} hidden onChange={importFavorites}/>
      <button type="button" className="button button-ghost" onClick={exportFavorites} disabled={!entries.length}><Download size={16}/> Exportar JSON</button>
      <button type="button" className="button button-ghost" onClick={() => setConfirmClear(true)} disabled={!entries.length && !error}><Trash2 size={16}/> Borrar colección</button>
    </div>
    {confirmClear && <div className="v6-notice">
      <p>¿Borrar todos los favoritos y sus notas de este navegador?</p>
      <button type="button" className="button button-ghost" onClick={() => setConfirmClear(false)}>Cancelar</button>
      <button type="button" className="button button-gold" onClick={clearFavorites}>Confirmar borrado</button>
    </div>}
    {(error || fileError) && <p className="v6-error" role="alert">{fileError || error}</p>}
    {message && <p role="status">{message}</p>}
    {entries.length ? <>
      <div className="v6-filter-grid">
        <label>Buscar por nombre<input type="search" value={query} onChange={event => setQuery(event.target.value)}/></label>
        <label>Color<select value={color} onChange={event => setColor(event.target.value)}><option value="">Todos</option>{Object.entries(colorNames).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
        <label>Estrategia<select value={strategy} onChange={event => setStrategy(event.target.value)}><option value="">Todas</option>{Object.entries(strategies).map(([key, [label]]) => <option key={key} value={key}>{label}</option>)}</select></label>
        <label>Bracket guardado<select value={bracket} onChange={event => setBracket(event.target.value)}><option value="">Todos</option>{Object.entries(brackets).map(([key, item]) => <option key={key} value={key}>{key} · {item.name}</option>)}</select></label>
        <label>Orden<select value={sort} onChange={event => setSort(event.target.value)}><option value="date">Más recientes</option><option value="name">Nombre</option></select></label>
      </div>
      {!visible.length && <p>Ningún favorito coincide con estos filtros.</p>}
      <ul className="v6-entry-list">
        {visible.map(entry => <li key={entry.id} className="v6-panel favorite-entry">
          <div className="favorite-cover" aria-hidden="true">
            {entry.result.cards.map(card => card.faces[0]?.image
              ? <img key={card.id} src={card.faces[0].image} alt="" width="63" height="88" loading="lazy" decoding="async"/>
              : <BookOpen key={card.id} size={25}/>)}
          </div>
          <h3>{entryName(entry)}</h3>
          <div className="v6-identity"><ManaSymbols letters={entry.result.identity || 'C'} catalog={symbols}/>{formatColors(entry.result.identity || 'C')}</div>
          <p>Bracket {entry.result.bracket} · {brackets[entry.result.bracket].name}<br/><time dateTime={entry.savedAt}>{dateFormat.format(new Date(entry.savedAt))}</time></p>
          <div className="v6-toolbar">
            <button type="button" className="button button-ghost forge-quote-link" onClick={() => onConsultForge(entryName(entry))}>Consultar en la Forja</button>
            <button type="button" className="button button-ghost" aria-expanded={selected === entry.id} aria-controls="favorite-details"
              onClick={() => setSelected(selected === entry.id ? '' : entry.id)}>{selected === entry.id ? 'Cerrar ficha' : 'Ver ficha y notas'}</button>
            <button type="button" className="icon-button" aria-label={'Quitar de favoritos: ' + entryName(entry)} onClick={() => toggleFavorite(entry.result)}><Trash2 size={16}/></button>
          </div>
        </li>)}
      </ul>
      <div id="favorite-details">
        {current && <motion.div className="v6-panel favorite-detail" key={current.id} initial={reduceMotion ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
          <Notes entry={current} onSave={notes => update(previous => previous.map(entry => entry.id === current.id ? { ...entry, notes } : entry))}/>
          <CommanderResult result={current.result} symbols={symbols}/>
        </motion.div>}
      </div>
    </> : <div className="v6-panel v6-empty grimoire-empty">
      <span className="grimoire-sigil" aria-hidden="true"><LibraryBig size={30}/></span>
      <h3>Tu grimorio está vacío</h3>
      <p>Invoca un comandante y guarda su ficha con el corazón.</p>
      <a href="#generador" className="button button-gold"><BookOpen size={16}/> Ir al generador</a>
    </div>}
  </section>;
}
