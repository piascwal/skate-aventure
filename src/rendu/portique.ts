/* Le grand portique de projecteurs du contest, monté avec les pièces de la banque (« contest-portique ») : une poutre
   entre deux tours sur leurs lests, des enceintes suspendues, et les drapeaux unis des
   plateaux. Les pièces se répètent un nombre entier de fois, à peine étirées pour tomber juste. */
import { type ImageRognee } from '../moteur/images';

/** ordre des fichiers dans la fiche de la banque */
const PIECE = {
  poutreLampes: 0,
  poutre: 1,
  tour: 2,
  tete: 3,
  pied: 4,
  enceinte: 5,
  drapeauJaune: 7,
  drapeauNoir: 8,
  tourArriere: 9,
} as const;
type Piece = keyof typeof PIECE;

/** pixels d'image : axe de la tour dans la tête et dans le pied, et hauteur de la poutre dans la tête */
const AXE = { tete: 65.5, pied: 61.5 };
const POUTRE_DANS_LA_TETE = 24;

export type KitPortique = readonly ImageRognee[];

/** Où monter le portique : axes des deux tours, dessus de la poutre et sol, `e` unités par pixel d'image. */
export interface Montage {
  gauche: number;
  droite: number;
  haut: number;
  bas: number;
  e: number;
}

interface Boite {
  x: number;
  y: number;
  l: number;
  h: number;
}

function pose(ctx: CanvasRenderingContext2D, kit: KitPortique, nom: Piece, b: Boite, miroir = false): void {
  const img = kit[PIECE[nom]];
  if (!img) return;
  ctx.save();
  ctx.translate(miroir ? b.x + b.l : b.x, b.y);
  if (miroir) ctx.scale(-1, 1);
  ctx.drawImage(img.source, img.sx, img.sy, img.largeur, img.hauteur, 0, 0, b.l, b.h);
  ctx.restore();
}

/** Boîte d'une pièce à l'échelle `e`, son coin haut gauche en (x, y). */
function boite(kit: KitPortique, nom: Piece, x: number, y: number, e: number): Boite {
  const img = kit[PIECE[nom]];
  return { x, y, l: (img?.largeur ?? 0) * e, h: (img?.hauteur ?? 0) * e };
}

function poutre(ctx: CanvasRenderingContext2D, kit: KitPortique, nom: Piece, m: Montage): void {
  const b = boite(kit, nom, m.gauche, m.haut, m.e);
  const portee = m.droite - m.gauche;
  const n = Math.max(1, Math.round(portee / b.l));
  for (let i = 0; i < n; i++) pose(ctx, kit, nom, { ...b, x: m.gauche + (i * portee) / n, l: portee / n });
}

function tour(ctx: CanvasRenderingContext2D, kit: KitPortique, nom: Piece, axe: number, m: Montage): void {
  const b = boite(kit, nom, axe, m.haut, m.e);
  const n = Math.max(1, Math.round((m.bas - m.haut) / b.h));
  const h = (m.bas - m.haut) / n;
  for (let i = 0; i < n; i++) pose(ctx, kit, nom, { x: axe - b.l / 2, y: m.haut + i * h, l: b.l, h });
}

/** Une tour du portique avant : son fût, son pied lesté et sa tête, d'où part la poutre. */
function tourComplete(ctx: CanvasRenderingContext2D, kit: KitPortique, m: Montage, miroir: boolean): void {
  const axe = miroir ? m.droite : m.gauche;
  const place = (nom: 'tete' | 'pied', y: number): void => {
    const b = boite(kit, nom, 0, y, m.e);
    const a = AXE[nom] * m.e;
    pose(ctx, kit, nom, { ...b, x: axe - (miroir ? b.l - a : a) }, miroir);
  };
  const pied = m.bas - boite(kit, 'pied', 0, 0, m.e).h;
  tour(ctx, kit, 'tour', axe, { ...m, bas: pied + 2 });
  place('pied', pied);
  place('tete', m.haut - POUTRE_DANS_LA_TETE * m.e);
}

export function portiqueAvant(ctx: CanvasRenderingContext2D, kit: KitPortique, m: Montage): void {
  poutre(ctx, kit, 'poutreLampes', m);
  for (const miroir of [false, true]) {
    tourComplete(ctx, kit, m, miroir);
    const sens = miroir ? -1 : 1;
    const axe = miroir ? m.droite : m.gauche;
    const accroche = (nom: Piece, ecart: number, y: number): void => {
      const b = boite(kit, nom, 0, y, m.e);
      pose(ctx, kit, nom, { ...b, x: axe + sens * ecart - (miroir ? b.l : 0) }, miroir);
    };
    accroche('enceinte', 62, m.haut + 22);
  }
}

export function portiqueDuFond(ctx: CanvasRenderingContext2D, kit: KitPortique, m: Montage): void {
  for (const axe of [m.gauche, m.droite]) tour(ctx, kit, 'tourArriere', axe, m);
  poutre(ctx, kit, 'poutre', m);
}

/** Drapeau uni sur son mât, `x` et `bas` : le pied du mât. */
export function drapeau(
  ctx: CanvasRenderingContext2D,
  kit: KitPortique,
  x: number,
  bas: number,
  noir: boolean,
): void {
  const nom = noir ? 'drapeauNoir' : 'drapeauJaune';
  const b = boite(kit, nom, x, bas, 0.95);
  pose(ctx, kit, nom, { ...b, y: bas - b.h });
}
