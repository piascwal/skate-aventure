/* Quel chapitre de l'histoire jouer : celui d'avant un niveau, ou la fin, avec son film (3D si elle est permise). */
import { clipAvant, clipFinal } from '../jeu/histoire/clips';
import { filmPapierAvant, filmPapierFinal } from '../jeu/histoire/papier/films';
import { type FilmPapier } from '../jeu/histoire/papier/types';
import { type Chapitre, chapitreAvant, chapitreFinal } from '../jeu/histoire/scenario';
import { type Ambiance, type Niveau } from '../jeu/niveaux/types';
import { type Rang } from '../jeu/sequences';

export interface ChapitreAJouer {
  chapitre: Chapitre;
  ambiance: Ambiance;
  film: ReturnType<typeof clipFinal>;
  papier: FilmPapier | null;
}

/** `rang` : celui du niveau précédent. */
export function chapitreDuNiveau(niveau: Niveau, rang: Rang | null, troisD: boolean): ChapitreAJouer {
  const n = niveau.numero;
  return {
    chapitre: chapitreAvant(n, rang),
    ambiance: niveau.ambiance,
    film: clipAvant(n, niveau.nom, rang),
    papier: troisD ? filmPapierAvant(n) : null,
  };
}

export const chapitreDeFin = (rang: Rang | null, troisD: boolean): ChapitreAJouer => ({
  chapitre: chapitreFinal(rang),
  ambiance: 'contest',
  film: clipFinal(rang),
  papier: troisD ? filmPapierFinal(rang === 'S' || rang === 'A') : null,
});
