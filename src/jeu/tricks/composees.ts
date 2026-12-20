/* Figures composées : une pose du corps (déjà dans la banque, sans planche) et un mouvement de planche
   dessiné en code, combinés façon arcade. Le premier flip d'un saut garde son image ; les suivants du même
   saut sont composés : la pose est tirée au hasard, le joystick choisit toujours le mouvement de la planche.
   Noms en anglais, comme les vraies figures. */
import { estMouvement } from '../planches';
import { type DefTrick } from './catalogue';
import { type Hasard } from './hasard';

export interface PoseCorps {
  id: string;
  nom: string;
  anim: string;
  images: readonly number[];
  /** points ajoutés à ceux du flip */
  bonus: number;
}

const corps = (id: string, nom: string, anim: string, images: readonly number[], bonus: number) => ({
  id,
  nom,
  anim,
  images,
  bonus,
});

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
];

/** Une pose au hasard, jamais celle de la figure précédente. */
function choisitPose(h: Hasard, precedente: string | null): PoseCorps {
  const choix = POSES_CORPS.filter((p) => !precedente?.startsWith(`${p.id}-`));
  return choix[Math.min(choix.length - 1, Math.floor(h.tire() * choix.length))]!;
}

/** Le flip, joué avec une pose du corps : la planche fait le flip, le corps fait le show. */
export function composee(h: Hasard, flip: DefTrick, precedente: string | null): DefTrick {
  const p = choisitPose(h, precedente);
  return {
    id: `${p.id}-${flip.id}`,
    nom: `${p.nom} ${flip.nom}`,
    famille: 'flip',
    points: flip.points + p.bonus,
    anim: p.anim,
    images: p.images,
    ...(estMouvement(flip.id) ? { mouvement: flip.id } : {}),
  };
}
