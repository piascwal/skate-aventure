/* Loopings dessinés avec le kit de la banque (`kit-looping`) : la bande de piste se plie le long du cercle
   (sa surface de roulage tournée vers l'intérieur), deux piliers en treillis sur leurs socles la portent,
   et une roue de skate géante orne le centre. Pièces en lumière neutre, teintées selon l'ambiance. */
import { type Trace } from '../jeu/geometrie/trace';
import { type Vec } from '../jeu/geometrie/vecteur';
import { type Ambiance } from '../jeu/niveaux/types';
import { type Ressources } from '../moteur/banque';
import { UNITE_PAR_PIXEL } from './pixels';
import { teinte } from './teinte';
import { type Cadre, visibleX } from './vue';

export interface KitLooping {
  bande: HTMLCanvasElement;
  chevrons: HTMLCanvasElement;
  pilier: HTMLCanvasElement;
  socle: HTMLCanvasElement;
  roue: HTMLCanvasElement;
}

/** ordre des images dans la fiche de la banque */
const IMAGES = { bande: 0, chevrons: 1, pilier: 2, socle: 3, roue: 5 };
/** longueur visée d'un morceau de bande (unités du monde) : plus court = courbe plus lisse */
const MORCEAU = 4;
/** écart des piliers au centre, en part du rayon */
const ECART_PILIERS = 0.45;
/** la roue du centre est agrandie d'un nombre entier de fois (pixels nets) */
const AGRANDI_ROUE = 2;
/** les piliers descendent sous le quai (il les cache) */
const SOUS_LE_SOL = 30;

/** Les pièces du kit, teintées pour l'ambiance ; undefined si la banque ne l'a pas. */
export function kitLooping(res: Ressources, ambiance: Ambiance): KitLooping | undefined {
  const images = res.props.get('kit-looping')?.images;
  const piece = (i: number) => {
    const img = images?.[i];
    return img && teinte(img, ambiance);
  };
  const [bande, chevrons, pilier, socle, roue] = [
    piece(IMAGES.bande),
    piece(IMAGES.chevrons),
    piece(IMAGES.pilier),
    piece(IMAGES.socle),
    piece(IMAGES.roue),
  ];
  if (!bande || !chevrons || !pilier || !socle || !roue) return undefined;
  return { bande, chevrons, pilier, socle, roue };
}

const px = (n: number): number => n * UNITE_PAR_PIXEL;

function centreDe(pts: readonly Vec[]): { m: Vec; r: number } {
  const xs = pts.map((p) => p.x);
  const ys = pts.map((p) => p.y);
  const m = { x: (Math.min(...xs) + Math.max(...xs)) / 2, y: (Math.min(...ys) + Math.max(...ys)) / 2 };
  return { m, r: (Math.max(...ys) - Math.min(...ys)) / 2 };
}

const motifs = new WeakMap<HTMLCanvasElement, CanvasPattern | null>();

function motifDe(ctx: CanvasRenderingContext2D, img: HTMLCanvasElement): CanvasPattern | null {
  if (!motifs.has(img)) motifs.set(img, ctx.createPattern(img, 'repeat-y'));
  return motifs.get(img) ?? null;
}

/** Pilier en treillis centré en x, de `haut` jusque sous le sol, posé sur son socle. */
export function mat(
  ctx: CanvasRenderingContext2D,
  kit: KitLooping,
  x: number,
  haut: number,
  sol: number,
): void {
  const motif = motifDe(ctx, kit.pilier);
  const l = px(kit.pilier.width);
  const ls = px(kit.socle.width);
  const hs = px(kit.socle.height);
  if (motif) {
    motif.setTransform(new DOMMatrix([UNITE_PAR_PIXEL, 0, 0, UNITE_PAR_PIXEL, x - l / 2, haut]));
    ctx.fillStyle = motif;
    ctx.fillRect(x - l / 2, haut, l, sol - haut + SOUS_LE_SOL);
  }
  ctx.drawImage(kit.socle, x - ls / 2, sol - hs, ls, hs);
}

/** La bande pliée le long d'un tracé : sa surface du côté où l'on roule, son épaisseur à l'extérieur. */
export function bandePliee(ctx: CanvasRenderingContext2D, img: HTMLCanvasElement, t: Trace): void {
  const h = px(img.height);
  for (let i = 0; i + 1 < t.points.length; i++) {
    const a = t.points[i]!;
    const b = t.points[i + 1]!;
    const n = Math.max(1, Math.round((t.cumul[i + 1]! - t.cumul[i]!) / MORCEAU));
    const long = (t.cumul[i + 1]! - t.cumul[i]!) / n;
    const pxMorceau = long / UNITE_PAR_PIXEL;
    ctx.save();
    ctx.translate(a.x, a.y);
    ctx.rotate(Math.atan2(b.y - a.y, b.x - a.x));
    for (let j = 0; j < n; j++) {
      const sx = (t.cumul[i]! / UNITE_PAR_PIXEL + j * pxMorceau) % Math.max(1, img.width - pxMorceau);
      ctx.drawImage(img, sx, 0, pxMorceau, img.height, j * long, 0, long + 0.6, h);
    }
    ctx.restore();
  }
}

/** La bande pliée le long du cercle de rayon r : chaque morceau est un bout de l'image, tourné. */
function bande(ctx: CanvasRenderingContext2D, img: HTMLCanvasElement, m: Vec, r: number): void {
  const n = Math.max(12, Math.round((2 * Math.PI * r) / MORCEAU));
  const da = (2 * Math.PI) / n;
  const long = r * da;
  const pxMorceau = long / UNITE_PAR_PIXEL;
  const parTour = Math.max(1, Math.floor(img.width / pxMorceau));
  const h = px(img.height);
  for (let k = 0; k < n; k++) {
    // le morceau part de l'angle a et avance vers les angles décroissants ; son bas regarde vers l'extérieur
    const a = (k + 1) * da;
    ctx.save();
    ctx.translate(m.x + Math.cos(a) * r, m.y + Math.sin(a) * r);
    ctx.rotate(a - Math.PI / 2);
    const sx = (k % parTour) * pxMorceau;
    ctx.drawImage(img, sx, 0, pxMorceau, img.height, 0, 0, long + 0.6, h);
    ctx.restore();
  }
}

/** Un looping du kit (pts : les points de la boucle du tracé). */
export function loopingDuKit(c: Cadre, pts: readonly Vec[], kit: KitLooping, rayee: boolean): void {
  const { m, r } = centreDe(pts);
  const [x0, x1] = visibleX(c);
  if (m.x + r < x0 || m.x - r > x1) return;
  const ctx = c.ctx;
  for (const cote of [-1, 1]) mat(ctx, kit, m.x + cote * r * ECART_PILIERS, m.y, m.y + r);
  const lr = px(kit.roue.width) * AGRANDI_ROUE;
  const hr = px(kit.roue.height) * AGRANDI_ROUE;
  ctx.drawImage(kit.roue, m.x - lr / 2, m.y - hr / 2, lr, hr);
  bande(ctx, rayee ? kit.chevrons : kit.bande, m, r);
}
