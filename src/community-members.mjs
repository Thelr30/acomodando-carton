import { readCard } from './commander-cards.mjs';
import { requestScryfall } from './scryfall-request.mjs';

export const members = [
  {
    id: 'posty',
    name: 'Posty',
    photo: '/images/Imagen%20de%20WhatsApp%202025-10-25%20a%20las%2022.51.04_f979a8fb.webp',
    alt: 'Posty, con gorra y camisa a cuadros, mostrando una carta de Magic.',
    quote: "Mi comandante favorito, claro, es K'rrik, Son of Yawgmoth, pero con el arte de mi héroe, Post Malone. 🤘",
    printing: {
      id: 'a995fd27-b4c9-4620-b759-4755101e1534',
      name: "K'rrik, Son of Yawgmoth",
      title: 'Post, Son of Rich',
      edition: 'Secret Lair x Post Malone: Backstage Pass',
      set: 'sld', number: '1186', identity: 'B',
      url: 'https://scryfall.com/card/sld/1186/krrik-son-of-yawgmoth',
      image: 'https://cards.scryfall.io/normal/front/a/9/a995fd27-b4c9-4620-b759-4755101e1534.jpg?1783919210',
    },
  },
  {
    id: 'haware',
    name: 'Haware',
    photo: '/images/Imagen%20de%20WhatsApp%202025-10-25%20a%20las%2022.51.03_607991eb.webp',
    alt: 'Haware, con camiseta clara, mostrando una carta de Magic.',
    quote: 'No importa cuándo, dónde ni contra quién. Si estás sentado conmigo en una mesa, sufrirás… a menos que me limpies la mesa. Entonces ahí sí, toy tranquilo.',
    printing: {
      id: 'aa078518-0ce2-4c6f-9061-aa7e22ed7493',
      name: 'Krenko, Mob Boss',
      edition: 'Magic 2013',
      set: 'm13', number: '138', identity: 'R',
      url: 'https://scryfall.com/card/m13/138/krenko-mob-boss',
      image: 'https://cards.scryfall.io/normal/front/a/a/aa078518-0ce2-4c6f-9061-aa7e22ed7493.jpg?1783940482',
    },
  },
];

export async function fetchMemberCommander(printing, request = requestScryfall) {
  const response = await request('https://api.scryfall.com/cards/' + printing.set + '/' + printing.number);
  if (!response.ok) throw new Error('No se pudo consultar la impresión.');
  const raw = await response.json();
  if (raw.id !== printing.id || raw.set !== printing.set || raw.collector_number !== printing.number
    || raw.name !== printing.name || (printing.title && raw.flavor_name !== printing.title)) {
    throw new Error('Scryfall devolvió una impresión distinta.');
  }
  return readCard(raw);
}
