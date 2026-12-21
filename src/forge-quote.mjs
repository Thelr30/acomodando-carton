import { forgeEmail } from './site-content.mjs';
export { forgeEmail };
export const quoteSubject = 'Solicitud de cotización | La Forja del Cartón';

export const projectTypes = ['Cartas individuales', 'Mazo de Commander', 'Proyecto personalizado', 'Otra consulta'];
export const initialQuote = { alias: '', email: '', quantity: '', project: '', commander: '', decklist: '', comments: '', casual: false };
export const quoteLimits = { alias: 80, email: 254, commander: 240, decklist: 360, comments: 500 };

export function validateQuote(draft) {
  const values = Object.fromEntries(Object.entries(draft).map(([key, value]) =>
    [key, typeof value === 'string' ? value.trim() : value]));
  const errors = {};

  if (!values.alias) errors.alias = 'Escribe tu nombre o alias.';
  const [local, domain, extra] = values.email.split('@');
  const localValid = local.length <= 64 && /^[a-z0-9!#$%&'*+\/=?^_`{|}~-]+(?:\.[a-z0-9!#$%&'*+\/=?^_`{|}~-]+)*$/i.test(local);
  const domainValid = domain && /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/i.test(domain);
  if (!localValid || !domainValid || extra !== undefined) errors.email = 'Escribe un correo válido, por ejemplo nombre@dominio.com.';
  if (!/^[0-9]+$/.test(values.quantity) || !Number.isSafeInteger(Number(values.quantity)) || Number(values.quantity) < 1) {
    errors.quantity = 'Escribe una cantidad entera mayor que cero.';
  }
  if (!projectTypes.includes(values.project)) errors.project = 'Selecciona un tipo de proyecto.';
  if (values.decklist) {
    let url;
    try { url = new URL(values.decklist); } catch {}
    if (!/^https?:\/\//i.test(values.decklist) || !url || url.username || url.password || /\s/.test(values.decklist)) {
      errors.decklist = 'Escribe un enlace completo que empiece por https:// o http://.';
    }
  }
  for (const [key, limit] of Object.entries(quoteLimits)) {
    if (values[key].length > limit) errors[key] = 'Usa hasta ' + limit + ' caracteres.';
  }
  if (!values.casual) errors.casual = 'Confirma que la consulta es para cartas de prueba de juego casual.';
  return { values, errors };
}

export function prepareQuote(values) {
  const body = [
    'Hola, Acomodando Cartón.',
    '',
    'Me gustaría consultar una cotización para mi próximo proyecto.',
    '',
    'Nombre o alias: ' + values.alias,
    'Correo electrónico: ' + values.email,
    'Cantidad aproximada de cartas: ' + values.quantity,
    'Tipo de proyecto: ' + values.project,
    ...(values.commander ? ['Comandante: ' + values.commander] : []),
    ...(values.decklist ? ['Decklist: ' + values.decklist] : []),
    ...(values.comments ? ['', 'Comentarios:', values.comments] : []),
    '',
    'Confirmo que la solicitud es para cartas de prueba no oficiales destinadas al juego casual.',
  ].join('\n');
  const mailto = 'mailto:' + forgeEmail + '?subject=' + encodeURIComponent(quoteSubject)
    + '&body=' + encodeURIComponent(body.replace(/\r?\n/g, '\r\n'));
  return { body, mailto, copyText: 'Asunto: ' + quoteSubject + '\n\n' + body };
}
