/* Qui incarner. Dans l'histoire : le père ou le fils, et l'autre suit et filme. En arcade : un personnage, avec ses propres
   défis. */
import { TOTAL_MISSIONS } from '../jeu/missions/liste';
import { PERSOS, autrePerso } from '../jeu/persos';
import { type Perso } from '../jeu/persos/types';
import { type Ressources, preparePerso } from '../moteur/banque';
import { bouton, el } from './dom';
import { type Preferences, enregistrePreferences } from './preferences';
import { type Sauvegarde, missionsReussies, progressionDe } from './sauvegarde';
import { vignettePerso } from './vignette-perso';

export interface ActionsRider {
  montre: (ecran: HTMLElement) => void;
  suite: () => void;
  retour: () => void;
}

/** Le rider en image, et une ligne dessous. */
function carte(res: Ressources, p: Perso, ligne: string, choisi: boolean, choisit: () => void): HTMLElement {
  const b = bouton(p.nom, choisit, `bouton perso${choisi ? ' choisi' : ''}`);
  b.setAttribute('aria-pressed', String(choisi));
  b.prepend(vignettePerso(res, p));
  return el('div', { class: 'carte-mode' }, b, el('div', { class: 'discret' }, ligne));
}

interface Question {
  titre: string;
  /** personnage choisi la dernière fois */
  actuel: string;
  ligne: (p: Perso) => string;
  choisit: (p: Perso) => void;
}

/** Les personnages côte à côte ; l'image de MAR-1 arrive dès qu'elle est chargée. */
function ouvre(res: Ressources, q: Question, a: ActionsRider): void {
  const cartes = el('div', { class: 'rangee persos' });
  const choisit = (p: Perso) => {
    q.choisit(p);
    a.suite();
  };
  const remplit = () =>
    cartes.replaceChildren(
      ...PERSOS.map((p) => carte(res, p, q.ligne(p), p.id === q.actuel, () => choisit(p))),
    );
  remplit();
  void chargeRiders(res).then(remplit);
  a.montre(
    el(
      'div',
      { class: 'ecran-menu voile' },
      el(
        'div',
        { class: 'panneau' },
        el('h2', { class: 'sous-titre' }, q.titre),
        cartes,
        bouton('Retour', a.retour),
      ),
    ),
  );
}

/** Histoire : le rider que l'on joue. */
export function ouvreChoixRider(prefs: Preferences, res: Ressources, a: ActionsRider): void {
  const choisit = (p: Perso) => {
    prefs.rider = p.id;
    enregistrePreferences(prefs);
  };
  const ligne = (p: Perso) => `${autrePerso(p.id).nom} te filme`;
  ouvre(res, { titre: 'Tu incarnes qui ?', actuel: prefs.rider, ligne, choisit }, a);
}

/** Arcade : le personnage, et les défis qu'il a déjà réussis. */
export function ouvreChoixPerso(prefs: Preferences, s: Sauvegarde, res: Ressources, a: ActionsRider): void {
  const choisit = (p: Perso) => {
    prefs.arcade = p.id;
    enregistrePreferences(prefs);
  };
  const ligne = (p: Perso) => `Défis ${missionsReussies(progressionDe(s, p.id))}/${TOTAL_MISSIONS}`;
  ouvre(res, { titre: 'Choisis ton perso', actuel: prefs.arcade, ligne, choisit }, a);
}

/** Les deux riders sont à l'écran en solo : leurs images à tous les deux. */
const chargeRiders = (res: Ressources): Promise<unknown> =>
  Promise.all(PERSOS.map((p) => preparePerso(res, p, PERSOS[0]!.id)));
