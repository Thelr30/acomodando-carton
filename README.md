# Acomodando Cartón

Acomodando Cartón reúne herramientas para jugar Commander en *Magic: The Gathering* y el contenido de la comunidad de Posty y Haware. El sitio ayuda a descubrir comandantes, organizar ideas para nuevos mazos y encontrar partidas, desafíos y creaciones del canal.

**Versión 10.2.0** · [Sitio oficial](https://acomodando-carton.pages.dev/) · [Registro de cambios](CHANGELOG.md)

## Qué puedes hacer

| Sección | Funcionalidades |
| --- | --- |
| **Generador de comandantes** | Genera un comandante individual o una pareja compatible. Filtra por identidad de color, rareza, precio, valor de maná, popularidad y estrategia. Consulta las caras de la carta, sus habilidades, los símbolos de maná y los enlaces de referencia. Las recomendaciones por bracket orientan la construcción del mazo completo. |
| **Historial y enlaces compartidos** | Recupera las últimas diez tiradas y comparte un resultado mediante un enlace. |
| **Mi Grimorio** | Guarda comandantes y parejas, añade notas y exporta o importa favoritos en formato JSON. Los datos se guardan en el navegador. |
| **El destino del gremio** | Genera retos, acepta un desafío semanal y registra el progreso localmente. |
| **Contenido audiovisual** | Explora episodios, Shorts y series oficiales de YouTube, junto con el catálogo por categorías. |
| **Comunidad** | Conoce a Posty y Haware, lee la historia del canal y encuentra los enlaces para participar. El comandante de la semana y las listas de mazos dependen de la configuración editorial. |
| **La Forja del Cartón** | Reproduce el anuncio bajo demanda, explora la galería y prepara una solicitud de cotización. Puedes abrir un borrador en tu aplicación de correo o copiar la solicitud. Los nombres pueden autocompletarse desde el generador y el Grimorio. |

### Datos y almacenamiento

El generador consulta [Scryfall](https://scryfall.com/docs/api) para obtener el catálogo, las imágenes y los símbolos. Las vistas en español priorizan una impresión oficial cuando está disponible. En navegadores compatibles puede ofrecerse una traducción automática identificada como tal. El texto Oracle original sigue disponible.

Los filtros, favoritos, historial, desafíos y preferencias se conservan en el navegador. La cotización se prepara localmente y el envío se confirma en la aplicación de correo. Las funciones principales se pueden usar sin cuenta.

## Tecnologías y arquitectura

React 19 y JavaScript con módulos ES, Vite 6 para la compilación, Framer Motion para animaciones, Lucide para iconos y CSS para estilos. Las pruebas se ejecutan con el runner integrado de Node.js.

| Ruta | Responsabilidad |
| --- | --- |
| [`src/`](src/) | Portada, navegación, herramientas, integración con Scryfall, persistencia local y configuración editorial. |
| [`public/`](public/) | Imágenes, video, subtítulos y configuración de archivos estáticos para Pages. |
| [`functions/api/videos.js`](functions/api/videos.js) | Función opcional de Cloudflare Pages para consultar YouTube Data API y servir el catálogo con caché. |
| [`test/`](test/) y `src/*.test.mjs` | Pruebas de dominio, persistencia e integraciones. |
| [`docs/`](docs/) | Manuales técnico y de usuario. |

## Instalación y ejecución local

Usa **Node.js 22.x** y npm. Desde la raíz del proyecto, instala las versiones registradas en el archivo de bloqueo e inicia Vite.

```sh
npm ci
npm run dev
```

Abre la dirección local que indique Vite. Para probar y revisar la compilación de producción, ejecuta estos comandos.

```sh
npm test
npm run build
npm run preview
```

Vite genera `dist/`. La vista previa local sirve los archivos compilados y el sitio utiliza el catálogo audiovisual editorial cuando la función de Pages no está disponible.

## Despliegue en Cloudflare Pages

Una vez autorizado el despliegue, conecta el repositorio de GitHub correspondiente a Pages y configura la rama de producción elegida por el equipo. Usa los siguientes valores. [Configuración oficial de compilación](https://developers.cloudflare.com/pages/configuration/build-configuration/) · [Entorno y versión de Node.js](https://developers.cloudflare.com/pages/configuration/build-image/)

| Parámetro | Valor |
| --- | --- |
| Directorio raíz | Raíz del repositorio |
| Entorno de compilación | Node.js 22.x |
| Comando de compilación | `npm run build` |
| Directorio de salida | `dist` |
| Límite de recursos de Pages | 25 MiB por archivo |

- La compilación usa el dominio oficial definido en [`src/site-metadata.mjs`](src/site-metadata.mjs) para las URL canónicas, el sitemap y los metadatos de redes sociales. `robots.txt` enlaza ese sitemap. La configuración de compilación ya no depende de la antigua variable `SITE_URL`.
- Configura `YOUTUBE_API_KEY` como secreto de servidor únicamente si se habilita la consulta dinámica a YouTube. Los valores opcionales `YOUTUBE_CHANNEL_ID` y `YOUTUBE_EPISODES_PLAYLIST_ID` permiten ajustar el catálogo. Con el catálogo editorial se puede operar sin clave. [Secretos de Pages Functions](https://developers.cloudflare.com/pages/functions/bindings/#secrets)
- Comprueba en una vista previa autorizada los encabezados, la caché, las rutas y `/api/videos`. La CSP está configurada en modo de observación. El límite de tamaño se aplica a cada archivo publicado. [Encabezados de Pages](https://developers.cloudflare.com/pages/configuration/headers/) · [Límites de Pages](https://developers.cloudflare.com/pages/platform/limits/#file-size)

### Preparación para Google AdSense

- El sitio oficial es [acomodando-carton.pages.dev](https://acomodando-carton.pages.dev/). La portada incluye la metaetiqueta de verificación del editor `ca-pub-1580223315169046`. No se cargan scripts publicitarios ni se muestran anuncios. El archivo HTML de Search Console se mantiene en `public/`. [Métodos de verificación de AdSense](https://support.google.com/adsense/answer/7584263?hl=es)
- La [política de privacidad](https://acomodando-carton.pages.dev/privacidad) se publica en `/privacidad` y está enlazada desde el pie. Explica los datos locales, los servicios externos, el formulario por correo y el uso previsto de tecnologías publicitarias.
- Antes de solicitar la revisión, comprueba en el dominio público que Google pueda leer el `head`, el sitemap, `robots.txt` y la política. Comprueba también el reconocimiento del sitio en el panel de AdSense. La metaetiqueta identifica la cuenta de editor y la aprobación depende de la revisión de Google. [Gestión de sitios en AdSense](https://support.google.com/adsense/answer/12131223?hl=es)
- Antes de activar anuncios, aplica los controles de consentimiento que correspondan. Para publicidad personalizada en el EEE, el Reino Unido y Suiza, configura una CMP certificada por Google e integrada con el TCF. Revisa los requisitos de cookies incluso si eliges anuncios no personalizados. Esta versión no incorpora una CMP. [Requisitos de consentimiento](https://support.google.com/adsense/answer/13554116?hl=es)

### Publicidad manual en la V10.2

| Ubicación | Clave de configuración | Estado inicial |
| --- | --- | --- |
| Después de la portada, antes del generador | `beforeGenerator` | Preparada, sin identificador |
| Después del generador, antes de Mi Grimorio | `afterGenerator` | Preparada, sin identificador |
| Después de Contenido | `afterVideos` | Opcional y desactivada |

Durante el desarrollo con `npm run dev`, abre la portada con `?vista-publicidad=1` para ver las dos ubicaciones iniciales, o con `?vista-publicidad=todas` para incluir la tercera. Son marcadores gráficos. La compilación de producción descarta ese parámetro y los entornos de preview no solicitan anuncios.

#### Activación después de la aprobación

1. Confirma en AdSense que el sitio oficial está listo y que el archivo [ads.txt](public/ads.txt) publicado en `/ads.txt` está reconocido. Mantén apagados los anuncios automáticos en la cuenta. [Guía de ads.txt](https://support.google.com/adsense/answer/12171612?hl=es) · [Configuración de anuncios](https://support.google.com/adsense/answer/7037624?hl=es)
2. Crea bloques manuales de display adaptables en AdSense. Copia el valor real de `data-ad-slot` de cada bloque en `slotId` de la ubicación correspondiente en [ad-config.mjs](src/ad-config.mjs). Deja una ubicación con `enabled: false` para excluirla. La configuración inicial utiliza formato horizontal adaptable.
3. Conecta la CMP certificada elegida mediante `connectAdConsent(source)` en [ad-consent.mjs](src/ad-consent.mjs). El adaptador debe exponer `getSnapshot()` y `subscribe(listener)`, que devuelve la función de baja. Traduce a `allowed` únicamente una autorización real para solicitar publicidad según la CMP y los requisitos regionales. Usa `pending` mientras falten señales o `denied` cuando la CMP impida la solicitud. Emite los cambios, incluida la retirada. La CMP debe proporcionar a Google las señales aplicables. El adaptador solo decide si la aplicación puede iniciar la solicitud, y no reemplaza la CMP. [Requisitos de consentimiento de Google](https://support.google.com/adsense/answer/13554116?hl=es)
4. Actualiza la política de privacidad de acuerdo con la configuración efectiva, resuelve los permisos de contenido y valida el comportamiento de la CMP y las directivas de seguridad. La CSP actual permanece en modo de observación. Antes de usar una política de bloqueo con anuncios, revisa las directivas necesarias para la CMP y AdSense y prueba su compatibilidad.
5. Cambia `adConfig.enabled` a `true` cuando estos puntos estén resueltos y vuelve a compilar. El componente exige una compilación de producción en el origen oficial, un identificador válido y consentimiento habilitante. Carga un solo script asíncrono y solicita cada ubicación una vez por documento cuando entra en pantalla. El formulario de cotización no aporta datos a esa solicitud. [Políticas de emplazamiento publicitario](https://support.google.com/adsense/answer/1346295?hl=es)

## Manuales

- [Manual de usuario de Acomodando Cartón V10](docs/Manual_usuario_Acomodando_Carton_V10.docx)
- [Manual técnico de Acomodando Cartón V10](docs/Manual_tecnico_Acomodando_Carton_V10.docx)

## Atribuciones y preparación del lanzamiento

Acomodando Cartón es un proyecto independiente de aficionados. Los datos y las imágenes de cartas del generador proceden de Scryfall. Las tipografías Anton, Barlow y Chakra Petch incluyen sus [licencias SIL Open Font License](public/font-licenses.txt). La ilustración del santuario está acreditada a Posty y consta como aprobada en la [configuración del sitio](src/site-content.mjs).

Antes de publicar, verifica los derechos de uso de las cartas y marcas que aparecen en la galería, así como el arte y audio de terceros del anuncio. Confirma también el registro de autorización de los demás recursos gráficos donde corresponda. La postura de Wizards sobre cartas de prueba personales y no comerciales no acredita por sí sola el uso promocional de reproducciones. [Política de contenido de fans](https://company.wizards.com/en/legal/fancontentpolicy) · [Postura de Wizards sobre cartas de prueba](https://magic.wizards.com/es/news/announcements/proxies-policy-and-communication-2016-01-14)

Si se activa la integración dinámica con YouTube, revisa la atribución y la política de privacidad aplicables. [Políticas de YouTube Data API](https://developers.google.com/youtube/terms/developer-policies)

### Revisión de contenido previa a AdSense

| Recurso | Qué debe confirmarse |
| --- | --- |
| Galería, anuncio y cotización de La Forja | Autorización para mostrar y promocionar las reproducciones, sus ilustraciones, marcos, marcas y símbolos. El aviso de uso casual no sustituye esos permisos. Revisar las muestras junto con el formulario, ya que las políticas de Google restringen la promoción de productos falsificados y las infracciones de derechos de autor. |
| Ilustración de la taberna y tarjeta social | Titularidad y alcance del permiso para un sitio con publicidad y para la difusión de la tarjeta social derivada. |
| Ilustración del santuario y retratos | El crédito y la aprobación de Posty para el santuario constan en la configuración. Confirmar el alcance para monetización y los permisos de las fotografías de los integrantes. |
| Logotipos, iconos de Magic e imágenes de cartas | Distinguir los logotipos propios de Acomodando y Desacomodando Cartón de las marcas y símbolos de terceros que puedan incorporar. Confirmar el alcance de uso del arte y los símbolos suministrados por Scryfall. Indicar su procedencia no acredita una licencia comercial. |
| Anuncio y contenido audiovisual | Confirmar derechos de audio y arte de terceros en el anuncio y comprobar la atribución de YouTube si se activa su API dinámica. |

[Políticas para editores de Google](https://support.google.com/publisherpolicies/answer/10502938?hl=es) · [Política de contenido de fans de Wizards](https://company.wizards.com/en/legal/fancontentpolicy) · [Postura de Wizards sobre cartas de prueba](https://magic.wizards.com/es/news/announcements/proxies-policy-and-communication-2016-01-14)

## Canales oficiales

[YouTube](https://www.youtube.com/@AcomodandoCarton) · [Instagram](https://www.instagram.com/acomodando_karton/) · [TikTok](https://www.tiktok.com/@acomodando.carton) · [hawareandthelr30@gmail.com](mailto:hawareandthelr30@gmail.com)
