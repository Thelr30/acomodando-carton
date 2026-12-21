import { mediaLinks } from './channel-links.mjs';

export const officialSiteOrigin = 'https://acomodando-carton.pages.dev';
export const privacyPath = '/privacidad';
export const siteName = 'Acomodando Cartón';
export const siteTitle = siteName + ' | Generador de comandantes MTG y comunidad Commander';
export const siteDescription = 'Descubre nuevos comandantes de Magic: The Gathering, explora combinaciones de colores, acepta desafíos de Commander y conoce la comunidad de Acomodando Cartón.';
const socialImage = officialSiteOrigin + '/acomodando-carton-social.jpg';
const socialAlt = 'Logotipo de Acomodando Cartón sobre la ilustración de la taberna de Commander';

export function siteMetadata(path = '/') {
  const privacyPage = path === privacyPath;
  const title = privacyPage ? 'Política de privacidad | ' + siteName : siteTitle;
  const description = privacyPage
    ? 'Consulta cómo Acomodando Cartón utiliza el almacenamiento local, los servicios externos y las opciones de privacidad.'
    : siteDescription;
  const home = officialSiteOrigin + '/';
  const url = officialSiteOrigin + path;
  const organization = {
    '@type': 'Organization',
    '@id': home + '#organizacion',
    name: siteName,
    url: home,
    logo: officialSiteOrigin + '/favicon.png',
    sameAs: [mediaLinks.youtube, mediaLinks.instagram, mediaLinks.tiktok],
  };
  const data = {
    '@context': 'https://schema.org',
    '@type': privacyPage ? 'WebPage' : 'WebSite',
    name: privacyPage ? 'Política de privacidad' : siteName,
    description,
    inLanguage: 'es',
    publisher: organization,
    url,
  };
  const tags = [
    { tag: 'link', attrs: { rel: 'canonical', href: url } },
    { tag: 'meta', attrs: { name: 'description', content: description } },
    ...Object.entries({ type: 'website', title, description, site_name: siteName, locale: 'es_MX',
      url, image: socialImage, 'image:width': '1200', 'image:height': '630', 'image:alt': socialAlt })
      .map(([key, content]) => ({ tag: 'meta', attrs: { property: 'og:' + key, content } })),
    ...Object.entries({ card: 'summary_large_image', title, description,
      image: socialImage, 'image:alt': socialAlt })
      .map(([key, content]) => ({ tag: 'meta', attrs: { name: 'twitter:' + key, content } })),
    { tag: 'script', attrs: { type: 'application/ld+json' }, children: JSON.stringify(data).replaceAll('<', '\\u003c') }
  ];
  return tags.map(tag => ({ ...tag, injectTo: 'head' }));
}
