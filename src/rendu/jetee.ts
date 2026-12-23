/* Jetée en bois de la banque (« <lieu>-kit-jetee », vue de profil, plancher un peu de dessus) : le plancher
   suit la piste segment par segment (cisaillé sur les pentes), ses bouts ferment chaque tronçon, et des
   pilotis descendent jusqu'au sable sous chaque poteau, avec une croix de bois entre deux pilotis sur deux. */
import { type Trace } from '../jeu/geometrie/trace';
import { type Vec } from '../jeu/geometrie/vecteur';
import { type ImageRognee } from '../moteur/images';
import { type Ressources } from '../moteur/banque';
import { solSous } from '../jeu/geometrie/support';
import { UNITE_PAR_PIXEL } from './pixels';
import { type Cadre, visibleX } from './vue';

/** ordre des images dans la fiche du kit */
const IMAGES = {
  plancherG: 0,
  plancherM: 1,
  plancherD: 2,
  gardeCorpsG: 3,
  gardeCorpsM: 4,
  gardeCorpsD: 5,
  pilotis: 6,
  pilotisCorps: 7,
  pilotisPied: 8,
  croix: 9,
} as const;

export type KitJetee = Record<keyof typeof IMAGES, ImageRognee>;

/** dans le plancher (pixels de l'image) : ligne de roulage (bord avant) et axe des poteaux */
const ROULAGE = 48;
const POTEAU_MILIEU = 25;
/** le pied des pilotis s'enfonce un peu dans le sable */
const ENFONCE = 6;
/** il faut au moins cette hauteur sous le plancher pour une croix */
const HAUTEUR_CROIX = 1.2;

const px = (n: number): number => n * UNITE_PAR_PIXEL;

export function kitJetee(res: Ressources, lieu: string | undefined): KitJetee | undefined {
  const images = lieu ? res.props.get(`${lieu}-kit-jetee`)?.images : undefined;
  if (!images) return undefined;
  const kit: Partial<KitJetee> = {};
  for (const [nom, i] of Object.entries(IMAGES)) {
    const img = images[i];
    if (!img) return undefined;
    kit[nom as keyof KitJetee] = img;
  }
  return kit as KitJetee;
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

const pose = (c: Cadre, img: ImageRognee, x: number, y: number, h = px(img.hauteur)): void =>
  c.ctx.drawImage(img.source, img.sx, img.sy, img.largeur, h / UNITE_PAR_PIXEL, x, y, px(img.largeur), h);

/** Le plancher du milieu, segment par segment, cisaillé selon la pente et calé sur la piste. */
function plancher(c: Cadre, pts: readonly Vec[], kit: KitJetee): void {
  const motif = c.ctx.createPattern(toile(kit.plancherM), 'repeat-x');
  if (!motif) return;
  const haut = px(ROULAGE);
  const bas = px(kit.plancherM.hauteur - ROULAGE);
  const x0 = pts[0]!.x;
  const [g, d] = visibleX(c);
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[i]!;
    const b = pts[i + 1]!;
    if (b.x <= a.x || b.x < g || a.x > d) continue;
    const pente = (b.y - a.y) / (b.x - a.x);
    c.ctx.beginPath();
    c.ctx.moveTo(a.x - 0.5, a.y - haut - pente * 0.5);
    c.ctx.lineTo(b.x + 0.5, b.y - haut + pente * 0.5);
    c.ctx.lineTo(b.x + 0.5, b.y + bas + pente * 0.5);
    c.ctx.lineTo(a.x - 0.5, a.y + bas - pente * 0.5);
    c.ctx.closePath();
    const y0 = a.y - pente * (a.x - x0) - haut;
    motif.setTransform(new DOMMatrix([UNITE_PAR_PIXEL, pente * UNITE_PAR_PIXEL, 0, UNITE_PAR_PIXEL, x0, y0]));
    c.ctx.fillStyle = motif;
    c.ctx.fill();
  }
}

/** Un pilotis sous (x, y) : tête, fût répété, pied posé dans le sable. */
function pilotis(c: Cadre, kit: KitJetee, x: number, y: number, sol: number): void {
  const l = px(kit.pilotis.largeur);
  const hPied = px(kit.pilotisPied.hauteur);
  const hCorps = px(kit.pilotisCorps.hauteur);
  const piedY = sol + px(ENFONCE) - hPied;
  for (let yy = y + px(kit.pilotis.hauteur); yy < piedY; yy += hCorps)
    pose(c, kit.pilotisCorps, x - l / 2, yy, Math.min(hCorps, piedY - yy + 1));
  pose(c, kit.pilotisPied, x - px(kit.pilotisPied.largeur) / 2, piedY);
  pose(c, kit.pilotis, x - l / 2, y);
}

/** Pilotis sous chaque poteau du plancher, et une croix entre deux pilotis sur deux s'il y a la place. */
function pilotisSous(c: Cadre, t: Trace, kit: KitJetee, supports: readonly Trace[]): void {
  const pas = px(kit.plancherM.largeur);
  const dessous = px(kit.plancherM.hauteur - ROULAGE);
  const a = t.points[0]!;
  const b = t.points[t.points.length - 1]!;
  let precedent: { x: number; y: number; sol: number } | null = null;
  const [x0, x1] = visibleX(c);
  for (let x = a.x + px(POTEAU_MILIEU) + pas / 2, n = 0; x < b.x - pas / 4; x += pas, n++) {
    if (x < x0 - 2 * pas || x > x1 + 2 * pas) continue;
    const y = yA(t, x) + dessous - 2;
    const sol = solSous(supports, x, y);
    if (sol === undefined) continue;
    if (precedent && n % 2 === 0 && sol - y > px(kit.croix.hauteur) * HAUTEUR_CROIX)
      pose(c, kit.croix, precedent.x + (x - precedent.x - px(kit.croix.largeur)) / 2, y + px(10));
    pilotis(c, kit, x, y, sol);
    precedent = { x, y, sol };
  }
}

function yA(t: Trace, x: number): number {
  const pts = t.points;
  for (let i = 0; i + 1 < pts.length; i++) {
    const p = pts[i]!;
    const q = pts[i + 1]!;
    if (x >= p.x && x <= q.x && q.x > p.x) return p.y + ((q.y - p.y) * (x - p.x)) / (q.x - p.x);
  }
  return pts[pts.length - 1]!.y;
}

/** Une jetée du kit sur une plateforme : pilotis, plancher, puis ses deux bouts. */
export function jeteeDuKit(c: Cadre, t: Trace, kit: KitJetee, supports: readonly Trace[]): void {
  if (!t.haute) pilotisSous(c, t, kit, supports);
  plancher(c, t.points, kit);
  const a = t.points[0]!;
  const b = t.points[t.points.length - 1]!;
  pose(c, kit.plancherG, a.x - px(kit.plancherG.largeur) + px(POTEAU_MILIEU), a.y - px(ROULAGE));
  pose(c, kit.plancherD, b.x - px(POTEAU_MILIEU), b.y - px(ROULAGE));
}

/** Garde-corps glissable : bout gauche, milieu répété (coupé au besoin), bout droit ; son tube est la barre. */
export function gardeCorps(c: Cadre, t: Trace, kit: KitJetee): void {
  const a = t.points[0]!;
  const b = t.points[t.points.length - 1]!;
  const y = a.y - px(1);
  const lg = px(kit.gardeCorpsG.largeur);
  const ld = px(kit.gardeCorpsD.largeur);
  const lm = px(kit.gardeCorpsM.largeur);
  const m = kit.gardeCorpsM;
  for (let x = a.x + lg; x < b.x - ld; x += lm) {
    const l = Math.min(lm, b.x - ld - x);
    c.ctx.drawImage(m.source, m.sx, m.sy, l / UNITE_PAR_PIXEL, m.hauteur, x, y, l, px(m.hauteur));
  }
  pose(c, kit.gardeCorpsG, a.x, y);
  pose(c, kit.gardeCorpsD, b.x - ld, y);
}
