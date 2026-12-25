/* L'extrait qui tourne dans leur vidéo en ligne : une vraie petite scène, dans le décor du lieu, qui rejoue en boucle
   le moment fort (le saut, la gamelle, le looping…). Dessiné en 2D, sur une petite toile. */
import { type Ecran, type GenreExtrait, type LieuPapier, type QuiPapier } from '../jeu/histoire/papier/types';
import { type Ressources, animsDe } from '../moteur/banque';
import { type ImageRognee } from '../moteur/images';
import { dessineFond } from './fond';
import { choisitMateriau, materiau } from './materiaux';
import { PALETTES } from './palette';
import { UNITE_PAR_PIXEL } from './pixels';
import { dessineImageAnim } from './sprite';
import { type Cadre } from './vue';

export const EXTRAIT = { l: 320, h: 180 };
/** durée de la boucle (s) */
const BOUCLE = 2.6;
const SOL = 150;
const ZOOM = 1.25;
const VITESSE = 210;
const COUCHES = [
  ['ciel', 0.04, 0.75],
  ['lointain', 0.16, 0.8],
  ['milieu', 0.45, 0.9],
] as const;
const DEGRE = Math.PI / 180;

interface Role {
  qui: QuiPapier;
  anim: string;
  image?: number;
  x: number;
  y?: number;
  angle?: number;
}

const cloche = (t: number, de: number, duree: number, h: number): number => {
  const u = (t - de) / duree;
  return u > 0 && u < 1 ? 4 * h * u * (1 - u) : 0;
};

/** Ils roulent ; entre `de` et `de + duree`, ils font leur figure en l'air. */
const saute = (qui: QuiPapier, x: number, t: number, de: number, anim: string): Role => {
  const y = cloche(t, de, 0.9, 62);
  return { qui, anim: y ? anim : 'p8_sk_roule', x, y };
};

const RAYON = 56;
/** Tour de looping : l'angle va de 0 à 360 degrés pendant le milieu de la boucle. */
function boucle(qui: QuiPapier, t: number, retard: number): Role {
  const u = Math.max(0, Math.min(1, (t - 0.7 - retard) / 1.2));
  const a = u * 2 * Math.PI;
  const surPiste = u > 0 && u < 1;
  return {
    qui,
    anim: 'p8_sk_roule',
    x: surPiste ? Math.sin(a) * RAYON : u ? (t - 1.9 - retard) * 190 : (t - 0.7 - retard) * 190,
    y: surPiste ? RAYON * (1 - Math.cos(a)) : 0,
    angle: surPiste ? -a / DEGRE : 0,
  };
}

const ROLES: Record<GenreExtrait, (t: number) => Role[]> = {
  saut: (t) => [saute('mat', 26, t, 0.7, 'p8_sk_kickflip'), saute('mar-1', -44, t, 0.95, 'p8_sk_method')],
  duo: (t) => [saute('mat', 24, t, 0.8, 'p8_sk_indy'), saute('mar-1', -30, t, 0.8, 'p8_sk_indy')],
  course: (t) => [
    { qui: 'mat', anim: 'p8_sk_pousse', x: 34 - t * 18 },
    { qui: 'mar-1', anim: 'p8_sk_pousse', x: -70 + t * 58 },
  ],
  gamelle: (t) =>
    t < 1.5
      ? [{ ...saute('mat', 0, t, 0.6, 'p8_sk_superman') }]
      : [{ qui: 'mat', anim: 'p8_sk_gamelle_rail', image: 3, x: 20 }],
  crash: (t) =>
    t < 1.35
      ? [saute('mat', 30, t, 0.45, 'p8_sk_superman'), saute('mar-1', -34, t, 0.5, 'p8_rate_vol')]
      : [
          { qui: 'mat', anim: 'p8_sk_gamelle_rail', image: 3, x: 12 },
          { qui: 'mar-1', anim: 'p8_rate_sonne', image: 0, x: 4, y: 12 },
        ],
  looping: (t) => [boucle('mat', t, 0), boucle('mar-1', t, 0.22)],
  pente: (t) => [saute('mat', 34, t, 1, 'p8_sk_ollie'), saute('mar-1', -36, t, 1.15, 'p8_sk_ollie')],
};
/** genres où le décor ne défile pas (looping), ou s'arrête à cet instant (chutes) */
const ARRET: Partial<Record<GenreExtrait, number>> = { looping: 0, gamelle: 1.7, crash: 1.6 };
/** au contest, on filme loin de la mairie */
const DEPART: Partial<Record<LieuPapier, number>> = { contest: 1100 };
/** la rue penche */
const PENTE = 13;

let toile: HTMLCanvasElement | null = null;

function repete(ctx: CanvasRenderingContext2D, img: ImageRognee, x: number, k: number, bas: number): void {
  const l = img.largeur * k;
  const h = img.hauteur * k;
  for (let o = -(((x % l) + l) % l); o < EXTRAIT.l; o += l)
    ctx.drawImage(img.source, img.sx, img.sy, img.largeur, img.hauteur, Math.round(o), bas - h, l + 1, h);
}

/** La place de la mairie : l'hôtel de ville, seul, entre le ciel et la foule. */
function placeDuContest(
  ctx: CanvasRenderingContext2D,
  image: (nom: string) => ImageRognee | undefined,
  x: number,
): boolean {
  const [ciel, mairie, foule] = [image('ciel'), image('mairie'), image('foule')];
  if (!ciel || !mairie || !foule) return false;
  const k = UNITE_PAR_PIXEL * ZOOM;
  repete(ctx, ciel, x * 0.04, k * 0.75, SOL - 20);
  const [l, h] = [mairie.largeur * k, mairie.hauteur * k];
  const gauche = Math.round(EXTRAIT.l * 0.62 - l / 2 - (x - DEPART.contest!) * 0.1);
  ctx.drawImage(
    mairie.source,
    mairie.sx,
    mairie.sy,
    mairie.largeur,
    mairie.hauteur,
    gauche,
    SOL - 38 - h,
    l,
    h,
  );
  repete(ctx, foule, x * 0.45, k * 0.9, SOL - 4);
  return true;
}

function decor(
  ctx: CanvasRenderingContext2D,
  res: Ressources,
  lieu: LieuPapier,
  x: number,
  temps: number,
): void {
  const image = (n: string) => res.props.get(`${lieu}-${n}`)?.images[0];
  if (lieu === 'contest' && placeDuContest(ctx, image, x)) return;
  if (image('milieu')) {
    for (const [nom, prof, taille] of COUCHES) {
      const img = image(nom);
      if (img)
        repete(ctx, img, x * prof, UNITE_PAR_PIXEL * ZOOM * taille, nom === 'ciel' ? SOL - 20 : SOL + 2);
    }
    return;
  }
  const ambiance = lieu as keyof typeof PALETTES;
  const cadre: Cadre = {
    ctx,
    largeur: EXTRAIT.l,
    hauteur: EXTRAIT.h,
    zoom: ZOOM,
    cam: { x, y: -(SOL - EXTRAIT.h / 2) / ZOOM, regard: 0, secousse: 0 },
    vue: { largeur: EXTRAIT.l / ZOOM, hauteur: EXTRAIT.h / ZOOM } as Cadre['vue'],
    temps,
  };
  dessineFond(cadre, PALETTES[ambiance], ambiance);
}

function sol(ctx: CanvasRenderingContext2D, lieu: LieuPapier, x: number): void {
  choisitMateriau(lieu);
  const m = materiau();
  ctx.fillStyle = m.dessus;
  ctx.fillRect(-60, SOL - 14, EXTRAIT.l + 120, 120);
  ctx.fillStyle = m.tiret;
  for (let i = -1; i < 7; i++) ctx.fillRect(Math.round(i * 70 - (x % 70)), SOL + 14, 34, 3);
}

function anneau(ctx: CanvasRenderingContext2D): void {
  for (const [couleur, l] of [
    ['#1a1a24', 9],
    ['#fff2d6', 5],
  ] as const) {
    ctx.strokeStyle = couleur;
    ctx.lineWidth = l;
    ctx.beginPath();
    ctx.arc(EXTRAIT.l / 2, SOL - RAYON * ZOOM, RAYON * ZOOM + 4, 0, 2 * Math.PI);
    ctx.stroke();
  }
}

function acteur(ctx: CanvasRenderingContext2D, res: Ressources, r: Role, t: number): void {
  const a = animsDe(res, r.qui).get(r.anim);
  if (!a) return;
  const image = r.image ?? Math.floor(t * a.fps) % a.frames;
  ctx.save();
  ctx.translate(EXTRAIT.l / 2, SOL);
  ctx.scale(ZOOM, ZOOM);
  dessineImageAnim(ctx, a, image, { x: r.x, y: -(r.y ?? 0), angle: (r.angle ?? 0) * DEGRE, sens: 1 });
  ctx.restore();
}

/** Une image de l'extrait à l'instant `temps` ; la toile est réutilisée d'une image à l'autre. */
export function imageExtrait(
  res: Ressources,
  e: Pick<Ecran, 'lieu' | 'extrait'>,
  temps: number,
): HTMLCanvasElement {
  if (!toile) {
    toile = document.createElement('canvas');
    toile.width = EXTRAIT.l;
    toile.height = EXTRAIT.h;
  }
  const ctx = toile.getContext('2d')!;
  const t = temps % BOUCLE;
  const x = Math.min(t, ARRET[e.extrait] ?? BOUCLE) * VITESSE + (DEPART[e.lieu] ?? 400);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.imageSmoothingEnabled = false;
  decor(ctx, res, e.lieu, x, t);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (e.extrait === 'pente') {
    ctx.translate(EXTRAIT.l / 2, SOL);
    ctx.rotate(PENTE * DEGRE);
    ctx.translate(-EXTRAIT.l / 2, -SOL);
  }
  sol(ctx, e.lieu, x);
  if (e.extrait === 'looping') anneau(ctx);
  // le fils passe devant son père
  for (const r of ROLES[e.extrait](t)) acteur(ctx, res, r, t);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  return toile;
}

/** Où en est la lecture, de 0 à 1. */
export const lecture = (temps: number): number => (temps % BOUCLE) / BOUCLE;
