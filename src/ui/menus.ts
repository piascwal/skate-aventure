/* Écrans de menu : titre, pause, résultat de fin de niveau. Une action principale par écran. */
import { chrono } from '../rendu/hud';
import { bouton, boutonIcone, el, urlIcone } from './dom';
import { basculePleinEcran } from './reglages';

export interface ActionsTitre {
  jouer: (niveau: number) => void;
  plusieurs: () => void;
  progression: () => void;
  reglages: () => void;
}

/** Écran titre. Seul le port a sa direction artistique finale : Jouer y mène (pas de choix de niveau). */
export function menuTitre(a: ActionsTitre) {
  return el(
    'div',
    { class: 'ecran-menu' },
    el(
      'div',
      { class: 'panneau' },
      el('h1', { class: 'titre' }, 'SKATE', el('br'), 'AVENTURE'),
      bouton('Jouer', () => a.jouer(1), 'bouton principal'),
      el(
        'div',
        { class: 'rangee' },
        boutonIcone(urlIcone('trophee'), 'Progression', a.progression),
        boutonIcone(urlIcone('joueurs'), 'À plusieurs', a.plusieurs),
        boutonIcone(urlIcone('reglages'), 'Réglages', a.reglages),
        boutonIcone(urlIcone('plein-ecran'), 'Plein écran', basculePleinEcran),
      ),
    ),
    el('div', { class: 'version' }, `v${__VERSION__}`),
  );
}

export function menuPause(reprendre: () => void, reglages: () => void, quitter: () => void): HTMLElement {
  return el(
    'div',
    { class: 'ecran-menu voile' },
    el(
      'div',
      { class: 'panneau' },
      el('h2', { class: 'sous-titre' }, 'Pause'),
      bouton('Reprendre', reprendre, 'bouton principal'),
      el('div', { class: 'rangee' }, bouton('Réglages', reglages), bouton('Quitter', quitter)),
    ),
    el('div', { class: 'version' }, `v${__VERSION__}`),
  );
}

export interface Resultat {
  niveau: string;
  rang: string;
  score: number;
  etoiles: number;
  bonusTemps: number;
  temps: number;
  meilleurCombo: number;
  nomMeilleurCombo: string;
  total: number;
  record: boolean;
}

export function menuFin(
  r: Resultat,
  suivant: (() => void) | null,
  rejouer: (() => void) | null,
  quitter: () => void,
  classement: HTMLElement | null = null,
) {
  const lignes: [string, string][] = [
    ['Tricks', String(r.score)],
    ['* Étoiles', String(r.etoiles)],
    [`Temps ${chrono(r.temps)}`, String(r.bonusTemps)],
    ['Plus gros combo', String(r.meilleurCombo)],
    [r.record ? 'Total · record !' : 'Total', String(r.total)],
  ];
  return el(
    'div',
    { class: 'ecran-menu voile' },
    el(
      'div',
      { class: 'panneau large' },
      el(
        'div',
        { class: 'colonne' },
        el('h2', { class: 'sous-titre' }, r.niveau),
        el('div', { class: 'rang' }, r.rang),
      ),
      actions(lignes, classement, suivant, rejouer, quitter, r.nomMeilleurCombo),
    ),
    el('div', { class: 'version' }, `v${__VERSION__}`),
  );
}

/** Colonne de droite du bilan : tableau (ou classement), puis les boutons. */
function actions(
  lignes: [string, string][],
  classement: HTMLElement | null,
  suivant: (() => void) | null,
  rejouer: (() => void) | null,
  quitter: () => void,
  nomCombo = '',
): HTMLElement {
  // le nom du plus gros combo s'écrit sous sa ligne, sur toute la largeur du tableau
  const cellules = lignes.flatMap(([a, b]) => [
    el('span', {}, a),
    el('span', { class: 'valeur' }, b),
    ...(a === 'Plus gros combo' && nomCombo ? [el('span', { class: 'nom-combo' }, nomCombo)] : []),
  ]);
  return el(
    'div',
    { class: 'colonne' },
    classement ?? el('div', { class: 'tableau bilan' }, ...cellules),
    principal(suivant, rejouer, quitter),
    el(
      'div',
      { class: 'rangee' },
      suivant && rejouer && bouton('Rejouer', rejouer),
      (suivant || rejouer) && bouton('Menu', quitter),
    ),
  );
}

function principal(
  suivant: (() => void) | null,
  rejouer: (() => void) | null,
  quitter: () => void,
): HTMLElement {
  if (suivant) return bouton('Suivant', suivant, 'bouton principal');
  if (rejouer) return bouton('Rejouer', rejouer, 'bouton principal');
  return bouton('Salon', quitter, 'bouton principal');
}
