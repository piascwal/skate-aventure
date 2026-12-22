/* Super ralenti du replay : au sommet des plus grands sauts, le temps s'étire encore, le temps que la caméra
   tourne autour du skateur. */
import { type ImageRalenti } from '../ralenti';

/** un saut en l'air, de sa première à sa dernière image */
export interface Saut {
  debut: number;
  fin: number;
  duree: number;
}

/** plus petit saut qui mérite le super ralenti (s) */
const SAUT_MIN = 0.55;
/** au plus, dans un replay : au-delà, l'effet lasse */
const MAX_SAUTS = 3;
/** vitesse au sommet, par rapport à la vitesse choisie */
export const SUPER_RALENTI = 0.35;
/** part du saut avant que le temps ne s'étire, et après qu'il a repris */
const BORD = 0.22;

export function sauts(images: readonly ImageRalenti[]): Saut[] {
  const liste: Saut[] = [];
  let debut = -1;
  let duree = 0;
  images.forEach((im, i) => {
    if (!im.piste) {
      if (debut < 0) [debut, duree] = [i, 0];
      duree += im.dt;
    }
    if (debut >= 0 && (im.piste || i === images.length - 1)) {
      liste.push({ debut, fin: i, duree });
      debut = -1;
    }
  });
  return liste;
}

/** Les sauts filmés au super ralenti : les plus longs où une figure est faite, dans l'ordre du replay. */
export function grandsSauts(images: readonly ImageRalenti[]): Saut[] {
  return sauts(images)
    .filter((s) => s.duree >= SAUT_MIN && images.slice(s.debut, s.fin + 1).some((i) => i.figure))
    .sort((a, b) => b.duree - a.duree)
    .slice(0, MAX_SAUTS)
    .sort((a, b) => a.debut - b.debut);
}

/** Vitesse de chaque image (1 : celle choisie par le joueur). */
export function rythme(images: readonly ImageRalenti[], grands: readonly Saut[]): number[] {
  const r = images.map(() => 1);
  for (const s of grands)
    for (let i = s.debut; i <= s.fin; i++) {
      const u = (i - s.debut) / Math.max(1, s.fin - s.debut);
      const force = Math.min(1, Math.min(u, 1 - u) / BORD);
      r[i] = 1 - (1 - SUPER_RALENTI) * force * force;
    }
  return r;
}
