import { mediaLinks } from './channel-links.mjs';
export { mediaLinks };

export const youtubeChannelId = 'UCrip9_UuUcqyQIA39LEqdkA';

export const videoCategories = {
  todos: 'Todos',
  acomodando: 'Acomodando Cartón',
  desacomodando: 'Desacomodando Cartón',
  abriendo: 'Abriendo Cartón',
  archivo: 'El Archivo',
};

// Publicaciones verificadas en la pestaña Videos del canal oficial.
const verifiedUploads = [
  ['A5k3IFU91Q8', 'Desacomodando Cartón Ep. #4 || ✧Desde POWER SHARDS✧ || COMMANDER CASUAL', 'desacomodando'],
  ['P4SgOtHY7Q4', '🎴¿Cómo es abrir un COLLECTOR BOOSTER BOX de AVATAR?💧🪨🌀🔥🎴| ✧ Desde: POWER SHARDS ✧ | Ft. Alejandro 🤓', 'abriendo'],
  ['hagHoK1gqVc', '𓆩✧𓆪🎴⚔️¡¡¡Apertura de CHOCOBO BUNDLE!!!!⚔️🎴𓆩✧𓆪 Ft. Alejandro :p', 'abriendo'],
  ['dKkK0YUXSL8', 'Desacomodando Cartón Ep. #3 con Amigos || Decks """tranquilos""" || COMMANDER CASUAL', 'desacomodando'],
  ['hbCXg6IPlVQ', '🎴🧙🏻‍♂️🪄Apertura de PRERELEASE de SECRETS of SRIXHAVEN!!!! 🪄🧙🏻‍♂️🎴', 'abriendo'],
  ['VeCp3bZDAPE', '👑¡¡NUEVA APERTURA!! Wilds Of Eldraine Set Booster 👑', 'abriendo'],
  ['E9yCOsc-leE', 'Apertura de NUESTRA PRIMER CAJA 👀👨‍🚀', 'abriendo'],
  ['YIg_jlnroY0', 'Desacomodando Cartón Ep #2 feat. Amigos  Partida High Level........ ESO CREO 🎴', 'desacomodando'],
  ['BIFO0u03z8o', '¡AVATAR Llega a Magic! ¿Vale la pena el Pre-release? 🌊🔥', 'archivo'],
  ['RRbR0BeTK88', 'Desacomodando Cartón Ep #1 feat. Amigos 🎴', 'desacomodando'],
  ['b8Lm2vuxyMs', '👉¿Cómo es un Pre-Realase de Spider-Man? 🕸🕷', 'archivo'],
  ['azv7OwKhzcc', '👉 ¡Abrimos nuestro primer sobre de Magic en el podcast! | Acomodando Cartón #1', 'acomodando'],
];

export const officialVideos = verifiedUploads.map(([id, title, category]) => ({
  id, title, category, thumbnail: 'https://i.ytimg.com/vi/' + id + '/hq720.jpg',
}));

export function videoCategory(id, title) {
  const verified = officialVideos.find(video => video.id === id);
  if (verified) return verified.category;
  const name = title.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  if (/\bdesacomodando carton\b/.test(name)) return 'desacomodando';
  if (/\bacomodando carton\s*#|\bpodcast\b/.test(name)) return 'acomodando';
  if (/\b(abriendo|abrir|apertura|unboxing|cardopening)\b/.test(name)) return 'abriendo';
  if (/\b(el archivo|guia|analisis|estrategia)\b/.test(name)) return 'archivo';
  return 'acomodando';
}

// Los Shorts se verificaron en la pestaña Shorts del canal oficial.
export const officialShorts = [
  {
    "id": "UPg7ISIz8I8",
    "title": "Ohhh NO HERMANO estamos FRITOS 💀💀  #mtgnt #edh #mtg #edhcommander #tcg #meme #mtgmeme",
    "thumbnail": "https://i.ytimg.com/vi/UPg7ISIz8I8/oar2.jpg?sqp=-oaymwEkCJUDENAFSFqQAgHyq4qpAxMIARUAAAAAJQAAyEI9AICiQ3gB&rs=AOn4CLDLjOfQ0GgQxrC7OYk0YfuWGj7dDA"
  },
  {
    "id": "HVmnVI5rx0A",
    "title": "El TECNICO saca cosas CHULAS 🎴👌 #mtgnt #edh #mtg #mtgone #edhcommander #tcg",
    "thumbnail": "https://i.ytimg.com/vi/HVmnVI5rx0A/oar3.jpg?sqp=-oaymwEkCJUDENAFSFqQAgHyq4qpAxMIARUAAAAAJQAAyEI9AICiQ3gB&rs=AOn4CLAqWQludo1JYQ__X9KSYwXF_DPPzw"
  },
  {
    "id": "FAbP745NYkI",
    "title": "Nueva Apertura y NUEVO RIVAL 👀🎴  #mtg #edh #edhcommander #tcg #magicthegatheringcommunity #mtgnt",
    "thumbnail": "https://i.ytimg.com/vi/FAbP745NYkI/oar1.jpg?sqp=-oaymwEkCJUDENAFSFqQAgHyq4qpAxMIARUAAAAAJQAAyEI9AICiQ3gB&rs=AOn4CLCTj5-zLSg05SoWjniegqX67Y2oyQ"
  },
  {
    "id": "EdV9azadLXQ",
    "title": "Lo ACEPTO me gusta el MONO NEGRO 🙏⚫  #mtg #edh #tcg #magicthegatheringcommunity #edhcommander",
    "thumbnail": "https://i.ytimg.com/vi/EdV9azadLXQ/oar3.jpg?sqp=-oaymwEkCJUDENAFSFqQAgHyq4qpAxMIARUAAAAAJQAAyEI9AICiQ3gB&rs=AOn4CLClwcUJDlelhSXMyhQuw-UxgbsVXg"
  },
  {
    "id": "qtBM04rXQt0",
    "title": "La Técnica del Técnico 🎴😎Derechos Reservados: @bastian_hg39  #mtg #edh #mtgnt #mtgone #unboxing",
    "thumbnail": "https://i.ytimg.com/vi/qtBM04rXQt0/oar2.jpg?sqp=-oaymwEkCJUDENAFSFqQAgHyq4qpAxMIARUAAAAAJQAAyEI9AICiQ3gB&rs=AOn4CLDc9Ob5y9ytNdNb40mZrWSYcJwmBQ"
  },
  {
    "id": "7EQihuVGv48",
    "title": "NO ES POR PRESUMIR PERO TENGO SUERTE 🎴☪️  #mtgnt #mtgone #unboxing #edgeofeternities #mtg #edh",
    "thumbnail": "https://i.ytimg.com/vi/7EQihuVGv48/oar1.jpg?sqp=-oaymwEkCJUDENAFSFqQAgHyq4qpAxMIARUAAAAAJQAAyEI9AICiQ3gB&rs=AOn4CLCbYfrYXyw8zZ6pxit0lwzllZdxAQ"
  },
  {
    "id": "vApETN3Ac3I",
    "title": "Mono Verde y Mono Azul  🐵🟢🔵  #mtg #edh #mtgnt #mtgone #unboxing",
    "thumbnail": "https://i.ytimg.com/vi/vApETN3Ac3I/oar1.jpg?sqp=-oaymwEkCJUDENAFSFqQAgHyq4qpAxMIARUAAAAAJQAAyEI9AICiQ3gB&rs=AOn4CLCkEHaqjcnaZGruOWnRvuFMc-KhAg"
  }
];

export const officialSeries = [
  {
    "id": "PLQPlwFPMsdeU",
    "name": "Desacomodando Cartón",
    "theme": "desacomodando",
    "thumbnail": "https://i.ytimg.com/vi/A5k3IFU91Q8/hqdefault.jpg?sqp=-oaymwEXCOADEI4CSFryq4qpAwkIARUAAIhCGAE=&rs=AOn4CLDCFdYG5eQiS21kmsTTmM0hgjDKEQ"
  },
  {
    "id": "PLL1xyQSZQScnCkSOL6_h_t2LkP2DRhnpa",
    "name": "Abriendo Cartón",
    "theme": "abriendo",
    "thumbnail": "https://i.ytimg.com/vi/P4SgOtHY7Q4/hqdefault.jpg?sqp=-oaymwEXCOADEI4CSFryq4qpAwkIARUAAIhCGAE=&rs=AOn4CLAI8WE91KaKorNlCQ2x5SRKxAHrAA"
  },
  {
    "id": "PLL1xyQSZQScmQh24MXKTVYf7SeZM6r1sD",
    "name": "7 Días, 7 Sobres",
    "theme": "sobres",
    "thumbnail": "https://i.ytimg.com/vi/t19RRKYGFvs/hqdefault.jpg?sqp=-oaymwExCOADEI4CSFryq4qpAyMIARUAAIhCGAHwAQH4AbYIgAKAD4oCDAgAEAEYZSBlKGUwDw==&rs=AOn4CLDdZyNcV1e44vzQWnsO-t--EmEklQ"
  }
];

export const shortsPage = mediaLinks.youtube + '/shorts';

export const featuredEpisode = {
  ...officialVideos[0],
  description: "🎴 ¡Nuestra cuarta partida de Commander llegó!",
  publishedAt: "2026-09-07T11:00:06-07:00",
};

export const editorialCatalog = { videos: officialVideos, shorts: officialShorts, featured: featuredEpisode };

export const videoUrl = id => 'https://www.youtube.com/watch?v=' + id;
