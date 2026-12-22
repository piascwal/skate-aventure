/* Le jeu en solo autour d'une partie : l'écran de choix du niveau, et ce qu'on enregistre pendant et après. */
import { bilan } from '../jeu/partie';
import { NIVEAUX } from '../jeu/niveaux';
import { type Niveau } from '../jeu/niveaux/types';
import { niveauAJouer } from '../jeu/suite';
import { type Rang } from '../jeu/sequences';
import { menuChoixNiveau } from './choix-niveau';
import { type Preferences, type Progression, noteMissions, noteResultat } from './preferences';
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
  lance: (n: number) => void;
  /** la scène d'avant le niveau, puis le niveau */
  raconte: (n: number) => void;
  retour: () => void;
}

/** Choix du niveau et de ses missions. La scène d'avant un niveau ne passe d'elle-même que s'il n'a jamais été fini. */
export function ouvreChoix(p: Progression, prefs: Preferences, depart: number | null, a: SuiteDuChoix): void {
  let choisi = depart ?? niveauAJouer(p.rangs, NIVEAUX.length);
  a.montre(
    menuChoixNiveau(p, choisi, {
      montre: (niveau) => {
        choisi = niveau.numero;
        a.vitrine(niveau);
      },
      jouer: (n) => (p.rangs[n] ? a.lance(n) : a.raconte(n)),
      scene: prefs.histoire ? a.raconte : null,
      stats: () => a.montre(menuProgres(p, 0, () => ouvreChoix(p, prefs, choisi, a))),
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
