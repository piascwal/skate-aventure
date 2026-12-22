/* Combien de temps reste-t-il en l'air ? Le saut est rejoué d'avance sur une copie du corps, avec la même
   physique (aimant à rail compris). Sert à ne lancer une longue figure que si elle a le temps de finir. */
import { avanceAir } from './air';
import { type Commande, type Corps, type Terrain } from './corps';

const PAS = 1 / 60;
/** au-delà, toutes les figures tiennent */
const HORIZON = 1.8;

const copie = (c: Corps): Corps => ({ ...c, ignore: c.ignore && { ...c.ignore } });

function duree(corps: Corps, terrain: Terrain, cmd: Commande): number {
  const c = copie(corps);
  for (let t = 0; t < HORIZON; t += PAS) if (avanceAir(c, terrain, cmd, PAS)) return t;
  return HORIZON;
}

/** Temps en l'air garanti, que le joueur tienne la gauche, la droite ou rien d'ici là. */
export const tempsEnLAir = (c: Corps, terrain: Terrain, cmd: Commande): number =>
  Math.min(...([-1, 0, 1] as const).map((dir) => duree(c, terrain, { ...cmd, dir })));
