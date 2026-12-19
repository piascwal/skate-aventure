/* Petit outil pour construire l'interface en DOM. Tout texte passe par la police pixel du jeu. */
import { textePixel } from './texte-pixel';

type Enfant = Node | string | null | false;

export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attributs: Partial<Record<string, string>> = {},
  ...enfants: Enfant[]
): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attributs)) if (v !== undefined) e.setAttribute(k, v);
  for (const c of enfants) if (c) e.append(typeof c === 'string' ? textePixel(c) : c);
  return e;
}

export function bouton(texte: string, action: () => void, classe = 'bouton'): HTMLButtonElement {
  const b = el('button', { class: classe, type: 'button' }, texte);
  b.addEventListener('click', action);
  return b;
}

/** Bouton icône (image blanche de la banque). */
export function boutonIcone(url: string, libelle: string, action: () => void): HTMLButtonElement {
  const b = el('button', { class: 'icone', type: 'button', 'aria-label': libelle, title: libelle });
  b.style.setProperty('--icone', `url("${url}")`);
  b.addEventListener('click', action);
  return b;
}

/** Adresse absolue d'une icône (elle passe par une variable CSS : une adresse relative y casserait sur Safari). */
export const urlIcone = (cle: string): string =>
  new URL(`${import.meta.env.BASE_URL}sprites/icones/${cle}.png`, document.baseURI).href;
