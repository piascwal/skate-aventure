/* Un lieu pas encore ouvert : son cadenas, et ce qu'il faut faire pour l'ouvrir. */
import { type Niveau } from '../jeu/niveaux/types';
import { bouton, el } from './dom';
import { dessinPixel } from './texte-pixel';

const CADENAS = [
  '...#####...',
  '..##...##..',
  '..#.....#..',
  '..#.....#..',
  '###########',
  '###########',
  '#####.#####',
  '####...####',
  '#####.#####',
  '#####.#####',
  '###########',
];

export const cadenas = (): HTMLElement => dessinPixel(CADENAS);

/** `avant` : le lieu à finir en histoire ; `action` : le bouton qui y mène. */
export function verrou(avant: Niveau, action: { texte: string; va: () => void }): HTMLElement {
  return el(
    'div',
    { class: 'verrou' },
    cadenas(),
    el('p', {}, `Termine ${avant.nom} en Histoire`),
    el('small', {}, 'Il suffit d’aller au bout'),
    bouton(action.texte, action.va, 'bouton principal'),
  );
}
