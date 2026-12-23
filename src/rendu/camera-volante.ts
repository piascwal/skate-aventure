/* La petite caméra que les riders se lancent au relais, dessinée en code (quand ils filment, elle est dans leur main sur
   les images de la banque). */
import { type Placement } from './sprite';

/** La caméra en pixels : boîtier noir, reflet, gros objectif clair vers l'avant, poignée au-dessus, voyant. */
const DESSIN: readonly string[] = [
  '..kkkkk....',
  '..k...k....',
  '.kkkkkkkkk.',
  'kkrggggkwwk',
  'kkkkkkkkwbk',
  'kkgggggkwwk',
  '.kkkkkkkkk.',
];
const COULEURS: Readonly<Record<string, string>> = {
  k: '#101016',
  g: '#565668',
  w: '#e4eaf2',
  b: '#58b8ff',
  r: '#ff3030',
};
/** milieu du dessin : elle tourne autour */
const MILIEU = { x: 5, y: 3 };
/** le voyant clignote (fois par seconde) */
const CLIGNOTE = 2.5;

/** `sens` : côté qu'elle filme. */
export function dessineCamera(ctx: CanvasRenderingContext2D, p: Placement, temps: number): void {
  const allume = Math.floor(temps * CLIGNOTE * 2) % 2 === 0;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.angle);
  ctx.scale(p.sens, 1);
  ctx.translate(-MILIEU.x, -MILIEU.y);
  DESSIN.forEach((ligne, j) => {
    [...ligne].forEach((c, i) => {
      if (c === '.') return;
      ctx.fillStyle = COULEURS[c === 'r' && !allume ? 'k' : c]!;
      ctx.fillRect(i, j, 1, 1);
    });
  });
  ctx.restore();
}
