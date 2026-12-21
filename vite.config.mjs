import { existsSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import { sanctuaryArtwork } from './src/site-content.mjs';
import { siteMetadata, siteOrigin } from './src/site-metadata.mjs';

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
  const origin = siteOrigin(process.env.SITE_URL);
  return {
    plugins: [{
      name: 'site-metadata',
      transformIndexHtml: () => siteMetadata(origin),
      generateBundle() {
        if (!origin) return;
        this.emitFile({ type: 'asset', fileName: 'robots.txt', source: 'User-agent: *\nAllow: /\nDisallow: /api/\nSitemap: ' + origin + '/sitemap.xml\n' });
        this.emitFile({ type: 'asset', fileName: 'sitemap.xml',
          source: '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>'
            + origin + '/</loc></url></urlset>\n' });
      }
    }]
  };
});
