export const glossarySource = 'https://magic.wizards.com/en/rules';

const glossary = [
  ['double strike', 'Daña dos veces', '702.4', 'La criatura asigna daño de combate en el paso de dañar primero y en el paso de daño normal.'],
  ['first strike', 'Daña primero', '702.7', 'La criatura asigna su daño en un paso de combate anterior al habitual.'],
  ['deathtouch', 'Toque mortal', '702.2', 'Cualquier cantidad positiva de daño de esta fuente es letal para una criatura.'],
  ['flying', 'Vuela', '702.9', 'Solo pueden bloquear a esta criatura otras criaturas con la habilidad de volar o con alcance.'],
  ['haste', 'Prisa', '702.10', 'La criatura puede atacar o usar habilidades que cuestan girarla o enderezarla aunque haya entrado bajo tu control este turno.'],
  ['hexproof', 'Antimaleficio', '702.11', 'Los oponentes no pueden elegir este permanente como objetivo de sus hechizos o habilidades. Si el texto indica una cualidad, se aplica solo a esa cualidad.'],
  ['indestructible', 'Indestructible', '702.12', 'El permanente resiste efectos que lo destruyen y una criatura con esta habilidad sobrevive al daño letal.'],
  ['lifelink', 'Vínculo vital', '702.15', 'Quien controla la fuente gana tanta vida como el daño que causa.'],
  ['reach', 'Alcance', '702.17', 'La criatura puede bloquear a criaturas con la habilidad de volar.'],
  ['trample', 'Arrolla', '702.19', 'Al atacar, la criatura puede asignar el daño sobrante al objetivo del ataque después de asignar daño letal a las bloqueadoras.'],
  ['vigilance', 'Vigilancia', '702.20', 'Atacar no gira a la criatura.'],
  ['ward', 'Rebatir', '702.21', 'Si un oponente hace objetivo a este permanente, se contrarresta ese hechizo o habilidad salvo que pague el coste de rebatir.'],
  ['scry', 'Adivinar', '701.22', 'Mira la cantidad indicada de cartas de arriba de tu biblioteca. Puedes enviar cualquiera al fondo y reordenar las que dejes arriba.'],
  ['partner with', 'Camarada con', '702.124j', 'Permite tener dos comandantes si las dos cartas se nombran mutuamente. También tiene un efecto de búsqueda al entrar.'],
  ['choose a background', 'Elige un Trasfondo', '702.124k', 'La carta puede compartir la zona de mando con un encantamiento legendario de tipo Trasfondo.'],
  ["doctor's companion", 'Acompañante del Doctor', '702.124m', 'Puede acompañar a una criatura legendaria Doctor Señor del Tiempo sin tipos de criatura adicionales.'],
  ['friends forever', 'Amigos para siempre', '702.124i', 'Las dos cartas deben compartir esta variante de camarada para formar pareja.'],
  ['character select', 'Seleccionar personaje', '702.124i', 'Las dos cartas deben compartir esta variante de camarada para formar pareja.'],
  ['father & son', 'Padre e hijo', '702.124i', 'Las dos cartas deben compartir esta variante de camarada para formar pareja.'],
  ['survivors', 'Supervivientes', '702.124i', 'Las dos cartas deben compartir esta variante de camarada para formar pareja.'],
  ['partner', 'Camarada', '702.124h', 'Dos cartas legendarias con la habilidad Camarada básica pueden ser tus comandantes.'],
  ['landfall', 'Aterrizaje', '207.2c', 'Agrupa habilidades vinculadas a la entrada de tierras, normalmente bajo tu control. El efecto exacto depende del texto de la carta.']
];

export function glossaryFor(oracle) {
  const text = oracle.toLowerCase().replace(/[‘’]/g, "'").replace(/\s*\([^)]*\)/g, '');
  const match = term => new RegExp('\\b' + term + '\\b').test(text);
  const hasPartner = /\bpartner\b(?![ \t]+with\b|[ \t]*[—–-])/.test(text);
  return glossary.filter(([term]) => term === 'partner' ? hasPartner : match(term))
    .map(([term, name, rule, text]) => ({ term, name, rule, text }));
}
