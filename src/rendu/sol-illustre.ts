/* Sol illustré d'un lieu (image de la banque) : la façade du quai suit la pente (motif cisaillé segment
   par segment, donc toujours collé à la surface, même en hauteur), et un dessus de quai vu de trois
   quarts donne de la profondeur : le public et les décors se tiennent sur son bord arrière. */
import { type Vec } from '../jeu/geometrie/vecteur';
import { type ImageRognee } from '../moteur/images';
import { type Cadre } from './vue';

/** lignes du haut de l'illustration (liseré et bande peinte), remplacées par le dessus du quai */
const BORD_ILLUSTRATION = 10;
/** sous l'illustration (qui ne se répète qu'en largeur), le béton dans l'ombre */
const SOUS_ILLUSTRATION = '#1c1024';
/** profondeur du dessus du quai, en unités du monde : le public se tient à cette distance derrière la piste */
export const PROFONDEUR_SOL = 12;
const DESSUS = '#6e4560';
const DESSUS_FOND = '#4e2e48';
const DESSUS_LISERE = '#a8687a';
const RECOUVREMENT = 0.5;

const corpsSol = new WeakMap<CanvasImageSource, HTMLCanvasElement>();

function corps(img: ImageRognee): HTMLCanvasElement {
  let toile = corpsSol.get(img.source);
  if (toile) return toile;
  toile = document.createElement('canvas');
  toile.width = img.largeur;
  toile.height = img.hauteur - BORD_ILLUSTRATION;
  const h = toile.height;
  toile
    .getContext('2d')
    ?.drawImage(img.source, img.sx, img.sy + BORD_ILLUSTRATION, img.largeur, h, 0, 0, img.largeur, h);
  corpsSol.set(img.source, toile);
  return toile;
}

function chemin(ctx: CanvasRenderingContext2D, pts: readonly Vec[], dy = 0): void {
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y + dy) : ctx.moveTo(p.x, p.y + dy)));
}

/** Façade : sous chaque segment, le motif est cisaillé selon sa pente et calé sur la surface. */
function facade(c: Cadre, pts: readonly Vec[], img: ImageRognee, bas: number): void {
  const ctx = c.ctx;
  const motif = ctx.createPattern(corps(img), 'repeat-x');
  if (!motif) return;
  const z = 1 / c.zoom;
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[i]!;
    const b = pts[i + 1]!;
    if (b.x <= a.x) continue;
    const pente = (b.y - a.y) / (b.x - a.x);
    ctx.beginPath();
    ctx.moveTo(a.x - RECOUVREMENT, a.y - pente * RECOUVREMENT);
    ctx.lineTo(b.x + RECOUVREMENT, b.y + pente * RECOUVREMENT);
    ctx.lineTo(b.x + RECOUVREMENT, bas);
    ctx.lineTo(a.x - RECOUVREMENT, bas);
    ctx.closePath();
    ctx.fillStyle = SOUS_ILLUSTRATION;
    ctx.fill();
    motif.setTransform(new DOMMatrix([z, pente * z, 0, z, 0, a.y - pente * a.x]));
    ctx.fillStyle = motif;
    ctx.fill();
  }
}

/** Dessus du quai vu de trois quarts, entre la piste et son bord arrière. */
function dessus(ctx: CanvasRenderingContext2D, pts: readonly Vec[]): void {
  chemin(ctx, pts, -PROFONDEUR_SOL);
  for (let i = pts.length - 1; i >= 0; i--) ctx.lineTo(pts[i]!.x, pts[i]!.y);
  ctx.closePath();
  ctx.fillStyle = DESSUS;
  ctx.fill();
  chemin(ctx, pts, -PROFONDEUR_SOL + 1);
  ctx.strokeStyle = DESSUS_FOND;
  ctx.lineWidth = 2;
  ctx.stroke();
  chemin(ctx, pts, -PROFONDEUR_SOL / 2);
  ctx.setLineDash([18, 7, 9, 5]);
  ctx.strokeStyle = '#d9a33c';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.setLineDash([]);
  chemin(ctx, pts, -1);
  ctx.strokeStyle = DESSUS_LISERE;
  ctx.lineWidth = 2;
  ctx.stroke();
}

/** Sol illustré sous la piste `pts` (déjà limitée à ce qui est visible). */
export function solIllustre(c: Cadre, pts: readonly Vec[], img: ImageRognee): void {
  const bas = c.cam.y + c.vue.hauteur;
  facade(c, pts, img, bas);
  dessus(c.ctx, pts);
}

/** Motif de l'illustration pour les boucles (sans cisaillement : elles tournent). */
export function motifIllustre(c: Cadre, img: ImageRognee): CanvasPattern | null {
  const motif = c.ctx.createPattern(corps(img), 'repeat');
  motif?.setTransform(new DOMMatrix().scale(1 / c.zoom));
  return motif;
}
