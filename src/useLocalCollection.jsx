import { useRef, useState } from 'react';
import { loadLocal, saveLocal } from './commander-favorites.mjs';

export function useLocalCollection(key, kind, read) {
  const [initial] = useState(() => {
    try {
      return { entries: loadLocal(globalThis.localStorage, key, read), error: '' };
    } catch {
      return { entries: [], error: 'No se pudo leer la colección local. Revisa el almacenamiento del navegador.' };
    }
  });
  const [entries, setEntries] = useState(initial.entries);
  const [error, setError] = useState(initial.error);
  const current = useRef(entries);
  const unreadable = useRef(Boolean(initial.error));

  function update(change, { replaceUnreadable = false } = {}) {
    if (unreadable.current && !replaceUnreadable) {
      setError('La colección anterior no se pudo leer. Para reemplazarla, confirma el borrado de toda la colección.');
      return false;
    }
    try {
      const next = change(current.current);
      saveLocal(globalThis.localStorage, key, kind, next);
      current.current = next;
      unreadable.current = false;
      setEntries(next);
      setError('');
      return true;
    } catch {
      setError('No se pudo guardar el cambio. Revisa el espacio y los permisos de almacenamiento del navegador.');
      return false;
    }
  }
  return { entries, error, update };
}
