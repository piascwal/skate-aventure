/* Kit de rampes d'un lieu (image « <lieu>-kit-rampe » de la banque, vue de profil) : la bande de surface
   se plie le long de chaque module, le flanc remplit le dessous, un bout de coping marque chaque lèvre
   verticale ; les mezzanines ont leurs bouts et leur milieu raccordable, posés sur des poteaux. */
import { type Trace } from '../jeu/geometrie/trace';
import { type Vec } from '../jeu/geometrie/vecteur';
import { type ImageRognee } from '../moteur/images';
import { type Ressources } from '../moteur/banque';
import { type Cadre } from './vue';

/** ordre des images dans la fiche du kit */
const IMAGES = {
  bande: 0,
  flanc: 1,
  copingBout: 4,
  mezzanineGauche: 5,
  mezzanineMilieu: 6,
  mezzanineDroite: 7,
  poteauHaut: 8,
  poteauFut: 9,
  poteauBas: 10,
} as const;

export type KitRampe = Record<keyof typeof IMAGES, ImageRognee>;

/** recouvrement entre deux segments de bande (sinon un fil de fond passe entre eux dans les courbes) */
const RECOUVREMENT = 1;
const ECART_POTEAUX = 180;
/** une lèvre : le bout du module monte presque à la verticale */
const LEVRE = 2;

export function kitRampe(res: Ressources, lieu: string | undefined): KitRampe | undefined {
  // le kit béton d'un lieu sert aussi de kit de rampe (mêmes pièces aux mêmes rangs)
  const fiche = lieu ? (res.props.get(`${lieu}-kit-rampe`) ?? res.props.get(`${lieu}-kit-beton`)) : undefined;
  const images = fiche?.images;
  if (!images) return undefined;
  const kit: Partial<KitRampe> = {};
  for (const [nom, i] of Object.entries(IMAGES)) {
    const img = images[i];
    if (!img) return undefined;
    kit[nom as keyof KitRampe] = img;
  }
  return kit as KitRampe;
}

const toiles = new WeakMap<ImageRognee, HTMLCanvasElement>();

/** L'image seule sur sa toile (un motif ne sait pas prendre une partie d'une planche). */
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

function chemin(ctx: CanvasRenderingContext2D, pts: readonly Vec[]): void {
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
}

/** Le dessous du module, rempli du flanc (au pixel de l'écran, raccordable dans les deux sens). */
function flanc(c: Cadre, pts: readonly Vec[], kit: KitRampe): void {
  const ctx = c.ctx;
  const base = Math.max(...pts.map((q) => q.y)) + 2;
  chemin(ctx, pts);
  ctx.lineTo(pts[pts.length - 1]!.x, base);
  ctx.lineTo(pts[0]!.x, base);
  ctx.closePath();
  const motif = ctx.createPattern(toile(kit.flanc), 'repeat');
  if (!motif) return;
  motif.setTransform(new DOMMatrix().scale(1 / c.zoom));
  ctx.fillStyle = motif;
  ctx.fill();
}

/** La bande pliée segment par segment, côté intérieur du module, alignée sur la distance parcourue. */
function bande(c: Cadre, pts: readonly Vec[], kit: KitRampe): void {
  const ctx = c.ctx;
  const motif = ctx.createPattern(toile(kit.bande), 'repeat-x');
  if (!motif) return;
  const z = 1 / c.zoom;
  const h = kit.bande.hauteur * z;
  let s = 0;
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[i]!;
    const b = pts[i + 1]!;
    const l = Math.hypot(b.x - a.x, b.y - a.y);
    if (l < 0.01) continue;
    const angle = Math.atan2(b.y - a.y, b.x - a.x);
    motif.setTransform(
      new DOMMatrix()
        .translate(a.x, a.y)
        .rotate((angle * 180) / Math.PI)
        .translate(-s, 0)
        .scale(z),
    );
    ctx.save();
    ctx.translate(a.x, a.y);
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.rect(-RECOUVREMENT, 0, l + 2 * RECOUVREMENT, h);
    ctx.restore();
    ctx.fillStyle = motif;
    ctx.fill();
    s += l;
  }
}

/** Un bout de coping sur chaque extrémité presque verticale (la lèvre d'un quarter). */
function copings(c: Cadre, pts: readonly Vec[], kit: KitRampe): void {
  const z = 1 / c.zoom;
  const l = kit.copingBout.largeur * z;
  const bouts: [Vec, Vec][] = [
    [pts[0]!, pts[1]!],
    [pts[pts.length - 1]!, pts[pts.length - 2]!],
  ];
  for (const [p, q] of bouts) {
    if (Math.abs(q.y - p.y) < LEVRE * Math.abs(q.x - p.x)) continue;
    const img = kit.copingBout;
    c.ctx.drawImage(img.source, img.sx, img.sy, img.largeur, img.hauteur, p.x - l / 2, p.y - l / 2, l, l);
  }
}

export function moduleDuKit(c: Cadre, t: Trace, kit: KitRampe): void {
  flanc(c, t.points, kit);
  bande(c, t.points, kit);
  copings(c, t.points, kit);
}

function pose(c: Cadre, img: ImageRognee, x: number, y: number, largeur?: number): void {
  const z = 1 / c.zoom;
  const l = largeur ?? img.largeur * z;
  c.ctx.drawImage(img.source, img.sx, img.sy, l / z, img.hauteur, x, y, l, img.hauteur * z);
}

/** Le sol le plus proche sous (x, y) parmi les tracés qui portent. */
export function solSous(supports: readonly Trace[], x: number, y: number): number | undefined {
  let meilleur: number | undefined;
  for (const t of supports) {
    if (t.genre !== 'sol' && t.genre !== 'module') continue;
    for (let i = 0; i + 1 < t.points.length; i++) {
      const a = t.points[i]!;
      const b = t.points[i + 1]!;
      if (x < Math.min(a.x, b.x) || x > Math.max(a.x, b.x) || a.x === b.x) continue;
      const ys = a.y + ((b.y - a.y) * (x - a.x)) / (b.x - a.x);
      if (ys > y && (meilleur === undefined || ys < meilleur)) meilleur = ys;
    }
  }
  return meilleur;
}

function poteau(c: Cadre, kit: KitRampe, x: number, haut: number, bas: number): void {
  const z = 1 / c.zoom;
  const l = kit.poteauHaut.largeur * z;
  const x0 = x - l / 2;
  const hBas = kit.poteauBas.hauteur * z;
  const hFut = kit.poteauFut.hauteur * z;
  let y = haut + kit.poteauHaut.hauteur * z;
  for (; y < bas - hBas; y += hFut) pose(c, kit.poteauFut, x0, y, l);
  pose(c, kit.poteauBas, x0, bas - hBas, l);
  pose(c, kit.poteauHaut, x0, haut, l);
}

/** Mezzanine du kit sur une plateforme : poteaux jusqu'au sol, bouts et milieu raccordable. */
export function mezzanineDuKit(c: Cadre, t: Trace, kit: KitRampe, supports: readonly Trace[]): void {
  const z = 1 / c.zoom;
  const a = t.points[0]!;
  const b = t.points[t.points.length - 1]!;
  const h = kit.mezzanineMilieu.hauteur * z;
  for (let x = a.x + ECART_POTEAUX / 2; x < b.x; x += ECART_POTEAUX) {
    const bas = solSous(supports, x, a.y + h);
    if (bas !== undefined) poteau(c, kit, x, a.y + h - 2, bas + 4);
  }
  const lg = kit.mezzanineGauche.largeur * z;
  const ld = kit.mezzanineDroite.largeur * z;
  const lm = kit.mezzanineMilieu.largeur * z;
  for (let x = a.x + lg; x < b.x - ld; x += lm)
    pose(c, kit.mezzanineMilieu, x, a.y, Math.min(lm, b.x - ld - x));
  pose(c, kit.mezzanineGauche, a.x, a.y);
  pose(c, kit.mezzanineDroite, b.x - ld, b.y);
}
