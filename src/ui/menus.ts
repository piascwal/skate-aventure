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

export function menuTitre(
  debloque: number,
  nbNiveaux: number,
  records: Record<string, number>,
  a: ActionsTitre,
) {
  const niveaux = Array.from({ length: nbNiveaux }, (_, i) => {
    const b = bouton(String(i + 1), () => a.jouer(i + 1));
    b.disabled = i + 1 > debloque;
    if (records[i + 1]) b.title = `Record : ${records[i + 1]}`;
    return b;
  });
  return el(
    'div',
    { class: 'ecran-menu' },
    el(
      'div',
      { class: 'panneau' },
      el('h1', { class: 'titre' }, 'SKATE', el('br'), 'AVENTURE'),
      // tranche verticale : seul le port (niveau 1) a sa direction artistique finale, Jouer y mène toujours
      bouton('Jouer', () => a.jouer(1), 'bouton principal'),
      nbNiveaux > 1 && el('div', { class: 'rangee' }, ...niveaux),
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
    ['Meilleur combo', String(r.meilleurCombo)],
    [r.record ? 'Total · record !' : 'Total', String(r.total)],
  ];
  return el(
    'div',
    { class: 'ecran-menu voile' },
    el(
      'div',
      { class: 'panneau' },
      el('h2', { class: 'sous-titre' }, r.niveau),
      el('div', { class: 'rang' }, r.rang),
      classement ??
        el(
          'div',
          { class: 'tableau' },
          ...lignes.flatMap(([a, b]) => [el('span', {}, a), el('span', {}, b)]),
        ),
      principal(suivant, rejouer, quitter),
      el(
        'div',
        { class: 'rangee' },
        suivant && rejouer && bouton('Rejouer', rejouer),
        (suivant || rejouer) && bouton('Menu', quitter),
      ),
    ),
    el('div', { class: 'version' }, `v${__VERSION__}`),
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
