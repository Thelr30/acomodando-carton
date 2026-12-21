import { assessBracket, brackets, constructionNotes } from './commander-brackets.mjs';
import { colors } from './commander-cards.mjs';
import { defaults, pickCommander } from './commander-filters.mjs';
import { decodeCollection, snapshotResult } from './commander-favorites.mjs';

export const challengeKey = 'acomodando-carton:v6:challenges';
export const challengeKind = 'acomodando-carton:challenges';
export const challengeTypes = {
  curse: { name: 'La maldición del cartón', description: 'Deja que el azar elija tu comandante.', goal: 'Construye y juega un mazo con el comandante sorteado.', difficulty: 'Media' },
  merchant: { name: 'El mercader humilde', description: 'Haz rendir cada moneda de la taberna.', goal: 'Construye un mazo de hasta 30 USD incluyendo el comandante.', conditions: ['El comandante seleccionado tiene un precio estimado de hasta 5 USD.', 'Comprueba el total con tu lista de 100 cartas y sus ediciones. El generador solo comprueba el precio del comandante.'], difficulty: 'Alta', filters: { budget: '5' } },
  alliance: { name: 'Alianza inesperada', description: 'Dos comandantes compatibles comparten la zona de mando.', goal: 'Construye un mazo que aproveche las habilidades de ambos.', conditions: ['Incluye ambos comandantes dentro de las 100 cartas y usa su identidad combinada.'], difficulty: 'Media', filters: { mode: 'double' } },
  forgotten: { name: 'La leyenda olvidada', description: 'Da protagonismo a una leyenda poco utilizada.', goal: 'Construye un mazo alrededor de una habilidad que destaque poco en las mesas.', conditions: ['La carta tiene un rango EDHREC de 5001 o mayor según Scryfall.'], difficulty: 'Media', filters: { popularity: 'low' } },
  clan: { name: 'La llamada del clan', description: 'Reúne a las criaturas de un mismo tipo.', goal: 'Elige un tipo de criatura y haz que guíe tu plan de juego.', conditions: ['Incluye al menos 15 cartas de criatura del tipo elegido en las 99. El recuento se comprueba con tu lista.'], difficulty: 'Media', filters: { strategy: 'kindred' } },
  colors: { name: 'Los colores del destino', description: 'El azar decide la identidad del mazo.', goal: 'Exprime las posibilidades de la identidad sorteada.', conditions: ['Usa únicamente cartas compatibles con la identidad sorteada, incluida la opción incolora.'], difficulty: 'Alta' }
};

export const challengeStatuses = { generated: 'Guardado', active: 'En curso', abandoned: 'Abandonado', completed: 'Completado' };
const transitions = { generated: ['active', 'abandoned'], active: ['completed', 'abandoned'], abandoned: ['active'], completed: [] };
export const canChangeChallenge = (status, next) => transitions[status]?.includes(next) ?? false;

export function weekPeriod(date = new Date()) {
  const fields = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Mexico_City', year: 'numeric', month: 'numeric', day: 'numeric' })
    .formatToParts(date);
  const field = key => Number(fields.find(part => part.type === key).value);
  const monday = new Date(Date.UTC(field('year'), field('month') - 1, field('day')));
  monday.setUTCDate(monday.getUTCDate() - ((monday.getUTCDay() + 6) % 7));
  const sunday = new Date(monday);
  sunday.setUTCDate(sunday.getUTCDate() + 6);
  const iso = value => value.toISOString().slice(0, 10);
  return { id: iso(monday), end: iso(sunday) };
}

export function weeklyType(period) {
  const count = Math.floor(Date.parse(period.id) / 604800000);
  return Object.keys(challengeTypes)[count % Object.keys(challengeTypes).length];
}

function weeklyRandom(seed) {
  let state = [...seed].reduce((hash, char) => Math.imul(hash ^ char.charCodeAt(0), 16777619), 2166136261);
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

const identities = Array.from({ length: 32 }, (_, mask) =>
  [...colors].filter((_, index) => mask & (1 << index)).join('') || 'C'
);

export function generateChallenge(pool, { type, bracket, date = new Date(), weekly = false, random = Math.random }) {
  const period = weekly ? weekPeriod(date) : null;
  if (period) {
    type = weeklyType(period);
    random = weeklyRandom(period.id + ':' + bracket);
  }
  const definition = challengeTypes[type];
  const filters = { ...defaults, ...definition.filters, bracket, generation: 'random' };
  const assess = cards => assessBracket(cards, bracket, { requireSignals: false });
  let selection;
  if (type === 'colors') {
    const remaining = [...identities];
    while (remaining.length && !selection) {
      const [color] = remaining.splice(Math.floor(random() * remaining.length), 1);
      selection = pickCommander(pool, { ...filters, color }, new Set(), random, assess).result;
    }
  } else {
    selection = pickCommander(pool, filters, new Set(), random, assess).result;
  }
  if (!selection) return null;
  return {
    id: period ? 'weekly:' + period.id : globalThis.crypto.randomUUID(),
    type, period, result: selection, createdAt: date.toISOString(), status: 'generated'
  };
}

export function readChallenges(source) {
  return decodeCollection(challengeKind, source).map(entry => {
    if (!Object.hasOwn(challengeTypes, entry?.type) || !Object.hasOwn(challengeStatuses, entry.status) ||
      typeof entry.id !== 'string' || !Number.isFinite(Date.parse(entry.createdAt)) ||
      (entry.period && (!/^\d{4}-\d{2}-\d{2}$/.test(entry.period.id) || !/^\d{4}-\d{2}-\d{2}$/.test(entry.period.end)))) {
      throw new Error('Los datos del desafío son incompatibles.');
    }
    return { ...entry, result: snapshotResult(entry.result) };
  });
}

export function challengeSummary(entry) {
  const type = challengeTypes[entry.type];
  return [
    'Acomodando Cartón · ' + type.name,
    entry.result.cards.map(card => card.name).join(' + '),
    'Bracket ' + entry.result.bracket + ' · ' + brackets[entry.result.bracket].name,
    'Dificultad: ' + type.difficulty,
    'Estado: ' + challengeStatuses[entry.status],
    'Creado: ' + entry.createdAt.slice(0, 10),
    entry.period && ('Semana: ' + entry.period.id + ' — ' + entry.period.end),
    type.goal,
    ...(type.conditions ?? []), ...constructionNotes(entry.result.bracket)
  ].filter(Boolean).join('\n');
}
