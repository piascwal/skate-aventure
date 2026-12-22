/* Protocole du jeu à plusieurs sur le Wi-Fi : annonce de partie, messages du salon, instantanés.
   Tout ce qui arrive du réseau est validé et borné ici. */
import { type AppLan, TEXTE_SUR } from '@piascwal/lan-kit';
import { NOMS_ANIMS } from '../jeu/noms-anims';
import { MOUVEMENTS } from '../jeu/planches';

/** Changer `version` quand le protocole change : deux versions incompatibles ne se voient pas. */
export const APP: AppLan = { id: 'skate-aventure', version: 4 };

export const JOUEURS_MAX = 6;
export const NIVEAU_MAX = 9;

export interface AnnoncePartie {
  nom: string;
  joueurs: number;
  version: string;
}

export interface Joueur {
  nom: string;
  version: string;
}

export interface Ligne {
  nom: string;
  total: number;
  temps: number;
}

export type MsgCtrl =
  | { t: 'bonjour'; nom: string; version: string }
  | { t: 'salon'; joueurs: Joueur[]; vous: number }
  | { t: 'depart'; niveau: number }
  | { t: 'arrivee'; total: number; temps: number }
  | { t: 'classement'; lignes: Ligne[] };

const VERSION_SURE = /^\d{1,3}(\.\d{1,3}){0,3}$/;

const texte = (v: unknown): string | null => (typeof v === 'string' && TEXTE_SUR.test(v) ? v : null);
const version = (v: unknown): string | null => (typeof v === 'string' && VERSION_SURE.test(v) ? v : null);
const entier = (v: unknown, min: number, max: number): number | null =>
  typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max ? v : null;
const nombre = (v: unknown, min: number, max: number): number | null =>
  typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max ? v : null;

export function valideAnnoncePartie(o: Record<string, unknown>): AnnoncePartie | null {
  const nom = texte(o.nom);
  const joueurs = entier(o.joueurs, 1, JOUEURS_MAX);
  const v = version(o.version);
  return nom && joueurs && v ? { nom, joueurs, version: v } : null;
}

function joueur(o: unknown): Joueur | null {
  if (!o || typeof o !== 'object') return null;
  const r = o as Record<string, unknown>;
  const nom = texte(r.nom);
  const v = version(r.version);
  return nom && v ? { nom, version: v } : null;
}

function ligne(o: unknown): Ligne | null {
  if (!o || typeof o !== 'object') return null;
  const r = o as Record<string, unknown>;
  const nom = texte(r.nom);
  const total = entier(r.total, 0, 1e9);
  const temps = nombre(r.temps, 0, 36000);
  return nom && total !== null && temps !== null ? { nom, total, temps } : null;
}

function liste<T>(v: unknown, f: (o: unknown) => T | null): T[] | null {
  if (!Array.isArray(v) || v.length > JOUEURS_MAX) return null;
  const r = v.map(f);
  return r.every((x) => x !== null) ? (r as T[]) : null;
}

export function valideCtrl(o: unknown): MsgCtrl | null {
  if (!o || typeof o !== 'object') return null;
  const m = o as Record<string, unknown>;
  if (m.t === 'bonjour') {
    const nom = texte(m.nom);
    const v = version(m.version);
    return nom && v ? { t: 'bonjour', nom, version: v } : null;
  }
  if (m.t === 'salon') {
    const joueurs = liste(m.joueurs, joueur);
    const vous = entier(m.vous, 0, JOUEURS_MAX - 1);
    return joueurs && vous !== null ? { t: 'salon', joueurs, vous } : null;
  }
  if (m.t === 'depart') {
    const niveau = entier(m.niveau, 1, NIVEAU_MAX);
    return niveau ? { t: 'depart', niveau } : null;
  }
  if (m.t === 'arrivee') {
    const total = entier(m.total, 0, 1e9);
    const temps = nombre(m.temps, 0, 36000);
    return total !== null && temps !== null ? { t: 'arrivee', total, temps } : null;
  }
  if (m.t === 'classement') {
    const lignes = liste(m.lignes, ligne);
    return lignes ? { t: 'classement', lignes } : null;
  }
  return null;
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
}

const CHAMPS = 10;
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
  };
}
