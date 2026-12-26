/* Kit de rampes d'un lieu (image « <lieu>-kit-rampe » de la banque, vue de profil) : la bande de surface
   se plie le long de chaque module, le flanc remplit le dessous, un bout de coping marque chaque lèvre
   verticale ; les mezzanines ont leurs bouts et leur milieu raccordable, posés sur des poteaux. */
import { solSous } from '../jeu/geometrie/support';
import { type Trace } from '../jeu/geometrie/trace';
import { type Vec } from '../jeu/geometrie/vecteur';
import { type ImageRognee } from '../moteur/images';
import { type Ressources } from '../moteur/banque';
import { kitStreet } from './muret';
import { tremplinIllustre } from './tremplin';
import { type Cadre } from './vue';

/** ordre des images dans la fiche du kit */
const IMAGES = {
  bande: 0,
  flanc: 1,
  copingBout: 4,
} as const;
/** pièces de la mezzanine (un kit peut ne pas en avoir) */
const MEZZANINE = {
  mezzanineGauche: 5,
  mezzanineMilieu: 6,
  mezzanineDroite: 7,
  poteauHaut: 8,
  poteauFut: 9,
  poteauBas: 10,
} as const;

type Mezzanine = Record<keyof typeof MEZZANINE, ImageRognee>;
export interface KitRampe extends Record<keyof typeof IMAGES, ImageRognee> {
  mezzanine?: Mezzanine | undefined;
  /** plancher vu de trois quarts, pour une piste en bois sur échafaudage */
  dessus?: ImageRognee | undefined;
  /** petit tremplin du kit de street du lieu */
  kicker?: ImageRognee | undefined;
}
/** place du plancher dans un kit sans mezzanine */
const DESSUS = 5;

/** recouvrement entre deux segments de bande (sinon un fil de fond passe entre eux dans les courbes) */
const RECOUVREMENT = 1;
const ECART_POTEAUX = 180;
/** au-delà de cette hauteur, un module sur échafaudage a une travée de plus */
const QUARTER = 100;
const SOUS_LA_LEVRE = 14;
/** de la piste la plus basse d'une ossature jusqu'au sol du lieu */
export const SOUS_OSSATURE = 62;
const LARGE = 4000;
const BACHE = '#ded8ca';
const JOINT = 24;
/** une lèvre : le bout du module monte presque à la verticale */
const LEVRE = 2;

/** Les pièces rangées dans l'ordre `rangs` ; rien s'il en manque une. */
function pieces<N extends string>(
  images: readonly ImageRognee[],
  rangs: Record<N, number>,
): Record<N, ImageRognee> | undefined {
  const noms = Object.entries<number>(rangs);
  if (noms.some(([, i]) => !images[i])) return undefined;
  return Object.fromEntries(noms.map(([nom, i]) => [nom, images[i]])) as Record<N, ImageRognee>;
}

export function kitRampe(res: Ressources, lieu: string | undefined): KitRampe | undefined {
  // le kit béton d'un lieu sert aussi de kit de rampe (mêmes pièces aux mêmes rangs)
  const fiche = lieu ? (res.props.get(`${lieu}-kit-rampe`) ?? res.props.get(`${lieu}-kit-beton`)) : undefined;
  const images = fiche?.images;
  if (!images) return undefined;
  const kit = pieces(images, IMAGES);
  if (!kit) return undefined;
  const mezzanine = pieces(images, MEZZANINE);
  const kicker = kitStreet(res, lieu)?.kicker;
  return { ...kit, mezzanine, kicker, dessus: mezzanine ? undefined : images[DESSUS] };
}

const toiles = new WeakMap<ImageRognee, HTMLCanvasElement>();

/** L'image seule sur sa toile (un motif ne sait pas prendre une partie d'une planche). */
export function toile(img: ImageRognee): HTMLCanvasElement {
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

/** L'image répétée dans les deux sens, au pixel de l'écran, fixe dans le monde. */
export function motifFixe(c: Cadre, img: ImageRognee): CanvasPattern | null {
  const motif = c.ctx.createPattern(toile(img), 'repeat');
  motif?.setTransform(new DOMMatrix().scale(1 / c.zoom));
  return motif;
}

/** Module sur échafaudage posé sur le sol du lieu (et pas dans la continuité d'une piste sur ossature). */
const ajoure = (t: Trace, kit: KitRampe): boolean => kit.dessus !== undefined && t.ossature === undefined;

const baseDe = (t: Trace): number =>
  t.ossature === undefined ? Math.max(...t.points.map((q) => q.y)) + 2 : t.ossature + SOUS_OSSATURE;

/** Entre la tranche d'un quarter géant et la façade bâchée qui le suit : la même bâche, sans jour. */
function joint(c: Cadre, t: Trace): void {
  const b = t.points[t.points.length - 1]!;
  c.ctx.fillStyle = BACHE;
  c.ctx.fillRect(b.x - 1, b.y + JOINT, JOINT, baseDe(t) - b.y - JOINT);
}

/** Le dessous du module, rempli du flanc (au pixel de l'écran, raccordable dans les deux sens). */
function flanc(c: Cadre, t: Trace, kit: KitRampe): void {
  const pts = t.points;
  if (t.ossature !== undefined) joint(c, t);
  const ctx = c.ctx;
  const base = baseDe(t);
  const a = pts[0]!;
  const b = pts[pts.length - 1]!;
  chemin(ctx, pts);
  // un quarter sur échafaudage : une travée de plus derrière sa lèvre, il ne tient pas tout seul
  const travee = ajoure(t, kit) && a.y - b.y > QUARTER ? kit.flanc.largeur / c.zoom : 0;
  if (travee) ctx.lineTo(b.x + travee, b.y + SOUS_LA_LEVRE);
  ctx.lineTo(b.x + travee, base);
  ctx.lineTo(a.x, base);
  ctx.closePath();
  const motif = motifFixe(c, kit.flanc);
  if (!motif) return;
  if (travee) motif.setTransform(new DOMMatrix().translate(b.x, base).scale(1 / c.zoom));
  ctx.fillStyle = motif;
  ctx.fill();
}

/** La bande pliée segment par segment, côté intérieur du module, alignée sur la distance parcourue. */
export function bande(c: Cadre, pts: readonly Vec[], kit: KitRampe): void {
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
  if (kit.kicker && tremplinIllustre(c, t, kit.kicker)) return;
  flanc(c, t, kit);
  if (ajoure(t, kit)) {
    // posé sur le sol : la tranche ne descend pas sous lui
    const a = t.points[0]!;
    c.ctx.save();
    c.ctx.beginPath();
    c.ctx.rect(a.x - LARGE, a.y - LARGE, 2 * LARGE, LARGE + 2);
    c.ctx.clip();
    bande(c, t.points, kit);
    c.ctx.restore();
  } else bande(c, t.points, kit);
  copings(c, t.points, kit);
}

function pose(c: Cadre, img: ImageRognee, x: number, y: number, largeur?: number): void {
  const z = 1 / c.zoom;
  const l = largeur ?? img.largeur * z;
  c.ctx.drawImage(img.source, img.sx, img.sy, l / z, img.hauteur, x, y, l, img.hauteur * z);
}

function poteau(c: Cadre, kit: Mezzanine, x: number, haut: number, bas: number): void {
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
export function mezzanineDuKit(c: Cadre, t: Trace, kit: Mezzanine, supports: readonly Trace[]): void {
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
