/* Boutons tactiles aux pouces : visibles sur écran tactile (ou dès qu'on touche l'écran). */
import { type Action } from '../jeu/commandes';
import { type Entrees } from '../moteur/entrees';

export function brancheTactile(entrees: Entrees<Action>): (visible: boolean) => void {
  const zone = document.getElementById('tactile');
  if (!zone) return () => {};
  for (const b of zone.querySelectorAll<HTMLElement>('[data-action]')) {
    const a = b.dataset.action as Action | undefined;
    if (a) entrees.bouton(b, a);
  }
  let tactile = matchMedia('(pointer: coarse)').matches;
  let enJeu = false;
  const maj = () => (zone.hidden = !(tactile && enJeu));
  window.addEventListener('touchstart', () => {
    tactile = true;
    maj();
  });
  return (visible: boolean) => {
    enJeu = visible;
    maj();
  };
}
