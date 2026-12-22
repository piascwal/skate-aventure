/* Élan sur place : presque à l'arrêt, on tient le joystick vers le bas, l'élan se charge tout seul (chaque
   appui sur Saut le charge plus vite) ; on lâche le bas et on part en boule, lancé, sans pousser à droite.
   Plus de blocage en montée. */
import { tangenteA } from './geometrie/trace';
import { type Terrain, traceDe } from './physique/corps';
import { JEU, PHYSIQUE as P } from './reglages';
import { type Skateur } from './skateur';
import { type EntreeJeu } from './entree';

const FREIN_SUR_PLACE = 6;
/** durée de l'animation de départ (4 images à 12 par seconde) */
const DUREE_DEPART = 4 / 12;

/** Gère l'élan ; vrai tant qu'on le prépare (le reste de la conduite au sol est alors ignoré). */
function majElan(sk: Skateur, terrain: Terrain, e: EntreeJeu, dt: number): boolean {
  const sol = sk.corps.sol;
  if (!sol || sk.chute > 0) {
    sk.elan = null;
    return false;
  }
  if (sk.elan === null) {
    const lent = Math.abs(sol.vitesse) < JEU.vitesseBoule;
    // sur une paroi (haut d'une rampe), on ne tient pas sur place : bas y sert à pomper
    const paroi = Math.abs(tangenteA(traceDe(terrain, sol.trace), sol.s).y) > P.sinusMur;
    if (!lent || paroi || e.dirY !== 1) return false;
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

/** Dans une mini-rampe : tenir bas charge l'élan sans s'arrêter (on pompe en même temps) ; le lâcher sur le plat
    ou en descendant donne l'accélération. Immobile au fond, on part du côté où l'on regarde. */
function elanEnRampe(sk: Skateur, terrain: Terrain, e: EntreeJeu, dt: number): void {
  const sol = sk.corps.sol;
  if (!sol) return;
  if (e.dirY === 1) {
    if (sk.elan === null) sk.depuisElan = 0;
    sk.depuisElan += dt;
    const appui = e.saut.appui ? JEU.elanParAppui : 0;
    sk.elan = Math.min(JEU.elanMax, (sk.elan ?? 0) + JEU.elanParSeconde * dt + appui);
    return;
  }
  if (sk.elan === null) return;
  const pente = tangenteA(traceDe(terrain, sol.trace), sol.s).y;
  const monte = pente * Math.sign(sol.vitesse) < -P.sinusPied;
  if (sk.elan >= JEU.elanSeuil && !monte) {
    const sens = Math.sign(sol.vitesse) || sk.corps.sens;
    const voulue = Math.min(JEU.elanRampeMax, JEU.elanMin + sk.elan);
    if (Math.abs(sol.vitesse) < voulue) {
      sol.vitesse = sens * voulue;
      sk.signaux.push('elan');
      sk.depart = DUREE_DEPART;
    }
  }
  sk.elan = null;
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

/** L'élan pris avec le bas : dans une mini-rampe, en roulant ; ailleurs, sur place (vrai : la conduite attend). */
export function prepareElan(sk: Skateur, terrain: Terrain, e: EntreeJeu, dt: number): boolean {
  sk.pompe = sk.corps.sol !== null && traceDe(terrain, sk.corps.sol.trace).coping === true;
  if (!sk.pompe) return majElan(sk, terrain, e, dt);
  elanEnRampe(sk, terrain, e, dt);
  return false;
}
