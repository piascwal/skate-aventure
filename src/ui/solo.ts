/* Le jeu en solo autour d'une partie : l'écran de choix du niveau, et ce qu'on enregistre pendant et après. */
import { bilan } from '../jeu/partie';
import { NIVEAUX } from '../jeu/niveaux';
import { type Niveau } from '../jeu/niveaux/types';
import { niveauAJouer } from '../jeu/suite';
import { type Rang } from '../jeu/sequences';
import { menuChoixNiveau } from './choix-niveau';
import { type Progression, noteMissions, noteResultat } from './preferences';
import { menuProgres } from './progres';
import { type Session } from './session';

export interface ResultatSolo {
  record: boolean;
  /** points de stats trouvés pendant la partie */
  points: number;
  rang: Rang;
}

export interface SuiteDuChoix {
  montre: (ecran: HTMLElement) => void;
  /** le niveau choisi, montré derrière le menu */
  vitrine: (niveau: Niveau) => void;
  vignette: (niveau: Niveau) => HTMLElement;
  /** la vidéo d'avant le niveau (sauf si elle est coupée), puis le niveau */
  raconte: (n: number) => void;
  retour: () => void;
}

/** Choix du niveau et de ses missions. Par défaut, le prochain de l'histoire. */
export function ouvreChoix(p: Progression, depart: number | null, a: SuiteDuChoix): void {
  let choisi = depart ?? niveauAJouer(p.rangs, NIVEAUX.length);
  a.montre(
    menuChoixNiveau(p, choisi, {
      montre: (niveau) => {
        choisi = niveau.numero;
        a.vitrine(niveau);
      },
      jouer: a.raconte,
      vignette: a.vignette,
      stats: () => a.montre(menuProgres(p, 0, () => ouvreChoix(p, choisi, a))),
      retour: a.retour,
    }),
  );
}

/** Pendant la partie : une mission réussie ou un point trouvé est gardé tout de suite. */
export function enregistreMissions(p: Progression, s: Session): void {
  const { missions, niveau } = s.partie;
  if (missions?.aEnregistrer) noteMissions(p, niveau.numero, missions);
}

/** Fin de la partie : record et rang enregistrés. */
export function enregistreFin(p: Progression, s: Session): ResultatSolo {
  const { niveau, missions } = s.partie;
  const record = noteResultat(p, niveau.numero, bilan(s.partie).total, s.rang, NIVEAUX.length);
  return { record, points: missions?.statsTrouvees.length ?? 0, rang: s.rang };
}
