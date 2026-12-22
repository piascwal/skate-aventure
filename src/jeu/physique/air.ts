/* Déplacement en l'air : gravité, léger contrôle, puis réception sur le premier segment traversé
   par les pieds du skateur, du côté où l'on roule (les tracés sont « à sens unique »). */
import { type PointTrace, type Trace, angleSegment, pointA, segmentDe } from '../geometrie/trace';
import {
  type Vec,
  angleNormalise,
  direction,
  normaleDe,
  rapprocheAngle,
  scalaire,
} from '../geometrie/vecteur';
import { PHYSIQUE as P } from '../reglages';
import { type Commande, type Corps, type Terrain, traceDe } from './corps';

export interface Impact {
  trace: number;
  s: number;
  /** fraction du déplacement de cette image avant le contact */
  k: number;
  x: number;
  y: number;
}

function controleAir(c: Corps, cmd: Commande, dt: number): void {
  c.vy += P.gravite * dt;
  if (cmd.dir === 0 || c.guide || c.rentree?.approche) return;
  const memeSens = Math.sign(c.vx) === cmd.dir;
  if (!memeSens || Math.abs(c.vx) < P.airVitesseControleMax) c.vx += cmd.dir * P.airControle * dt;
}

/** Contact entre le déplacement a → b et le segment i du tracé t, ou null. */
export function contactSegment(t: Trace, i: number, a: Vec, b: Vec, v: Vec): Impact | null {
  const p = t.points[i]!;
  const q = t.points[i + 1]!;
  const longueur = t.cumul[i + 1]! - t.cumul[i]!;
  if (longueur <= 0) return null;
  const tan = { x: (q.x - p.x) / longueur, y: (q.y - p.y) / longueur };
  const n = normaleDe(tan);
  const d0 = (a.x - p.x) * n.x + (a.y - p.y) * n.y;
  const d1 = (b.x - p.x) * n.x + (b.y - p.y) * n.y;
  if (d0 < -0.5 || d1 >= 0 || scalaire(v, n) >= 0) return null;
  const k = d0 <= 0 ? 0 : d0 / (d0 - d1);
  const x = a.x + (b.x - a.x) * k;
  const y = a.y + (b.y - a.y) * k;
  const u = (x - p.x) * tan.x + (y - p.y) * tan.y;
  if (u < 0 || u > longueur) return null;
  return { trace: t.id, s: t.cumul[i]! + u, k, x, y };
}

function premierContact(c: Corps, terrain: Terrain, b: Vec, rails: boolean): Impact | null {
  const a = { x: c.x, y: c.y };
  const v = { x: c.vx, y: c.vy };
  let meilleur: Impact | null = null;
  for (const r of terrain.grille.cherche(a.x, a.y, b.x, b.y)) {
    const t = traceDe(terrain, r.trace);
    if (!rails && t.genre === 'rail') continue;
    const impact = contactSegment(t, r.i, a, b, v);
    // le tracé quitté n'est ignoré que près du départ : une boucle passe au-dessus du même quai
    if (impact && c.ignore?.trace === r.trace && Math.abs(impact.s - c.ignore.s) < P.porteeIgnore) continue;
    if (impact && (!meilleur || impact.k < meilleur.k)) meilleur = impact;
  }
  return meilleur;
}

function pose(c: Corps, trace: number, s: number, vitesse: number): void {
  c.sol = { trace, s, vitesse };
  c.rentree = null;
  c.guide = false;
  c.pivot = null;
  c.salto = null;
  c.vx = 0;
  c.vy = 0;
}

/** Retombe dans la rampe d'où l'on est sorti à la verticale (demi-tour, on redescend la courbe). */
function rentre(c: Corps, terrain: Terrain, b: Vec): Impact | null {
  const r = c.rentree;
  if (!r || c.vy <= 0 || b.y < r.y || Math.abs(b.x - r.x) > P.toleranceRentree) return null;
  const t = traceDe(terrain, r.trace);
  // on redescend la courbe vers l'intérieur de la rampe, quel que soit son bout
  const bout = r.s === 0 ? 0.5 : t.longueur - 0.5;
  pose(c, r.trace, bout, -r.cote * Math.hypot(c.vx, c.vy));
  c.x = r.x;
  c.y = r.y;
  return { trace: r.trace, s: bout, k: 1, x: r.x, y: r.y };
}

/** Hauteur du rail sous le skateur (dans la zone d'aimant), ou null. */
function railSous(c: Corps, terrain: Terrain): number | null {
  for (const t of terrain.traces) {
    if (t.genre !== 'rail') continue;
    const a = t.points[0]!;
    const z = t.points[t.points.length - 1]!;
    const x0 = Math.min(a.x, z.x) - P.aimantAvant;
    const x1 = Math.max(a.x, z.x);
    if (c.x < x0 || c.x > x1) continue;
    const f = Math.max(0, Math.min(1, (c.x - a.x) / (z.x - a.x || 1)));
    const y = a.y + (z.y - a.y) * f;
    if (y > c.y && y - c.y < P.aimantHauteur) return y;
  }
  return null;
}

/** Slide armé au-dessus d'un rail : on est attiré dessus (sinon, à pleine vitesse, on le survole). */
function aimant(c: Corps, terrain: Terrain, cmd: Commande, dt: number): void {
  if (!cmd.rails || railSous(c, terrain) === null) return;
  // pendant la montée d'un saut voulu, l'aimant tire moins : assez pour rester près du niveau, pas au point
  // d'empêcher une figure
  const k = c.vy < 0 ? (cmd.aimantMontee ?? 1) : 1;
  if (k <= 0) return;
  if (c.vy < 0) c.vy *= 1 - Math.min(1, P.aimantFrein * k * dt);
  c.vy += P.gravite * P.aimantGravite * k * dt;
}

/** Temps pour arriver `dy` plus bas en partant à la vitesse verticale `vy` : montée sans aimant, puis
    descente avec l'aimant. */
function tempsDeChute(vy: number, dy: number): number {
  const g = P.gravite * (1 + P.aimantGravite);
  if (vy >= 0) return (-vy + Math.sqrt(vy * vy + 2 * g * dy)) / g;
  const montee = -vy / P.gravite;
  return montee + Math.sqrt((2 * (dy + (vy * vy) / (2 * P.gravite))) / g);
}

/** Slide armé, en l'air au-dessus d'une barre qu'on allait survoler sans s'y poser (main courante courte,
    saut pris de trop loin) : on retient l'élan juste ce qu'il faut pour retomber dessus avant son bout. */
function viseLaBarre(c: Corps, terrain: Terrain, cmd: Commande): void {
  if (!cmd.rails || c.vx === 0) return;
  const sens = Math.sign(c.vx);
  for (const t of terrain.traces) {
    if (t.genre !== 'rail' || (c.ignore && c.ignore.trace === t.id)) continue;
    const a = t.points[0]!;
    const z = t.points[t.points.length - 1]!;
    const [debut, fin] =
      sens > 0 ? [Math.min(a.x, z.x), Math.max(a.x, z.x)] : [Math.max(a.x, z.x), Math.min(a.x, z.x)];
    const vise = fin - sens * P.marqueBarre;
    if ((c.x - (debut - sens * P.aimantAvant)) * sens < 0 || (vise - c.x) * sens <= 0) continue;
    const yVise = a.y + ((z.y - a.y) * (vise - a.x)) / (z.x - a.x || 1);
    if (yVise <= c.y || yVise - c.y > P.aimantHauteur) continue;
    const duree = tempsDeChute(c.vy, yVise - c.y);
    const vx = (vise - c.x) / duree;
    if (Math.abs(vx) >= Math.abs(c.vx) || Math.abs(vx) < Math.abs(c.vx) * P.retenueBarre) continue;
    c.vx = vx;
    return;
  }
}

/** Pieds un peu sous un rail (arrivé trop bas ou trop tard), Slide armé : on se remet dessus. */
function rattrapeRail(c: Corps, terrain: Terrain, b: Vec): Impact | null {
  for (const t of terrain.traces) {
    if (t.genre !== 'rail' || (c.ignore && c.ignore.trace === t.id)) continue;
    for (let i = 0; i + 1 < t.points.length; i++) {
      const p = t.points[i]!;
      const q = t.points[i + 1]!;
      if (b.x < Math.min(p.x, q.x) || b.x > Math.max(p.x, q.x) || q.x === p.x) continue;
      const f = (b.x - p.x) / (q.x - p.x);
      const y = p.y + (q.y - p.y) * f;
      if (b.y < y || b.y - y > P.rattrapageRail) continue;
      const s = t.cumul[i]! + f * (t.cumul[i + 1]! - t.cumul[i]!);
      return { trace: t.id, s, k: 1, x: b.x, y };
    }
  }
  return null;
}

/** Sortie de mini-rampe : l'élan juste qu'il faut pour se poser au point visé (en haut de la courbe d'en face,
    ou sur le plateau), avec un petit saut si l'on passait le bord au ras. */
function transfere(c: Corps, cible: PointTrace): void {
  c.vy = c.y > cible.y - P.sautSortie ? Math.min(c.vy, -P.elanSortie) : c.vy;
  // montée (vy négatif) puis descente jusqu'au point visé
  const temps = (-c.vy + Math.sqrt(c.vy * c.vy + 2 * P.gravite * (cible.y - c.y))) / P.gravite;
  c.vx = (cible.x - c.x) / temps;
  c.guide = true;
  // on pivote en vol pour se présenter dans la pente où l'on se pose
  c.pivot = { vers: cible.angle, temps };
}

/** Au-dessus du coping, la flèche du côté du plateau fait sortir de la rampe : il se redresse et s'y pose. */
function sortDeLaRampe(c: Corps, terrain: Terrain, cmd: Commande): void {
  const r = c.rentree;
  if (!r || r.ferme || cmd.dir !== r.cote || c.y > r.y) return;
  c.rentree = null;
  const { sorties } = traceDe(terrain, r.trace);
  if (sorties) return transfere(c, r.cote === 1 ? sorties.fin : sorties.debut);
  c.vx = r.cote * P.sortieRampe;
}

/** En l'air, le corps tourne comme le veut la voltige en cours, sinon il se redresse peu à peu. */
function tourne(c: Corps, dt: number): void {
  if (c.salto) {
    c.angle += c.salto.vitesse * dt;
    c.salto = c.salto.temps > dt ? { ...c.salto, temps: c.salto.temps - dt } : null;
    if (!c.salto) c.angle = angleNormalise(c.angle);
  } else if (c.pivot) {
    const { vers, temps } = c.pivot;
    c.angle = temps > dt ? c.angle + ((vers - c.angle) * dt) / temps : vers;
    c.pivot = temps > dt ? { vers, temps: temps - dt } : null;
  } else if (!c.rentree && !c.guide) c.angle = rapprocheAngle(c.angle, 0, P.redressement * dt);
}

/** Saut parti de plus bas dans la rampe : une fois à la hauteur du bord, on y est, et l'on monte tout droit. */
function arriveAuBord(c: Corps, terrain: Terrain, dt: number): void {
  const r = c.rentree;
  if (!r?.approche) return;
  c.angle = rapprocheAngle(c.angle, pointA(traceDe(terrain, r.trace), r.s).angle, P.redressement * dt);
  if (c.y > r.y && c.vy < 0) return;
  c.x = r.x;
  c.vx = 0;
  c.rentree = { trace: r.trace, x: r.x, y: r.y, s: r.s, cote: r.cote };
}

/** Au-dessus du bord d'une rampe verticale (n'importe où sur une mini-rampe), on va retomber dans la courbe :
    aucune barre n'attire, le saut dure toujours pareil. */
function surUneRampe(c: Corps, terrain: Terrain): boolean {
  const r = c.rentree;
  if (!r) return false;
  return (
    r.approche === true || Math.abs(c.x - r.x) <= P.toleranceRentree || !!traceDe(terrain, r.trace).coping
  );
}

export function avanceAir(c: Corps, terrain: Terrain, cmd: Commande, dt: number): Impact | null {
  arriveAuBord(c, terrain, dt);
  sortDeLaRampe(c, terrain, cmd);
  controleAir(c, cmd, dt);
  const libre = !c.guide && !surUneRampe(c, terrain);
  if (libre) aimant(c, terrain, cmd, dt);
  if (libre) viseLaBarre(c, terrain, cmd);
  if (c.ignore) {
    c.ignore.temps -= dt;
    if (c.ignore.temps <= 0) c.ignore = null;
  }
  const b = { x: c.x + c.vx * dt, y: c.y + c.vy * dt };
  const retour = rentre(c, terrain, b);
  if (retour) return retour;
  const impact =
    premierContact(c, terrain, b, cmd.rails ?? true) ?? (cmd.rails ? rattrapeRail(c, terrain, b) : null);
  if (!impact) {
    c.x = b.x;
    c.y = b.y;
    if (c.vx !== 0) c.sens = c.vx > 0 ? 1 : -1;
    tourne(c, dt);
    return null;
  }
  return atterrit(c, terrain, impact);
}

/** Arrivé en l'air contre un mur : l'élan horizontal devient de la montée (wall ride). */
function accroche(tan: Vec, vx: number, vitesse: number): number {
  if (Math.abs(tan.y) < P.sinusMur || Math.abs(vx) < P.accrocheMini) return vitesse;
  const monte = tan.y < 0 ? 1 : -1;
  return monte * Math.max(monte * vitesse, Math.abs(vx) * P.accrocheMur);
}

function atterrit(c: Corps, terrain: Terrain, impact: Impact): Impact {
  const t = traceDe(terrain, impact.trace);
  const angle = angleSegment(t, segmentDe(t, impact.s));
  const tan = direction(angle);
  const vitesse = c.vx * tan.x + c.vy * tan.y;
  pose(c, impact.trace, impact.s, t.mur ? accroche(tan, c.vx, vitesse) : vitesse);
  c.x = impact.x;
  c.y = impact.y;
  c.angle = angle;
  return impact;
}
