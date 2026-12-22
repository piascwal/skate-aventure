/* La vie du skateur quand on ne touche à rien : il tape sa planche, descend, regarde autour, se gratte
   la tête, s'étire, bâille, s'assoit… et finit par s'endormir. Après une longue course, il souffle ;
   dans la brume de San Francisco, il a froid. */
import { type EntreeJeu, actif } from './entree';
import { PHYSIQUE as P } from './reglages';
import { type Skateur } from './skateur';
import { type Ambiance } from './niveaux/types';

export interface PoseAttente {
  anim: string;
  /** clé unique de l'étape (l'animation repart du début quand elle change) */
  cle: string;
  horsPlanche: boolean;
  boucle: boolean;
}

interface Etape {
  anim: string;
  duree: number;
  boucle: boolean;
}

const SUR_PLANCHE: readonly Etape[] = [
  { anim: 'p8_sk_roule', duree: 3, boucle: false },
  { anim: 'p8_sk_tape_planche', duree: 2.5, boucle: true },
  { anim: 'p8_sk_kickup', duree: 0.6, boucle: false },
];

/** Temps d'attente à partir duquel le skateur est descendu de sa planche. */
export const DESCENTE = SUR_PLANCHE.reduce((s, e) => s + e.duree, 0);

function etapesAPied(ambiance: Ambiance, essouffle: boolean): Etape[] {
  const debut: Etape[] = essouffle ? [{ anim: 'p8_essouffle', duree: 3, boucle: true }] : [];
  const froid: Etape[] =
    ambiance === 'san-francisco' ? [{ anim: 'p8_frissonne', duree: 2.5, boucle: true }] : [];
  return [
    ...debut,
    { anim: 'p8_regarde_autour', duree: 3, boucle: true },
    ...froid,
    { anim: 'p8_gratte_tete', duree: 2, boucle: true },
    { anim: 'p8_regard_joueur', duree: 1.6, boucle: false },
    { anim: 'p8_etirement', duree: 2, boucle: false },
    { anim: 'p8_ennui', duree: 3, boucle: true },
    { anim: 'p8_baille', duree: 1.6, boucle: false },
    { anim: 'p8_assis', duree: 4, boucle: true },
    { anim: 'p8_endormir', duree: 1.6, boucle: false },
  ];
}

const DORT: Etape = { anim: 'p8_dort', duree: Infinity, boucle: true };

export function poseAttente(arret: number, ambiance: Ambiance, essouffle: boolean): PoseAttente {
  const etapes = [...SUR_PLANCHE, ...etapesAPied(ambiance, essouffle), DORT];
  let debut = 0;
  for (const [i, e] of etapes.entries()) {
    if (arret < debut + e.duree) {
      return { anim: e.anim, cle: `attente-${i}`, horsPlanche: debut >= DESCENTE, boucle: e.boucle };
    }
    debut += e.duree;
  }
  return { anim: DORT.anim, cle: 'attente-dort', horsPlanche: true, boucle: true };
}

/** Le skateur dort-il ? (il se réveille avant de remonter sur sa planche) */
export const dort = (arret: number, ambiance: Ambiance, essouffle: boolean): boolean =>
  poseAttente(arret, ambiance, essouffle).anim === DORT.anim;

/** Depuis combien de temps il est immobile, et s'il doit souffler après avoir roulé vite. */
export function majAttente(sk: Skateur, e: EntreeJeu, dt: number): void {
  const vitesse = sk.corps.sol ? Math.abs(sk.corps.sol.vitesse) : 99;
  const immobile = vitesse < 4 && sk.chute <= 0 && sk.tricks.phase === 'sol';
  if (actif(e) && sk.arret > 5.5) sk.reprise = 0.4;
  if (!immobile || actif(e)) {
    sk.arret = 0;
    if (vitesse > P.vitessePousseeMax) sk.tempsRapide += dt;
    if (vitesse < 60) sk.essouffle = sk.tempsRapide > 8;
    if (vitesse < 60 && !sk.essouffle) sk.tempsRapide = 0;
    return;
  }
  sk.arret += dt;
  if (sk.arret > 6) sk.tempsRapide = 0;
}
