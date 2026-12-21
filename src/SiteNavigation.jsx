import React, { useEffect, useRef, useState } from 'react';
import { BookOpen, Dices, Flag, House, Menu, Sparkles, X } from 'lucide-react';
import { Brand } from './EditorialArtwork.jsx';

export const siteSections = [
  { id: 'inicio', label: 'La taberna', short: 'Inicio', icon: House },
  { id: 'generador', label: 'Generador', short: 'Generador', icon: Dices },
  { id: 'grimorio', label: 'Mi grimorio', short: 'Grimorio', icon: BookOpen },
  { id: 'contenido', label: 'Contenido' },
  { id: 'proxies', label: 'Proxies' },
  { id: 'misiones', label: 'Desafíos', short: 'Desafíos', icon: Flag },
  { id: 'comunidad', label: 'Comunidad' },
];

const compactQuery = '(max-width: 980px)';

export function SiteNavigation() {
  const [open, setOpen] = useState(false);
  const [compact, setCompact] = useState(() => window.matchMedia(compactQuery).matches);
  const [active, setActive] = useState('inicio');
  const bar = useRef(null);
  const toggle = useRef(null);

  useEffect(() => {
    const media = window.matchMedia(compactQuery);
    function sync() {
      setCompact(media.matches);
      setOpen(false);
    }
    media.addEventListener('change', sync);
    return () => media.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    let frame = 0;
    function update() {
      frame = 0;
      const targets = siteSections.map(section => document.getElementById(section.id)).filter(Boolean);
      const anchor = bar.current.getBoundingClientRect().bottom + 42;
      const atEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
      const section = atEnd ? targets.at(-1) : targets.findLast(target => target.getBoundingClientRect().top <= anchor);
      setActive(section?.id ?? 'inicio');
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(update);
    }
    const layout = new ResizeObserver(schedule);
    layout.observe(document.querySelector('main'));
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    schedule();
    return () => {
      cancelAnimationFrame(frame);
      layout.disconnect();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, []);

  function navigate(event) {
    if (compact && open) {
      const destination = document.getElementById(event.currentTarget.hash.slice(1));
      if (destination) {
        destination.tabIndex = -1;
        destination.focus({ preventScroll: true });
      }
    }
    setOpen(false);
  }

  return <>
    <header className="guild-header" ref={bar} onKeyDown={event => {
      if (event.key === 'Escape' && open) {
        setOpen(false);
        toggle.current.focus();
      }
    }}>
      <div className="guild-nav-frame">
        <Brand onClick={navigate}/>
        <nav className="guild-nav" id="site-navigation" aria-label="Navegación principal"
          data-open={open} inert={compact && !open}>
          <div className="guild-nav-links">
            {siteSections.map(({ id, label }) => <a key={id} href={'#' + id}
              aria-current={active === id ? 'location' : undefined} onClick={navigate}>{label}</a>)}
          </div>
        </nav>
        <a className="guild-summon" href="#generador"><Sparkles size={17} aria-hidden="true"/> Invocar comandante</a>
        <button type="button" className="guild-menu-toggle" ref={toggle} aria-controls="site-navigation"
          aria-expanded={open} aria-label={open ? 'Cerrar menú' : 'Abrir menú'} onClick={() => setOpen(!open)}>
          {open ? <X aria-hidden="true"/> : <Menu aria-hidden="true"/>}
        </button>
      </div>
    </header>
    <nav className="mobile-shortcuts" aria-label="Accesos rápidos">
      {siteSections.filter(section => section.icon).map(({ id, short, icon: Icon }) =>
        <a key={id} href={'#' + id} aria-current={active === id ? 'location' : undefined} onClick={navigate}>
          <Icon size={18} aria-hidden="true"/> {short}
        </a>)}
    </nav>
  </>;
}
