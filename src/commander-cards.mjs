import { suggestStrategies } from './commander-strategies.mjs';

export const colors = 'WUBRG';
export const identityOf = (...identities) => [...colors].filter(color => identities.some(value => value.includes(color))).join('');

const normalize = text => text.trim().replace(/[‘’]/g, "'").normalize('NFC').toLowerCase();
const countCents = price => price == null || price === '' || !Number.isFinite(Number(price)) ? null : Math.round(Number(price) * 100);

function safeUrl(value, hosts) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && hosts.includes(url.hostname) && !url.username && !url.password ? url.href : '';
  } catch {
    return '';
  }
}

export const cardImageUrl = value => safeUrl(value, ['cards.scryfall.io', 'c1.scryfall.com', 'c2.scryfall.com']);
export const scryfallCardUrl = value => safeUrl(value, ['scryfall.com', 'www.scryfall.com']);
export const edhrecCardUrl = value => safeUrl(value, ['edhrec.com', 'www.edhrec.com']);

function faceDetails(face, sharedImage) {
  return {
    name: face.name,
    oracleId: face.oracle_id,
    power: face.power ?? null,
    toughness: face.toughness ?? null,
    loyalty: face.loyalty ?? null,
    manaValue: face.cmc ?? null,
    type: face.type_line ?? '',
    oracle: face.oracle_text ?? '',
    mana: face.mana_cost ?? '',
    image: cardImageUrl(face.image_uris?.normal ?? sharedImage)
  };
}

export function readCard(raw) {
  const faces = raw.card_faces?.length
    ? raw.card_faces.map(face => faceDetails(face, raw.image_uris?.normal))
    : [faceDetails(raw)];
  const front = faces[0];
  const [types, subtypes = ''] = front.type.split(/ [—–] /);
  const legendary = /\bLegendary\b/.test(types);
  const creature = /\bCreature\b/.test(types);
  const background = legendary && /\bEnchantment\b/.test(types) && /\bBackground\b/.test(subtypes);
  const hasSpacecraftStats = /\bSpacecraft\b/.test(subtypes) &&
    (raw.power != null || raw.card_faces?.[0]?.power != null || /(?:^|\n)(?:\d+)?[+＋].*\d+\s*\/\s*\d+/m.test(front.oracle));
  const lines = front.oracle.split('\n').map(line => normalize(line.replace(/\s*\(.*/, '')));
  const standard = legendary && (creature || /\bVehicle\b/.test(subtypes) || hasSpacecraftStats ||
    lines.some(line => [normalize(front.name), normalize(raw.name), 'this card'].some(name => line === name + ' can be your commander.')));
  const keyword = text => lines.includes(text);
  const variants = {
    partner: /^partner$/,
    characterSelect: /^partner\s*[-—–]\s*character select$/,
    fatherSon: /^partner\s*[-—–]\s*father & son$/,
    friendsForever: /^(?:partner\s*[-—–]\s*)?friends forever$/,
    survivors: /^partner\s*[-—–]\s*survivors$/
  };
  const partnerWith = lines.find(line => line.startsWith('partner with '))?.slice('partner with '.length);
  const oracle = faces.map(face => face.oracle).join('\n');
  return {
    id: raw.oracle_id ?? raw.id ?? normalize(raw.name),
    oracleId: raw.oracle_id,
    printingId: raw.id,
    name: raw.name,
    names: [normalize(raw.name), normalize(front.name)],
    identity: identityOf(raw.color_identity ?? []),
    chooseColor: /is your commander, choose a color before the game begins/i.test(front.oracle),
    manaValue: raw.cmc ?? null,
    rarity: raw.rarity,
    price: countCents(raw.prices?.usd) ?? countCents(raw.prices?.usd_foil) ?? countCents(raw.prices?.usd_etched),
    rank: raw.edhrec_rank ?? null,
    set: raw.set_name,
    scryfall: scryfallCardUrl(raw.scryfall_uri),
    edhrec: edhrecCardUrl(raw.related_uris?.edhrec),
    legal: raw.legalities?.commander === 'legal' && (!raw.games || raw.games.includes('paper')),
    legendary,
    creature,
    standard,
    background,
    frames: Object.keys(variants).filter(key => lines.some(line => variants[key].test(line))),
    partnerWith,
    chooseBackground: keyword('choose a background'),
    companion: keyword("doctor's companion"),
    doctor: legendary && creature && subtypes === 'Time Lord Doctor' && !/\bchangeling\b/i.test(front.oracle),
    faces,
    strategies: suggestStrategies(oracle)
  };
}

export const mechanics = {
  partner: ['Partner', 'Ambas cartas tienen Partner.'],
  partnerWith: ['Partner with', 'Cada carta nombra a la otra en su habilidad Partner with.'],
  friendsForever: ['Friends Forever', 'Ambas cartas comparten la variante Friends Forever.'],
  characterSelect: ['Partner — Character Select', 'Ambas cartas comparten la variante Character Select.'],
  fatherSon: ['Partner — Father & Son', 'Ambas cartas comparten la variante Father & Son.'],
  survivors: ['Partner — Survivors', 'Ambas cartas comparten la variante Survivors.'],
  background: ['Choose a Background', 'Una carta elige como segundo comandante un encantamiento legendario de tipo Background.'],
  doctor: ["Doctor’s Companion", 'Una criatura legendaria con Doctor’s Companion acompaña a un Doctor legendario de tipo Time Lord Doctor que carece de otros tipos de criatura.']
};

export function pairing(a, b) {
  if (!a.legal || !b.legal || !a.legendary || !b.legendary || a.id === b.id || a.names.some(name => b.names.includes(name))) return null;
  if (a.chooseBackground && b.background || b.chooseBackground && a.background) return 'background';
  if (a.companion && a.creature && b.doctor || b.companion && b.creature && a.doctor) return 'doctor';
  if (b.names.includes(a.partnerWith) && a.names.includes(b.partnerWith)) return 'partnerWith';
  return a.frames.find(frame => b.frames.includes(frame)) ?? null;
}

export function buildPool(rawCards) {
  const cards = [...new Map(rawCards.map(raw => {
    const card = readCard(raw);
    return [card.id, card];
  })).values()].filter(card => card.legal);
  const singles = cards.filter(card => card.standard);
  const partners = cards.filter(card => card.legendary && (
    card.frames.length || card.partnerWith || card.chooseBackground || card.background || card.companion || card.doctor
  ));
  const doubles = [];
  for (const [index, first] of partners.entries()) {
    for (const second of partners.slice(index + 1)) {
      const mechanic = pairing(first, second);
      if (mechanic) doubles.push({ cards: [first, second], mechanic });
    }
  }
  return { singles: singles.map(card => ({ cards: [card] })), doubles };
}
