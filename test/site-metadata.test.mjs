import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { officialSiteOrigin, privacyPath, siteMetadata } from '../src/site-metadata.mjs';

const home = 'https://acomodando-carton.pages.dev/';

function parseMetadata(path) {
  const tags = siteMetadata(path);
  return {
    canonical: tags.find(tag => tag.attrs.rel === 'canonical').attrs.href,
    social: Object.fromEntries(tags.filter(tag => tag.attrs.property).map(tag => [tag.attrs.property, tag.attrs.content])),
    schema: JSON.parse(tags.find(tag => tag.tag === 'script').children),
  };
}

test('uses the official Pages origin for canonical, social metadata, robots and JSON-LD', () => {
  const { canonical, social, schema } = parseMetadata();
  assert.equal(canonical, home);
  assert.equal(social['og:url'], home);
  assert.equal(social['og:image'], home + 'acomodando-carton-social.jpg');
  assert.equal(schema.url, home);
  assert.equal(schema.publisher.name, 'Acomodando Cartón');
  assert.equal(schema.publisher.url, home);
  assert.equal(schema.publisher.logo, home + 'favicon.png');
  assert.equal(schema.publisher.sameAs.length, 3);
  const robots = readFileSync(new URL('../public/robots.txt', import.meta.url), 'utf8');
  assert.ok(robots.includes('Sitemap: ' + home + 'sitemap.xml'));
});

test('publishes a separate, extensionless canonical for the privacy policy', () => {
  const { canonical, social, schema } = parseMetadata(privacyPath);
  assert.equal(canonical, officialSiteOrigin + '/privacidad');
  assert.equal(social['og:url'], canonical);
  assert.match(social['og:title'], /Política de privacidad/);
  assert.equal(schema['@type'], 'WebPage');
  assert.equal(schema.publisher.url, home);
});
