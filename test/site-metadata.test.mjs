import test from 'node:test';
import assert from 'node:assert/strict';
import { siteMetadata, siteOrigin } from '../src/site-metadata.mjs';

test('publishes no invented crawl or share URLs before the domain is defined', () => {
  assert.equal(siteOrigin(''), undefined);
  const tags = siteMetadata();
  for (const tag of tags) {
    assert.notEqual(tag.attrs.rel, 'canonical');
    assert.notEqual(tag.attrs.property, 'og:image');
  }
  const schema = JSON.parse(tags.find(tag => tag.tag === 'script').children);
  assert.equal(schema.publisher.name, 'Acomodando Cartón');
  assert.equal(schema.publisher.sameAs.length, 3);
});

test('uses one canonical origin for the home page and absolute social image', () => {
  const host = siteOrigin('https://example.org/');
  const tags = siteMetadata(host);
  assert.equal(tags.find(tag => tag.attrs.rel === 'canonical').attrs.href, host + '/');
  assert.equal(tags.find(tag => tag.attrs.property === 'og:image').attrs.content, host + '/acomodando-carton-social.jpg');
  for (const invalid of ['http://example.org', 'https://localhost', 'https://example.org/sub', 'https://example.org/?draft']) {
    assert.throws(() => siteOrigin(invalid));
  }
});
