/* Liste de toutes les animations que le jeu peut demander : sert à vérifier la banque, et à envoyer
   une animation par son numéro sur le réseau. */
import { ANIMS_SKATEUR } from './animation';
import { PERSOS } from './persos';
import { type Style } from './persos/types';
import { ANIMS_TRICKS } from './tricks/catalogue';

export const ANIMS_ATTENTE: readonly string[] = [
  'p8_sk_tape_planche',
  'p8_essouffle',
  'p8_regarde_autour',
  'p8_frissonne',
  'p8_gratte_tete',
  'p8_regard_joueur',
  'p8_etirement',
  'p8_ennui',
  'p8_baille',
  'p8_assis',
  'p8_endormir',
  'p8_dort',
];

export const ANIMS_FIN: readonly string[] = ['p8_victoire', 'p8_joie', 'p8_fierte'];

/** Animations des figures propres à un personnage. */
const animsDuStyle = (s: Style): string[] => [...s.speciaux, ...s.poses].map((f) => f.anim);

/** Animations que le jeu peut demander à ce personnage. */
export const animsDuPerso = (s: Style): string[] => [
  ...new Set([...ANIMS_SKATEUR, ...ANIMS_TRICKS, ...animsDuStyle(s), ...ANIMS_ATTENTE, ...ANIMS_FIN]),
];

export const NOMS_ANIMS: readonly string[] = [
  ...new Set([
    ...ANIMS_SKATEUR,
    ...ANIMS_TRICKS,
    ...PERSOS.flatMap((p) => animsDuStyle(p.style)),
    ...ANIMS_ATTENTE,
    ...ANIMS_FIN,
  ]),
];

export const numeroAnim = (nom: string): number => Math.max(0, NOMS_ANIMS.indexOf(nom));
export const nomAnim = (n: number): string => NOMS_ANIMS[n] ?? 'p8_sk_roule';
