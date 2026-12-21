import { mediaLinks } from './channel-links.mjs';

export const siteName = 'Acomodando Cartón';
export const siteTitle = siteName + ' | Generador de comandantes MTG y comunidad Commander';
export const siteDescription = 'Descubre nuevos comandantes de Magic: The Gathering, explora combinaciones de colores, acepta desafíos de Commander y conoce la comunidad de Acomodando Cartón.';
const socialImage = '/acomodando-carton-social.jpg';
const socialAlt = 'Logotipo de Acomodando Cartón sobre la ilustración de la taberna de Commander';

export function siteOrigin(value) {
  if (!value?.trim()) return undefined;
  const url = new URL(value.trim());
  if (url.protocol !== 'https:' || url.username || url.password || url.pathname !== '/' || url.search || url.hash
    || url.port || !url.hostname.includes('.') || url.hostname.endsWith('.localhost')) {
    throw new Error('SITE_URL debe ser el origen HTTPS definitivo del sitio, sin ruta ni parámetros.');
  }
  return url.origin;
}

export function siteMetadata(origin) {
  const home = origin && origin + '/';
  const image = origin && origin + socialImage;
  const organization = {
    '@type': 'Organization',
    name: siteName,
    sameAs: [mediaLinks.youtube, mediaLinks.instagram, mediaLinks.tiktok],
    ...(home && { '@id': home + '#organizacion', url: home, logo: origin + '/favicon.png' })
  };
  const data = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: siteName,
    description: siteDescription,
    inLanguage: 'es',
    publisher: organization,
    ...(home && { url: home })
  };
  const tags = [
    { tag: 'meta', attrs: { name: 'description', content: siteDescription } },
    ...Object.entries({ type: 'website', title: siteTitle, description: siteDescription, site_name: siteName, locale: 'es_MX',
      ...(home && { url: home, image, 'image:width': '1200', 'image:height': '630', 'image:alt': socialAlt }) })
      .map(([key, content]) => ({ tag: 'meta', attrs: { property: 'og:' + key, content } })),
    ...Object.entries({ card: 'summary_large_image', title: siteTitle, description: siteDescription,
      ...(home && { image, 'image:alt': socialAlt }) })
      .map(([key, content]) => ({ tag: 'meta', attrs: { name: 'twitter:' + key, content } })),
    { tag: 'script', attrs: { type: 'application/ld+json' }, children: JSON.stringify(data).replaceAll('<', '\\u003c') }
  ];
  if (home) tags.push({ tag: 'link', attrs: { rel: 'canonical', href: home } });
  return tags.map(tag => ({ ...tag, injectTo: 'head' }));
}
