/* Sur l'écran titre : le bouton Installer (seulement si l'appareil le permet) et l'état du jeu hors ligne. */
import {
  installable,
  installationManuelle,
  proposeInstallation,
  surInstallable,
} from '../moteur/application';
import { type EtatHorsLigne, suitHorsLigne } from '../moteur/hors-ligne';
import { bouton, el } from './dom';
import { textePixel } from './texte-pixel';

const texteDe = (e: EtatHorsLigne): string => {
  if (e.phase === 'absent') return '';
  return e.phase === 'pret' ? 'Jouable hors ligne' : `Téléchargement ${e.pourcent}%`;
};

/** Remplace l'écran du bouton par l'aide pour iPhone, et le remet au retour. */
function montreAide(b: HTMLElement): void {
  const titre = b.closest('.ecran-menu');
  if (!titre) return;
  const aide = menuInstallerIPhone(() => aide.replaceWith(titre));
  titre.replaceWith(aide);
}

export function boutonInstaller(): HTMLButtonElement {
  const b = bouton('Installer', () => (installationManuelle() ? montreAide(b) : proposeInstallation()));
  const maj = () => (b.hidden = !installable());
  surInstallable(maj);
  maj();
  return b;
}

let arrete = () => {};

/** « Téléchargement 45% », puis « Jouable hors ligne ». */
export function etatHorsLigne(): HTMLElement {
  const e = el('div', { class: 'version hors-ligne' });
  arrete();
  arrete = suitHorsLigne((etat) => e.replaceChildren(textePixel(texteDe(etat))));
  return e;
}

/** iPhone : les deux gestes à faire dans Safari. */
function menuInstallerIPhone(retour: () => void): HTMLElement {
  return el(
    'div',
    { class: 'ecran-menu voile' },
    el(
      'div',
      { class: 'panneau' },
      el('h2', { class: 'sous-titre' }, 'Installer'),
      el('div', {}, '1. Partager'),
      el('div', {}, "2. Sur l'écran d'accueil"),
      bouton('Retour', retour, 'bouton principal'),
    ),
  );
}
