/* Kit béton d'un lieu (image « <lieu>-kit-beton » de la banque, vue de profil) : fond des piscines vides (la
   paroi d'en face, vue entre les deux lèvres, sous sa margelle carrelée) et bancs à slider (bout gauche,
   milieux répétés sur leurs pieds, bout droit). Les modules utilisent le même kit comme kit de rampe. */
import { type Trace } from '../jeu/geometrie/trace';
import { type Vec } from '../jeu/geometrie/vecteur';
import { type ImageRognee } from '../moteur/images';
import { type Ressources } from '../moteur/banque';
import { UNITE_PAR_PIXEL } from './pixels';
import { type Cadre } from './vue';

/** ordre des images dans la fiche du kit (après les pièces communes aux kits de rampe) */
const IMAGES = { paroi: 2, bordure: 3, bancG: 5, bancM: 6, bancD: 7, bancPied: 12 } as const;

export type KitBeton = Record<keyof typeof IMAGES, ImageRognee>;

const px = (n: number): number => n * UNITE_PAR_PIXEL;
/** le pied du banc s'enfonce un peu dans le sol */
const ENFONCE = 1;

export function kitBeton(res: Ressources, lieu: string | undefined): KitBeton | undefined {
  const images = lieu ? res.props.get(`${lieu}-kit-beton`)?.images : undefined;
  if (!images) return undefined;
  const kit: Partial<KitBeton> = {};
  for (const [nom, i] of Object.entries(IMAGES)) {
    const img = images[i];
    if (!img) return undefined;
    kit[nom as keyof KitBeton] = img;
  }
  return kit as KitBeton;
}

const toiles = new WeakMap<ImageRognee, HTMLCanvasElement>();

function toile(img: ImageRognee): HTMLCanvasElement {
  let t = toiles.get(img);
  if (t) return t;
  t = document.createElement('canvas');
  t.width = img.largeur;
  t.height = img.hauteur;
  t.getContext('2d')?.drawImage(
    img.source,
    img.sx,
    img.sy,
    img.largeur,
    img.hauteur,
    0,
    0,
    img.largeur,
    img.hauteur,
  );
  toiles.set(img, t);
  return t;
}

function motif(c: Cadre, img: ImageRognee, x: number, y: number, repetition: string): CanvasPattern | null {
  const m = c.ctx.createPattern(toile(img), repetition);
  m?.setTransform(new DOMMatrix().translate(x, y).scale(UNITE_PAR_PIXEL));
  return m;
}

/** Fond d'une piscine vide : la paroi d'en face entre les deux lèvres, la margelle carrelée tout en haut. */
export function fondDePiscine(c: Cadre, t: Trace, kit: KitBeton): void {
  const pts: readonly Vec[] = t.points;
  const a = pts[0]!;
  const b = pts[pts.length - 1]!;
  const haut = Math.min(a.y, b.y);
  const ctx = c.ctx;
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.lineTo(b.x, haut);
  ctx.lineTo(a.x, haut);
  ctx.closePath();
  const paroi = motif(c, kit.paroi, a.x, haut, 'repeat');
  if (!paroi) return;
  ctx.fillStyle = paroi;
  ctx.fill();
  const bordure = motif(c, kit.bordure, a.x, haut, 'repeat-x');
  if (!bordure) return;
  ctx.save();
  ctx.clip();
  ctx.fillStyle = bordure;
  ctx.fillRect(a.x, haut, b.x - a.x, px(kit.bordure.hauteur));
  ctx.restore();
}

function pose(c: Cadre, img: ImageRognee, x: number, y: number, largeur = px(img.largeur)): void {
  c.ctx.drawImage(
    img.source,
    img.sx,
    img.sy,
    largeur / UNITE_PAR_PIXEL,
    img.hauteur,
    x,
    y,
    largeur,
    px(img.hauteur),
  );
}

/** Banc à slider : son arête (le haut de l'image) est la barre ; les milieux reposent sur des pieds. */
export function bancDuKit(c: Cadre, t: Trace, kit: KitBeton): void {
  const a = t.points[0]!;
  const b = t.points[t.points.length - 1]!;
  const lg = px(kit.bancG.largeur);
  const ld = px(kit.bancD.largeur);
  const lm = px(kit.bancM.largeur);
  const sol = a.y + px(kit.bancG.hauteur) - ENFONCE;
  for (let x = a.x + lg; x < b.x - ld; x += lm) {
    const l = Math.min(lm, b.x - ld - x);
    pose(c, kit.bancPied, x + l / 2 - px(kit.bancPied.largeur) / 2, sol - px(kit.bancPied.hauteur));
    pose(c, kit.bancM, x, a.y, l);
  }
  pose(c, kit.bancG, a.x, a.y);
  pose(c, kit.bancD, b.x - ld, a.y);
}
