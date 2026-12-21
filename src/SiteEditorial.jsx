import React from 'react';
import { ExternalLink, Sparkles, Users } from 'lucide-react';
import { EditorialGallery } from './EditorialArtwork.jsx';
import { cardProxies, gallery } from './site-content.mjs';
import ChannelVideos from './ChannelVideos.jsx';
import GuildCommunity from './GuildCommunity.jsx';
import { mediaLinks } from './channel-links.mjs';
import { ChannelStory, MemberProfiles } from './CommunityProfiles.jsx';
import { SocialLinks } from './SiteShell.jsx';

export function ChannelContent() {
  return <section className="content-section channel-content" id="contenido">
    <div className="section-wrap">
      <div className="section-heading compact">
        <div><div className="eyebrow"><span className="eyebrow-line"/> CRÓNICAS DESDE LA TABERNA</div>
          <h2>Contenido para <em>acomodar.</em></h2></div>
        {mediaLinks.youtube && <a className="text-link" href={mediaLinks.youtube} target="_blank" rel="noreferrer">Visitar canal <ExternalLink size={15}/></a>}
      </div>
      <ChannelVideos/>
      <EditorialGallery title="Galería" items={gallery}/>
      <EditorialGallery title="Proxies" items={cardProxies}/>
    </div>
  </section>;
}

export function Community({ symbols }) {
  return <section className="community-section guild-community" id="comunidad">
    <div className="community-inner section-wrap">
      <div className="community-seal" aria-hidden="true"><Users size={32}/><Sparkles size={15}/></div>
      <h2>Tu lugar en la <em>mesa está listo.</em></h2>
      <p>Comparte tus ideas, recomienda el próximo tema y acompáñanos en las siguientes partidas. Esta taberna también es tuya.</p>
      <SocialLinks/>
      <MemberProfiles symbols={symbols}/>
      <ChannelStory/>
      <GuildCommunity symbols={symbols}/>
    </div>
  </section>;
}
