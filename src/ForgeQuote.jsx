import React, { useEffect, useRef, useState } from 'react';
import { Copy, Mail, ScrollText } from 'lucide-react';
import { initialQuote, prepareQuote, projectTypes, quoteLimits, quoteSubject, validateQuote } from './forge-quote.mjs';

const fields = [
  { key: 'alias', label: 'Nombre o alias', autoComplete: 'name', required: true },
  { key: 'email', label: 'Correo electrónico', type: 'email', autoComplete: 'email', required: true },
  { key: 'quantity', label: 'Cantidad aproximada de cartas', inputMode: 'numeric', required: true },
  { key: 'project', label: 'Tipo de proyecto', required: true },
  { key: 'commander', label: 'Nombre del comandante' },
  { key: 'decklist', label: 'Enlace al decklist', type: 'url' },
  { key: 'comments', label: 'Comentarios adicionales' },
];

export default function ForgeQuote({ request }) {
  const heading = useRef(null);
  const form = useRef(null);
  const preview = useRef(null);
  const handled = useRef(null);
  const invalidField = useRef(null);
  const [draft, setDraft] = useState(initialQuote);
  const [errors, setErrors] = useState({});
  const [summary, setSummary] = useState(null);
  const [pending, setPending] = useState('');
  const [feedback, setFeedback] = useState('');
  const [copyStatus, setCopyStatus] = useState('');

  function update(key, value) {
    setDraft(previous => ({ ...previous, [key]: value }));
    setErrors(previous => ({ ...previous, [key]: undefined }));
    setSummary(null);
    setCopyStatus('');
  }

  useEffect(() => {
    if (!request || handled.current === request) return;
    handled.current = request;
    const names = request.names;
    if (draft.commander.trim() && draft.commander.trim() !== names) {
      setPending(names);
      setFeedback('');
    } else {
      setPending('');
      if (draft.commander !== names) update('commander', names);
      setFeedback('Puedes editar el nombre del comandante antes de preparar la solicitud.');
    }
    const target = heading.current;
    target.focus({ preventScroll: true });
    target.scrollIntoView({ block: 'start', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  }, [request, draft.commander]);

  function resolvePrefill(replace) {
    if (replace) update('commander', pending);
    setPending('');
    setFeedback(replace ? 'Nombre actualizado. Puedes editarlo.' : 'Se conservó el nombre que habías escrito.');
    form.current.elements.namedItem('commander').focus();
  }

  function submit(event) {
    event.preventDefault();
    const { values, errors: invalid } = validateQuote(draft);
    invalidField.current = [...fields.map(field => field.key), 'casual'].find(key => invalid[key]);
    setErrors(invalid);
    if (invalidField.current) return;
    setCopyStatus('');
    setSummary(prepareQuote(values));
  }

  useEffect(() => {
    if (!invalidField.current) return;
    form.current.elements.namedItem(invalidField.current).focus();
    invalidField.current = null;
  }, [errors]);

  useEffect(() => {
    if (summary) preview.current.focus();
  }, [summary]);

  async function copyQuote() {
    try {
      await navigator.clipboard.writeText(summary.copyText);
      setCopyStatus('copied');
    } catch {
      setCopyStatus('manual');
    }
  }

  function inputProps(key) {
    return {
      id: 'forge-quote-' + key, name: key,
      'aria-invalid': Boolean(errors[key]),
      'aria-describedby': errors[key] ? 'forge-error-' + key : undefined,
    };
  }

  function errorFor(key) {
    return errors[key] && <span className="forge-field-error" id={'forge-error-' + key}>{errors[key]}</span>;
  }

  return <section id="cotizacion-proxies" className="forge-extension forge-quote" aria-labelledby="forge-quote-heading">
    <h3 id="forge-quote-heading" className="forge-promo-title" ref={heading} tabIndex={-1}>Tu próxima creación</h3>
    <p>Cuéntanos qué tienes en mente para tu próximo proyecto.</p>
    <p id="forge-quote-info">Los campos con * son obligatorios. Confirma el envío desde tu aplicación de correo.</p>
    <p role="status" className={feedback ? 'forge-feedback' : 'generator-sr-only'}>{feedback}</p>
    {pending && <div className="forge-prefill">
      <p role="status">Ya escribiste un nombre. ¿Quieres usar <strong>{pending}</strong> en su lugar?</p>
      <div className="forge-quote-actions">
        <button type="button" className="button button-ghost" onClick={() => resolvePrefill(true)}>Usar selección</button>
        <button type="button" className="button button-ghost" onClick={() => resolvePrefill(false)}>Conservar mi texto</button>
      </div>
    </div>}
    <form ref={form} noValidate onSubmit={submit} aria-describedby="forge-quote-info">
      <div className="forge-quote-fields">
        {fields.map(({ key, label, required, ...attrs }) => {
          const props = { ...inputProps(key), ...attrs, required, value: draft[key], onChange: event => update(key, event.target.value) };
          return <div key={key} className={key === 'comments' ? 'forge-quote-wide' : undefined}>
            <label htmlFor={props.id}>{label}{required && ' *'}</label>
            {key === 'project' ? <select {...props}>
              <option value="">Selecciona una opción</option>
              {projectTypes.map(type => <option key={type}>{type}</option>)}
            </select> : key === 'comments' ? <textarea {...props} rows="4" maxLength={quoteLimits[key]}/>
              : <input {...props} maxLength={quoteLimits[key] ?? 16}/>}
            {errorFor(key)}
          </div>;
        })}
      </div>
      <label className="forge-quote-consent">
        <input {...inputProps('casual')} type="checkbox" checked={draft.casual} required onChange={event => update('casual', event.target.checked)}/>
        <span>Confirmo que la solicitud corresponde a cartas de prueba no oficiales para juego casual. *</span>
      </label>
      {errorFor('casual')}
      <button type="submit" className="button button-gold forge-prepare"><ScrollText size={18} aria-hidden="true"/> Preparar solicitud de cotización</button>
    </form>
    {summary && !pending && <section className="forge-quote-preview" aria-labelledby="forge-preview-heading">
      <h4 id="forge-preview-heading" ref={preview} tabIndex={-1}>Resumen de tu solicitud</h4>
      <p className="forge-quote-subject"><strong>Asunto</strong> {quoteSubject}</p>
      <div className="forge-quote-body">{summary.body}</div>
      <div className="forge-quote-actions">
        <a className="button button-gold" href={summary.mailto}><Mail size={17} aria-hidden="true"/> Abrir aplicación de correo</a>
        <button type="button" className="button button-ghost" onClick={copyQuote}><Copy size={17} aria-hidden="true"/> Copiar solicitud</button>
      </div>
      <p>Revisa el borrador y confirma el envío en tu aplicación de correo.</p>
      <p role="status" className={copyStatus ? 'forge-feedback' : 'generator-sr-only'}>
        {copyStatus === 'copied' ? 'Solicitud copiada.' : copyStatus === 'manual' ? 'Selecciona el texto y cópialo manualmente.' : ''}
      </p>
      {copyStatus === 'manual' && <textarea aria-label="Solicitud para copiar" rows="5" readOnly value={summary.copyText} onFocus={event => event.currentTarget.select()}/>}
    </section>}
  </section>;
}
