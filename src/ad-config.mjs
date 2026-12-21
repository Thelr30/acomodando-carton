import { officialSiteOrigin } from './site-metadata.mjs';

export const adConfig = {
  enabled: false,
  publisherId: 'ca-pub-1580223315169046',
  placements: {
    beforeGenerator: { enabled: true, slotId: '', format: 'horizontal', label: 'Antes del generador' },
    afterGenerator: { enabled: true, slotId: '', format: 'horizontal', label: 'Después del generador' },
    afterVideos: { enabled: false, slotId: '', format: 'horizontal', label: 'Después de los videos' },
  },
};

export function adMode({ location, placement, development, origin, search, enabled = adConfig.enabled }) {
  if (!Object.hasOwn(adConfig.placements, location)) return 'off';
  if (development) {
    const preview = new URLSearchParams(search).get('vista-publicidad');
    return preview === 'todas' || (preview === '1' && placement.enabled) ? 'preview' : 'off';
  }
  return enabled === true && placement.enabled === true && origin === officialSiteOrigin
    && typeof placement.slotId === 'string' && /^\d+$/.test(placement.slotId)
    ? 'live' : 'off';
}
