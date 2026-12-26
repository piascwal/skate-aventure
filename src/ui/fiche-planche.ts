/* L'étiquette de la planche qu'on tient : son nom et « Rouler avec » si elle est à nous ; sinon, comment la débloquer, sans rien
   dévoiler. La flèche ramène toujours au mur. */
import { type Article } from '../jeu/boutique';
import { bouton, el } from './dom';

export interface ContexteFiche {
  /** nom du personnage, s'il roule déjà avec */
  rider: string | null;
  /** skate coins ramassés en tout */
  ramasses: number;
  /** en arcade, les planches se cachent aussi dans les niveaux : dire où */
  indices: boolean;
  /** texte du bouton principal */
  roule: string;
}

function jauge(ramasses: number, seuil: number): HTMLElement {
  const j = el('div', { class: 'jauge-coins' }, el('i', {}));
  j.style.setProperty('--plein', `${Math.floor((100 * ramasses) / seuil)}%`);
  return j;
}

/** Comment l'avoir : premier au contest, ou assez de skate coins ; ou la trouver dans son niveau. */
function aDebloquer(a: Article, c: ContexteFiche): (HTMLElement | false)[] {
  const cachette = c.indices && a.contest === null ? a.lieu : null;
  return [
    el('h2', { class: 'nom-planche' }, '???'),
    ...(a.seuil === null
      ? [el('div', { class: 'etat' }, 'Finis premier :'), el('div', { class: 'etat' }, a.contest ?? '')]
      : [
          el('div', { class: 'etat' }, `Encore ${Math.max(0, a.seuil - c.ramasses)} skate coins`),
          jauge(c.ramasses, a.seuil),
        ]),
    cachette !== null &&
      el('div', { class: 'indice' }, el('span', {}, 'Ou trouve-la, cachée à'), el('span', {}, cachette)),
  ];
}

export const fichePlanche = (a: Article, c: ContexteFiche, roule: () => void, mur: () => void): HTMLElement =>
  el(
    'div',
    { class: 'fiche-planche' },
    ...(a.aToi
      ? [
          el('h2', { class: 'nom-planche' }, a.planche.nom),
          el('div', { class: 'etat' }, c.rider ? `${c.rider} roule avec` : 'Elle est à toi'),
          bouton(c.roule, roule, 'bouton principal'),
        ]
      : aDebloquer(a, c)),
    bouton('← Boutique', mur),
  );
