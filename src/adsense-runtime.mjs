const scriptUrl = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js';
const sessions = new WeakMap();

function loadScript(doc, publisherId) {
  return new Promise((resolve, reject) => {
    if (doc.querySelector('script[src^="' + scriptUrl + '"]')) {
      reject(new Error('AdSense ya está gestionado por otro script.'));
      return;
    }
    const script = doc.createElement('script');
    script.async = true;
    script.crossOrigin = 'anonymous';
    script.src = scriptUrl + '?client=' + encodeURIComponent(publisherId);
    script.addEventListener('load', resolve, { once: true });
    script.addEventListener('error', () => reject(new Error('AdSense no se pudo cargar.')), { once: true });
    doc.head.append(script);
  });
}

export async function requestAdSlot({ element, location, publisherId, slotId, format, canRequest }) {
  const doc = element.ownerDocument;
  const eligible = () => canRequest() && element.isConnected && element.clientWidth > 0;
  if (!eligible()) return false;

  let session = sessions.get(doc);
  if (!session) {
    session = { script: loadScript(doc, publisherId), placements: new Set() };
    sessions.set(doc, session);
  }
  await session.script;
  if (!eligible() || session.placements.has(location)) return false;

  // AdSense discovers available units in the DOM when the queue is pushed.
  const unit = doc.createElement('ins');
  unit.className = 'adsbygoogle';
  unit.style.display = 'block';
  Object.assign(unit.dataset, { adClient: publisherId, adSlot: slotId, adFormat: format, fullWidthResponsive: "false" });
  const page = doc.defaultView;
  session.placements.add(location);
  element.append(unit);
  try {
    (page.adsbygoogle ||= []).push({});
  } catch (error) {
    unit.remove();
    throw error;
  }
  return unit;
}
