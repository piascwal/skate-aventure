/* Déplacement au sol : la pente accélère, on pousse, on freine, on suit les liens entre tracés,
   on décolle en bout de tracé et on décroche d'un mur quand on va trop lentement. */
import { type Trace, pointA } from '../geometrie/trace';
import { direction, normaleDe } from '../geometrie/vecteur';
import { PHYSIQUE as P } from '../reglages';
import { type AuSol, type Commande, type Corps, type Terrain, traceDe } from './corps';

export type IssueSol = 'roule' | 'decolle' | 'decroche';

function accelere(sol: AuSol, angle: number, cmd: Commande, dt: number): void {
  sol.vitesse += (cmd.accroupi ? P.penteAccroupi : P.pente) * Math.sin(angle) * dt;
  const v = sol.vitesse;
  const sens = Math.sign(v);
  // on ne pousse (ni ne freine du pied) que sur un sol praticable à pied : pas sur un mur ni au plafond
  const praticable = -normaleDe(direction(angle)).y > P.cosinusPoussee;
  if (praticable && cmd.pousseAutorisee && cmd.dir !== 0 && !cmd.accroupi) {
    if (sens === 0 || cmd.dir === sens) {
      const k = cmd.pousse ?? 1;
      if (Math.abs(v) < P.vitessePousseeMax * k) sol.vitesse += cmd.dir * P.pousse * k * dt;
      return;
    }
    // freiner, puis repartir dans l'autre sens
    sol.vitesse = v + cmd.dir * P.frein * dt;
    return;
  }
  const frottement = (cmd.accroupi ? P.frottementAccroupi : P.frottement) * dt;
  sol.vitesse = Math.abs(v) <= frottement ? 0 : v - sens * frottement;
}

/** Suit un lien franchi entre l'ancienne et la nouvelle abscisse ; renvoie true si l'on a changé de tracé. */
function suitLien(sol: AuSol, t: Trace, ancien: number, cmd: Commande): boolean {
  for (const l of t.liens) {
    if (l.aiguillage && cmd.resteEnBas) continue;
    if (l.choix && l.choix !== (cmd.resteEnBas ? 'bas' : cmd.monte ? 'haut' : null)) continue;
    const franchi = l.sens === 1 ? ancien < l.s && sol.s >= l.s : ancien > l.s && sol.s <= l.s;
    if (!franchi) continue;
    sol.s = l.sVers + (sol.s - l.s);
    sol.trace = l.vers;
    return true;
  }
  return false;
}

/** Bout d'une piste de voltige, assez lancé : départ réglé d'avance (vitesse, rotation, trajectoire). */
function envole(c: Corps, t: Trace, vitesse: number): boolean {
  const e = t.envol;
  if (!e || Math.sign(vitesse) !== e.cote || Math.abs(vitesse) < e.mini) return false;
  const p = pointA(t, e.cote === 1 ? t.longueur : 0);
  const tan = direction(p.angle);
  c.x = p.x;
  c.y = p.y;
  c.vx = tan.x * e.vitesse * e.cote;
  c.vy = tan.y * e.vitesse * e.cote;
  c.sol = null;
  c.rentree = null;
  c.guide = e.guide;
  c.angle = p.angle;
  c.salto = { vitesse: e.tour / e.duree, temps: e.duree };
  c.ignore = { trace: t.id, s: e.cote === 1 ? t.longueur : 0, temps: P.delaiRecollage };
  return true;
}

/** Assez lancé vers le bord d'un tremplin de voltige ou d'un module suspendu, et tout près. */
export function versUnEnvol(c: Corps, terrain: Terrain): boolean {
  const sol = c.sol;
  const t = sol && traceDe(terrain, sol.trace);
  const e = t?.envol;
  if (!sol || !(e?.guide || e?.libre) || Math.sign(sol.vitesse) !== e.cote || Math.abs(sol.vitesse) < e.mini)
    return false;
  return (e.cote === 1 ? t!.longueur - sol.s : sol.s) < P.zoneEnvol;
}

/** Quitte le tracé par son bout : la vitesse devient celle de la tangente. */
function decolleDuBout(c: Corps, t: Trace, sol: AuSol): void {
  if (envole(c, t, sol.vitesse)) return;
  const bout = sol.s > t.longueur ? t.longueur : 0;
  const p = pointA(t, bout);
  const tan = direction(p.angle);
  c.x = p.x;
  c.y = p.y;
  c.vx = tan.x * sol.vitesse;
  c.vy = tan.y * sol.vitesse;
  c.sol = null;
  c.ignore = { trace: t.id, s: bout, temps: P.delaiRecollage };
  const cote = bout === 0 ? -1 : 1;
  const ferme = t.ferme ? { ferme: true } : {};
  c.rentree = Math.abs(tan.y) > P.sinusVert ? { trace: t.id, x: p.x, y: p.y, s: bout, cote, ...ferme } : null;
  if (c.rentree) c.vx = 0;
  // mini-rampe : tout l'élan part vers le haut, même si la crête n'est pas tout à fait verticale
  if (c.rentree && t.coping) c.vy = -Math.abs(sol.vitesse);
}

/** Décroche d'un mur ou d'un plafond : on tombe, légèrement écarté de la surface. */
function decroche(c: Corps, sol: AuSol, angle: number): void {
  const tan = direction(angle);
  const n = normaleDe(tan);
  c.vx = tan.x * sol.vitesse + n.x * 30;
  c.vy = tan.y * sol.vitesse + n.y * 30;
  c.x += n.x * 2;
  c.y += n.y * 2;
  c.ignore = { trace: sol.trace, s: sol.s, temps: P.delaiRecollage };
  c.rentree = null;
  c.sol = null;
}

/** Courbure du tracé en s (1 / rayon), mesurée sur un petit arc. */
function courbure(t: Trace, s: number): number {
  const e = P.arcCourbure;
  const s0 = Math.max(0, s - e);
  const s1 = Math.min(t.longueur, s + e);
  const a = pointA(t, s0).angle;
  const b = pointA(t, s1).angle;
  const d = Math.atan2(Math.sin(b - a), Math.cos(b - a));
  return Math.abs(d) / (s1 - s0);
}

/** Sous un surplomb, on tombe si l'on va trop lentement, ou si la vitesse ne suffit pas à tenir dans la
    courbe (la force centrifuge doit battre la pesanteur qui nous tire hors de la surface). */
function tombe(t: Trace, sol: AuSol, versLeBas: number): boolean {
  const v = Math.abs(sol.vitesse);
  if (v < P.vitesseDecroche) return true;
  const k = courbure(t, sol.s);
  return k > 0 && v * v * k < P.gravite * versLeBas * P.tenueCourbe;
}

export function avanceSol(c: Corps, terrain: Terrain, cmd: Commande, dt: number): IssueSol {
  const sol = c.sol;
  if (!sol) return 'decolle';
  let t = traceDe(terrain, sol.trace);
  accelere(sol, pointA(t, sol.s).angle, cmd, dt);
  sol.vitesse = Math.max(-P.vitesseMax, Math.min(P.vitesseMax, sol.vitesse));
  // sur une barre, on glisse toujours jusqu'au bout (jamais bloqué au milieu)
  if (t.genre === 'rail' && Math.abs(sol.vitesse) < P.vitesseGrindMin) {
    sol.vitesse = (sol.vitesse < 0 ? -1 : 1) * P.vitesseGrindMin;
  }
  const ancien = sol.s;
  sol.s += sol.vitesse * dt;
  if (suitLien(sol, t, ancien, cmd)) t = traceDe(terrain, sol.trace);
  if (sol.s > t.longueur || sol.s < 0) {
    decolleDuBout(c, t, sol);
    return 'decolle';
  }
  const p = pointA(t, sol.s);
  c.x = p.x;
  c.y = p.y;
  c.angle = p.angle;
  if (sol.vitesse !== 0) c.sens = sol.vitesse > 0 ? 1 : -1;
  const n = normaleDe(direction(p.angle));
  // on ne décroche que d'un surplomb (plafond, haut de boucle) : sur un mur de rampe, on redescend
  if (-n.y < P.cosinusMur && tombe(t, sol, n.y)) {
    decroche(c, sol, p.angle);
    return 'decroche';
  }
  return 'roule';
}
