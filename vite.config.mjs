import { existsSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import { sanctuaryArtwork } from './src/site-content.mjs';
import { officialSiteOrigin, privacyPath, siteMetadata } from './src/site-metadata.mjs';

const sanctuaryFile = 'santuario-invocacion-v2.webp';

export default defineConfig(({ command }) => {
  if (command === 'build') {
    const publicDir = new URL('./public/', import.meta.url);
    const publicCopy = existsSync(publicDir)
      && readdirSync(publicDir, { recursive: true }).some(file => file.split(/[\\/]/).pop() === sanctuaryFile);
    const artworkUrl = new URL('./src/artwork/' + sanctuaryFile, import.meta.url);
    const artworkCopy = existsSync(fileURLToPath(artworkUrl));
    if (publicCopy || (artworkCopy && (!sanctuaryArtwork.approved || !sanctuaryArtwork.credit.trim()))) {
      throw new Error('El santuario requiere permiso y crédito en site-content.mjs. Usa src/artwork para el archivo autorizado.');
    }
  }
  const paths = ['/', privacyPath];
  return {
    build: {
      rollupOptions: {
        input: ['index.html', 'privacidad.html'].map(page => fileURLToPath(new URL(page, import.meta.url))),
      },
    },
    plugins: [{
      name: 'site-metadata',
      transformIndexHtml(_html, { path }) {
        return siteMetadata(path === privacyPath || path === privacyPath + '.html' ? privacyPath : '/');
      },
      generateBundle() {
        const urls = paths.map(path => '  <url><loc>' + officialSiteOrigin + path + '</loc></url>').join('\n');
        this.emitFile({
          type: 'asset',
          fileName: 'sitemap.xml',
          source: '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + urls + '\n</urlset>\n',
        });
      },
    }],
  };
});
