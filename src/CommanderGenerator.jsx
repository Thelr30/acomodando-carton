import React, { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Check, ChevronDown, Crown, Dices, Flame, LoaderCircle, ScrollText, Shield, Sparkles, Swords } from 'lucide-react';
import { brackets } from './commander-brackets.mjs';
import { formatColors, ManaSymbols } from './ManaSymbols.jsx';
import { AdvancedFilters } from './AdvancedFilters.jsx';
import { CommanderResult } from './CommanderResult.jsx';
import { manaAccent, SegmentedControl } from './GeneratorPrimitives.jsx';
import { budgets, defaults, inputError, modalities, pickCommander, popularity, rarities, readPreferences, savePreferences } from './commander-filters.mjs';
import { strategies } from './commander-strategies.mjs';
import { appendHistory, historyId, readHistory, saveHistory } from './commander-history.mjs';
import { parseSharedRoll, resolveSharedRoll, sharedParam } from './shared-commander.mjs';

const generationModes = { random: 'Generación aleatoria', recommended: 'Recomendaciones por bracket' };
const colorModes = { exact: 'Identidad exacta', within: 'Puede tener menos colores' };
const bracketIcons = { 1: ScrollText, 2: Shield, 3: Swords, 4: Flame, 5: Crown };

const colorCombos = [
  {id:'WU',name:'Azorius',letters:'WU'}, {id:'UB',name:'Dimir',letters:'UB'}, {id:'BR',name:'Rakdos',letters:'BR'}, {id:'RG',name:'Gruul',letters:'RG'}, {id:'GW',name:'Selesnya',letters:'GW'},
  {id:'WB',name:'Orzhov',letters:'WB'}, {id:'UR',name:'Izzet',letters:'UR'}, {id:'BG',name:'Golgari',letters:'BG'}, {id:'RW',name:'Boros',letters:'RW'}, {id:'GU',name:'Simic',letters:'GU'},
  {id:'WUB',name:'Esper',letters:'WUB'}, {id:'UBR',name:'Grixis',letters:'UBR'}, {id:'BRG',name:'Jund',letters:'BRG'}, {id:'RGW',name:'Naya',letters:'RGW'}, {id:'GWU',name:'Bant',letters:'GWU'},
  {id:'WBG',name:'Abzan',letters:'WBG'}, {id:'URW',name:'Jeskai',letters:'URW'}, {id:'UBG',name:'Sultai',letters:'UBG'}, {id:'RWB',name:'Mardu',letters:'RWB'}, {id:'GUR',name:'Temur',letters:'GUR'},
  {id:'WUBR',name:'Yore-Tiller',letters:'WUBR'}, {id:'UBRG',name:'Glint-Eye',letters:'UBRG'}, {id:'BRGW',name:'Dune-Brood',letters:'BRGW'}, {id:'RGWU',name:'Ink-Treader',letters:'RGWU'}, {id:'GWUB',name:'Witch-Maw',letters:'GWUB'}, {id:'WUBRG',name:'Cinco colores',letters:'WUBRG'}
];

const singleColors = [['W', 'Blanco'], ['U', 'Azul'], ['B', 'Negro'], ['R', 'Rojo'], ['G', 'Verde'], ['C', 'Incoloro']];

function ActiveFilters({ filters, identityName }) {
  const mana = filters.minMana !== '' || filters.maxMana !== '' ? 'Maná: ' + (filters.minMana || '0') + '–' + (filters.maxMana || 'sin límite') : '';
  const budget = filters.budget === 'custom' ? 'Presupuesto: ' + (filters.customBudget === '' ? 'pendiente' : filters.customBudget + ' USD') : budgets[filters.budget];
  const labels = [
    'Bracket ' + filters.bracket + ' · ' + brackets[filters.bracket].name,
    generationModes[filters.generation],
    modalities[filters.mode], identityName + (filters.color === 'any' || filters.color === 'C' ? '' : filters.colorMode === 'exact' ? ' (exacta)' : ' (puede tener menos colores)'),
    strategies[filters.strategy]?.[0], rarities[filters.rarity], mana, popularity[filters.popularity], budget,
    filters.avoidRepeats && 'Sin repeticiones'
  ].filter(Boolean);
  return <div className="active-filters">
    <p>Filtros activos</p>
    <ul>{labels.map(label => <li key={label}>{label}</li>)}</ul>
  </div>;
}

export default function CommanderGenerator({ symbols, favoriteIds, toggleFavorite, favoriteError, backdrop, onConsultForge }) {
  const [filters, setFilters] = useState(readPreferences);
  const [configurationClosed, setConfigurationClosed] = useState(null);
  const [compactViewport, setCompactViewport] = useState(() => window.matchMedia('(max-width: 800px)').matches);
  const resultArea = useRef(null);
  const pending = useRef(null);
  const reduceMotion = useReducedMotion();
  const [comboCount, setComboCount] = useState(() => colorCombos.find(combo => combo.id === filters.color)?.letters.length ?? 2);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [invocation, setInvocation] = useState(0);
  const [error, setError] = useState('');
  const [progress, setProgress] = useState('');
  const [history, setHistory] = useState(readHistory);
  const savedHistory = useRef(history);
  const [historyError, setHistoryError] = useState(false);
  const [openingShared, setOpeningShared] = useState(false);
  const [seen, setSeen] = useState(() => new Set());

  function rememberRoll(roll) {
    const at = Date.now();
    const id = historyId(at);
    setHistory(previous => appendHistory(previous, roll, at, id));
  }

  useEffect(() => { savePreferences(filters); }, [filters]);
  useEffect(() => {
    if (savedHistory.current === history) return;
    savedHistory.current = history;
    setHistoryError(!saveHistory(history));
  }, [history]);

  useEffect(() => {
    const token = new URLSearchParams(window.location.search).get(sharedParam);
    if (token === null) return;
    const controller = new AbortController();
    pending.current = controller;
    setOpeningShared(true);
    setLoading(true);
    Promise.resolve().then(() => resolveSharedRoll(parseSharedRoll(token), { signal: controller.signal })).then(shared => {
      if (controller.signal.aborted) return;
      setResult(shared);
      setSeen(previous => new Set(previous).add(shared.id));
      rememberRoll(shared);
    }).catch(error => {
      if (!controller.signal.aborted) setError(error.message || 'No se pudo abrir la tirada compartida.');
    }).finally(() => {
      if (pending.current !== controller) return;
      pending.current = null;
      setOpeningShared(false);
      setLoading(false);
    });
  }, []);

  useEffect(() => () => {
    pending.current?.abort();
    pending.current = null;
  }, []);
  useEffect(() => {
    const media = window.matchMedia('(max-width: 800px)');
    const onChange = event => setCompactViewport(event.matches);
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    if (!result || !compactViewport) return;
    const panel = resultArea.current;
    const top = panel.getBoundingClientRect().top;
    if (top < 0 || top > window.innerHeight / 2) {
      panel.scrollIntoView({ block: 'start', behavior: reduceMotion ? 'instant' : 'smooth' });
    }
  }, [result, compactViewport, reduceMotion]);

  function stopPending() {
    if (!pending.current) return;
    pending.current.abort();
    pending.current = null;
    setLoading(false);
    setOpeningShared(false);
    setProgress("");
  }

  function update(name, value) {
    stopPending();
    setFilters(previous => ({ ...previous, [name]: value }));
    setError('');
    setResult(null);
  }

  function selectColor(color) {
    update('color', filters.color === color ? 'any' : color);
  }

  function onInput({ target }) {
    update(target.name, target.type === 'checkbox' ? target.checked : target.value);
  }

  function reset() {
    stopPending();
    setFilters({ ...defaults });
    setComboCount(2);
    setError('');
    setResult(null);
  }

  async function roll() {
    if (pending.current) return;
    setResult(null);
    const invalid = inputError(filters);
    setError(invalid);
    if (invalid) return;
    const controller = new AbortController();
    pending.current = controller;
    setInvocation(previous => previous + 1);
    if (compactViewport) setConfigurationClosed(true);
    setLoading(true);
    setProgress('');
    try {
      const { getCommanderPool } = await import("./commander-catalog.mjs");
      const pool = await getCommanderPool((loaded, total) => setProgress(loaded + ' de ' + total + ' cartas'), { signal: controller.signal });
      if (controller.signal.aborted) return;
      const choice = pickCommander(pool, filters, seen);
      if (!choice.result) {
        setError(choice.exhausted
          ? 'Ya salieron todos los resultados que cumplen estos filtros. Desactiva «Evitar resultados repetidos» o ajusta los filtros.'
          : filters.generation === 'recommended'
            ? 'No hay recomendaciones que cumplan el bracket y los filtros elegidos.'
            : 'No encontramos comandantes con estas opciones. Ajusta los filtros e inténtalo de nuevo.');
        return;
      }
      setResult(choice.result);
      setSeen(previous => new Set(previous).add(choice.result.id));
      rememberRoll(choice.result);
    } catch (failure) {
      if (!controller.signal.aborted) setError(failure.message || 'No se pudo cargar el catálogo de Scryfall.');
    } finally {
      if (pending.current === controller) {
        pending.current = null;
        setLoading(false);
      }
    }
  }

  const identityName = filters.color === 'any' ? 'Cualquier identidad' : (
    singleColors.find(([color]) => color === filters.color)?.[1] ??
    colorCombos.find(combo => combo.id === filters.color)?.name ?? formatColors(filters.color)
  );
  const selectedCombo = colorCombos.find(combo => combo.id === filters.color);
  const status = openingShared ? 'Abriendo la tirada compartida…' : progress ? 'Cargando catálogo · ' + progress : 'Consultando el grimorio…';

  const wideLayout = filters.mode !== 'single' || result?.cards.length === 2;
  const collapsed = configurationClosed ?? compactViewport;

  return <section className="section-wrap generator-section" id="generador">
    <div className="section-heading">
      <div><h2>El destino está <em>en tus cartas.</em></h2></div>
      <p>Elige cómo quieres jugar, filtra por identidad o estrategia y lanza los dados para descubrir tus próximos comandantes.</p>
    </div>
    <div className={wideLayout ? "generator-panel generator-panel-wide" : "generator-panel"}>
      <div className="generator-controls">
        <div className="generator-dashboard">
          <div className="configuration-actions">
            <button type="button" className="button button-ghost configuration-toggle"
              aria-expanded={!collapsed} aria-controls="commander-configuration"
              onClick={() => setConfigurationClosed(!collapsed)}>
              Filtros <ChevronDown size={16} aria-hidden="true"/>
            </button>
            <button type="button" className="button button-gold roll-button" onClick={roll} disabled={loading}>
              {loading ? <LoaderCircle className="spin" size={18}/> : <Dices size={18}/>}
              {loading ? 'Consultando el grimorio…' : 'Lanzar los dados'} <Sparkles size={16}/>
            </button>
          </div>
          {collapsed && <ActiveFilters filters={filters} identityName={identityName}/>}
        </div>
        {error && <p className="error-note" role="alert">{error}</p>}
        <motion.div id="commander-configuration" className="configuration-disclosure" initial={false}
          animate={{ gridTemplateRows: collapsed ? '0fr' : '1fr' }} transition={{ duration: reduceMotion || compactViewport ? 0 : .22 }}
          inert={collapsed} aria-hidden={collapsed || undefined}>
          <div className="configuration-content">
            <div className="configuration-options">
              <div className="configuration-table">
                <div className="control-label">Bracket objetivo</div>
                <div className="bracket-options">
                  {Object.entries(brackets).map(([number, bracket]) => {
                    const Icon = bracketIcons[number];
                    return <button type="button" key={number} className="bracket-option guild-choice"
                      aria-pressed={filters.bracket === number} disabled={loading} onClick={() => update('bracket', number)}>
                      <span className="bracket-badge"><Icon size={18} aria-hidden="true"/><span className="bracket-number">0{number}</span></span>
                      <span className="bracket-copy"><b>{bracket.name}</b><small>{bracket.summary}</small></span>
                      <Check size={13} className="bracket-selection" aria-hidden="true"/>
                    </button>;
                  })}
                </div>
                <SegmentedControl name="generation" legend="Tipo de tirada" className="mode-select generation-select"
                  options={generationModes} value={filters.generation} onChange={onInput} disabled={loading}/>
                <SegmentedControl name="mode" legend="Modalidad" className="mode-select modality-select"
                  options={modalities} value={filters.mode} onChange={onInput} disabled={loading}/>
              </div>
              <div className="configuration-colors">
                <div className="control-label color-label">Identidad de color</div>
                <div className="color-select">
                  <button type="button" className="color-pill guild-choice mana-choice-card" aria-pressed={filters.color === 'any'}
                    disabled={loading} onClick={() => selectColor('any')}>Cualquier identidad</button>
                  {singleColors.map(([color, label]) => <button type="button" key={color} className="mana-choice guild-choice mana-choice-card" style={manaAccent(color)}
                    aria-pressed={filters.color === color} disabled={loading} onClick={() => selectColor(color)}>
                    <ManaSymbols letters={color} catalog={symbols}/><span>{label}</span>
                  </button>)}
                </div>
                <div className="color-combinations">
                  <div className="control-label">Combinaciones de colores</div>
                  {selectedCombo && selectedCombo.letters.length !== comboCount && <p className="combo-current">
                    Identidad seleccionada: <strong>{selectedCombo.name}</strong>
                  </p>}
                  <div className="combo-tabs" role="group" aria-label="Cantidad de colores">
                    {[2, 3, 4, 5].map(count => <button type="button" key={count} className="guild-choice combo-tab"
                      aria-pressed={comboCount === count} onClick={() => setComboCount(count)}>{count} colores</button>)}
                  </div>
                  <div className="combo-group"><div className="combo-grid">
                    {colorCombos.filter(combo => combo.letters.length === comboCount).map(combo => <button type="button" key={combo.id}
                      className="combo-pill guild-choice mana-choice-card" style={manaAccent(combo.letters)} aria-pressed={filters.color === combo.id}
                      disabled={loading} onClick={() => selectColor(combo.id)}>
                      <ManaSymbols letters={combo.letters} catalog={symbols}/><strong>{combo.name}</strong><small>{formatColors(combo.letters)}</small>
                    </button>)}
                  </div></div>
                </div>
                <SegmentedControl name="colorMode" legend="Cómo se aplica la identidad" className="filter-mode"
                  options={colorModes} value={filters.colorMode} onChange={onInput}
                  disabled={loading || filters.color === 'any' || filters.color === 'C'}/>
              </div>
            </div>
            <AdvancedFilters filters={filters} onChange={onInput} loading={loading}/>
            <button type="button" className="button button-ghost reset-filters" onClick={reset} disabled={loading}>Restablecer filtros</button>
          </div>
        </motion.div>
        <p className="fine-print">Los comandantes y sus imágenes se consultan en Scryfall. El bracket describe el mazo completo y se conserva como preferencia de mesa.</p>
      </div>
      <CommanderResult areaRef={resultArea} result={result} symbols={symbols} inlineDetails loading={loading} status={status} hasError={Boolean(error)} onRoll={roll} backdrop={backdrop} invocation={invocation}
        isFavorite={result && favoriteIds.has(result.id)} onFavorite={toggleFavorite} favoriteError={favoriteError} onConsultForge={onConsultForge}/>
    </div>
    {history.length > 0 && <div className="history-row" role="group" aria-label="Historial de tiradas"><span>ÚLTIMAS 10 TIRADAS</span>
      {history.map(item => <button type="button" key={item.id} disabled={loading}
        onClick={() => { setError(''); setResult({ ...item.result, historical: true }); }}>{item.result.cards.map(card => card.name).join(' + ')}</button>)}
    </div>}
    {historyError && <p className="history-warning" role="status">El navegador no pudo guardar el historial. Las tiradas siguen disponibles en esta visita.</p>}
  </section>;
}
