/* Motion design entre les niveaux : un film court fait de plans. Chaque plan a un fond animé, des
   acteurs (un personnage de la banque qui joue une animation en suivant des images clés) et des mots
   qui entrent à l'écran. Logique pure : on calcule ce qu'il y a à l'image t, le dessin est ailleurs.
   Coordonnées de scène : origine au centre, 320 × 180 unités au moins visibles, y vers le bas. */

export type Facile = 'lineaire' | 'sortie' | 'entree' | 'douce' | 'rebond';

/** Position d'un acteur à l'instant t (secondes depuis le début du plan). */
export interface Cle {
  t: number;
  x: number;
  y: number;
  /** échelle (1 : taille du jeu) */
  e?: number;
  /** angle en degrés */
  a?: number;
  /** courbe pour arriver à cette clé */
  f?: Facile;
}

export interface Piste {
  /** 'joueur' : le personnage choisi ; sinon l'identifiant d'un personnage de la banque */
  qui: string;
  anim: string;
  debut: number;
  fin: number;
  cles: readonly Cle[];
  sens?: 1 | -1;
  /** rejoue l'animation en boucle même si la fiche dit le contraire */
  boucle?: boolean;
  /** case de BD dans laquelle l'acteur est découpé */
  cadre?: number;
}

export type EntreeMot = 'claque' | 'glisse' | 'machine';

export interface Mot {
  texte: string;
  debut: number;
  fin: number;
  x: number;
  y: number;
  /** taille d'un pixel de la police, en unités de scène */
  taille: number;
  entree: EntreeMot;
  couleur: string;
  ombre: string;
  /** y compté depuis le bas de l'image (négatif : au-dessus), au lieu de son centre */
  enBas?: boolean;
  /** entrée « machine » : lettres écrites par seconde */
  cadence?: number;
}

export type GenreFond = 'vitesse' | 'rayons' | 'trame' | 'uni';

export interface Fond {
  genre: GenreFond;
  /** fond, motif, accent */
  couleurs: readonly [string, string, string];
}

/** Case de BD : un polygone qui entre en glissant, avec son propre fond. */
export interface CaseBd {
  points: readonly (readonly [number, number])[];
  debut: number;
  fond: Fond;
}

export interface Plan {
  duree: number;
  fond: Fond;
  pistes: readonly Piste[];
  mots: readonly Mot[];
  cases?: readonly CaseBd[];
  /** instants où l'image tremble (impact) */
  secousses?: readonly number[];
  /** instants d'un éclair blanc */
  flashs?: readonly number[];
  /** bandes noires de cinéma en haut et en bas (les légendes s'écrivent dans celle du bas) */
  bandeau?: boolean;
  /** mouvement de caméra du plan (travelling, zoom) ; immobile sinon */
  camera?: MouvementCamera;
}

/** Cadrage : centre visé (unités de scène) et zoom (1 : la scène entière). */
export interface Prise {
  x: number;
  y: number;
  zoom: number;
}

export interface MouvementCamera {
  de: Prise;
  vers: Prise;
  /** début et fin du mouvement dans le plan (par défaut tout le plan) */
  debut?: number;
  fin?: number;
  f?: Facile;
}

export interface Clip {
  plans: readonly Plan[];
}

export interface EtatActeur {
  qui: string;
  anim: string;
  /** temps depuis le début de la piste */
  temps: number;
  boucle: boolean;
  x: number;
  y: number;
  echelle: number;
  angle: number;
  sens: 1 | -1;
  cadre: number | undefined;
}

export interface EtatMot {
  texte: string;
  couleur: string;
  ombre: string;
  x: number;
  y: number;
  taille: number;
  echelle: number;
  alpha: number;
  lettres: number;
  enBas: boolean;
}

export interface ImageClip {
  plan: Plan;
  /** temps dans le plan */
  t: number;
  acteurs: EtatActeur[];
  mots: EtatMot[];
  /** décalage de la secousse, en unités de scène */
  secousse: number;
  /** éclair blanc, de 0 à 1 */
  flash: number;
  /** volet de transition entre deux plans, de 0 (rien) à 1 (écran couvert) */
  volet: number;
  camera: Prise;
}

export const PRISE_FIXE: Prise = { x: 0, y: 0, zoom: 1 };

/** durée du volet de transition (sortie d'un plan, entrée du suivant) */
export const DUREE_VOLET = 0.18;
const DUREE_SECOUSSE = 0.3;
const FORCE_SECOUSSE = 6;
const DUREE_FLASH = 0.25;
const DUREE_CLAQUE = 0.16;
const DUREE_GLISSE = 0.32;
const RECUL_GLISSE = 260;
const LETTRES_PAR_SECONDE = 28;
const DUREE_DISPARITION = 0.12;

export const dureeClip = (c: Clip): number => c.plans.reduce((s, p) => s + p.duree, 0);

export function facile(f: Facile, u: number): number {
  const x = Math.min(1, Math.max(0, u));
  if (f === 'sortie') return 1 - (1 - x) ** 3;
  if (f === 'entree') return x ** 3;
  if (f === 'douce') return x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2;
  if (f === 'rebond') return 1 + 2.7 * (x - 1) ** 3 + 1.7 * (x - 1) ** 2;
  return x;
}

const mele = (a: number, b: number, u: number): number => a + (b - a) * u;

/** Position interpolée entre les clés (la première avant, la dernière après). */
export function positionA(cles: readonly Cle[], t: number): Required<Omit<Cle, 'f'>> {
  const premiere = cles[0] ?? { t: 0, x: 0, y: 0 };
  let a: Cle = premiere;
  let b: Cle = premiere;
  for (const c of cles) {
    b = c;
    if (c.t >= t) break;
    a = c;
  }
  const u = b.t > a.t ? facile(b.f ?? 'douce', (t - a.t) / (b.t - a.t)) : 1;
  return {
    t,
    x: mele(a.x, b.x, u),
    y: mele(a.y, b.y, u),
    e: mele(a.e ?? 1, b.e ?? 1, u),
    a: mele(a.a ?? 0, b.a ?? 0, u),
  };
}

function etatMot(m: Mot, t: number): EtatMot {
  const d = t - m.debut;
  const sortie = Math.min(1, (m.fin - t) / DUREE_DISPARITION);
  const base = {
    texte: m.texte,
    couleur: m.couleur,
    ombre: m.ombre,
    x: m.x,
    y: m.y,
    taille: m.taille,
    echelle: 1,
    alpha: sortie,
    enBas: m.enBas ?? false,
  };
  const lettres = m.texte.length;
  if (m.entree === 'claque') {
    const u = facile('sortie', d / DUREE_CLAQUE);
    return { ...base, echelle: mele(3, 1, u), alpha: Math.min(sortie, u * 2), lettres };
  }
  if (m.entree === 'glisse') {
    const u = facile('rebond', d / DUREE_GLISSE);
    return { ...base, x: m.x + (1 - u) * RECUL_GLISSE, alpha: Math.min(sortie, d / 0.1), lettres };
  }
  return { ...base, lettres: Math.min(lettres, Math.floor(d * (m.cadence ?? LETTRES_PAR_SECONDE))) };
}

/** Les mots présents à l'instant t. */
export const etatsDesMots = (mots: readonly Mot[], t: number): EtatMot[] =>
  mots.filter((m) => t >= m.debut && t < m.fin).map((m) => etatMot(m, t));

function etatActeur(p: Piste, t: number): EtatActeur {
  const pos = positionA(p.cles, t);
  return {
    qui: p.qui,
    anim: p.anim,
    temps: t - p.debut,
    boucle: p.boucle ?? false,
    x: pos.x,
    y: pos.y,
    echelle: pos.e,
    angle: pos.a,
    sens: p.sens ?? 1,
    cadre: p.cadre,
  };
}

/** Cadrage à l'instant t du plan. */
export function cameraA(plan: Plan, t: number): Prise {
  const m = plan.camera;
  if (!m) return PRISE_FIXE;
  const debut = m.debut ?? 0;
  const fin = m.fin ?? plan.duree;
  const u = facile(m.f ?? 'douce', fin > debut ? (t - debut) / (fin - debut) : 1);
  return {
    x: mele(m.de.x, m.vers.x, u),
    y: mele(m.de.y, m.vers.y, u),
    zoom: mele(m.de.zoom, m.vers.zoom, u),
  };
}

/** Intensité d'un effet (secousse, éclair) qui retombe après chacun de ses instants. */
export function impulsion(instants: readonly number[] | undefined, t: number, duree: number): number {
  let v = 0;
  for (const i of instants ?? []) if (t >= i && t < i + duree) v = Math.max(v, 1 - (t - i) / duree);
  return v;
}

function volet(c: Clip, index: number, t: number, duree: number): number {
  const entree = index > 0 ? 1 - t / DUREE_VOLET : 0;
  const sortie = index < c.plans.length - 1 ? 1 - (duree - t) / DUREE_VOLET : 0;
  return Math.max(0, Math.min(1, Math.max(entree, sortie)));
}

/** Ce qu'il y a à l'écran à l'instant t du film (null une fois fini). */
export function imageClip(c: Clip, temps: number): ImageClip | null {
  let t = temps;
  for (const [index, plan] of c.plans.entries()) {
    if (t >= plan.duree) {
      t -= plan.duree;
      continue;
    }
    const tremble = impulsion(plan.secousses, t, DUREE_SECOUSSE);
    return {
      plan,
      t,
      acteurs: plan.pistes.filter((p) => t >= p.debut && t < p.fin).map((p) => etatActeur(p, t)),
      mots: etatsDesMots(plan.mots, t),
      secousse: tremble * FORCE_SECOUSSE * Math.sin(t * 90),
      flash: impulsion(plan.flashs, t, DUREE_FLASH),
      volet: volet(c, index, t, plan.duree),
      camera: cameraA(plan, t),
    };
  }
  return null;
}

/** Début du plan qui suit l'instant t (un toucher passe au plan suivant) ; la durée du film à la fin. */
export function planSuivant(c: Clip, t: number): number {
  let debut = 0;
  for (const p of c.plans) {
    debut += p.duree;
    if (debut > t) return debut;
  }
  return debut;
}

/** Toutes les animations qu'un film demande (pour vérifier la banque). */
export const animsDuClip = (c: Clip): string[] => [
  ...new Set(c.plans.flatMap((p) => p.pistes.map((x) => x.anim))),
];
