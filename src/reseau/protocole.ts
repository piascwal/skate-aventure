/* Protocole du jeu à plusieurs sur le Wi-Fi : annonce de partie, messages du salon, instantanés.
   Tout ce qui arrive du réseau est validé et borné ici. */
import { type AppLan, TEXTE_SUR } from '@piascwal/lan-kit';
import { MODES, type Mode, type Resultat } from '../jeu/modes';
import { NOMS_ANIMS } from '../jeu/noms-anims';
import { PERSOS } from '../jeu/persos';
import { MOUVEMENTS } from '../jeu/planches';

/** Changer `version` quand le protocole change : deux versions incompatibles ne se voient pas. */
export const APP: AppLan = { id: 'skate-aventure', version: 8 };

export const JOUEURS_MAX = 6;
export const NIVEAU_MAX = 9;

export interface AnnoncePartie {
  nom: string;
  joueurs: number;
  version: string;
  mode: Mode;
}

export interface Joueur {
  nom: string;
  /** identifiant du personnage choisi */
  perso: string;
  version: string;
}

/** Ce que l'hôte a choisi pour la prochaine partie. */
export interface Reglages {
  mode: Mode;
  niveau: number;
}

/** Une partie qui commence ; `course` la distingue de la précédente (une arrivée tardive ne compte pas). */
export interface Depart extends Reglages {
  course: number;
}

/** Une ligne du classement : un joueur et son résultat (`fini` faux : il joue encore). */
export interface Ligne extends Resultat {
  nom: string;
  perso: string;
}

export type MsgCtrl =
  | ({ t: 'bonjour' } & Joueur)
  | { t: 'perso'; perso: string }
  | { t: 'salon'; joueurs: Joueur[]; vous: number; reglages: Reglages }
  | ({ t: 'depart' } & Depart)
  | { t: 'arrivee'; course: number; resultat: Resultat }
  | { t: 'classement'; lignes: Ligne[] };

const VERSION_SURE = /^\d{1,3}(\.\d{1,3}){0,3}$/;

const texte = (v: unknown): string | null => (typeof v === 'string' && TEXTE_SUR.test(v) ? v : null);
const version = (v: unknown): string | null => (typeof v === 'string' && VERSION_SURE.test(v) ? v : null);
const entier = (v: unknown, min: number, max: number): number | null =>
  typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max ? v : null;
const nombre = (v: unknown, min: number, max: number): number | null =>
  typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max ? v : null;

const mode = (v: unknown): Mode | null => MODES.find((m) => m === v) ?? null;
const perso = (v: unknown): string | null => PERSOS.find((p) => p.id === v)?.id ?? null;
const objet = (v: unknown): Record<string, unknown> | null =>
  v && typeof v === 'object' ? (v as Record<string, unknown>) : null;

export function valideAnnoncePartie(o: Record<string, unknown>): AnnoncePartie | null {
  const nom = texte(o.nom);
  const joueurs = entier(o.joueurs, 1, JOUEURS_MAX);
  const v = version(o.version);
  const m = mode(o.mode);
  return nom && joueurs && v && m ? { nom, joueurs, version: v, mode: m } : null;
}

function joueur(o: unknown): Joueur | null {
  const r = objet(o);
  const nom = texte(r?.nom);
  const v = version(r?.version);
  const p = perso(r?.perso);
  return nom && v && p ? { nom, version: v, perso: p } : null;
}

function reglages(o: unknown): Reglages | null {
  const r = objet(o);
  const m = mode(r?.mode);
  const niveau = entier(r?.niveau, 1, NIVEAU_MAX);
  return m && niveau ? { mode: m, niveau } : null;
}

function resultat(o: unknown): Resultat | null {
  const r = objet(o);
  const score = entier(r?.score, 0, 1e9);
  const combos = entier(r?.combos, 0, 1e4);
  const meilleurCombo = entier(r?.meilleurCombo, 0, 1e9);
  const temps = nombre(r?.temps, 0, 36000);
  if (score === null || combos === null || meilleurCombo === null || temps === null) return null;
  return { fini: r?.fini === true, score, combos, meilleurCombo, temps };
}

function ligne(o: unknown): Ligne | null {
  const r = objet(o);
  const nom = texte(r?.nom);
  const p = perso(r?.perso);
  const res = resultat(o);
  return nom && p && res ? { nom, perso: p, ...res } : null;
}

function liste<T>(v: unknown, f: (o: unknown) => T | null): T[] | null {
  if (!Array.isArray(v) || v.length > JOUEURS_MAX) return null;
  const r = v.map(f);
  return r.every((x) => x !== null) ? (r as T[]) : null;
}

const COURSE_MAX = 1e6;

type Valideur = (m: Record<string, unknown>) => MsgCtrl | null;

const VALIDEURS: Readonly<Record<MsgCtrl['t'], Valideur>> = {
  bonjour: (m) => {
    const j = joueur(m);
    return j && { t: 'bonjour', ...j };
  },
  perso: (m) => {
    const p = perso(m.perso);
    return p ? { t: 'perso', perso: p } : null;
  },
  salon: (m) => {
    const joueurs = liste(m.joueurs, joueur);
    const vous = entier(m.vous, 0, JOUEURS_MAX - 1);
    const r = reglages(m.reglages);
    return joueurs && vous !== null && r ? { t: 'salon', joueurs, vous, reglages: r } : null;
  },
  depart: (m) => {
    const r = reglages(m);
    const course = entier(m.course, 1, COURSE_MAX);
    return r && course ? { t: 'depart', ...r, course } : null;
  },
  arrivee: (m) => {
    const course = entier(m.course, 1, COURSE_MAX);
    const r = resultat(m.resultat);
    return course && r ? { t: 'arrivee', course, resultat: r } : null;
  },
  classement: (m) => {
    const lignes = liste(m.lignes, ligne);
    return lignes && { t: 'classement', lignes };
  },
};

export function valideCtrl(o: unknown): MsgCtrl | null {
  const m = objet(o);
  if (!m || typeof m.t !== 'string' || !Object.hasOwn(VALIDEURS, m.t)) return null;
  return VALIDEURS[m.t as MsgCtrl['t']](m);
}

/** Où en est un joueur, envoyé ~20 fois par seconde. */
export interface Instantane {
  joueur: number;
  x: number;
  y: number;
  angle: number;
  sens: 1 | -1;
  anim: number;
  image: number;
  horsPlanche: boolean;
  /** planche dessinée en code (numéro du mouvement, 0 = aucune) et où en est son mouvement */
  planche: number;
  progres: number;
  /** points marqués (classement en direct) */
  score: number;
}

const CHAMPS = 11;
const LIMITE_MONDE = 1e6;

export function encode(i: Instantane): ArrayBuffer {
  const f = new Float32Array([
    i.joueur,
    i.x,
    i.y,
    i.angle,
    i.sens,
    i.anim,
    i.image,
    i.horsPlanche ? 1 : 0,
    i.planche,
    i.progres,
    i.score,
  ]);
  return f.buffer;
}

export function decode(b: ArrayBuffer): Instantane | null {
  if (b.byteLength !== CHAMPS * 4) return null;
  const f = new Float32Array(b);
  const joueur = entier(f[0], 0, JOUEURS_MAX - 1);
  const x = nombre(f[1], -LIMITE_MONDE, LIMITE_MONDE);
  const y = nombre(f[2], -LIMITE_MONDE, LIMITE_MONDE);
  const angle = nombre(f[3], -10, 10);
  const anim = entier(f[5], 0, NOMS_ANIMS.length - 1);
  const image = entier(f[6], 0, 15);
  const planche = entier(f[8], 0, MOUVEMENTS.length) ?? 0;
  const progres = nombre(f[9], 0, 1) ?? 0;
  const score = nombre(f[10], 0, 1e9) ?? 0;
  if (joueur === null || x === null || y === null || angle === null || anim === null || image === null)
    return null;
  return {
    joueur,
    x,
    y,
    angle,
    sens: f[4]! < 0 ? -1 : 1,
    anim,
    image,
    horsPlanche: f[7] === 1,
    planche,
    progres,
    score,
  };
}
