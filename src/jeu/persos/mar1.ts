/* MAR-1, le hockeyeur : ses figures à lui, et ce qui remplace les planches de MAT qu'il n'a pas encore dans la
   banque (handplant, élan, attente…), composé avec ses propres images. */
import { type DefTrick } from '../tricks/catalogue';
import { type PoseCorps, corps } from '../tricks/poses';
import { type Mouvement } from '../planches';
import { type Repli } from './types';

/** Poses du corps de ses figures composées, sur les flips de la planche dessinée en code. */
export const POSES_MAR1: readonly PoseCorps[] = [
  corps('victory', 'VICTORY', 'p8_victoire', [1], 60),
  corps('hattrick', 'HAT TRICK', 'p8_victoire', [0], 110),
  corps('slapshot', 'SLAPSHOT', 'p8_lancer', [0, 1], 90),
  corps('bodycheck', 'BODY CHECK', 'p8_coup', [0, 1, 1, 2], 70),
  corps('breakaway', 'BREAKAWAY', 'p8_course', [1, 2, 3], 90),
  corps('faceoff', 'FACE-OFF', 'p8_accroupi', [0], 60),
  corps('penalty', 'PENALTY', 'p8_touche', [0], 70),
  corps('knockout', 'KNOCKOUT', 'p8_ko', [0, 1], 100),
  corps('benched', 'BENCHED', 'p8_ko', [2], 110),
  corps('glassbanger', 'GLASS BANGER', 'p8_grimper', [0, 1], 80),
  corps('overtime', 'OVERTIME', 'p8_saut', [1], 60),
  corps('dizzy', 'DIZZY', 'p8_etourdi', [0, 1], 70),
  corps('shocker', 'SHOCKER', 'p8_electrocute', [0, 1], 120),
  corps('hotpants', 'HOT PANTS', 'p8_brule', [0, 1], 100),
  corps('pancake', 'PANCAKE', 'p8_aplati', [0], 90),
  corps('blackice', 'BLACK ICE', 'p8_glisse_tombe', [0, 1, 1, 2], 90),
  corps('gameover', 'GAME OVER', 'p8_defaite_retro', [0], 90),
];

const special = (
  id: string,
  nom: string,
  points: number,
  anim: string,
  image: number,
  mouvement: Mouvement,
): DefTrick => ({ id, nom, famille: 'special', points, anim, images: [image], mouvement });

/** Figures spéciales (public en feu) : une pose tenue pendant que la planche tourne comme une folle. */
export const SPECIAUX_MAR1: readonly DefTrick[] = [
  special('zamboni', 'ZAMBONI', 550, 'p8_ko', 2, 'shoveit-540'),
  special('powerplay', 'POWER PLAY', 500, 'p8_victoire', 0, 'flip-720'),
  special('suddendeath', 'SUDDEN DEATH', 600, 'p8_ko', 1, 'double-impossible'),
  special('goldengoal', 'GOLDEN GOAL', 450, 'p8_lancer', 1, 'double-heelflip'),
];

const repli = (anim: string, images: readonly number[], renverse = false): Repli => ({
  anim,
  images,
  renverse,
});
const repos = repli('p8_repos', [0, 1]);

export const REPLIS_MAR1: Readonly<Record<string, Repli>> = {
  // la main sur la planche, tête en bas : un invert
  p8_sk_handplant: repli('p8_sk_melon', [1, 1, 1, 1], true),
  p8_sk_wallride: repli('p8_sk_ollie', [1, 1, 1, 1]),
  p8_sk_gamelle_rail: repli('p8_sk_chute', [0, 1, 2, 3]),
  p8_sk_boneless: repli('p8_sk_ollie', [0, 1, 2, 3]),
  p8_sk_kickup: repli('p8_sk_ollie', [0, 0, 0]),
  p8_sk_drop: repli('p8_sk_ollie', [0, 1, 3, 3]),
  p8_sk_porte: repli('p8_marche', [0, 1, 2, 3]),
  p8_sk_fete: repli('p8_sk_manual', [1, 0]),
  p8_sk_elan_debut: repli('p8_sk_pousse', [0, 1, 2]),
  p8_sk_elan: repli('p8_sk_pousse', [1, 2, 3]),
  p8_sk_depart: repli('p8_sk_pousse', [1, 2, 3, 0]),
  p8_sk_tape_planche: repli('p8_sk_roule', [0, 1]),
  // à l'arrêt et à l'arrivée
  p8_essouffle: repli('p8_accroupi', [0]),
  p8_regarde_autour: repos,
  p8_frissonne: repos,
  p8_gratte_tete: repos,
  p8_regard_joueur: repos,
  p8_ennui: repos,
  p8_baille: repos,
  p8_fierte: repos,
  p8_etirement: repli('p8_victoire', [1]),
  p8_joie: repli('p8_victoire', [0, 1]),
  p8_assis: repli('p8_accroupi', [0]),
  p8_endormir: repli('p8_ko', [0, 1, 2]),
  p8_dort: repli('p8_ko', [2]),
};

/** Ses planches n'ont pas toutes la même taille de tête : échelles qui la gardent constante (tête mesurée à
    57 px en roulant, 50 dans l'ollie, 64 dans les planches sans skate, 62 dans les gags, 61 dans les slides, 68 dans les grabs). */
export const ECHELLES_MAR1: Readonly<Record<string, number>> = {
  p8_skate_grabs: 57 / 68,
  p8_base: 57 / 64,
  p8_actions: 57 / 64,
  p8_gags: 57 / 62,
  p8_skate_street: 57 / 61,
  p8_sk_ollie: 57 / 50,
  p8_sk_reception: 57 / 50,
};
