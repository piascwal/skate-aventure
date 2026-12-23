/* Pendant un move à deux, les riders tiennent la pose et ce sont les planches qui bougent : flips, échange, lancer,
   tour complet. Tiré au sac, à part du move : le même move ne revient pas avec le même jeu de planches. Le temps du jeu
   est presque figé à ce moment-là, elles suivent donc le temps réel. Règles pures, sans dessin. */
import { type Move } from './duo-moves';
import { type Mouvement } from './planches';
import { tireDuSac } from './sac';

/** où est la planche par rapport à sa place sous les pieds : vers l'avant du rider, et vers le bas (u) */
export interface EcartPlanche {
  x: number;
  y: number;
}

export interface JeuDePlanches {
  id: string;
  nom: string;
  /** celui qui arrive, et l'autre */
  mouvements: readonly [Mouvement, Mouvement];
  /** `t` : 0 à 1 ; `autre` : où sont les pieds de l'autre, vers l'avant ; `second` : c'est l'autre rider */
  chemin(t: number, autre: number, second: boolean): EcartPlanche;
}

export const TEMPS_PLANCHES = 0.55;

const doux = (t: number): number => t * t * (3 - 2 * t);
const cloche = (t: number): number => 4 * t * (1 - t);

/** sous les pieds : elle descend, tourne, et revient */
const dessous = (t: number): EcartPlanche => ({ x: 0, y: 14 * cloche(t) });
/** elles se croisent sous eux, l'une plus bas que l'autre */
const echange = (t: number, autre: number, second: boolean): EcartPlanche => ({
  x: autre * doux(t),
  y: (second ? 5 : 20) * cloche(t),
});
/** par-dessus les têtes, derrière eux */
const lancer = (t: number): EcartPlanche => ({ x: 0, y: -76 * cloche(t) });
/** tout le tour du rider, en passant devant puis au-dessus */
const tour = (t: number): EcartPlanche => ({
  x: 34 * Math.sin(2 * Math.PI * t),
  y: -36 * (1 - Math.cos(2 * Math.PI * t)),
});

const jeu = (
  id: string,
  nom: string,
  chemin: JeuDePlanches['chemin'],
  un: Mouvement,
  deux: Mouvement = un,
): JeuDePlanches => ({ id, nom, chemin, mouvements: [un, deux] });

export const JEUX: readonly JeuDePlanches[] = [
  jeu('kickflip', 'DOUBLE KICKFLIP', dessous, 'double-kickflip'),
  jeu('swap', 'BOARD SWAP', echange, 'shoveit-360', 'kickflip'),
  jeu('impossible', 'IMPOSSIBLE', dessous, 'double-impossible'),
  jeu('toss', 'BOARD TOSS', lancer, 'double-impossible', 'flip-720'),
  jeu('shoveit', '540 SHOVE-IT', dessous, 'shoveit-540'),
  jeu('monde', 'AROUND THE WORLD', tour, 'double-impossible'),
  jeu('miroir', 'MIRROR FLIP', dessous, 'double-kickflip', 'double-heelflip'),
  jeu('tre', 'TRE FLIP', dessous, 'treflip', 'laser'),
];

/** Le prochain jeu de planches ; l'un sur l'autre, elles restent sous les pieds pour ne passer devant personne. */
export function tireJeu(sac: string[], dernier: string | null, m: Move, tire: () => number): JeuDePlanches {
  const j = tireDuSac(JEUX, sac, dernier, tire);
  return !m.ecart && j.chemin !== dessous ? JEUX[0]! : j;
}

export interface PlancheEnJeu {
  mouvement: Mouvement;
  progres: number;
  ecart: EcartPlanche;
}

/** La planche d'un rider, `depuis` le contact (s, temps réel) ; avant et après, elle est sous ses pieds. */
export function plancheDuMove(j: JeuDePlanches, m: Move, depuis: number, second: boolean): PlancheEnJeu {
  const t = depuis >= 0 && depuis < TEMPS_PLANCHES ? depuis / TEMPS_PLANCHES : 0;
  // face à face, l'autre est devant ; sinon, il est derrière celui qui arrive
  const autre = m.place === 'face' || (m.place === 'cote' && second) ? m.ecart : -m.ecart;
  return { mouvement: j.mouvements[second ? 1 : 0], progres: t, ecart: j.chemin(t, autre, second) };
}
