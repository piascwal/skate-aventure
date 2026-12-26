/* Le skate coin, la monnaie du jeu : une mini planche en or, trapue, qui tourne sur elle-même. Un tour complet est calculé une
   seule fois (une petite image par étape), sur la grille de pixels des illustrations. */
import { type Planche } from '../jeu/planches';
import { ToilePlanche } from './planche-volume';
import { DENSITE } from './pixels';

const OR: Planche = {
  id: 'skate-coin',
  nom: 'SKATE COIN',
  dominante: '#ffc21a',
  motif: '#fff2b0',
  bouts: '#ffe98a',
  grip: '#d4861a',
  roues: '#e23a3a',
  trucks: '#e8ecf4',
};
const ETAPES = 24;
/** tours par seconde */
const VITESSE = 0.55;
/** taille à l'écran (unités du monde) et en pixels */
const COTE = 26;
const PIXELS = COTE * DENSITE;
const PROPORTIONS = [0.66, 1, 1.35] as const;

/** un tour complet par taille d'image : dessiné à sa taille, jamais réduit (les pixels resteraient en miettes) */
const tours = new Map<number, HTMLCanvasElement[]>();

function etapes(pixels: number): HTMLCanvasElement[] {
  const deja = tours.get(pixels);
  if (deja) return deja;
  const images = Array.from({ length: ETAPES }, (_, i) => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = pixels;
    const vue = { tour: (2 * Math.PI * i) / ETAPES, bascule: 0.12, penche: 0.3, echelle: pixels / COTE };
    const t = new ToilePlanche(pixels, pixels).dessine(OR, vue, PROPORTIONS);
    canvas.getContext('2d')?.putImageData(new ImageData(t.pixels, pixels, pixels), 0, 0);
    return canvas;
  });
  tours.set(pixels, images);
  return images;
}

/** Posé dans le monde, centré en (x, y) ; il flotte doucement, et ses voisins ne tournent pas tout à fait ensemble. */
export function dessineJeton(ctx: CanvasRenderingContext2D, x: number, y: number, t: number, k = 1): void {
  const l = COTE * k;
  const tour = t * VITESSE + x * 0.004;
  const image = etapes(PIXELS)[Math.floor((tour - Math.floor(tour)) * ETAPES)]!;
  ctx.drawImage(image, x - l / 2, y - l / 2 + Math.sin(t * 4 + x) * 2, l, l);
}

/** À côté d'un nombre, dans l'interface : `h` pixels de haut, de face, ou qui tourne avec le temps. */
export function dessineIconeJeton(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  h: number,
  t = 0,
): void {
  ctx.drawImage(etapes(Math.round(h))[Math.floor((t * VITESSE * ETAPES) % ETAPES)]!, x, y);
}
