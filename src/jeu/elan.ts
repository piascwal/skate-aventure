/* Élan sur place : presque à l'arrêt, on tient le joystick vers le bas, l'élan se charge tout seul (chaque
   appui sur Saut le charge plus vite) ; on lâche le bas et on part en boule, lancé, sans pousser à droite.
   Plus de blocage en montée. */
import { JEU } from './reglages';
import { type Skateur } from './skateur';
import { type EntreeJeu } from './entree';

const FREIN_SUR_PLACE = 6;
/** durée de l'animation de départ (4 images à 12 par seconde) */
const DUREE_DEPART = 4 / 12;

/** Gère l'élan ; vrai tant qu'on le prépare (le reste de la conduite au sol est alors ignoré). */
export function majElan(sk: Skateur, e: EntreeJeu, dt: number): boolean {
  const sol = sk.corps.sol;
  if (!sol || sk.chute > 0) {
    sk.elan = null;
    return false;
  }
  if (sk.elan === null) {
    const lent = Math.abs(sol.vitesse) < JEU.vitesseBoule;
    if (!(lent && e.dirY === 1)) return false;
    sk.elan = 0;
    sk.depuisElan = 0;
    sk.charge = null;
  }
  if (e.dirY !== 1) return lance(sk);
  sk.depuisElan += dt;
  sk.elan = Math.min(JEU.elanMax, sk.elan + JEU.elanParSeconde * dt + (e.saut.appui ? JEU.elanParAppui : 0));
  sol.vitesse *= 1 - Math.min(1, FREIN_SUR_PLACE * dt);
  sk.boule = true;
  return true;
}

function lance(sk: Skateur): false {
  const sol = sk.corps.sol;
  // un bas à peine touché ne lance pas
  if (sk.elan !== null && sk.elan < JEU.elanSeuil) sk.elan = 0;
  if (sol && sk.elan) sol.vitesse = sk.corps.sens * Math.max(Math.abs(sol.vitesse), JEU.elanMin + sk.elan);
  if (sk.elan) {
    sk.signaux.push('elan');
    sk.depart = DUREE_DEPART;
  }
  sk.elan = null;
  return false;
}
