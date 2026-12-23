/* Contrôles tactiles : joystick flottant sous le pouce gauche, croix de quatre boutons sous le pouce
   droit. Visibles sur écran tactile (ou dès qu'on touche l'écran), seulement pendant la partie. */
import { urlIcone } from './dom';
import { type Action } from '../jeu/commandes';
import { type Perso } from '../jeu/persos/types';
import { type Ressources } from '../moteur/banque';
import { type Entrees } from '../moteur/entrees';
import { Joystick } from '../moteur/joystick';
import { vignettePerso } from './vignette-perso';

export interface Tactile {
  montre(visible: boolean): void;
  relache(): void;
  /** en duo : le bouton Saut montre celui qui peut prendre le relais (null : personne) */
  relais(perso: Perso | null, res: Ressources): void;
}

/** Le portrait de l'autre rider dans le bouton Saut, le temps où le relais est possible. */
function badgeRelais(saut: HTMLElement | null): Tactile['relais'] {
  const badges = new Map<string, HTMLElement>();
  let montre: string | null = null;
  return (perso, res) => {
    if (!saut || (perso?.id ?? null) === montre) return;
    montre = perso?.id ?? null;
    saut.classList.toggle('relais', perso !== null);
    if (!perso) return saut.replaceChildren();
    const badge = badges.get(perso.id) ?? vignettePerso(res, perso);
    badges.set(perso.id, badge);
    saut.replaceChildren(badge);
  };
}

export function brancheTactile(entrees: Entrees<Action>): Tactile {
  const zone = document.getElementById('tactile');
  const stick = document.getElementById('zone-stick');
  const base = stick?.querySelector<HTMLElement>('.stick');
  const boutonStick = stick?.querySelector<HTMLElement>('.stick-bouton');
  if (!zone || !stick || !base || !boutonStick)
    return { montre: () => {}, relache: () => {}, relais: () => {} };
  for (const b of zone.querySelectorAll<HTMLElement>('[data-action]')) {
    const a = b.dataset.action as Action | undefined;
    if (a) entrees.bouton(b, a);
  }
  const joystick = new Joystick<Action>(stick, base, boutonStick, entrees, {
    gauche: 'gauche',
    droite: 'droite',
    haut: 'haut',
    bas: 'bas',
  });
  let tactile = matchMedia('(pointer: coarse)').matches;
  let enJeu = false;
  const maj = () => (zone.hidden = !(tactile && enJeu));
  window.addEventListener('touchstart', () => {
    tactile = true;
    maj();
  });
  return {
    montre: (visible: boolean) => {
      enJeu = visible;
      if (!visible) joystick.relache();
      maj();
    },
    relache: () => joystick.relache(),
    relais: badgeRelais(zone.querySelector<HTMLElement>('.saut')),
  };
}

export function brancheBoutonPause(b: HTMLButtonElement, pause: () => void): void {
  b.style.setProperty('--icone', `url("${urlIcone('pause')}")`);
  b.addEventListener('click', pause);
}
