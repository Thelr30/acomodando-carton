import test from 'node:test';
import assert from 'node:assert/strict';
import { forgeEmail, initialQuote, prepareQuote, quoteSubject, validateQuote } from '../src/forge-quote.mjs';

const complete = {
  ...initialQuote, alias: '  Maga  ', email: 'maga@example.org', quantity: '100',
  project: 'Mazo de Commander', commander: 'Thrasios, Triton Hero + Tymna the Weaver',
  decklist: 'https://example.org/mazo?t=1&a=2', comments: 'Línea uno\nLínea dos', casual: true,
};

test('validates required and optional fields for a forge quote', () => {
  assert.deepEqual(Object.keys(validateQuote(initialQuote).errors), ['alias', 'email', 'quantity', 'project', 'casual']);
  assert.deepEqual(validateQuote(complete).errors, {});
  assert.equal(validateQuote(complete).values.alias, 'Maga');

  for (const quantity of ['-1', '0', '1.5', '1e3', '9007199254740992']) {
    assert.ok(validateQuote({ ...complete, quantity }).errors.quantity);
  }
  for (const decklist of ['ftp://example.org', 'javascript:alert(1)', 'https://me@example.org', 'https://example.org/a b']) {
    assert.ok(validateQuote({ ...complete, decklist }).errors.decklist);
  }
  for (const email of ['mago@', 'mago..22@example.org', 'mago@example!.org', 'mago@example.org@']) {
    assert.ok(validateQuote({ ...complete, email }).errors.email);
  }
  assert.equal(validateQuote({ ...complete, email: 'maga+cartas@sub.example.org' }).errors.email, undefined);
  assert.ok(validateQuote({ ...complete, project: 'Otro' }).errors.project);
});

test('keeps the subject, the pair and the decklist encoded in the email draft', () => {
  const { values } = validateQuote(complete);
  const quote = prepareQuote(values);
  const url = new URL(quote.mailto);
  assert.equal(url.pathname, forgeEmail);
  assert.equal(url.searchParams.get('subject'), quoteSubject);
  assert.equal(url.searchParams.get('body'), quote.body.replaceAll('\n', '\r\n'));
  assert.match(quote.body, /Thrasios, Triton Hero \+ Tymna the Weaver/);
  assert.ok(quote.copyText.includes(complete.decklist));
  assert.ok(quote.copyText.includes(complete.comments));
  assert.doesNotMatch(prepareQuote({ ...values, commander: '', decklist: '', comments: '' }).body, /Comandante:|Decklist:|Comentarios:/);
});
