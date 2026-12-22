/* Profondeur du skateur et des pistes dans le replay en 3D. Le jeu est plat ; en 3D, l'entrée et la sortie d'un
   looping se croiseraient : la piste s'avance un peu à l'approche, puis revient en tournant. */
import { type Trace } from '../geometrie/trace';
import { type ImageRalenti } from '../ralenti';
import { lisse } from './lissage';

/** écart entre l'entrée et la sortie d'un looping */
const ECART = 26;
/** longueur de piste sur laquelle on s'avance */
const APPROCHE = 160;
/** en l'air, on revient au plan de la piste (part par seconde) */
const RETOUR = 4;
const LISSAGE = 0.1;

const doux = (u: number): number => {
  const v = Math.max(0, Math.min(1, u));
  return v * v * (3 - 2 * v);
};

export function profondeurSur(t: Trace, s: number): number {
  let z = 0;
  for (const [i, j] of t.boucles) {
    const s0 = t.cumul[i]!;
    const s1 = t.cumul[j]!;
    if (s < s0) z += ECART * doux((s - s0 + APPROCHE) / APPROCHE);
    else if (s < s1) z += ECART * (1 - (s - s0) / Math.max(1, s1 - s0));
  }
  return z;
}

/** Profondeur du skateur à chaque image du replay. */
export function profondeurs(images: readonly ImageRalenti[], traces: readonly Trace[]): number[] {
  let z = 0;
  const brutes = images.map((i) => {
    const t = i.piste && traces[i.piste.trace];
    z = t ? profondeurSur(t, i.piste!.s) : z * Math.exp(-RETOUR * i.dt);
    return z;
  });
  return lisse(brutes, images, LISSAGE);
}
