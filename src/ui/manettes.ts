/* Lecture des entrées du joueur pour le jeu : clavier, tactile et manette réunis en une EntreeJeu. */
import { type Action, BOUTONS_MANETTE, actionDeTouche } from '../jeu/commandes';
import { type Bouton, type EntreeJeu, ollieAuJoystick } from '../jeu/entree';
import { Entrees } from '../moteur/entrees';
import { Manette } from '../moteur/manette';

export class Commandes {
  readonly entrees = new Entrees<Action>(actionDeTouche);
  private readonly manette = new Manette<Action>(this.entrees, BOUTONS_MANETTE, {
    gauche: 'gauche',
    droite: 'droite',
    haut: 'haut',
    bas: 'bas',
  });
  private basAvant = false;

  /** option des Réglages : préparer l'ollie avec le joystick vers le bas */
  ollieJoystick = false;

  /** Interroge la manette (à chaque image, même hors partie : Start met en pause). */
  sonde(): void {
    this.manette.lis();
  }

  lis(): EntreeJeu {
    const e = this.entrees;
    const { appuis, relaches } = e.lisFronts();
    const b = (a: Action): Bouton => ({ tenu: e.tenue(a), appui: appuis.has(a), relache: relaches.has(a) });
    const axe = (moins: Action, plus: Action): -1 | 0 | 1 =>
      e.tenue(moins) === e.tenue(plus) ? 0 : e.tenue(moins) ? -1 : 1;
    const brute: EntreeJeu = {
      dirX: axe('gauche', 'droite'),
      dirY: axe('haut', 'bas'),
      saut: b('saut'),
      flip: b('flip'),
      grab: b('grab'),
      slide: b('slide'),
    };
    const entree = this.ollieJoystick ? ollieAuJoystick(brute, this.basAvant) : brute;
    this.basAvant = brute.dirY === 1;
    return entree;
  }

  vide(): void {
    this.entrees.toutLacher();
    this.entrees.lisFronts();
  }
}
