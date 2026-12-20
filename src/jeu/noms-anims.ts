/* Liste de toutes les animations que le jeu peut demander : sert à vérifier la banque, et à envoyer
   une animation par son numéro sur le réseau. */
import { ANIMS_SKATEUR } from './animation';
import { ANIMS_TRICKS } from './tricks/catalogue';
import { POSES_CORPS } from './tricks/composees';
import { SPECIAUX } from './tricks/speciaux';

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

export const NOMS_ANIMS: readonly string[] = [
  ...new Set([
    ...ANIMS_SKATEUR,
    ...ANIMS_TRICKS,
    ...SPECIAUX.map((d) => d.anim),
    ...POSES_CORPS.map((p) => p.anim),
    ...ANIMS_ATTENTE,
    ...ANIMS_FIN,
  ]),
];

export const numeroAnim = (nom: string): number => Math.max(0, NOMS_ANIMS.indexOf(nom));
export const nomAnim = (n: number): string => NOMS_ANIMS[n] ?? 'p8_sk_roule';
