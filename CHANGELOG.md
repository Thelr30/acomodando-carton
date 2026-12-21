# Historial de cambios

## 10.2.0 — Preparación de publicidad manual

- Se corrigió la ruta de `ads.txt` y se conservó la verificación existente de AdSense.
- Se prepararon dos ubicaciones manuales y una tercera opcional. Los identificadores están pendientes y la publicidad parte desactivada.
- Los marcadores de desarrollo permiten revisar la distribución sin acceder a la red publicitaria. La carga real queda condicionada al origen oficial, el interruptor global, un bloque válido y la decisión comunicada por la CMP.
- Se añadió una carga asíncrona compartida y una única solicitud por ubicación y documento. Se mantienen las directivas de seguridad y se documentó el procedimiento de activación.
- Pasaron las 54 pruebas y la compilación. En Chrome se comprobó el ads.txt servido como texto, la regresión de las herramientas y las ubicaciones locales entre 320 y 1920 px. La vista previa de producción no mostró marcadores ni efectuó solicitudes publicitarias.
- Lighthouse local con anuncios desactivados registró rendimiento de 89 en móvil y 100 en escritorio, accesibilidad de 100 en ambos, LCP de 3,20 s y 0,81 s y CLS de 0,076 y 0,001 respectivamente. Son mediciones de laboratorio. El LCP móvil aún supera la referencia de 2,5 s. Quedan pendientes las comprobaciones con los identificadores reales, el consentimiento certificado y la aprobación.


## 10.1.0 — Preparación para Google AdSense

- Se agregó la metaetiqueta de verificación de AdSense a la portada. Se conservó el archivo de Search Console.
- El dominio oficial de Cloudflare Pages se refleja en canonical, Open Graph, metadatos SEO, JSON-LD, sitemap y robots.
- Se publicó en la compilación una política de privacidad estática enlazada desde el pie y se documentaron los permisos pendientes para una eventual revisión de AdSense.
- La publicidad y la gestión de consentimiento quedan pendientes de configuración y validación.
- Pasaron las 48 pruebas y la compilación. En Vite Preview se comprobaron los metadatos, el archivo intacto de Search Console y el acceso por teclado a privacidad. No se observaron solicitudes publicitarias durante la comprobación en Chrome.


## 10.0.0 — Preparación del lanzamiento oficial

- Se actualizó la versión del proyecto y del archivo de bloqueo a `10.0.0`.
- El README presenta las herramientas, la arquitectura y la configuración de Cloudflare Pages. Incluye los canales oficiales y los dos manuales V10 de `docs/`.
- Se reforzaron las exclusiones de archivos locales y se documentaron las atribuciones y las autorizaciones pendientes.
- Esta versión conserva la interfaz y las funcionalidades de la V9.3.
- Validación local en Node.js 22.14.0. Pasaron 48 pruebas y la compilación reprodujo, byte por byte, los 55 archivos de la V9.3. El archivo más grande fue el video de 8,04 MiB.
- La revisión en Chrome cubrió navegación, tiradas y enlaces compartidos, persistencia, catálogo audiovisual, galería y cotización. Quedan pendientes el dominio, la vista previa de producción y las autorizaciones documentadas en el README.

## 9.3.0 — Optimización y preparación para producción

### Cambios

- La portada precarga según el ancho su ilustración existente. La navegación, portada y pie de página se cargan antes que las herramientas. El catálogo de comandantes se importa al generar un resultado o un desafío. El render sigue siendo React en cliente. Los metadatos, los datos estructurados y el aviso para navegadores sin JavaScript están en el HTML de compilación.
- Anton, Barlow y Chakra Petch se sirven como WOFF2 locales con sus licencias. Se retiró la hoja de una fuente que ya no tenía referencias. Las brasas de la portada se pausan fuera de pantalla.
- Se conservaron las ilustraciones y los originales. Se usan WebP para logotipos, retratos y arte de La Forja. La galería carga copias de 432 × 768 y descarga cada JPEG original de 720 × 1280 al ampliar. El anuncio mantiene su portada, subtítulos y carga del MP4 bajo demanda.
- El generador bloquea tiradas solapadas y cancela una consulta al cambiar filtros o al desmontarse. Generador y desafíos comparten el catálogo cuando coinciden. Si todos dejan de esperar, se cancela la descarga. Se conserva la caché de 24 horas y se respetan los intervalos por endpoint, las respuestas 429 y Retry-After. Un 404 inicial significa catálogo vacío. Las cartas con una imagen fallida muestran un estado alternativo. [Límites de Scryfall](https://scryfall.com/docs/api/rate-limits)
- Se revisaron los enlaces de cartas, los orígenes externos y las credenciales con una búsqueda de patrones y npm audit. El sitio sirve encabezados defensivos, caché larga solo para los archivos compilados con huella y una CSP de observación. El pie añade contacto, créditos y una explicación del almacenamiento local y servicios externos. [Encabezados de Pages](https://developers.cloudflare.com/pages/configuration/headers/)
- SEO incluye título, descripción, sitio y organización en JSON-LD, favicon oficial, robots.txt y la tarjeta social de 1200 × 630. El dominio definitivo activa sitemap, URL canónica y las URLs absolutas para redes. [Open Graph](https://ogp.me/)

### Recursos medidos

| Recurso | V9.2 | V9.3 |
| --- | ---: | ---: |
| Entrada JS antes de las herramientas | 500,27 kB | 239,66 kB |
| Entrada JS comprimida (gzip de Vite) | 159,00 kB | 74,88 kB |
| Logotipo del canal | 1.556.242 B | 21.314 B |
| Logotipo de Desacomodando Cartón | 252.776 B | 54.080 B |
| Retratos de comunidad | 588.364 B | 194.848 B |
| Ilustraciones activas de La Forja | 1.610.905 B | 106.074 B |
| Imágenes de la cuadrícula de La Forja | 625.875 B | 219.666 B |
| MP4 de producción | 8.425.035 B | 8.425.035 B |
| Directorio de producción | 18.941.879 B | ≈ 18,08 MB |

El catálogo de herramientas se entrega en un módulo aparte de 260,93 kB. La reducción indicada corresponde a la entrada inicial, pues la aplicación descarga sus módulos adicionales al montarla. El anuncio es MP4 de 1280 × 720, H.264 con AAC, de aproximadamente 52,7 segundos. Ningún archivo de la compilación excede 25 MiB. El original de 124,2 MiB se conserva en el archivo local. Para un futuro video que exceda el límite, preparar una copia web o evaluar almacenamiento externo como R2 con autorización previa. [Límite por archivo en Cloudflare Pages](https://developers.cloudflare.com/pages/platform/limits/#file-size)

### Rendimiento de laboratorio

| Perfil | Versión | Rendimiento | Accesibilidad | Buenas prácticas | SEO | LCP | CLS | TBT |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Móvil | 9.2 | 67 | 100 | 96 | 92 | 12,08 s | 0,076 | 77 ms |
| Móvil | 9.3 | 88 | 100 | 100 | 100 | 3,31 s | 0,076 | 88 ms |
| Escritorio | 9.2 | 86 | 100 | 96 | 92 | 2,59 s | 0,009 | 0 ms |
| Escritorio | 9.3 | 100 | 100 | 100 | 100 | 0,81 s | 0,001 | 6 ms |

En móvil, el rendimiento y el LCP quedaron fuera de los objetivos orientativos de 90 y 2,5 s. El CLS quedó por debajo de 0,1 en ambos perfiles. Durante la iteración, Lighthouse mostró que el pie de página se desplazaba cuando se montaban las herramientas. Se corrigió el orden de montaje y se volvió a medir.

Las pruebas usan Lighthouse 12.8.2 y Chrome en Vite Preview local, con perfiles simulados independientes y la compilación de referencia conservada antes de editar. Los resultados son mediciones puntuales, no datos reales de usuarios. El INP de campo se debe medir con tráfico real. TBT es una métrica de diagnóstico del laboratorio. [Métricas web de laboratorio y campo](https://web.dev/articles/vitals)

### Pruebas y alcance

- npm test (48 aprobadas), npm audit (cero vulnerabilidades conocidas), npm run build y Chrome sobre Vite Preview. El proyecto carece de un script de lint. El build conserva los avisos de directivas `use client` de Framer Motion.
- Chrome en 320, 375, 390, 430, 768, 1024, 1440 y 1920 px. Se verificaron tiradas individuales y dobles con respuestas controladas, impresión española, símbolos, filtros avanzados, favoritos, historial, desafíos, anclas, visor, cotización e integración de La Forja. Las pruebas de Node también cubren varias caras, compatibilidad, brackets, reglas de identidad de color y recuperación con errores.
- Se verificó la generación de canonical, tarjetas sociales, robots y sitemap con un origen de prueba en un directorio temporal. La compilación principal queda lista para recibir el origen real.
- Axe se combinó con navegación por teclado, restauración de foco y revisión de contraste. Se corrigió la semántica del panel de contacto y se aclararon dos tonos del degradado metálico. Cinco pares representativos de texto y fondo, incluidos campos, etiquetas, fotos, navegación y footer, superaron 8,9:1. Axe no detectó infracciones y dejó los fondos con gradientes y transparencias para revisión manual complementaria. La CSP se comprobó en modo de observación con un proxy local sobre Vite Preview y no emitió avisos durante el recorrido.
- La copia del proyecto carece de datos de Git. El inventario y las mediciones se tomaron sobre esta copia local.

### Archivos principales

La versión se fijó en `package.json` y `package-lock.json`. El procedimiento de despliegue y mantenimiento se agregó a `README.md`.

- Arranque y secciones en `src/main.jsx`, `src/SiteShell.jsx`, `src/SiteTools.jsx`, `src/SiteEditorial.jsx`, `src/SiteNavigation.jsx` y `src/channel-links.mjs`.
- Recursos en `src/artwork/`, `src/site-fonts.css`, `src/styles.css`, `src/v7-theme.css`, `src/v73-identity.css`, `src/EditorialArtwork.jsx`, `src/CommunityProfiles.jsx`, `src/community-members.mjs`, `src/ProxyForge.jsx`, `src/ForgeGallery.jsx`, `src/forge-gallery.mjs` y los derivados de `public/images/`.
- Generador y estabilidad en `src/CommanderGenerator.jsx`, `src/CommanderResult.jsx`, `src/GuildChallenges.jsx`, `src/scryfall-request.mjs`, `src/commander-catalog.mjs`, `src/commander-cards.mjs`, `src/commander-favorites.mjs` y `src/shared-commander.mjs`.
- Preparación en `vite.config.mjs`, `index.html`, `src/site-metadata.mjs`, `public/_headers`, `public/_routes.json`, `public/robots.txt`, el favicon, la tarjeta social y las licencias de fuentes. El correo se comparte desde `src/site-content.mjs`, consumido por `src/forge-quote.mjs`. Pruebas nuevas en `test/site-metadata.test.mjs` y `test/production-scryfall.test.mjs`.

### Pendientes para la V10.0

1. Confirmar el origen HTTPS definitivo y configurarlo como `SITE_URL`. En una vista previa real comprobar cache, función de videos, rutas, CSP y el resultado al compartir un enlace en WhatsApp, Facebook y Discord.
2. Resolver los permisos de ilustraciones, marcas y reproducciones de cartas mostradas en La Forja, y verificar los derechos del audio y de cualquier arte de terceros en el anuncio. El crédito del santuario a Posty se mantiene. La política de Wizards excluye las reproducciones proxy de su política general de contenido de fans y distingue las cartas de prueba personales y no comerciales. Esa postura no acredita el uso promocional de las muestras. [Política de contenido de fans](https://company.wizards.com/en/legal/fancontentpolicy) · [Postura sobre proxies y cartas de prueba](https://magic.wizards.com/en/news/announcements/proxies-policy-and-communication-2016-01-14)
3. Si se habilita la consulta en vivo a YouTube Data API, revisar el aviso de privacidad y condiciones con el responsable del sitio y comprobar atribución, conservación de datos y alta de la clave en el entorno real. [Políticas para desarrolladores de YouTube](https://developers.google.com/youtube/terms/developer-policies)
4. Repetir la revisión de contraste y la validación táctil en dispositivos físicos. Medir el INP de campo tras contar con tráfico real. Confirmar si el rendimiento móvil cumple el objetivo en el entorno final.
