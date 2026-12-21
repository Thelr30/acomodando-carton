import React from 'react';
import { Instagram, Music2, Sparkles, Youtube } from 'lucide-react';
import { Brand, TavernArtwork } from './EditorialArtwork.jsx';
import { siteSections } from './SiteNavigation.jsx';
import { mediaLinks } from './channel-links.mjs';
import { forgeEmail } from './site-content.mjs';

const networks = [
  { id: 'youtube', label: 'YouTube', icon: Youtube },
  { id: 'instagram', label: 'Instagram', icon: Instagram },
  { id: 'tiktok', label: 'TikTok', icon: Music2 },
];
const availableNetworks = networks.filter(({ id }) => mediaLinks[id]);

export function SocialLinks({ className = '' }) {
  if (!availableNetworks.length) return null;
  return <div className={'official-social ' + className}>
    {availableNetworks.map(({ id, label, icon: Icon }) => <a key={id} href={mediaLinks[id]} target="_blank" rel="noreferrer">
      <Icon size={18} aria-hidden="true"/> {label}
    </a>)}
  </div>;
}

export function TavernHero() {
  return <section className="hero" id="inicio">
    <TavernArtwork/>
    <div className="hero-copy">
      <div className="eyebrow"><span className="eyebrow-line"/> UN LUGAR PARA QUIENES JUEGAN COMMANDER</div>
      <h1 className="metal-heading"><span>El cartón</span>{' '}<em>nos ha reunido.</em></h1>
      <p className="hero-lead">Bienvenido a nuestra taberna. Aquí se habla de Magic, se prueban comandantes, se cuentan historias y, por supuesto, se acomoda cartón.</p>
      <div className="hero-actions">
        <a className="guild-summon" href="#generador"><Sparkles size={17} aria-hidden="true"/> Probar el generador</a>
        <a className="button button-ghost" href="#contenido"><Youtube size={17} aria-hidden="true"/> Ver el contenido</a>
      </div>
      <SocialLinks className="hero-social"/>
    </div>
  </section>;
}

export function SiteFooter() {
  return <footer className="guild-footer">
    <div className="section-wrap guild-footer-grid">
      <div className="footer-brand">
        <Brand/>
        <p>Acomodando Cartón es un proyecto independiente de aficionados a Magic: The Gathering.</p>
      </div>
      <nav aria-label="Navegación del pie de página">
        <h2>Explora el sitio</h2>
        {siteSections.map(({ id, label }) => <a key={id} href={'#' + id}>{label}</a>)}
      </nav>
      <div className="footer-networks">
        <h2>Redes del canal</h2>
        {availableNetworks.length ? <SocialLinks/> : <p>Enlaces oficiales pendientes.</p>}
        <a className="text-link footer-contact" href={"mailto:" + forgeEmail}>Contacto por correo</a>
        <a className="text-link footer-contact" href="/privacidad">Política de privacidad</a>
      </div>
      <details className="footer-disclosure">
        <summary>Privacidad y créditos</summary>
        <p>Los filtros, favoritos, historial, progreso y preferencias se guardan en este navegador. La cotización se prepara en la página y se entrega a tu aplicación de correo al abrir el borrador.</p>
        <p>Las consultas muestran datos e imágenes de <a href="https://scryfall.com/" target="_blank" rel="noreferrer">Scryfall</a>. El catálogo enlaza contenido de <a href="https://www.youtube.com/@AcomodandoCarton" target="_blank" rel="noreferrer">YouTube</a>, sujeto a sus <a href="https://www.youtube.com/t/terms" target="_blank" rel="noreferrer">condiciones</a> y a la <a href="https://policies.google.com/privacy" target="_blank" rel="noreferrer">política de privacidad de Google</a>.</p>
        <p>Las cartas de prueba son productos no oficiales para juego casual. Magic: The Gathering y sus ilustraciones pertenecen a sus respectivos titulares.</p>
      </details>
      <small className="footer-copyright">© {new Date().getFullYear()} Acomodando Cartón</small>
    </div>
  </footer>;
}
