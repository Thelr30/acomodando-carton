import React, { lazy, Suspense, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { SiteNavigation } from './SiteNavigation.jsx';
import { SiteFooter, TavernHero } from './SiteShell.jsx';
import './site-fonts.css';
import './styles.css';
import './compact.css';
import './generator-polish.css';
import './commander-dossier.css';
import './commander-finish.css';
import './v7-theme.css';
import './v73-identity.css';
import './community-profiles.css';
import './guild-community.css';
import './channel-multimedia.css';
import './proxy-forge.css';
import './ad-banner.css';

const SiteTools = lazy(() => import('./SiteTools.jsx'));

function App() {
  const [toolsReady, setToolsReady] = useState(false);
  return <div className="app-shell">
    <a className="skip-content" href="#contenido-principal">Saltar al contenido</a>
    <div className="ambient ambient-one" /><div className="ambient ambient-two" />
    <SiteNavigation/>

    <main id="contenido-principal" tabIndex={-1}>
      <TavernHero/>
      <Suspense fallback={<p className="generator-sr-only" role="status">Cargando las herramientas…</p>}><SiteTools onReady={setToolsReady}/></Suspense>
    </main>

    {toolsReady && <SiteFooter/>}
  </div>;
}

createRoot(document.getElementById('root')).render(<React.StrictMode><App /></React.StrictMode>);