import React, { useEffect, useRef } from 'react';
import brandLogo from './artwork/acomodando-carton-logo.webp';
import desacomodandoLogo from './artwork/desacomodando-carton-logo.webp';
import tavern from './artwork/taberna-avatares.webp';
import tavernMobile from './artwork/taberna-avatares-movil.webp';
import sanctuary from './artwork/santuario-invocacion-v2.webp';
import { sanctuaryArtwork } from './site-content.mjs';

export const sanctuaryBackdrop = {
  src: sanctuary,
  credit: sanctuaryArtwork.credit,
};
export { desacomodandoLogo };

export function Brand({ onClick }) {
  return <a className="brand" href="#inicio" aria-label="Acomodando Cartón, inicio" onClick={onClick}>
    <img src={brandLogo} alt="" width="72" height="72" decoding="async"/>
    <span>ACOMODANDO CARTÓN</span>
  </a>;
}

export function TavernArtwork() {
  const art = useRef(null);
  useEffect(() => {
    if (!('IntersectionObserver' in window)) return;
    const element = art.current;
    const observer = new IntersectionObserver(([entry]) => {
      element.dataset.offscreen = String(!entry.isIntersecting);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return <div className="tavern-art" ref={art}>
    <picture>
      <source media="(max-width: 860px)" srcSet={tavernMobile}/>
      <img src={tavern} width="1672" height="941" alt="Dos jugadores con cartas en una taberna iluminada por velas." fetchPriority="high" decoding="async"/>
    </picture>
    <span className="tavern-embers" aria-hidden="true"/>
  </div>;
}

export function EditorialGallery({ title, items }) {
  if (!items.length) return null;
  return <div className="editorial-gallery" data-section-reveal>
    <h3>{title}</h3>
    {items.map(item => <figure key={item.src}>
      <img src={item.src} alt={item.alt} loading="lazy" decoding="async"/>
      {(item.credit || item.downloadUrl) && <figcaption>
        {item.credit}
        {item.downloadUrl && <a className="text-link" href={item.downloadUrl} download>Descargar {item.alt}</a>}
      </figcaption>}
    </figure>)}
  </div>;
}

export function useSectionReveal() {
  useEffect(() => {
    if (!('IntersectionObserver' in window) || !window.matchMedia) return;
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const targets = document.querySelectorAll(
      'main .section-heading, main .community-inner, main .intro-strip, main [data-section-reveal]',
    );
    const observer = new IntersectionObserver(entries => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        target.classList.add('section-revealed');
        observer.unobserve(target);
      }
    }, { threshold: 0.14 });
    const sync = () => {
      observer.disconnect();
      if (!media.matches) targets.forEach(target => {
        if (!target.classList.contains('section-revealed')) observer.observe(target);
      });
    };
    sync();
    media.addEventListener('change', sync);
    return () => {
      observer.disconnect();
      media.removeEventListener('change', sync);
    };
  }, []);
}
