/* Les stickers du voyage, un par lieu, dessinés en code : ronds, bord blanc, deux ou trois aplats. Ils servent sur
   la planche des films et comme vignettes de leurs clips. */
import { type Sticker } from '../jeu/histoire/papier/types';
import { ecrisTexte } from './police';

export const TAILLE_STICKER = 24;

type Dessin = (ctx: CanvasRenderingContext2D) => void;
type Aplat = readonly [couleur: string, x: number, y: number, l: number, h: number];

const aplats =
  (...a: readonly Aplat[]): Dessin =>
  (ctx) => {
    for (const [couleur, x, y, l, h] of a) {
      ctx.fillStyle = couleur;
      ctx.fillRect(x, y, l, h);
    }
  };

function disque(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, couleur: string): void {
  ctx.fillStyle = couleur;
  for (let j = -r; j < r; j++) {
    const demi = Math.round(Math.sqrt(r * r - (j + 0.5) ** 2));
    ctx.fillRect(x - demi, y + j, 2 * demi, 1);
  }
}

/** Soleil couchant sur l'eau, et une ancre. */
const marseille: Dessin = (ctx) => {
  aplats(['#ff7a3c', 0, 0, 24, 15], ['#4a2a6e', 0, 15, 24, 9])(ctx);
  disque(ctx, 12, 14, 6, '#ffd84a');
  aplats(
    ['#4a2a6e', 0, 15, 24, 9],
    ['#fff2d6', 11, 6, 2, 13],
    ['#fff2d6', 8, 9, 8, 2],
    ['#fff2d6', 6, 15, 2, 3],
    ['#fff2d6', 16, 15, 2, 3],
    ['#fff2d6', 8, 18, 8, 2],
  )(ctx);
};

const hangar: Dessin = (ctx) => {
  aplats(['#17453f', 0, 0, 24, 24], ['#e8a83c', 0, 4, 24, 2], ['#e8a83c', 0, 18, 24, 2])(ctx);
  ecrisTexte(ctx, '13', 12, 8, 1, '#fff2d6', 'centre', null);
};

/** Une mosaïque de carreaux cassés, et un soleil. */
const barcelone: Dessin = (ctx) => {
  const c = ['#d9412f', '#f0b429', '#2f7fb8', '#f4e6c8', '#3a9a6a'];
  for (let y = 0; y < 6; y++)
    for (let x = 0; x < 6; x++) {
      ctx.fillStyle = c[(x * 3 + y * 7 + x * y) % c.length]!;
      ctx.fillRect(x * 4, y * 4, 3, 3);
    }
  disque(ctx, 12, 12, 6, '#7a2230');
  disque(ctx, 12, 12, 4, '#ffd84a');
};

const venice: Dessin = (ctx) => {
  aplats(['#46b8e0', 0, 0, 24, 15], ['#1f8f9e', 0, 13, 24, 4], ['#f0d49a', 0, 17, 24, 7])(ctx);
  aplats(
    ['#6b4226', 11, 9, 2, 10],
    ['#1f7a4a', 5, 6, 14, 2],
    ['#1f7a4a', 4, 8, 4, 2],
    ['#1f7a4a', 16, 8, 4, 2],
    ['#2fa060', 8, 4, 8, 2],
  )(ctx);
};

/** Le pont rouge qui sort de la brume. */
const sanFrancisco: Dessin = (ctx) => {
  aplats(['#ffd0a8', 0, 0, 24, 10], ['#a8d4c4', 0, 10, 24, 14])(ctx);
  ctx.fillStyle = '#d8482e';
  for (let x = 0; x < 24; x++) ctx.fillRect(x, 13 - Math.round((((x + 6) % 12) - 6) ** 2 / 5), 1, 1);
  aplats(
    ['#d8482e', 5, 4, 3, 16],
    ['#d8482e', 17, 4, 3, 16],
    ['#d8482e', 0, 14, 24, 2],
    ['#fff2e4', 0, 18, 24, 6],
  )(ctx);
};

/** La courbe de la méga-rampe, la nuit, et une étoile. */
const bigOne: Dessin = (ctx) => {
  aplats(['#4a2590', 0, 0, 24, 24])(ctx);
  ctx.fillStyle = '#ffd84a';
  for (let x = 2; x < 24; x++)
    ctx.fillRect(x, Math.min(19, 5 + Math.round(15 * (1 - (1 - x / 22) ** 2))), 2, 3);
  aplats(['#fdf8ff', 15, 4, 2, 8], ['#fdf8ff', 12, 7, 8, 2])(ctx);
};

/** Le grand soleil blanc du bord de rivière. */
const fise: Dessin = (ctx) => {
  aplats(['#3a9ee2', 0, 0, 24, 15], ['#4e8a4a', 0, 15, 24, 4], ['#d88a48', 0, 19, 24, 5])(ctx);
  disque(ctx, 12, 10, 6, '#fff8dc');
  aplats(['#2a2234', 5, 15, 14, 2], ['#ff3a6a', 7, 17, 2, 2], ['#ff3a6a', 15, 17, 2, 2])(ctx);
};

/** La coupe. */
const contest: Dessin = (ctx) => {
  aplats(
    ['#101c48', 0, 0, 24, 24],
    ['#ffd84a', 8, 5, 8, 8],
    ['#ffd84a', 5, 6, 14, 2],
    ['#ffd84a', 5, 6, 2, 5],
    ['#ffd84a', 17, 6, 2, 5],
    ['#ffd84a', 11, 13, 2, 4],
    ['#ffd84a', 8, 17, 8, 2],
    ['#fff8dc', 9, 6, 2, 5],
  )(ctx);
};

const DESSINS: Record<Sticker, Dessin> = {
  port: marseille,
  hangar,
  ville: barcelone,
  plage: venice,
  'san-francisco': sanFrancisco,
  'big-one': bigOne,
  fise,
  contest,
};

/** Le motif seul, carré. */
export function dessineMotif(ctx: CanvasRenderingContext2D, s: Sticker): void {
  DESSINS[s](ctx);
}

const carre = (): [HTMLCanvasElement, CanvasRenderingContext2D] => {
  const c = document.createElement('canvas');
  c.width = c.height = TAILLE_STICKER;
  return [c, c.getContext('2d')!];
};

/** Le sticker rond, avec son bord blanc. */
export function toileSticker(s: Sticker): HTMLCanvasElement {
  const [motif, m] = carre();
  disque(m, 12, 12, 10, '#fff');
  // le motif ne garde que ce qui tombe dans le disque ; il est dessiné à part, car il efface en se posant
  const [plein, p] = carre();
  DESSINS[s](p);
  m.globalCompositeOperation = 'source-in';
  m.drawImage(plein, 0, 0);
  const [sticker, ctx] = carre();
  disque(ctx, 12, 12, 12, '#fff');
  ctx.drawImage(motif, 0, 0);
  return sticker;
}
