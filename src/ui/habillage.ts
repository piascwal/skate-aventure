/* Habillage des menus avec le kit d'interface de la banque (grip tape, autocollant, boutons ronds,
   macaron) et taille entière du pixel de l'interface (--px), recalculée quand l'écran change. */
/* adresses absolues : une url() relative dans une variable CSS se résout, selon le navigateur
   (Safari, Firefox), depuis la feuille de style (assets/) et non depuis la page */
const KIT = new URL(`${import.meta.env.BASE_URL}sprites/props/hud-skate/`, document.baseURI).href;
const IMAGES = [
  'grip',
  'autocollant',
  'bouton-saut',
  'bouton-flip',
  'bouton-manual',
  'macaron-rang',
  'jauge-vide',
  'jauge-pleine',
];
/** environ 240 pixels d'interface dans la plus petite dimension de l'écran */
const PIXELS_INTERFACE = 240;

function majPixel(): void {
  const px = Math.max(2, Math.round(Math.min(innerWidth, innerHeight) / PIXELS_INTERFACE));
  document.documentElement.style.setProperty('--px', `${px}px`);
}

export function installeHabillage(): void {
  const racine = document.documentElement.style;
  for (const i of IMAGES) racine.setProperty(`--img-${i}`, `url("${KIT}${i}.png")`);
  majPixel();
  addEventListener('resize', majPixel);
}
