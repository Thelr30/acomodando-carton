export const strategies = {
  aggro: ['Aggro', 'Premia atacar o hacer daño de combate, o aumenta la presión con prisa, amenaza o doble golpe.', /\b(?:whenever .{0,90}attack(?:s)?|combat damage to a player|haste|menace|double strike)\b/i],
  control: ['Control', 'Contrarresta hechizos, elimina o regresa permanentes, o limpia la mesa.', /\b(?:counter target spell|destroy all|(?:destroy|exile|return) (?:up to .*? )?target (?:nonland permanent|creature|spell|artifact or enchantment)|each opponent sacrifices)\b/i],
  combo: ['Combo', 'Señala efectos que pueden ser piezas de combo: enderezar recursos, copiar habilidades, buscar cartas o ganar por una condición alternativa.', /\b(?:you win the game|untap (?:up to .*? )?target (?:permanent|artifact|land|creature)|copy (?:that|target|it|each|a) .{0,40}(?:activated|triggered) ability|search your library for a card)\b/i],
  midrange: ['Midrange', 'Genera valor mediante robo, selección de cartas, tierras adicionales o maná al jugar.', /\b(?:draw (?:a card|two cards)|surveil|scry|search your library for (?:a|up to .*?) (?:basic )?land|play an additional land|add one mana of any color)\b/i],
  tokens: ['Tokens', 'Crea o copia fichas, o da beneficios a las que controlas.', /\b(?:create [^.\n]*\btokens?|(?:creature |artifact )?tokens you control|populate)\b/i],
  aristocrats: ['Aristocrats', 'Usa sacrificios como recurso o recompensa la muerte de criaturas propias.', /\b(?:sacrifice (?:another|a|any number of) (?:\w+ )?(?:creature|permanent|artifact)|whenever (?:another|a|one or more) [^.\n]*\b(?:dies|die|(?:is|are) sacrificed))\b/i],
  kindred: ['Tribal / Kindred', 'El texto agrupa criaturas por subtipo, comparte un tipo o usa changeling.', /\b(?:changeling|creature type|(?:other |each |all )?[A-Z][a-z]+s you control|whenever (?:you cast|a|another|one or more) [^.\n]{0,38}(?:Elf|Goblin|Dragon|Zombie|Vampire|Merfolk|Sliver|Human|Warrior|Wizard|Dinosaur|Squirrel|Samurai|Spirit|Elemental|Angel|Demon|Knight|Soldier|Elves|Pirate|Ally|Spider|Survivor)s?\b)/],
  voltron: ['Voltron', 'Menciona equipo, auras, criaturas equipadas o mejoras al atacar en solitario.', /\b(?:equipment|equipped|enchanted creature|auras?|attacks alone|equip)\b/i],
  landfall: ['Landfall', 'Responde a la entrada de tierras bajo tu control.', /\b(?:landfall|whenever (?:one or more lands enter|a land enters) (?:the battlefield )?under your control)\b/i],
  stax: ['Stax', 'Impone costes adicionales, límites de juego o restricciones para enderezar.', /\b(?:spells .*?cost \{\d+\} more|can't cast more than|doesn't untap|don't untap|can't play lands|unless (?:that player|its controller|they) pays?|can't activate abilities)\b/i],
  reanimator: ['Reanimator', 'Regresa cartas del cementerio directamente al campo o usa la habilidad unearth.', /\b(?:unearth|return [^.\n]*\b(?:from (?:your|a|their|its owner’s|its owner's|any) graveyard to the battlefield|to the battlefield from (?:your|a|their) graveyard))\b/i],
  spellslinger: ['Spellslinger', 'Premia lanzar o copiar instantáneos, conjuros o hechizos que no sean de criatura.', /\b(?:magecraft|prowess|(?:cast|copy) [^.\n]{0,55}(?:instant or sorcery|instant and sorcery|noncreature)|instant and sorcery spells you cast)\b/i],
  blink: ['Blink', 'Exilia un permanente y lo devuelve al campo de batalla.', /\bexile\b[\s\S]{0,160}\breturn (?:it|that card|those cards|them) to the battlefield\b/i],
  groupHug: ['Group Hug', 'Da cartas, tierras u otros recursos a todos, a otros jugadores o a un oponente.', /\b(?:each player (?:may )?(?:draws?|creates?|searches?|puts?)|you and (?:target|that|each) (?:player|opponent) (?:each )?(?:draw|create)|(?:that|target|each) opponent (?:may draw|draws? (?:a|two) cards?))\b/i],
  goad: ['Goad', 'Usa goad o dirige los ataques hacia otros jugadores.', /\b(?:goad(?:s|ed)?|attacks each combat if able|attacks a player other than you)\b/i]
};

export function suggestStrategies(oracleText) {
  const text = oracleText.replace(/\([^)]*\)/g, '');
  return Object.keys(strategies).filter(key => strategies[key][2].test(text));
}
