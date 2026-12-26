/* Les missions pendant une partie : objets à ramasser, grab demandé, combos, score et chrono. Une mission
   réussie l'est tout de suite, même si l'on quitte le niveau avant la fin. Logique pure. */
import { type Trace, normaleA, pointA } from '../geometrie/trace';
import { type Vec } from '../geometrie/vecteur';
import { centre } from '../interactions';
import { type Niveau } from '../niveaux/types';
import { type Partie, bilan } from '../partie';
import { ficheDe, missionsDe } from './liste';
import {
  type Acquis,
  type Etage,
  type FicheMissions,
  type IdMission,
  type Mission,
  type Place,
} from './types';

export const LETTRES = ['S', 'K', 'A', 'T', 'E'] as const;
/** distance de ramassage (un peu plus que l'image : on ne rate pas une lettre d'un cheveu) */
const RAYON = 38;
/** durée d'une annonce à l'écran (s) */
const DUREE_ANNONCE = 2.8;
const DUREE_MOT = 3;
/** on décolle au plus à cette distance avant l'endroit du grab demandé */
const ELAN_GRAB = 700;
const AVANT_LE_SAUT = 60;

export interface Objet extends Vec {
  genre: 'lettre' | 'planche' | 'stat';
  /** rang de la lettre ou du point de stats */
  numero: number;
  pris: boolean;
}

export interface Annonce {
  titre: string;
  texte: string;
  /** temps qu'il lui reste, et durée totale (s) */
  vie: number;
  duree: number;
}

export interface Suivi {
  fiche: FicheMissions;
  missions: Mission[];
  /** missions réussies, avant et pendant cette partie */
  faites: Set<IdMission>;
  objets: Objet[];
  lettres: Set<number>;
  /** temps pendant lequel le mot S-K-A-T-E reste affiché après une lettre (s) */
  motVisible: number;
  /** endroit du grab demandé, et le panneau qui l'annonce avant le saut (aucun dans une arène : il gênerait) */
  zoneGrab: [number, number];
  panneau: Vec | null;
  /** pendant le saut en cours : grab demandé tenu au-dessus de l'endroit */
  grabTenu: boolean;
  annonces: Annonce[];
  /** réussites de cette partie, à enregistrer puis à montrer au bilan */
  nouvelles: IdMission[];
  statsTrouvees: number[];
  /** quelque chose de nouveau est à enregistrer */
  aEnregistrer: boolean;
}

function surEtage(t: Trace, etage: Etage): boolean {
  if (etage === 'haute') return t.genre === 'plateforme' && t.haute === true;
  if (etage === 'passerelle') return t.genre === 'plateforme' && !t.haute;
  return t.genre === etage;
}

/** Hauteur d'une piste en x, ou null si elle n'y passe pas. */
function yDe(t: Trace, x: number): number | null {
  for (let i = 0; i < t.points.length - 1; i++) {
    const a = t.points[i]!;
    const b = t.points[i + 1]!;
    if (a.x !== b.x && (a.x - x) * (b.x - x) <= 0) return a.y + ((x - a.x) / (b.x - a.x)) * (b.y - a.y);
  }
  return null;
}

/** Le point du monde où se trouve un objet (sur la piste la plus haute de l'étage demandé). */
export function placeDans(n: Pick<Niveau, 'traces'>, p: Place): Vec {
  if ('y' in p) return p;
  if ('skyLine' in p) {
    const t = n.traces.find(
      (u) => u.genre === 'voute' && u.points.some((q) => Math.abs(q.x - p.skyLine) < 30),
    );
    if (!t) throw new Error(`aucune Sky Line en x = ${p.skyLine}`);
    const m = pointA(t, t.longueur / 2);
    const nrm = normaleA(t, t.longueur / 2);
    return { x: m.x + nrm.x * 30, y: m.y + nrm.y * 30 };
  }
  const ys = n.traces.filter((t) => surEtage(t, p.sur)).map((t) => yDe(t, p.x));
  const y = Math.min(...ys.filter((v) => v !== null));
  if (!Number.isFinite(y)) throw new Error(`aucune piste « ${p.sur} » en x = ${p.x}`);
  return { x: p.x, y: y - p.h };
}

function objetsDe(n: Niveau, f: FicheMissions, a: Acquis): Objet[] {
  const objet = (genre: Objet['genre'], p: Place, numero: number): Objet => ({
    genre,
    numero,
    pris: false,
    ...placeDans(n, p),
  });
  return [
    ...(a.missions.includes('lettres') ? [] : f.lettres.map((p, i) => objet('lettre', p, i))),
    ...(a.missions.includes('planche') ? [] : [objet('planche', f.planche.place, 0)]),
    ...f.stats.map((p, i) => objet('stat', p, i)).filter((o) => !a.stats.includes(o.numero)),
  ];
}

/** Panneau du grab, juste avant le saut : sur la piste d'où l'on part, la plus proche en hauteur de celle où
    l'on se pose. */
function panneauDe(n: Niveau, [x0, x1]: readonly number[], vers?: number): Vec {
  const x = x0! - AVANT_LE_SAUT;
  const pose = n.traces[vers ?? -1];
  const arrivee = (pose && yDe(pose, x1! + AVANT_LE_SAUT)) ?? 0;
  const ys = n.traces
    .filter((t) => t.genre !== 'rail' && t.genre !== 'voute')
    .map((t) => yDe(t, x))
    .filter((y) => y !== null)
    .sort((a, b) => Math.abs(a - arrivee) - Math.abs(b - arrivee));
  return { x, y: ys[0] ?? arrivee };
}

/** Suivi des missions du niveau, d'après ce qui est déjà acquis ; null si le niveau n'en a pas. */
export function creeSuivi(n: Niveau, acquis: Acquis): Suivi | null {
  const fiche = ficheDe(n);
  if (!fiche) return null;
  // niveau fermé, en temps limité : on y repasse sans cesse au même endroit
  const arene = n.chrono !== undefined;
  const g = n.gaps.find((x) => x.nom === fiche.grab.lieu);
  const zoneGrab = fiche.grab.zone ?? (g ? [g.x0, g.x1] : null);
  if (!zoneGrab) throw new Error(`lieu inconnu : ${fiche.grab.lieu}`);
  const s: Suivi = {
    fiche,
    missions: missionsDe(n),
    faites: new Set(acquis.missions),
    objets: objetsDe(n, fiche, acquis),
    lettres: new Set(),
    motVisible: 0,
    zoneGrab: [...zoneGrab],
    panneau: arene ? null : panneauDe(n, zoneGrab, g?.vers),
    grabTenu: false,
    annonces: [],
    nouvelles: [],
    statsTrouvees: [],
    aEnregistrer: false,
  };
  if (arene && !s.faites.has('grab')) annonce(s, 'GRAB À PLACER', texteDe(s, 'grab'));
  return s;
}

/** Points de stats du niveau : trouvés, et en tout. */
export function pointsTrouves(s: Suivi): [number, number] {
  const restants = s.objets.filter((o) => o.genre === 'stat' && !o.pris).length;
  return [s.fiche.stats.length - restants, s.fiche.stats.length];
}

/** Un message qui monte du bas de l'écran, à la suite des autres. */
export function annonce(s: Suivi, titre: string, texte: string): void {
  s.annonces.push({ titre, texte, vie: DUREE_ANNONCE, duree: DUREE_ANNONCE });
}

const texteDe = (s: Suivi, id: IdMission): string => s.missions.find((m) => m.id === id)?.texte ?? '';

function reussit(p: Partie, s: Suivi, id: IdMission): void {
  if (s.faites.has(id)) return;
  s.faites.add(id);
  s.nouvelles.push(id);
  s.aEnregistrer = true;
  const texte = id === 'planche' ? `PLANCHE ${s.fiche.planche.modele.nom}` : null;
  annonce(s, 'DÉFI RÉUSSI', texte ?? texteDe(s, id));
  p.sons.push('mission');
}

/** Combo encaissé : gros combo, et passage demandé. */
export function comboPourMissions(p: Partie, points: number, ids: readonly string[]): void {
  const s = p.missions;
  if (!s) return;
  if (points >= s.fiche.combo) reussit(p, s, 'combo');
  if (ids.includes(s.fiche.passage.id)) reussit(p, s, 'passage');
}

function ramasse(p: Partie, s: Suivi): void {
  const m = centre(p);
  for (const o of s.objets) {
    if (o.pris || (o.x - m.x) ** 2 + (o.y - m.y) ** 2 > RAYON * RAYON) continue;
    o.pris = true;
    p.sons.push('objet');
    if (o.genre === 'planche') reussit(p, s, 'planche');
    else if (o.genre === 'lettre') {
      s.lettres.add(o.numero);
      s.motVisible = DUREE_MOT;
      if (s.lettres.size === LETTRES.length) reussit(p, s, 'lettres');
    } else {
      s.statsTrouvees.push(o.numero);
      s.aEnregistrer = true;
      annonce(s, 'POINT DE STATS', 'À DÉPENSER APRÈS LE NIVEAU');
    }
  }
}

/** Le grab demandé (ou une figure spéciale, qui le remplace quand le public est en feu), tenu au-dessus du bon
    endroit, puis posé sans tomber. */
function grab(p: Partie, s: Suivi): void {
  const sk = p.skateur;
  if (sk.chute > 0) s.grabTenu = false;
  else if (sk.corps.sol) {
    if (s.grabTenu) reussit(p, s, 'grab');
    s.grabTenu = false;
  } else {
    const def = sk.tricks.figure?.def;
    const [x0, x1] = s.zoneGrab;
    const { x } = sk.corps;
    const bon = def?.id === s.fiche.grab.id || def?.famille === 'special';
    const depart = p.decollage ?? x;
    if (bon && x >= x0 && x <= x1 && Math.abs(depart - x) <= ELAN_GRAB + x1 - x0) s.grabTenu = true;
  }
}

/** Paliers de score (ou notes du jury) dès qu'ils sont atteints ; à l'arrivée, le total compte. */
function paliers(p: Partie, s: Suivi): void {
  const total = p.contest || p.arrivee !== null ? bilan(p).total : p.score;
  p.niveau.paliers.forEach((palier, i) => {
    if (total >= palier) reussit(p, s, (['score1', 'score2', 'score3'] as const)[i]!);
  });
}

export function majMissions(p: Partie, dt: number): void {
  const s = p.missions;
  if (!s) return;
  s.motVisible = Math.max(0, s.motVisible - dt);
  const a = s.annonces[0];
  if (a && (a.vie -= dt) <= 0) s.annonces.shift();
  if (p.arrivee === null) {
    ramasse(p, s);
    grab(p, s);
  } else if (s.fiche.chrono !== undefined && p.temps <= s.fiche.chrono) reussit(p, s, 'chrono');
  paliers(p, s);
}
