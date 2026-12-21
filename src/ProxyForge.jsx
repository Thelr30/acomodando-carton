import React, { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Copy, ExternalLink, Instagram, Mail, Music2, Youtube } from 'lucide-react';
import { mediaLinks } from './channel-videos.mjs';
import ForgePlayer from './ForgePlayer.jsx';
import ForgeGallery from './ForgeGallery.jsx';
import ForgeQuote from './ForgeQuote.jsx';
import { forgeEmail as email } from './forge-quote.mjs';
import './forge-creations.css';
const media = '/images/proxies/';
const character = media + 'Gemini_Generated_Image_ahy5yfahy5yfahy5.webp';
const printer = media + 'ocie%20abierto.webp';
const contactNetworks = [
  { label: 'Instagram', url: mediaLinks.instagram, Icon: Instagram },
  { label: 'TikTok', url: mediaLinks.tiktok, Icon: Music2 },
  { label: 'YouTube', url: mediaLinks.youtube, Icon: Youtube },
];

function ForgeContact() {
  const [copyStatus, setCopyStatus] = useState('');
  async function copyEmail() {
    try {
      await navigator.clipboard.writeText(email);
      setCopyStatus('copied');
    } catch {
      setCopyStatus('manual');
    }
  }
  return <section className="forge-contact" aria-labelledby="forge-contact-title">
    <h3 id="forge-contact-title">Contacto</h3>
    <p>Acomodando Cartón</p>
    <a className="forge-email" href={'mailto:' + email}>{email}</a>
    <div className="forge-actions">
      <a className="guild-summon" href={'mailto:' + email}><Mail size={18} aria-hidden="true"/> Enviar correo</a>
      <a className="button button-ghost" href="https://ig.me/m/acomodando_karton" target="_blank" rel="noreferrer">
        <Instagram size={17} aria-hidden="true"/> Enviar mensaje por Instagram
      </a>
      <button className="button button-ghost" type="button" onClick={copyEmail}><Copy size={16} aria-hidden="true"/> Copiar correo</button>
    </div>
    <p role="status" className={copyStatus ? 'forge-feedback' : 'generator-sr-only'}>
      {copyStatus === 'copied' ? 'Correo copiado.' : copyStatus === 'manual' ? 'Selecciona el correo para copiarlo.' : ''}
    </p>
    {copyStatus === 'manual' && <input className="forge-copy-field" aria-label="Correo de Acomodando Cartón" value={email} readOnly onFocus={event => event.currentTarget.select()}/>}
    <div className="forge-networks" role="group" aria-label="Redes oficiales">
      {contactNetworks.map(({ label, url, Icon }) => <a key={label} href={url} target="_blank" rel="noreferrer">
        <Icon size={17} aria-hidden="true"/> {label} <ExternalLink size={12} aria-hidden="true"/>
      </a>)}
    </div>
  </section>;
}

export default function ProxyForge({ request }) {
  const reduceMotion = useReducedMotion();
  return <div className="section-wrap">
      <header className="forge-stage">
        <div className="forge-embers" aria-hidden="true"/>
        <div className="forge-intro section-heading">
          <h2 id="forge-heading">La forja <em>del cartón</em></h2>
          <p>Dale vida a tus próximos mazos.</p>
          <a href="#anuncio-proxies" className="guild-summon">Ver anuncio</a>
        </div>
        <div className="forge-art" aria-hidden="true">
          <motion.img className="forge-character" src={character} alt="" width="720" height="717" loading="lazy" decoding="async"
            initial={reduceMotion ? false : { opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: .2 }}
            transition={{ duration: reduceMotion ? 0 : .6, ease: 'easeOut' }}/>
          <motion.div className="forge-printer"
            initial={false} whileInView={reduceMotion ? undefined : { y: [0, -7, 0] }}
            viewport={{ once: true, amount: .3 }} transition={{ duration: 1.6, ease: 'easeInOut' }}>
            <img src={printer} alt="" width="640" height="637" loading="lazy" decoding="async"/>
          </motion.div>
        </div>
      </header>
      <ForgeGallery/>
      <div className="forge-details">
        <div id="anuncio-proxies">
          <h3 className="forge-promo-title">Anuncio de proxies</h3>
          <ForgePlayer/>
        </div>
        <ForgeContact/>
      </div>
      <p className="forge-note">Proxies no oficiales para pruebas de mazos y juego casual.</p>
      <ForgeQuote request={request}/>
  </div>;
}
