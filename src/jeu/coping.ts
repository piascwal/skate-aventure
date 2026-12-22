/* Sauts au coping d'une mini-rampe (tracés marqués `coping`). Saut lâché en haut de la courbe, ou tenu en
   arrivant au bord : on part toujours tout droit vers le haut, avec un coup de pouce, et l'on retombe dans la
   courbe ; jamais projeté vers le milieu de la rampe. La hauteur est plafonnée : c'est une mini-rampe. */
import { pointA } from './geometrie/trace';
import { type Corps, type Terrain, traceDe } from './physique/corps';
import { PHYSIQUE as P } from './reglages';

/** Vrai si l'on monte vers un coping et qu'on en est assez près pour que le saut parte du bord. */
export function presDuCoping(c: Corps, terrain: Terrain): boolean {
  const sol = c.sol;
  if (!sol) return false;
  const t = traceDe(terrain, sol.trace);
  if (!t.coping || sol.vitesse === 0) return false;
  const reste = sol.vitesse > 0 ? t.longueur - sol.s : sol.s;
  return reste <= P.zoneCoping;
}

/** Vitesse de montée au coping : l'élan, plus le saut s'il est voulu, sous le plafond. */
export const vitesseAuCoping = (elan: number, saut: number): number =>
  Math.min(P.vitesseCopingMax, Math.max(0, elan) + saut);

/** Saute du bord dont on est tout près : on y est amené, puis on monte à la verticale. */
export function sauteDuCoping(c: Corps, terrain: Terrain, saut: number): void {
  const sol = c.sol!;
  const t = traceDe(terrain, sol.trace);
  const cote = sol.vitesse > 0 ? 1 : -1;
  const s = cote === 1 ? t.longueur : 0;
  const bord = pointA(t, s);
  // ce qui restait à monter est pris sur l'élan
  const reste = Math.max(0, c.y - bord.y);
  const elan = Math.sqrt(Math.max(0, sol.vitesse ** 2 - 2 * P.gravite * reste));
  c.x = bord.x;
  c.y = bord.y;
  c.angle = bord.angle;
  c.vx = 0;
  c.vy = -vitesseAuCoping(elan, saut);
  c.rentree = { trace: t.id, x: bord.x, y: bord.y, s, cote };
  c.ignore = { trace: t.id, s, temps: P.delaiRecollage };
}
