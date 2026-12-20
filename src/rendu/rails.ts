/* Barres de slide dessinées avec le kit de la banque (`kit-rail`) : le tube se répète le long de la barre,
   quelle que soit sa pente, un collier ferme chaque bout, et des poteaux à platine boulonnée descendent
   jusqu'au support (le sol, une passerelle, le dessus d'un mur). Pièces en lumière neutre, teintées
   selon l'ambiance du niveau. */
import { type Trace } from '../jeu/geometrie/trace';
import { type Vec } from '../jeu/geometrie/vecteur';
import { type Ambiance } from '../jeu/niveaux/types';
import { type Ressources } from '../moteur/banque';
import { UNITE_PAR_PIXEL } from './pixels';
import { PROFONDEUR_SOL } from './sol-illustre';
import { teinte } from './teinte';

export interface KitRail {
  barre: HTMLCanvasElement;
  rayee: HTMLCanvasElement;
  poteau: HTMLCanvasElement;
  collier: HTMLCanvasElement;
}

/** Ce qui peut porter une barre : sol, passerelles, dessus des murs, modules. */
const PORTEURS = new Set(['sol', 'plateforme', 'module', 'caisse']);
/** au-delà, la barre est en l'air : poteau de longueur par défaut */
const PORTEE_MAX = 400;
/** la platine se pose au milieu du dessus vu de trois quarts (quai, passerelle), pas sur son bord avant */
const RECUL_PLATINE = PROFONDEUR_SOL / 2;

interface Poteau {
  x: number;
  y: number;
  longueur: number;
}

const poteauxCalcules = new WeakMap<Trace, Poteau[]>();

/** ordre des images dans la fiche de la banque */
const IMAGES = { barre: 0, rayee: 1, poteau: 2, collier: 5 };
const ECART_POTEAUX = 110;
const PREMIER_POTEAU = 10;
/** en dessous, pas de poteau : la barre touche presque son support */
const POTEAU_MIN = 12;
/** poteau d'une barre sans support connu */
const POTEAU_DEFAUT = 60;
/** une barre sur trois est peinte en rouge et blanc */
const RAYEE_TOUTES = 3;
/** dans l'image du poteau : bas du berceau (haut fixe) et haut de la platine (bas fixe), de 0 à 1 */
const HAUT_FIXE = 0.45;
const BAS_FIXE = 0.8;

/** Les pièces du kit, teintées pour l'ambiance ; undefined si la banque ne l'a pas. */
export function kitRail(res: Ressources, ambiance: Ambiance): KitRail | undefined {
  const images = res.props.get('kit-rail')?.images;
  const piece = (i: number) => images?.[i];
  const [barre, rayee, poteau, collier] = [
    piece(IMAGES.barre),
    piece(IMAGES.rayee),
    piece(IMAGES.poteau),
    piece(IMAGES.collier),
  ];
  if (!barre || !rayee || !poteau || !collier) return undefined;
  return {
    barre: teinte(barre, ambiance),
    rayee: teinte(rayee, ambiance),
    poteau: teinte(poteau, ambiance),
    collier: teinte(collier, ambiance),
  };
}

const px = (n: number): number => n * UNITE_PAR_PIXEL;

/** Poteau de `longueur` sous le point q : berceau en haut, platine en bas, fût étiré entre les deux. */
function poteau(
  ctx: CanvasRenderingContext2D,
  img: HTMLCanvasElement,
  q: Vec,
  haut: number,
  longueur: number,
) {
  const l = px(img.width);
  const h = img.height;
  const hHaut = Math.round(h * HAUT_FIXE);
  const hBas = h - Math.round(h * BAS_FIXE);
  const x = q.x - l / 2;
  const fut = Math.max(0, longueur - px(hHaut) - px(hBas));
  ctx.drawImage(img, 0, h - hBas, img.width, hBas, x, haut + longueur - px(hBas), l, px(hBas));
  if (fut > 0) ctx.drawImage(img, 0, hHaut, img.width, h - hHaut - hBas, x, haut + px(hHaut), l, fut);
  ctx.drawImage(img, 0, 0, img.width, hHaut, x, haut, l, px(hHaut));
}

/** Hauteur de la première surface porteuse sous le point (x, y), ou null s'il n'y en a pas assez près. */
function surfaceSous(supports: readonly Trace[], x: number, y: number): number | null {
  let meilleur: number | null = null;
  for (const t of supports) {
    if (!PORTEURS.has(t.genre)) continue;
    const pts = t.points;
    for (let i = 0; i + 1 < pts.length; i++) {
      const a = pts[i]!;
      const b = pts[i + 1]!;
      if ((a.x - x) * (b.x - x) > 0 || a.x === b.x) continue;
      const ys = a.y + ((b.y - a.y) * (x - a.x)) / (b.x - a.x);
      if (ys > y && ys - y < PORTEE_MAX && (meilleur === null || ys < meilleur)) meilleur = ys;
    }
  }
  return meilleur;
}

/** Les poteaux d'une barre descendent jusqu'à ce qui la porte vraiment (calculé une fois). */
function poteauxDe(t: Trace, supports: readonly Trace[]): Poteau[] {
  const deja = poteauxCalcules.get(t);
  if (deja) return deja;
  const a = t.points[0]!;
  const res: Poteau[] = [];
  for (let s = PREMIER_POTEAU; s < t.longueur; s += ECART_POTEAUX) {
    const q = t.points[Math.min(t.points.length - 1, Math.round((s / t.longueur) * (t.points.length - 1)))]!;
    const sol = surfaceSous(supports, q.x, q.y);
    const longueur = sol !== null ? sol - RECUL_PLATINE - q.y : (t.appui ?? POTEAU_DEFAUT) - (q.y - a.y);
    if (longueur >= POTEAU_MIN) res.push({ x: q.x, y: q.y, longueur });
  }
  poteauxCalcules.set(t, res);
  return res;
}

function poteaux(ctx: CanvasRenderingContext2D, liste: readonly Poteau[], kit: KitRail, epaisseur: number) {
  for (const q of liste) poteau(ctx, kit.poteau, q, q.y - epaisseur / 2, q.longueur + epaisseur / 2);
}

const motifs = new WeakMap<HTMLCanvasElement, CanvasPattern | null>();

function motifDe(ctx: CanvasRenderingContext2D, img: HTMLCanvasElement): CanvasPattern | null {
  if (!motifs.has(img)) motifs.set(img, ctx.createPattern(img, 'repeat-x'));
  return motifs.get(img) ?? null;
}

/** Le tube, répété le long de la barre, et un collier à chaque bout. */
function tube(ctx: CanvasRenderingContext2D, t: Trace, img: HTMLCanvasElement, collier: HTMLCanvasElement) {
  const a = t.points[0]!;
  const b = t.points[t.points.length - 1]!;
  const longueur = Math.hypot(b.x - a.x, b.y - a.y);
  const motif = motifDe(ctx, img);
  if (!motif) return;
  const h = px(img.height);
  ctx.save();
  ctx.translate(a.x, a.y);
  ctx.rotate(Math.atan2(b.y - a.y, b.x - a.x));
  motif.setTransform(new DOMMatrix([UNITE_PAR_PIXEL, 0, 0, UNITE_PAR_PIXEL, 0, -h / 2]));
  ctx.fillStyle = motif;
  ctx.fillRect(0, -h / 2, longueur, h);
  const lc = px(collier.width);
  const hc = px(collier.height);
  ctx.drawImage(collier, -lc / 2, -hc / 2, lc, hc);
  ctx.drawImage(collier, longueur - lc / 2, -hc / 2, lc, hc);
  ctx.restore();
}

/** Une barre du kit : poteaux d'abord (jusqu'aux `supports`), puis le tube par-dessus. */
export function railDuKit(
  ctx: CanvasRenderingContext2D,
  t: Trace,
  kit: KitRail,
  supports: readonly Trace[],
): void {
  const img = t.id % RAYEE_TOUTES === 0 ? kit.rayee : kit.barre;
  poteaux(ctx, poteauxDe(t, supports), kit, px(img.height));
  tube(ctx, t, img, kit.collier);
}
