/* À plusieurs, pendant la partie : qui est devant, et qui vient de passer devant qui. L'ordre ne change que
   pour un vrai écart, et pas deux fois de suite : côte à côte, deux joueurs ne clignotent pas. Logique pure. */
import { pointA } from './geometrie/trace';
import { type Partie } from './partie';

export interface Coureur {
  id: number;
  /** ce qui classe : points en tricks, avancée sur la piste (unités) en chrono */
  mesure: number;
}

export interface Depassement {
  /** celui qui vient de passer devant, et celui qu'il a passé */
  id: number;
  passe: number;
  quand: number;
}

export interface Duel {
  /** du premier au dernier */
  ordre: number[];
  dernier: Depassement | null;
}

/** en chrono, avance à prendre pour passer devant (unités du monde) */
export const MARGE_CHRONO = 80;
/** après un dépassement, l'ordre ne bouge plus pendant ce temps (s) */
export const REPOS_DEPASSEMENT = 1;

export const creeDuel = (): Duel => ({ ordre: [], dernier: null });

/** Un joueur qui apparaît (ou revient) prend sa place sans que ce soit un dépassement. */
function place(ordre: number[], c: Coureur, mesures: ReadonlyMap<number, number>): void {
  const i = ordre.findIndex((id) => {
    const m = mesures.get(id)!;
    return m < c.mesure || (m === c.mesure && id > c.id);
  });
  ordre.splice(i < 0 ? ordre.length : i, 0, c.id);
}

export function suitDuel(d: Duel, coureurs: readonly Coureur[], marge: number, temps: number): void {
  const mesures = new Map(coureurs.map((c) => [c.id, c.mesure]));
  d.ordre = d.ordre.filter((id) => mesures.has(id));
  for (const c of coureurs) if (!d.ordre.includes(c.id)) place(d.ordre, c, mesures);
  if (d.dernier && temps - d.dernier.quand < REPOS_DEPASSEMENT) return;
  // chacun remonte tant que celui de devant est assez loin derrière lui
  for (let i = 1; i < d.ordre.length; i++)
    for (let j = i; j > 0; j--) {
      const id = d.ordre[j]!;
      const passe = d.ordre[j - 1]!;
      if (mesures.get(id)! <= mesures.get(passe)! + marge) break;
      d.ordre[j - 1] = id;
      d.ordre[j] = passe;
      d.dernier = { id, passe, quand: temps };
    }
}

/** Le départ et l'arrivée du niveau (abscisses), pour la barre de course. */
export function bornesDe(p: Partie): { depart: number; arrivee: number } {
  const { trace, s } = p.niveau.depart;
  return { depart: pointA(p.niveau.traces[trace]!, s).x, arrivee: p.objets.arrivee.x };
}

/** Part du niveau parcourue, de 0 (départ) à 1 (arrivée). */
export const avancee = (x: number, b: { depart: number; arrivee: number }): number =>
  Math.min(1, Math.max(0, (x - b.depart) / (b.arrivee - b.depart)));
