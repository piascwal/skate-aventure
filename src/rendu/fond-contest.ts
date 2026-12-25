/* Couches du fond du contest, place Georges-Frêche à Montpellier, la nuit (d'après les photos) : la ville sombre,
   l'hôtel de ville (une grande façade de verre bleu nuit, son hall éclairé), les galeries basses et les arbres de
   chaque côté de la place, la foule serrée derrière la scène, le portique arrière et ses projecteurs. */
import { type CouchesIllustrees, bloc, colonnes, fenetres, hasard, horizon } from './fond-outils';
import { flashs, fouleDerriere } from './foule';
import { type Palette } from './palette';
import { ecrisTexte } from './police';
import { type KitPortique, portiqueDuFond } from './portique';
import { lampes, treillis } from './scene-contest';
import { nuance } from './textures';
import { type Cadre } from './vue';

/** milieu de la rampe dans le monde : la mairie est centrée derrière le spine */
export const MILIEU = 535;

/** Abscisse à l'écran d'un point du monde vu dans une couche de profondeur donnée. */
const ecranX = (c: Cadre, x: number, prof: number): number => c.largeur / 2 + (x - c.cam.x) * c.zoom * prof;

export function immeubles(c: Cadre, p: Palette): void {
  const base = horizon(c, 0.14, 120);
  colonnes(c, 0.14, 170, (i, x, z) => {
    const h = 260 + hasard(i + 4) * 260;
    bloc(c.ctx, p.loin, x, base - h * z, 172 * z, c.hauteur);
    bloc(c.ctx, nuance(p.loin, 0.14), x, base - h * z, 172 * z, 5 * z);
    fenetres(c, i, x, base - h * z, 160, h, z, nuance(p.fenetre, -0.35), 0.07);
  });
}

const MAIRIE = { prof: 0.26, largeur: 1150, hauteur: 900, travees: 18, etages: 13 };
/** bas de l'image de la mairie (unités du monde), et hauteur de son nom au-dessus (pixels) */
const BAS_ILLUSTRE = -62;
const HAUTEUR_DU_NOM = 42;
const BLEUS = ['#16275c', '#1a2e6a', '#122050', '#1f3678'];

/** Panneau de verre d'une travée : plus clair dans le renfoncement du milieu, quelques bureaux allumés. */
function panneau(
  c: Cadre,
  p: Palette,
  i: number,
  e: number,
  x: number,
  y: number,
  l: number,
  h: number,
): void {
  const n = i * 31 + e * 7;
  const creux = i >= 5 && i < 13 && e >= 7;
  const bleu = nuance(BLEUS[Math.floor(hasard(n) * BLEUS.length)]!, creux ? 0.12 : 0);
  bloc(c.ctx, bleu, x, y, l + 1, h + 1);
  bloc(c.ctx, nuance(bleu, 0.2), x, y, l + 1, Math.max(1, h * 0.1));
  bloc(c.ctx, nuance(bleu, -0.3), x, y, Math.max(1, l * 0.08), h + 1);
  if (hasard(n + 2) < 0.06) bloc(c.ctx, nuance(p.fenetre, -0.1), x + l * 0.2, y + h * 0.3, l * 0.7, h * 0.4);
}

/** L'hôtel de ville : grande façade de verre bleu, bande bleue au premier étage, hall éclairé, son nom. */
export function mairie(c: Cadre, p: Palette): void {
  const z = c.zoom * MAIRIE.prof;
  const base = horizon(c, MAIRIE.prof, 120);
  const x0 = ecranX(c, MILIEU, MAIRIE.prof) - (MAIRIE.largeur / 2) * z;
  const haut = base - MAIRIE.hauteur * z;
  const l = (MAIRIE.largeur / MAIRIE.travees) * z;
  const h = (MAIRIE.hauteur / MAIRIE.etages) * z;
  for (let e = 0; e < MAIRIE.etages; e++)
    for (let i = 0; i < MAIRIE.travees; i++) panneau(c, p, i, e, x0 + i * l, haut + e * h, l, h);
  bloc(c.ctx, '#2f7cff', x0 + 5 * l, haut + 9 * h, 8 * l, h * 0.8);
  bloc(c.ctx, '#7ab4ff', x0 + 5 * l, haut + 9 * h, 8 * l, Math.max(1, h * 0.15));
  bloc(c.ctx, '#e8d8a0', x0 + 5 * l, haut + 11 * h, 8 * l, 2 * h);
  for (let i = 0; i <= 16; i++)
    bloc(c.ctx, '#6a6a5a', x0 + (5 + i / 2) * l, haut + 11 * h, Math.max(1, 5 * z), 2 * h);
  ecrisTexte(
    c.ctx,
    'HÔTEL DE VILLE',
    x0 + 9 * l,
    haut + 10.1 * h,
    Math.max(1, Math.round(5 * z)),
    '#e8f0ff',
    'centre',
    null,
  );
  bloc(c.ctx, '#3c5cb0', x0, haut - 2 * z, MAIRIE.largeur * z, Math.max(1, 5 * z));
}

/** Les galeries basses de chaque côté de la place, éclairées de l'intérieur, et les arbres derrière. */
export function galeries(c: Cadre, p: Palette): void {
  const base = horizon(c, 0.4, 100);
  const z = c.zoom * 0.4;
  const demi = 640;
  colonnes(c, 0.4, 130, (i, x) => {
    const monde = i * 130 - MILIEU * 0.4;
    if (Math.abs(monde + 65) < demi - 130) return;
    const h = 250 + hasard(i) * 60;
    bloc(c.ctx, '#0b1220', x + 58 * z, base - h * z, 12 * z, h * z);
    bloc(c.ctx, '#0e1a22', x - 10 * z, base - (h + 70) * z, 150 * z, 90 * z);
    bloc(c.ctx, '#142630', x + 14 * z, base - (h + 92) * z, 96 * z, 40 * z);
    bloc(c.ctx, p.proche, x, base - 190 * z, 131 * z, 400 * z);
    bloc(c.ctx, '#5a5a6e', x, base - 196 * z, 131 * z, 12 * z);
    bloc(c.ctx, '#747488', x, base - 104 * z, 131 * z, 10 * z);
    bloc(c.ctx, '#4a2c1c', x + 14 * z, base - 172 * z, 44 * z, 56 * z);
    bloc(c.ctx, hasard(i + 3) < 0.6 ? '#e8a850' : '#3a2a28', x + 70 * z, base - 172 * z, 44 * z, 56 * z);
    bloc(c.ctx, '#8a6038', x + 10 * z, base - 82 * z, 110 * z, 60 * z);
  });
}

export const PROF_FOULE = 0.72;
/** la foule illustrée est relevée : son premier rang dépasse au-dessus du fond de la rampe */
const FOULE_RELEVEE = 26;

const PORTIQUE = { prof: 0.8, demi: 700, hauteur: 285, lampes: 15 };

/** Le portique arrière, avec sa rangée de projecteurs : pièces de la banque, ou treillis dessiné en code (films). */
function portique(c: Cadre, kit?: KitPortique): void {
  const u = c.zoom * PORTIQUE.prof;
  const demi = PORTIQUE.demi * u;
  const x = ecranX(c, MILIEU, PORTIQUE.prof);
  const base = horizon(c, PORTIQUE.prof, 40);
  const haut = base - PORTIQUE.hauteur * u;
  if (kit) portiqueDuFond(c.ctx, kit, { gauche: x - demi, droite: x + demi, haut, bas: base, e: 0.55 * u });
  else {
    for (const px of [x - demi, x + demi - 14 * u]) treillis(c, px, haut, 14 * u, PORTIQUE.hauteur * u);
    treillis(c, x - demi, haut, 2 * demi, 14 * u);
  }
  lampes(c, x - demi, haut + (kit ? 20 : 17) * u, 2 * demi, PORTIQUE.lampes, u);
}

export const portiqueArriere = (c: Cadre): void => portique(c);

/** L'hôtel de ville illustré, posé juste au-dessus de la foule, son nom écrit avec la police du jeu. */
function mairieIllustree(c: Cadre, banque?: CouchesIllustrees): boolean {
  const x = ecranX(c, MILIEU, MAIRIE.prof);
  const bas = horizon(c, MAIRIE.prof, BAS_ILLUSTRE);
  if (!banque?.unique('mairie', x, bas)) return false;
  // la place, qu'on voit entre la mairie et la foule quand la caméra monte avec un saut
  bloc(c.ctx, '#060a16', 0, Math.round(bas), c.largeur, c.hauteur);
  ecrisTexte(c.ctx, 'HÔTEL DE VILLE', x, bas - HAUTEUR_DU_NOM, 1, '#c8dcff', 'centre', null);
  return true;
}

/** `banque` : la place et l'hôtel de ville illustrés, à la place des trois couches lointaines en code. */
export function contest(c: Cadre, p: Palette, banque?: CouchesIllustrees): void {
  if (!mairieIllustree(c, banque)) {
    immeubles(c, p);
    mairie(c, p);
    galeries(c, p);
  }
  const z = c.zoom * PROF_FOULE;
  const base = horizon(c, PROF_FOULE, 40);
  bloc(c.ctx, '#0a0a14', 0, base - (banque ? 60 : 165) * z, c.largeur, c.hauteur);
  const gauche = ecranX(c, 0, PROF_FOULE);
  if (banque?.bande('foule', PROF_FOULE, base - FOULE_RELEVEE * z)) flashs(c, base, gauche, z * 0.6);
  else fouleDerriere(c, base, gauche, z);
  portique(c, banque?.pieces('portique'));
}
