/** Petits outils de géométrie plane (repère écran : y vers le bas). */
export interface Vec {
  x: number;
  y: number;
}

export const vec = (x: number, y: number): Vec => ({ x, y });
export const plus = (a: Vec, b: Vec): Vec => ({ x: a.x + b.x, y: a.y + b.y });
export const moins = (a: Vec, b: Vec): Vec => ({ x: a.x - b.x, y: a.y - b.y });
export const fois = (a: Vec, k: number): Vec => ({ x: a.x * k, y: a.y * k });
export const scalaire = (a: Vec, b: Vec): number => a.x * b.x + a.y * b.y;
export const norme = (a: Vec): number => Math.hypot(a.x, a.y);

/** Vecteur unitaire de direction `angle` (radians, 0 = vers la droite, positif = vers le bas). */
export const direction = (angle: number): Vec => ({ x: Math.cos(angle), y: Math.sin(angle) });

/** Normale « au-dessus » d'une tangente : le côté où l'on roule (vers le haut sur un sol plat). */
export const normaleDe = (t: Vec): Vec => ({ x: t.y, y: -t.x });

export const borne = (v: number, min: number, max: number): number => Math.min(max, Math.max(min, v));

/** Ramène un angle dans ]-π, π]. */
export function angleNormalise(a: number): number {
  let r = a % (2 * Math.PI);
  if (r > Math.PI) r -= 2 * Math.PI;
  if (r <= -Math.PI) r += 2 * Math.PI;
  return r;
}

/** Rapproche l'angle `a` de `cible` d'au plus `pas`, par le plus court chemin. */
export function rapprocheAngle(a: number, cible: number, pas: number): number {
  const ecart = angleNormalise(cible - a);
  if (Math.abs(ecart) <= pas) return cible;
  return a + Math.sign(ecart) * pas;
}
