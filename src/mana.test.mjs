import test from 'node:test';
import assert from 'node:assert/strict';
import {parseManaText, symbolUri, symbolLabel} from './mana.mjs';

test('mana cost maintains order, repeats and double-face separator',()=>{
  assert.deepEqual(parseManaText('{2}{W}{W}{U}{U} // {X}{B/R}{G/P}').map(x=>x.text),['{2}','{W}','{W}','{U}','{U}',' // ','{X}','{B/R}','{G/P}']);
});
test('rules text preserves words, symbols and line breaks',()=>{
  assert.deepEqual(parseManaText('Vuela.\n{T}: Agrega {C}.'),[
    {kind:'text',text:'Vuela.\n'},{kind:'symbol',text:'{T}'},{kind:'text',text:': Agrega '},{kind:'symbol',text:'{C}'},{kind:'text',text:'.'}
  ]);
});
test('color, generic, hybrid, snow and phyrexian images',()=>{
  for(const [token,filename] of Object.entries({'{W}':'W','{2}':'2','{X}':'X','{B/R}':'BR','{2/U}':'2U','{G/P}':'GP','{W/U/P}':'WUP','{S}':'S','{C}':'C'})){
    assert.equal(symbolUri(token),`https://svgs.scryfall.io/card-symbols/${filename}.svg`);
  }
  assert.equal(symbolUri('{W}',{'{W}':{svg_uri:'https://example.com/symbol.svg'}}),'https://example.com/symbol.svg');
});
test('missing cost uses text; accessible descriptions remain meaningful',()=>{
  assert.deepEqual(parseManaText('Sin coste indicado'),[{kind:'text',text:'Sin coste indicado'}]);
  assert.equal(symbolLabel('{B/R}'),'maná negro o maná rojo');
  assert.equal(symbolLabel('{2}'),'2 de maná genérico');
});
