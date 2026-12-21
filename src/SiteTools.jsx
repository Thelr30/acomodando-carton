import React, { lazy, Suspense, useEffect, useState } from 'react';
import { BookOpen, Dices, Users } from 'lucide-react';
import CommanderGenerator from './CommanderGenerator.jsx';
import FavoriteCollection from './FavoriteCollection.jsx';
import GuildChallenges from './GuildChallenges.jsx';
import AdBanner from './AdBanner.jsx';
import { favoriteEntry, favoriteId, favoriteKey, favoriteKind, readFavorites } from './commander-favorites.mjs';
import { getSymbolCatalog } from './mana.mjs';
import { useLocalCollection } from './useLocalCollection.jsx';
import { sanctuaryBackdrop, useSectionReveal } from './EditorialArtwork.jsx';
import { ChannelContent, Community } from './SiteEditorial.jsx';

const ProxyForge = lazy(() => import('./ProxyForge.jsx'));

export default function SiteTools({ onReady }) {
  useSectionReveal();

  const [symbols, setSymbols] = useState({});
  const [forgeRequest, setForgeRequest] = useState(null);
  const consultForge = names => setForgeRequest({ names });
  const favorites = useLocalCollection(favoriteKey, favoriteKind, readFavorites);
  const favoriteIds = new Set(favorites.entries.map(entry => entry.id));

  useEffect(() => {
    let active = true;
    getSymbolCatalog().then(catalog => { if (active) setSymbols(catalog); });
    return () => { active = false; };
  }, []);

  function toggleFavorite(result) {
    const id = favoriteId(result);
    return favorites.update(previous => previous.some(entry => entry.id === id)
      ? previous.filter(entry => entry.id !== id) : [favoriteEntry(result), ...previous]);
  }

  useEffect(() => {
    onReady(true);
    const target = document.getElementById(window.location.hash.slice(1));
    if (target && target.id !== 'inicio') target.scrollIntoView({ block: 'start', behavior: 'instant' });
  }, [onReady]);

  return <>
      <AdBanner location="beforeGenerator"/>
      <section className="intro-strip">
        <div className="strip-item"><Dices/><div><b>JUEGA DIFERENTE</b><small>Encuentra tu próximo comandante</small></div></div>
        <div className="strip-item"><BookOpen/><div><b>APRENDE Y DESCUBRE</b><small>Ideas, cartas y curiosidades</small></div></div>
        <div className="strip-item"><Users/><div><b>HAZ COMUNIDAD</b><small>Comparte la mesa con nosotros</small></div></div>
      </section>

      <CommanderGenerator symbols={symbols} favoriteIds={favoriteIds} toggleFavorite={toggleFavorite} favoriteError={favorites.error}
        backdrop={sanctuaryBackdrop} onConsultForge={consultForge}/>

      <AdBanner location="afterGenerator"/>
      <FavoriteCollection collection={favorites} symbols={symbols} toggleFavorite={toggleFavorite} onConsultForge={consultForge}/>

      <ChannelContent/>
      <AdBanner location="afterVideos"/>

      <section id="proxies" className="proxy-forge" aria-labelledby="forge-heading">
        <Suspense fallback={null}><ProxyForge request={forgeRequest}/></Suspense>
      </section>

      <GuildChallenges symbols={symbols}/>

      <Community symbols={symbols}/>
  </>;
}
