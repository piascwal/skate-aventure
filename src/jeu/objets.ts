/* Objets d'un niveau en cours de partie : skate coins, ressorts, boosters, balises, arrivée, passants, pigeons. */
import { type Trace, pointA } from './geometrie/trace';
import { type GenrePnj, type Niveau } from './niveaux/types';

export interface Jeton {
  x: number;
  y: number;
  pris: boolean;
}

/** Skate coin échappé après une chute : il saute, tombe, disparaît, puis retrouve sa place dans le niveau. */
export interface JetonPerdu {
  x: number;
  y: number;
  vx: number;
  vy: number;
  vie: number;
  /** celui du niveau, à remettre en place */
  jeton: Jeton;
}

export interface Ressort {
  x: number;
  y: number;
  angle: number;
  /** vitesse donnée (par défaut JEU.vitesseRessort) */
  force?: number;
  /** temps depuis le dernier rebond (animation) */
  depuis: number;
}

export interface Boost {
  trace: number;
  s: number;
  sens: 1 | -1;
  x: number;
  y: number;
  angle: number;
}

export interface Balise {
  trace: number;
  s: number;
  x: number;
  y: number;
  active: boolean;
}

export interface Pnj {
  genre: GenrePnj;
  trace: number;
  s: number;
  s0: number;
  s1: number;
  sens: 1 | -1;
  x: number;
  y: number;
  angle: number;
  /** renversé : ne gêne plus (temps restant avant de se relever) */
  ko: number;
}

export interface Pigeon {
  x: number;
  y: number;
  vx: number;
  vy: number;
  envol: boolean;
  variante: number;
}

export interface Objets {
  jetons: Jeton[];
  perdus: JetonPerdu[];
  ressorts: Ressort[];
  boosts: Boost[];
  balises: Balise[];
  pnjs: Pnj[];
  pigeons: Pigeon[];
  arrivee: { x: number; y: number };
}

const placeSur = (traces: readonly Trace[], trace: number, s: number) => pointA(traces[trace]!, s);

export function creeObjets(n: Niveau): Objets {
  const o: Objets = {
    jetons: [],
    perdus: [],
    ressorts: [],
    boosts: [],
    balises: [],
    pnjs: [],
    pigeons: [],
    arrivee: { x: n.xMax, y: 0 },
  };
  for (const d of n.objets) {
    if (d.genre === 'jeton') o.jetons.push({ x: d.x, y: d.y, pris: false });
    else if (d.genre === 'ressort') o.ressorts.push({ ...d, depuis: 99 });
    else if (d.genre === 'boost') o.boosts.push({ ...d, ...placeSur(n.traces, d.trace, d.s) });
    else if (d.genre === 'balise')
      o.balises.push({ ...d, ...placeSur(n.traces, d.trace, d.s), active: false });
    else if (d.genre === 'arrivee') o.arrivee = placeSur(n.traces, d.trace, d.s);
    else if (d.genre === 'pnj') o.pnjs.push(creePnj(n.traces, d.pnj, d.trace, d.s0, d.s1));
    else o.pigeons.push({ x: d.x, y: d.y, vx: 0, vy: 0, envol: false, variante: o.pigeons.length % 4 });
  }
  return o;
}

function creePnj(traces: readonly Trace[], genre: GenrePnj, trace: number, s0: number, s1: number): Pnj {
  const p = placeSur(traces, trace, s0);
  return { genre, trace, s: s0, s0, s1, sens: 1, ...p, ko: 0 };
}

const VITESSE_PNJ = 70;
const GRAVITE_JETON = 700;
const ENVOL = { distance: 150, vitesse: 260 };

export function majPnj(p: Pnj, traces: readonly Trace[], dt: number): void {
  if (p.ko > 0) {
    p.ko -= dt;
    return;
  }
  p.s += p.sens * VITESSE_PNJ * dt;
  if (p.s > p.s1) p.sens = -1;
  if (p.s < p.s0) p.sens = 1;
  Object.assign(p, placeSur(traces, p.trace, p.s));
}

export function majPigeon(p: Pigeon, xSkateur: number, ySkateur: number, dt: number): void {
  if (!p.envol && Math.hypot(p.x - xSkateur, p.y - ySkateur) < ENVOL.distance) {
    p.envol = true;
    p.vx = (p.x >= xSkateur ? 1 : -1) * ENVOL.vitesse * 0.6;
    p.vy = -ENVOL.vitesse;
  }
  if (!p.envol) return;
  p.x += p.vx * dt;
  p.y += p.vy * dt;
}

export function majPerdu(e: JetonPerdu, dt: number): void {
  e.vie -= dt;
  e.vy += GRAVITE_JETON * dt;
  e.x += e.vx * dt;
  e.y += e.vy * dt;
  if (e.vie <= 0) e.jeton.pris = false;
}

/** Éparpille des skate coins autour d'un point (après une chute). */
export function eparpille(x: number, y: number, jetons: readonly Jeton[]): JetonPerdu[] {
  return jetons.map((jeton, i) => {
    const a = -Math.PI / 2 + ((i % 2 ? 1 : -1) * (0.3 + i * 0.25)) / 2;
    const v = 260 + (i % 3) * 60;
    return { x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vie: 2.5, jeton };
  });
}
