/* Le dessous d'une planche de skate, en pixel art : forme (nose et tail bien ronds), illustration, vis et reflets. C'est
   la même image qu'on voit en grand dans le choix de la planche et, réduite, sur la planche qui tourne en jeu. */
import { type Planche } from '../jeu/planches';
import { type Couleurs, Pinceau, melange } from './pinceau';
import { couvreTout, peintMotif } from './planche-motifs';

export const DECK = { l: 32, h: 120 };
/** longueur de l'arrondi du nose et du tail : un peu plus que la demi-largeur, comme une vraie planche */
const ARRONDI = 21;
/** milieu des trucks, depuis le bout le plus proche */
const TRUCK = 24;
const NOIR = '#111114';

/** Demi-largeur (0 à 1) à la place `u` le long de la planche, de 0 (un bout) à 1 (l'autre). */
export function demiLargeur(u: number): number {
  const bout = (Math.min(u, 1 - u) * DECK.h) / ARRONDI;
  if (bout >= 1) return 1;
  return bout <= 0 ? 0 : Math.sqrt(1 - (1 - bout) ** 2);
}

const decks = new Map<string, Couleurs>();

/** Le dessous, nose en haut : DECK.l × DECK.h couleurs (null = hors de la planche). */
export function dessousDe(p: Planche): Couleurs {
  const deja = decks.get(p.id);
  if (deja) return deja;
  const d = new Pinceau(DECK.l, DECK.h);
  d.rect(p.dominante, 0, 0, DECK.l, DECK.h);
  peintMotif(d, p);
  if (!couvreTout(p)) bouts(d, p);
  const milieu = DECK.l / 2;
  const g = d.grille.map((c, k) => {
    const x = (k % DECK.l) + 0.5 - milieu;
    const bord = demiLargeur((Math.floor(k / DECK.l) + 0.5) / DECK.h) * milieu - Math.abs(x);
    if (bord <= 0 || c === null) return null;
    // la lumière vient de la gauche : un liseré clair d'un côté, une ombre de l'autre
    if (bord > 2.5) return c;
    return x < 0 ? melange(c, '#ffffff', 0.35) : melange(c, '#1a1020', 0.35);
  });
  decks.set(p.id, g);
  return g;
}

/** Nose et tail peints, séparés du motif par deux filets. */
function bouts(d: Pinceau, p: Planche): void {
  for (const [y, filet] of [
    [0, 15],
    [DECK.h - 14, DECK.h - 18],
  ] as const) {
    d.rect(p.bouts, 0, y, DECK.l, 14);
    d.rect(p.bouts, 0, filet, DECK.l, 2);
  }
}

/** ce que les roues dépassent de chaque côté, et le contour */
const MARGE = 5;
export const DEBOUT = { l: DECK.l + 2 * MARGE, h: DECK.h + 4 };

/** La planche entière vue de dessous, debout, avec trucks, roues et contour noir (choix de la planche). */
export function plancheDebout(p: Planche): Couleurs {
  const d = new Pinceau(DEBOUT.l, DEBOUT.h);
  dessousDe(p).forEach((c, k) => {
    if (c) d.point((k % DECK.l) + MARGE, Math.floor(k / DECK.l) + 2, c);
  });
  for (const y of [TRUCK + 2, DEBOUT.h - TRUCK - 2]) train(d, p, y);
  contoure(d.grille, DEBOUT.l);
  return d.grille;
}

function train(d: Pinceau, p: Planche, y: number): void {
  const milieu = DEBOUT.l / 2;
  const sombre = melange(p.trucks, '#1a1020', 0.45);
  // la semelle et ses quatre vis, puis l'essieu
  d.rect(NOIR, milieu - 6, y - 9, 12, 18);
  d.rect(sombre, milieu - 5, y - 8, 10, 16);
  for (const vy of [y - 7, y + 5]) for (const vx of [milieu - 4, milieu + 2]) d.rect('#f2f2f2', vx, vy, 2, 2);
  d.rect(NOIR, 5, y - 4, DEBOUT.l - 10, 8);
  d.rect(p.trucks, 5, y - 3, DEBOUT.l - 10, 6);
  d.rect(melange(p.trucks, '#ffffff', 0.5), 5, y - 3, DEBOUT.l - 10, 2);
  d.rect(sombre, 5, y + 2, DEBOUT.l - 10, 1);
  d.ovale(sombre, milieu, y, 3.2);
  d.ovale('#f2f2f2', milieu, y, 1.6);
  for (const x of [1, DEBOUT.l - 9]) roue(d, p, x, y);
}

/** Une roue vue par la bande de roulement : coins cassés, un reflet. */
function roue(d: Pinceau, p: Planche, x: number, y: number): void {
  d.rect(NOIR, x, y - 7, 8, 14);
  d.rect(p.roues, x + 1, y - 6, 6, 12);
  d.rect(melange(p.roues, '#1a1020', 0.3), x + 5, y - 6, 2, 12);
  d.rect('#ffffff', x + 2, y - 5, 1, 8);
  for (const cx of [x + 1, x + 6]) for (const cy of [y - 6, y + 5]) d.point(cx, cy, NOIR);
}

/** Contour noir d'un pixel autour de la silhouette (grille de `l` pixels de large). */
export function contoure(c: Couleurs, l: number): void {
  const plein = c.map((x) => x !== null);
  plein.forEach((dedans, k) => {
    if (dedans) return;
    const i = k % l;
    if ((i > 0 && plein[k - 1]) || (i < l - 1 && plein[k + 1]) || plein[k - l] || plein[k + l]) c[k] = NOIR;
  });
}
