export const bracketSource = 'https://magic.wizards.com/en/news/announcements/commander-brackets-beta-update-december-14-2026';
export const bracketDate = '2026-12-14';

export const brackets = {
  1: { name: 'Exhibition', summary: 'Primero el tema', setup: 9, limit: 0, fast: 0, extra: false, combo: false, denial: false, win: 'Busca un final que refuerce el tema, como combate con tus criaturas o una condición alternativa narrativa que deje margen de interacción.' },
  2: { name: 'Battlecruiser', summary: 'Desarrollo gradual', setup: 8, limit: 0, fast: 0, extra: false, combo: false, denial: false, win: 'Desarrolla tu mesa durante varios turnos. Considera daño de combate, fichas o una ventaja incremental que pueda responderse.' },
  3: { name: 'Clash', summary: 'Consistencia e interacción', setup: 7, limit: 3, fast: 0, extra: false, combo: false, denial: false, win: 'Convierte tu motor de recursos en una amenaza clara. Considera combate, daño acumulado o una condición que requiera preparación y varias piezas.' },
  4: { name: 'High-Power', summary: 'Juego potente y explosivo', setup: 5, limit: 6, fast: 3, extra: true, combo: true, denial: false, win: 'Considera una condición compacta, como una combinación de dos cartas o un cierre explosivo con protección e interacción.' },
  5: { name: 'Unlimited', summary: 'Máxima optimización · incluye cEDH', setup: null, limit: Infinity, fast: Infinity, extra: true, combo: true, denial: true, win: 'Elige un cierre eficiente que puedas buscar y proteger. Prueba la velocidad y resiliencia del mazo contra la mesa prevista.' }
};

const gameChangerGroups = {
  Disruption: [
    'Aura Shards', 'Braids, Cabal Minion', 'Cyclonic Rift', 'Drannith Magistrate', 'Farewell',
    'Fierce Guardianship', 'Force of Will', 'Glacial Chasm', 'Grand Arbiter Augustin IV',
    'Humility', 'Narset, Parter of Veils', 'Notion Thief', 'Opposition Agent', 'Orcish Bowmasters',
    "Teferi's Protection", 'Tergrid, God of Fright', 'The Tabernacle at Pendrell Vale'
  ],
  Tutors: [
    'Crop Rotation', 'Demonic Consultation', 'Demonic Tutor', 'Enlightened Tutor', 'Entomb', 'Gamble',
    'Gifts Ungiven', 'Imperial Seal', 'Intuition', 'Mystical Tutor', 'Natural Order',
    'Survival of the Fittest', 'Tainted Pact', 'Vampiric Tutor', 'Worldly Tutor'
  ],
  'Resource Advantage': [
    "Bolas's Citadel", 'Field of the Dead', 'Griselbrand', "Jeska's Will", 'Mana Drain', 'Necropotence',
    'Rhystic Study', 'Seedborn Muse', 'Smothering Tithe', 'Sylvan Primordial', 'The One Ring'
  ],
  'Permanent Fast Mana': [
    'Ancient Tomb', 'Chrome Mox', "Gaea's Cradle", 'Gemstone Caverns', 'Grim Monolith',
    "Lion's Eye Diamond", 'Mana Vault', "Mishra's Workshop", 'Mox Amber', 'Mox Diamond',
    'Mox Opal', "Serra's Sanctum"
  ],
  'Combo Pieces': ['Ad Nauseam', 'Displacer Kitten', "Thassa's Oracle", 'Underworld Breach']
};

const normalizeName = name => name.normalize('NFC').replace(/[‘’]/g, "'").trim().toLowerCase();
export const gameChangers = new Map(Object.entries(gameChangerGroups).flatMap(([category, names]) =>
  names.map(name => [normalizeName(name), { name, category }])
));

function gameChanger(card) {
  return [card.name, ...(card.names ?? []), ...card.faces.map(face => face.name)]
    .map(name => gameChangers.get(normalizeName(name))).find(Boolean);
}

export function checkGameChangers(cards, bracket) {
  const rule = brackets[bracket];
  const listed = [...new Set(cards.map(gameChanger).filter(Boolean))];
  const fast = listed.filter(card => card.category === 'Permanent Fast Mana').length;
  return { listed, fast, allowed: listed.length <= rule.limit && fast <= rule.fast };
}

export function constructionNotes(bracket) {
  const rule = brackets[bracket];
  const notes = [];
  if (rule.setup) notes.push('La mesa suele contar con unos ' + rule.setup + ' turnos para prepararse antes de poder perder.');
  if (rule.limit === 0) notes.push('Juega sin Game Changers salvo acuerdo de mesa.');
  if (rule.limit > 0 && Number.isFinite(rule.limit)) notes.push('Máximo ' + rule.limit + ' Game Changers en todo el mazo, con ' + (rule.fast ? 'hasta ' + rule.fast : 'ninguno') + ' de Permanent Fast Mana.');
  if (!rule.extra) notes.push('Evita planear tomar más de un turno adicional, incluso si pretendes repetir el mismo hechizo.');
  if (!rule.combo) notes.push('Evita combos intencionales de dos cartas.');
  if (!rule.denial) notes.push('Evita la negación masiva de tierras.');
  if (bracket === '5' || bracket === 5) notes.push('Se mantienen las legalidades de Commander. Unlimited incluye cEDH y mazos optimizados fuera de ese metajuego.');
  return notes;
}

const patterns = {
  theme: ['Apoya una temática reconocible de criaturas, fichas, equipo o tierras.', /\b(?:creature type|equipment|landfall|tokens? you control)\b/i],
  engine: ['Tiene un motor de recursos o valor incremental.', /\b(?:draw (?:a|two|three) cards?|create [^.\n]*tokens?|play an additional land|return [^.\n]*graveyard)\b/i],
  pressure: ['Puede ejercer presión en combate.', /\b(?:attacks?|combat damage|double strike|trample|haste)\b/i],
  interaction: ['Incluye interacción o herramientas para mantener el control.', /\b(?:counter target|destroy target|exile target|each opponent sacrifices|return target)\b/i],
  consistency: ['Puede mejorar la consistencia mediante búsqueda o selección.', /\b(?:search your library|scry|surveil|look at the top)\b/i],
  burst: ['Tiene señales de aceleración, repetición de efectos o un cierre directo.', /\b(?:you win the game|untap (?:target|all|up to)|you may cast [^.\n]*without paying|add (?:that much|twice|[A-Z](?:\s*\{[A-Z]\})+) mana|copy (?:target|that) (?:spell|ability))\b/i],
  extra: ['Tiene un efecto de turno adicional. Revisa las formas de repetirlo.', /\b(?:extra|additional) turn\b/i],
  denial: ['El texto indica destrucción o bloqueo de tierras a escala masiva.', /\b(?:destroy all (?:basic |nonbasic )?lands|nonbasic lands are mountains|lands (?:don't|do not) untap|each player sacrifices (?:all|half) [^.\n]*lands)\b/i]
};
const preferred = {
  1: ['theme'], 2: ['theme', 'engine', 'pressure'], 3: ['engine', 'interaction', 'consistency', 'pressure'],
  4: ['interaction', 'consistency', 'burst', 'engine'], 5: ['burst', 'consistency', 'engine']
};

const profileCache = new WeakMap();
function profile(card) {
  if (profileCache.has(card)) return profileCache.get(card);
  const oracle = card.faces.map(face => face.oracle.replace(/\([^)]*\)/g, '')).join('\n');
  const keys = Object.keys(patterns).filter(key => patterns[key][1].test(oracle));
  if (card.strategies.some(strategy => ['kindred', 'tokens', 'voltron', 'landfall'].includes(strategy)) && !keys.includes('theme')) keys.push('theme');
  profileCache.set(card, keys);
  return keys;
}

export function assessBracket(cards, bracket, { requireSignals = true } = {}) {
  const rule = brackets[bracket];
  const verified = checkGameChangers(cards, bracket);
  if (!verified.allowed) return null;
  const cardProfiles = cards.map(card => ({ name: card.name, keys: profile(card) }));
  const signals = [...new Set(cardProfiles.flatMap(card => card.keys))];
  if (!rule.denial && signals.includes('denial')) return null;
  const fits = preferred[bracket].filter(key => signals.includes(key));
  if (requireSignals && !fits.length) return null;
  return {
    reason: fits.length ? fits.map(key => patterns[key][0]).join(' ') : 'La selección cumple los límites comprobables en las cartas y sirve como punto de partida para el desafío.',
    strategies: [...new Set(cards.flatMap(card => card.strategies))],
    features: cardProfiles.flatMap(card => card.keys.map(key => card.name + ": " + patterns[key][0])),
    warnings: constructionNotes(bracket),
    win: rule.win,
    listed: verified.listed,
    fast: verified.fast,
    date: bracketDate,
    source: bracketSource
  };
}
