import React, { useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ChevronLeft, ChevronRight, X, ZoomIn } from 'lucide-react';
import { forgePhotos } from './forge-gallery.mjs';

export default function ForgeGallery() {
  const dialog = useRef(null);
  const trigger = useRef(null);
  const closeButton = useRef(null);
  const touch = useRef(null);
  const [index, setIndex] = useState(0);
  const [opened, setOpened] = useState(false);
  const reduceMotion = useReducedMotion();
  const photo = forgePhotos[index];
  const total = forgePhotos.length;

  if (!total) return null;

  function open(event, next) {
    trigger.current = event.currentTarget;
    setIndex(next);
    setOpened(true);
    dialog.current.showModal();
    closeButton.current.focus();
  }

  function step(direction) {
    setIndex(current => (current + direction + total) % total);
  }

  function onKeyDown(event) {
    if (total < 2 || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')) return;
    event.preventDefault();
    step(event.key === 'ArrowLeft' ? -1 : 1);
  }

  function onTouchStart(event) {
    const point = event.touches[0];
    touch.current = event.touches.length === 1 ? { x: point.clientX, y: point.clientY } : null;
  }

  function onTouchEnd(event) {
    const origin = touch.current;
    touch.current = null;
    if (total < 2 || !origin || event.touches.length) return;
    const point = event.changedTouches[0];
    const x = point.clientX - origin.x;
    const y = point.clientY - origin.y;
    if (Math.abs(x) > 48 && Math.abs(x) > Math.abs(y) * 1.4) step(x < 0 ? 1 : -1);
  }

  return <section className="forge-extension forge-gallery" aria-labelledby="forge-gallery-heading">
    <h3 id="forge-gallery-heading" className="forge-promo-title">Creaciones de la Forja</h3>
    <p>Conoce algunos de nuestros trabajos.</p>
    <ul className="forge-gallery-grid">
      {forgePhotos.map((item, position) => <motion.li key={item.file}
        initial={reduceMotion ? false : { opacity: .65, y: 8 }} whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: .15 }} transition={{ duration: reduceMotion ? 0 : .3 }}>
        <button type="button" className="forge-gallery-photo" aria-haspopup="dialog" aria-label={'Ampliar foto de ' + item.name}
          onClick={event => open(event, position)}>
          <img src={item.thumbnail || item.src} alt={item.alt} width={item.width} height={item.height} loading="lazy" decoding="async"/>
          <span><b>{item.name}</b><ZoomIn size={19} aria-hidden="true"/></span>
        </button>
      </motion.li>)}
    </ul>
    <dialog className="forge-lightbox" ref={dialog} aria-labelledby="forge-lightbox-title"
      onKeyDown={onKeyDown} onClose={() => { setOpened(false); trigger.current?.focus({ preventScroll: true }); }}
      onClick={event => { if (event.target === dialog.current) dialog.current.close(); }}>
      <div className="forge-lightbox-inner">
        <header>
          <h4 id="forge-lightbox-title">Creaciones de la Forja</h4>
          <button type="button" className="icon-button" aria-label="Cerrar galería" ref={closeButton} onClick={() => dialog.current.close()}>
            <X size={23} aria-hidden="true"/>
          </button>
        </header>
        <figure className="forge-lightbox-photo" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd} onTouchCancel={() => { touch.current = null; }}>
          {opened && <img key={photo.file} src={photo.src} alt={photo.alt} width={photo.width} height={photo.height} decoding="async"/>}
          <figcaption>{photo.name}</figcaption>
        </figure>
        <div className="forge-lightbox-navigation">
          {total > 1 && <button type="button" className="icon-button" aria-label="Foto anterior" onClick={() => step(-1)}><ChevronLeft size={24} aria-hidden="true"/></button>}
          <p role="status">{index + 1} de {total}<span className="generator-sr-only"> · {photo.name}</span></p>
          {total > 1 && <button type="button" className="icon-button" aria-label="Foto siguiente" onClick={() => step(1)}><ChevronRight size={24} aria-hidden="true"/></button>}
        </div>
      </div>
    </dialog>
  </section>;
}
