/* Au début de l'histoire : qui incarner, le père ou le fils. L'autre suit et filme. */
import { PERSOS, autrePerso } from '../jeu/persos';
import { type Perso } from '../jeu/persos/types';
import { type Ressources, preparePerso } from '../moteur/banque';
import { bouton, el } from './dom';
import { type Preferences, enregistrePreferences } from './preferences';
import { vignettePerso } from './vignette-perso';

export interface ActionsRider {
  montre: (ecran: HTMLElement) => void;
  suite: () => void;
  retour: () => void;
}

/** Le rider en image, et ce que fera l'autre. */
function carte(res: Ressources, p: Perso, choisi: boolean, choisit: () => void): HTMLElement {
  const b = bouton(p.nom, choisit, `bouton perso${choisi ? ' choisi' : ''}`);
  b.setAttribute('aria-pressed', String(choisi));
  b.prepend(vignettePerso(res, p));
  return el(
    'div',
    { class: 'carte-mode' },
    b,
    el('div', { class: 'discret' }, `${autrePerso(p.id).nom} te filme`),
  );
}

/** Choix du rider ; l'image de MAR-1 arrive dès qu'elle est chargée. */
export function ouvreChoixRider(prefs: Preferences, res: Ressources, a: ActionsRider): void {
  const cartes = el('div', { class: 'rangee persos' });
  const choisit = (p: Perso) => {
    prefs.rider = p.id;
    enregistrePreferences(prefs);
    a.suite();
  };
  const remplit = () =>
    cartes.replaceChildren(...PERSOS.map((p) => carte(res, p, p.id === prefs.rider, () => choisit(p))));
  remplit();
  void chargeRiders(res).then(remplit);
  a.montre(
    el(
      'div',
      { class: 'ecran-menu voile' },
      el(
        'div',
        { class: 'panneau' },
        el('h2', { class: 'sous-titre' }, 'Tu incarnes qui ?'),
        cartes,
        bouton('Retour', a.retour),
      ),
    ),
  );
}

/** Les deux riders sont à l'écran dans l'histoire : leurs images à tous les deux. */
const chargeRiders = (res: Ressources): Promise<unknown> =>
  Promise.all(PERSOS.map((p) => preparePerso(res, p, PERSOS[0]!.id)));
