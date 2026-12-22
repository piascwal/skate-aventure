/* Sauts au bord d'une rampe verticale (quarter, mur, demi-lune, mini-rampe). Lâché vers le haut de la rampe, le
   saut part vers le haut : on monte jusqu'au bord, on le dépasse avec un coup de pouce et l'on retombe dans la
   courbe (la flèche du côté du plateau fait sortir). Lâché vers le bas de la rampe, il garde le saut ordinaire, qui
   écarte de la paroi. Sur une mini-rampe (tracé `coping`), la hauteur est plafonnée. */
import { type PointTrace, type Trace, pointA, tangenteA } from './geometrie/trace';
import { type Corps, type Terrain, traceDe } from './physique/corps';
import { PHYSIQUE as P } from './reglages';

/** Le bord vertical vers lequel on monte. */
export interface Bord {
  trace: Trace;
  s: number;
  cote: 1 | -1;
  point: PointTrace;
  /** hauteur qui reste à monter */
  reste: number;
}

/** Vrai si le tracé finit à la verticale de ce côté, sans autre tracé à suivre ni mur du bout du monde. */
function finitALaVerticale(t: Trace, s: number, cote: 1 | -1): boolean {
  if (t.genre === 'rail' || t.ferme) return false;
  if (-tangenteA(t, s).y * cote < P.sinusVert) return false;
  return !t.liens.some((l) => l.s === s && l.sens === cote);
}

/** Hauteur du pied de la rampe : là où, en descendant depuis le bord, la pente redevient douce. */
function piedDe(t: Trace, s: number, cote: 1 | -1): number {
  const n = t.points.length;
  let i = s === 0 ? 0 : n - 1;
  while (i - cote >= 0 && i - cote < n) {
    const a = t.points[i]!;
    const b = t.points[i - cote]!;
    if ((b.y - a.y) / Math.hypot(b.x - a.x, b.y - a.y) < P.sinusPied) break;
    i -= cote;
  }
  return t.points[i]!.y;
}

/** Le bord d'où partirait un saut lâché maintenant, ou null : trop bas dans la rampe, ou en train de redescendre. */
export function bordVise(c: Corps, terrain: Terrain): Bord | null {
  const sol = c.sol;
  if (!sol) return null;
  const trace = traceDe(terrain, sol.trace);
  const pente = tangenteA(trace, sol.s).y;
  const cote = pente < 0 ? 1 : -1;
  // tout en haut de sa course, on a le droit d'avoir à peine commencé à redescendre
  if (Math.abs(pente) < P.sinusPied || sol.vitesse * cote < -P.retardBord) return null;
  const s = cote === 1 ? trace.longueur : 0;
  if (!finitALaVerticale(trace, s, cote)) return null;
  const point = pointA(trace, s);
  const reste = Math.max(0, c.y - point.y);
  const pied = piedDe(trace, s, cote);
  if (c.y > pied || reste > (pied - point.y) * P.partHauteRampe) return null;
  return { trace, s, cote, point, reste };
}

/** Vitesse de montée au bord : l'élan plus le saut s'il est voulu (jamais moins que le minimum utile à une
    figure), sous le plafond. */
export function vitesseAuBord(trace: Trace, elan: number, saut: number): number {
  const voulue = saut > 0 ? Math.max(P.sautBordMin, elan + saut) : elan;
  if (trace.coping) return Math.min(P.vitesseCopingMax, voulue);
  return Math.max(elan, Math.min(P.vitesseBordMax, voulue));
}

/** Saute vers le bord visé. Renvoie faux s'il est hors de portée (trop loin pour l'élan qu'on a). */
export function sauteDuBord(c: Corps, b: Bord, saut: number): boolean {
  const v = Math.max(0, c.sol!.vitesse * b.cote);
  const chute = 2 * P.gravite * b.reste;
  const auBord = vitesseAuBord(b.trace, Math.sqrt(Math.max(0, v * v - chute)), saut);
  const depart = Math.sqrt(auBord * auBord + chute);
  if (depart - v > P.ollieMax) return false;
  const temps = (depart - auBord) / P.gravite;
  const approche = temps > 0;
  c.vx = approche ? (b.point.x - c.x) / temps : 0;
  c.vy = -depart;
  if (!approche) c.x = b.point.x;
  const { x, y } = b.point;
  c.rentree = { trace: b.trace.id, x, y, s: b.s, cote: b.cote, ...(approche ? { approche } : {}) };
  c.ignore = { trace: b.trace.id, s: b.s, temps: temps + P.delaiRecollage };
  return true;
}
