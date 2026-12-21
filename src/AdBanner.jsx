import React, { useEffect, useId, useRef, useState, useSyncExternalStore } from 'react';
import { adConfig, adMode } from './ad-config.mjs';
import { getAdConsent, subscribeAdConsent } from './ad-consent.mjs';

function LiveBanner({ location, slotId, format }) {
  const slot = useRef(null);
  const headingId = useId();
  const [status, setStatus] = useState('waiting');

  useEffect(() => {
    const element = slot.current;
    if (!('IntersectionObserver' in window)) {
      setStatus('unavailable');
      return;
    }
    let active = true;
    let started = false;

    let changes;

    const canRequest = () => active && getAdConsent() === 'allowed';

    const visibility = new IntersectionObserver(async ([entry]) => {
      if (started || !entry.isIntersecting || !canRequest()) return;
      started = true;
      visibility.disconnect();
      setStatus('loading');
      try {
        const { requestAdSlot } = await import('./adsense-runtime.mjs');
        const unit = await requestAdSlot({ element, location, publisherId: adConfig.publisherId, slotId, format, canRequest });
        if (!canRequest()) return;
        if (!unit) {
          setStatus('unavailable');
          return;
        }
        function observeStatus() {
          if (unit.dataset.adStatus === 'filled') setStatus('available');
          if (unit.dataset.adStatus === 'unfilled') setStatus('unavailable');
        }
        changes = new MutationObserver(observeStatus);
        changes.observe(unit, { attributes: true, attributeFilter: ['data-ad-status'] });
        observeStatus();
      } catch {
        if (canRequest()) setStatus('unavailable');
      }
    });
    visibility.observe(element);

    return () => {
      active = false;
      visibility.disconnect();
      changes?.disconnect();
    };
  }, [location, slotId, format]);

  return <aside className="ad-banner" data-ad-placement={location} data-ad-availability={status} aria-labelledby={headingId} aria-hidden={status === 'unavailable' || undefined}>
    <p className="ad-banner-label" id={headingId} hidden={status === 'unavailable'}>Anuncios</p>
    <div ref={slot}/>
  </aside>;
}

function ConsentedBanner(props) {
  const consent = useSyncExternalStore(subscribeAdConsent, getAdConsent, () => 'pending');
  return consent === 'allowed' ? <LiveBanner key={props.location + ":" + props.slotId + ":" + props.format} {...props}/> : null;
}

export default function AdBanner({ location, slotId, format, enabled }) {
  if (!Object.hasOwn(adConfig.placements, location)) return null;
  const defaults = adConfig.placements[location];
  const placement = { ...defaults, slotId: slotId ?? defaults.slotId, enabled: enabled ?? defaults.enabled };
  const mode = adMode({ location, placement, development: import.meta.env.DEV, origin: window.location.origin, search: window.location.search });

  if (mode === 'preview') {
    return <aside className="ad-banner ad-banner-preview" data-ad-placement={location} data-ad-availability="preview" aria-label="Vista previa publicitaria local">
      <p className="ad-banner-label">Vista previa publicitaria</p>
      <p>{placement.label}</p>
    </aside>;
  }
  if (mode === 'live') return <ConsentedBanner location={location} slotId={placement.slotId} format={format ?? defaults.format}/>;
  return null;
}
