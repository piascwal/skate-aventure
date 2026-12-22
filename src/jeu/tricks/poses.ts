/* Poses du corps pour les figures composées : tout ce que la banque sait déjà dessiner de MAT sans planche.
   Noms courts et en anglais : ils s'enchaînent (« CANNONBALL SLEEP DOUBLE HEELFLIP »). */

export interface PoseCorps {
  id: string;
  nom: string;
  anim: string;
  images: readonly number[];
  /** points ajoutés à ceux du flip */
  bonus: number;
}

export const corps = (
  id: string,
  nom: string,
  anim: string,
  images: readonly number[],
  bonus: number,
): PoseCorps => ({ id, nom, anim, images, bonus });

export const POSES_CORPS: readonly PoseCorps[] = [
  corps('victory', 'VICTORY', 'p8_victoire', [1], 60),
  corps('fistpump', 'FIST PUMP', 'p8_joie', [1], 50),
  corps('shocked', 'SHOCKED', 'p8_surprise', [0], 60),
  corps('panic', 'PANIC', 'p8_panique', [0, 1], 70),
  corps('rage', 'RAGE', 'p8_rage', [1, 2], 80),
  corps('skyreach', 'SKY REACH', 'p8_etirement', [1], 60),
  corps('cannonball', 'CANNONBALL', 'p8_salto_avant', [1], 90),
  corps('dizzy', 'DIZZY', 'p8_etourdi', [0, 1], 70),
  corps('whatever', 'WHATEVER', 'p8_hausse_epaules', [0], 60),
  corps('shocker', 'SHOCKER', 'p8_electrocute', [0, 1], 120),
  corps('sleep', 'SLEEP', 'p8_dort', [0, 1], 110),
  corps('run', 'RUN', 'p8_course', [0, 1, 2, 3], 90),
  corps('zen', 'ZEN', 'p8_assis', [0], 100),
  corps('backflip', 'BACKFLIP', 'p8_salto_arriere', [0, 1, 1, 2], 120),
  corps('glider', 'HANG GLIDER', 'p8_suspendu', [0, 1], 110),
  corps('dive', 'DIVE', 'p8_plongeon', [1, 2], 110),
  corps('hotpants', 'HOT PANTS', 'p8_brule', [0, 1], 100),
  corps('pancake', 'PANCAKE', 'p8_aplati', [0], 90),
  corps('recliner', 'RECLINER', 'p8_glissade', [0, 1], 80),
  corps('crybaby', 'CRYBABY', 'p8_pleurs', [0, 1], 70),
  corps('lol', 'LOL', 'p8_rire', [0, 1], 60),
  corps('love', 'LOVE', 'p8_amour', [0, 1], 60),
  corps('punch', 'PUNCH', 'p8_coup', [0, 1, 1, 2], 70),
  corps('delivery', 'DELIVERY', 'p8_donner', [0, 1], 90),
  corps('yawn', 'YAWN', 'p8_baille', [0, 1], 60),
  corps('freefall', 'FREE FALL', 'p8_chute', [0, 1], 80),
  corps('gameover', 'GAME OVER', 'p8_defaite_retro', [0], 90),
  corps('spooked', 'SPOOKED', 'p8_peur', [0, 1], 60),
  corps('boss', 'BOSS', 'p8_fierte', [0, 1], 60),
  corps('thinker', 'THINKER', 'p8_reflexion', [0, 1], 60),
  corps('frozen', 'FROZEN', 'p8_frissonne', [0, 1], 60),
  corps('sulky', 'SULKY', 'p8_bouder', [0, 1], 60),
  corps('callout', 'CALL OUT', 'p8_montre', [0, 1], 60),
  corps('ninja', 'NINJA', 'p8_furtif', [0, 1, 2, 3], 70),
  corps('scuba', 'SCUBA', 'p8_nage_dessous', [0, 1, 2], 110),
  corps('climber', 'CLIMBER', 'p8_escalade_mur', [0, 1, 2, 3], 80),
];
