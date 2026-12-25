/* Ce qu'il y a à l'image à un instant d'un film « livre animé » : où est chaque acteur, où est la caméra, à quel
   point chaque décor est déplié. Calcul pur, à partir de la description du plan (types.ts). */
import { type PoseLegende } from './legendes';
import { type Trace, pointA } from '../../geometrie/trace';
import { type Section } from '../../musique/partition';
import { type Son } from '../../partie';
import { DUREE_VOLET, type EtatMot, etatsDesMots, facile, impulsion } from '../clip';
import {
  type ClePapier,
  type DecorPapier,
  type Ecran,
  type Figurant,
  type FilmPapier,
  type PistePapier,
  type PlanPapier,
  type PriseCamera,
  type QuiPapier,
} from './types';

export interface EtatActeurPapier {
  qui: QuiPapier;
  anim: string;
  /** temps depuis le début de la piste */
  temps: number;
  images: readonly number[] | undefined;
  boucle: boolean;
  x: number;
  y: number;
  z: number;
  /** degrés */
  angle: number;
  sens: 1 | -1;
}

export interface EtatFigurant {
  qui: Figurant['qui'];
  x: number;
  y: number;
  z: number;
  angle: number;
  sens: 1 | -1;
  pose: PoseLegende;
}

export interface EtatCamera {
  x: number;
  y: number;
  z: number;
  dist: number;
  tour: number;
  haut: number;
  roulis: number;
}

export interface ImagePapier {
  plan: PlanPapier;
  index: number;
  t: number;
  acteurs: EtatActeurPapier[];
  figurants: EtatFigurant[];
  camera: EtatCamera;
  mots: EtatMot[];
  secousse: number;
  flash: number;
  volet: number;
}

const DUREE_FLASH = 0.25;
const DUREE_SECOUSSE = 0.35;
const FORCE_SECOUSSE = 5;
/** temps que met un décor à se déplier ou à se replier */
export const DUREE_PLIAGE = 0.9;
/** demi-largeur du looping en profondeur : on entre d'un côté et l'on sort de l'autre */
export const ECART_BOUCLE = 24;

const mele = (a: number, b: number, u: number): number => a + (b - a) * u;

/** Les deux clés qui entourent t, et où l'on en est entre elles (0 à 1, sans la courbe). */
function encadre<T extends { t: number }>(cles: readonly T[], t: number): [T, T, number] {
  const premiere = cles[0]!;
  let a = premiere;
  let b = premiere;
  for (const c of cles) {
    b = c;
    if (c.t >= t) break;
    a = c;
  }
  return [a, b, b.t > a.t ? Math.min(1, Math.max(0, (t - a.t) / (b.t - a.t))) : 1];
}

/** Profondeur du ruban à l'abscisse s : décalée le long d'un looping, pour que l'entrée et la sortie se croisent. */
export function profondeurA(p: Trace, s: number): number {
  for (const [i, j] of p.boucles) {
    const s0 = p.cumul[i]!;
    const s1 = p.cumul[j]!;
    if (s < s0) return ECART_BOUCLE;
    if (s <= s1) return ECART_BOUCLE * (1 - (2 * (s - s0)) / (s1 - s0));
    return -ECART_BOUCLE;
  }
  return 0;
}

type Lieu = Pick<EtatActeurPapier, 'x' | 'y' | 'z' | 'angle'>;

function surLeParcours(p: Trace, a: ClePapier, b: ClePapier, u: number): Lieu {
  const s = mele(a.s ?? 0, b.s ?? 0, u);
  const q = pointA(p, s);
  return {
    x: q.x,
    y: -q.y,
    z: profondeurA(p, s) + mele(a.z ?? 0, b.z ?? 0, u),
    angle: (-q.angle * 180) / Math.PI,
  };
}

function lieuDe(piste: Pick<PistePapier, 'cles' | 'surPiste'>, plan: PlanPapier, t: number): Lieu {
  const [a, b, brut] = encadre(piste.cles, t);
  const u = facile(b.f ?? 'lineaire', brut);
  const saut = 4 * (b.arc ?? 0) * brut * (1 - brut);
  if (piste.surPiste && plan.parcours) {
    const sol = surLeParcours(plan.parcours, a, b, u);
    return { ...sol, y: sol.y + saut };
  }
  return {
    x: mele(a.x ?? 0, b.x ?? 0, u),
    y: mele(a.y ?? 0, b.y ?? 0, u) + saut,
    z: mele(a.z ?? 0, b.z ?? 0, u),
    angle: mele(a.a ?? 0, b.a ?? 0, u),
  };
}

function acteurs(plan: PlanPapier, t: number): EtatActeurPapier[] {
  return plan.pistes
    .filter((p) => t >= p.debut && t < p.fin)
    .map((p) => ({
      qui: p.qui,
      anim: p.anim,
      temps: t - p.debut,
      images: p.images,
      boucle: p.boucle ?? false,
      sens: p.sens ?? 1,
      ...lieuDe(p, plan, t),
    }));
}

const pendant = (quand: Figurant['parle'], t: number): boolean =>
  quand?.some(([a, b]) => t >= a && t < b) ?? false;

const poseDe = (f: Figurant, t: number): PoseLegende =>
  (['roule', 'crie', 'montre', 'parle'] as const).find((p) => pendant(f[p], t)) ?? 'regarde';

/** Les légendes n'ont qu'une image par pose : elles se balancent en parlant, et sautent de joie. */
const figurants = (plan: PlanPapier, t: number): EtatFigurant[] =>
  (plan.figurants ?? [])
    .filter((f) => !f.la || pendant([f.la], t))
    .map((f) => {
      const lieu = lieuDe(f, plan, t);
      const pose = poseDe(f, t);
      const elan =
        pose === 'crie'
          ? 7 * Math.abs(Math.sin(t * 9))
          : pendant(f.parle, t)
            ? 1.4 * Math.abs(Math.sin(t * 13))
            : 0;
      return { ...lieu, qui: f.qui, sens: f.sens ?? 1, pose, y: lieu.y + elan };
    });

/** Caméra tenue à la main, quand ils se filment : elle respire. */
const alaMain = (t: number) => ({
  x: 3 * Math.sin(t * 1.7),
  y: 1.8 * Math.sin(t * 2.9 + 1),
  roulis: 1.3 * Math.sin(t * 2.1 + 2),
});
const SUR_PIED = { x: 0, y: 0, roulis: 0 };

function camera(plan: PlanPapier, t: number, presents: readonly EtatActeurPapier[]): EtatCamera {
  const [a, b, brut] = encadre<PriseCamera>(plan.camera, t);
  const u = facile(b.f ?? 'douce', brut);
  const main = plan.viseur ? alaMain(t) : SUR_PIED;
  const suivi = presents.find((x) => x.qui === plan.suit);
  return {
    x: mele(a.x, b.x, u) + (suivi?.x ?? 0) + main.x,
    // un saut fait monter la caméra, mais moins que le skateur
    y: mele(a.y, b.y, u) + (suivi?.y ?? 0) * 0.6 + main.y,
    z: mele(a.z ?? 0, b.z ?? 0, u),
    dist: mele(a.dist, b.dist, u),
    tour: mele(a.tour ?? 0, b.tour ?? 0, u),
    haut: mele(a.haut ?? 0, b.haut ?? 0, u),
    roulis: mele(a.roulis ?? 0, b.roulis ?? 0, u) + main.roulis,
  };
}

/** De 0 (à plat, plié) à 1 (debout) : où en est le décor à l'instant t du plan. */
export function depliage(d: DecorPapier, t: number): number {
  const ouvert = d.ouvre === undefined ? 1 : (t - d.ouvre) / (d.lenteur ?? DUREE_PLIAGE);
  const ferme = d.ferme === undefined ? 1 : 1 - (t - d.ferme) / DUREE_PLIAGE;
  return Math.max(0, Math.min(1, ouvert, ferme));
}

export const dureeFilm = (f: FilmPapier): number => f.plans.reduce((s, p) => s + p.duree, 0);

/** Volet entre deux plans, sauf s'ils s'enchaînent (le volet se ferme à la fin d'un plan, s'ouvre au suivant). */
function volet(f: FilmPapier, i: number, t: number): number {
  const plan = f.plans[i]!;
  const suivant = f.plans[i + 1];
  const entree = i > 0 && !plan.raccord ? 1 - t / DUREE_VOLET : 0;
  const sortie = suivant && !suivant.raccord ? 1 - (plan.duree - t) / DUREE_VOLET : 0;
  return Math.max(0, Math.min(1, Math.max(entree, sortie)));
}

/** L'image du film à l'instant `temps` (null une fois fini). */
export function imagePapier(f: FilmPapier, temps: number): ImagePapier | null {
  let t = temps;
  for (const [index, plan] of f.plans.entries()) {
    if (t >= plan.duree) {
      t -= plan.duree;
      continue;
    }
    const presents = acteurs(plan, t);
    return {
      plan,
      index,
      t,
      acteurs: presents,
      figurants: figurants(plan, t),
      camera: camera(plan, t, presents),
      mots: etatsDesMots(plan.mots, t),
      secousse: impulsion(plan.secousses, t, DUREE_SECOUSSE) * FORCE_SECOUSSE,
      flash: impulsion(plan.flashs, t, DUREE_FLASH),
      volet: volet(f, index, t),
    };
  }
  return null;
}

/** La musique du film : les sections de chaque plan, celles du même genre qui se suivent n'en font qu'une. */
export function sectionsDuFilm(f: FilmPapier): Section[] {
  const sections: Section[] = [];
  for (const s of f.plans.flatMap((p) => p.musique)) {
    const avant = sections.at(-1);
    if (avant?.genre === s.genre)
      sections[sections.length - 1] = { ...s, mesures: avant.mesures + s.mesures };
    else sections.push(s);
  }
  return sections;
}

/** Vues affichées à l'instant t : elles partent doucement, puis s'emballent. */
export function vuesA(tel: Ecran, t: number): number {
  const u = Math.max(0, Math.min(1, (t - tel.debut) / (tel.jusque - tel.debut)));
  return Math.round(tel.de + (tel.vers - tel.de) * u ** 3);
}

/** Les bruitages du film entre deux instants. */
export function sonsEntre(f: FilmPapier, de: number, a: number): Son[] {
  let debut = 0;
  const sons: Son[] = [];
  for (const p of f.plans) {
    for (const [t, son] of p.sons ?? []) if (debut + t > de && debut + t <= a) sons.push(son);
    debut += p.duree;
  }
  return sons;
}

/** Début du plan qui suit l'instant t. */
export function planPapierSuivant(f: FilmPapier, t: number): number {
  let debut = 0;
  for (const p of f.plans) {
    debut += p.duree;
    if (debut > t) return debut;
  }
  return debut;
}
