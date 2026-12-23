/* Choisit l'animation du skateur (nom dans la banque) selon ce qu'il fait. Le dessin lit ensuite la
   planche correspondante ; ici, aucune image : seulement des noms et des numéros d'image. */
import { poseAttente } from './attente';
import { type DefTrick, type Etape } from './tricks/catalogue';
import { WALLRIDE } from './mur';
import { HANDPLANT, imageHandplant } from './handplant';
import { type Ambiance } from './niveaux/types';
import { type EcartPlanche } from './duo-planches';
import { type Mouvement } from './planches';
import { TRICKS } from './reglages';
import { type Skateur } from './skateur';
import { etapeA } from './tricks/composees';
import { type Figure, dureeFlip } from './tricks/figures';

export interface Pose {
  anim: string;
  /** l'animation repart du début quand la clé change */
  cle: string;
  /** images à jouer dans l'ordre (toutes celles de l'animation si absent) */
  images?: readonly number[];
  /** images par seconde (celle de la fiche si absent) */
  fps?: number;
  boucle: boolean;
  /** planche posée au sol à côté du skateur */
  horsPlanche: boolean;
  /** l'image se dessine droite contre le mur (sa planche y est déjà collée), sans suivre la pente */
  droite?: boolean;
  /** planche dessinée en code sous les pieds (figure composée), et où en est son mouvement (0 à 1) */
  planche?: { mouvement: Mouvement; progres: number; ecart?: EcartPlanche };
}

/** une pose composée à deux images (panique, électrocuté…) les alterne à cette cadence */
const FPS_POSE_COMPOSEE = 10;

/** durée du début de l'élan (3 images à 14 par seconde) */
const DUREE_DEBUT_ELAN = 3 / 14;

const pose = (anim: string, boucle: boolean, extra: Partial<Pose> = {}): Pose => ({
  anim,
  cle: anim,
  boucle,
  horsPlanche: false,
  ...extra,
});

/** Figure composée : la pose de l'étape en cours, et la planche en code dessous. */
function poseComposee(etapes: readonly Etape[], t: number, cle: string): Pose {
  const { etape, n, progres } = etapeA(etapes, t);
  return pose(etape.anim, true, {
    images: etape.images,
    fps: FPS_POSE_COMPOSEE,
    cle: `${cle}-${n}`,
    planche: { mouvement: etape.mouvement, progres },
  });
}

/** Figure spéciale : une pose tenue ; si l'image n'a pas de planche, celle dessinée en code tourne dessous. */
function poseSpeciale(d: DefTrick, temps: number): Pose {
  const progres = Math.min(1, temps / TRICKS.dureeSpecial);
  return pose(d.anim, false, {
    images: d.images,
    cle: `special-${d.id}`,
    ...(d.mouvement ? { planche: { mouvement: d.mouvement, progres } } : {}),
  });
}

/** Pose d'une figure en l'air ; `cle` la distingue de la précédente, `duree` : celle d'un flip. */
export function poseFigure(f: Figure, cle: string, duree: number): Pose {
  const { def } = f;
  if (def.famille === 'special') return poseSpeciale(def, f.temps);
  if (def.famille === 'flip') {
    if (def.etapes) return poseComposee(def.etapes, f.temps / duree, cle);
    const fps = def.images.length / TRICKS.dureeFlip;
    return pose(def.anim, false, { images: def.images, fps, cle });
  }
  return pose(def.anim, false, { images: f.tenu ? def.images : [2], cle: `${def.id}-${f.tenu}` });
}

function poseEnLAir(sk: Skateur): Pose {
  if (sk.handplant > 0) {
    const image = imageHandplant(sk);
    return pose(HANDPLANT.anim, false, { images: [image], cle: `handplant-${image}` });
  }
  const f = sk.tricks.figure;
  if (f) return poseFigure(f, `${f.def.id}-${sk.tricks.combo.elements.length}`, dureeFlip(sk.tricks));
  if (sk.propulse) return pose('p8_sk_boneless', false, { images: [1, 2] });
  if (sk.depuisDecollage < 0.3) return pose('p8_sk_ollie', false, { images: [1, 2, 3], cle: 'ollie' });
  return pose('p8_sk_ollie', false, { images: [3], cle: 'en-l-air' });
}

/** Élan sur place : le pied court au sol, la fumée grossit, puis tourne en boucle. */
function poseElan(sk: Skateur): Pose {
  if (sk.depuisElan < DUREE_DEBUT_ELAN) return pose('p8_sk_elan_debut', false);
  return pose('p8_sk_elan', true);
}

function poseAuSol(sk: Skateur, ambiance: Ambiance): Pose {
  const t = sk.tricks;
  if (t.phase === 'grind' && t.grind) return pose(t.grind.anim, true);
  // en montant ; en redescendant, il roule normalement
  if (sk.mur?.ride && sk.corps.sens !== sk.mur.loin)
    return pose(WALLRIDE.anim, false, { images: [2], droite: true });
  if (t.phase === 'manual') return pose('p8_sk_manual', true);
  if (sk.reprise > 0) return pose('p8_sk_kickup', false, { images: [2, 1, 0], fps: 8, cle: 'reprise' });
  const vitesse = Math.abs(sk.corps.sol?.vitesse ?? 0);
  const surPlace = !sk.pompe || vitesse < 40;
  if (sk.elan !== null && surPlace) return poseElan(sk);
  if (sk.depart > 0) return pose('p8_sk_depart', false);
  if (sk.charge !== null || sk.boule || sk.elan !== null)
    return pose('p8_sk_ollie', false, { images: [0], cle: 'charge' });
  if (sk.depuisReception < 0.2) return pose('p8_sk_reception', false);
  if (sk.fete > 0) return pose('p8_sk_fete', true);
  if (sk.pousse) return pose('p8_sk_pousse', true);
  if (vitesse > 4 || sk.arret <= 0) return pose('p8_sk_roule', true);
  const a = poseAttente(sk.arret, ambiance, sk.essouffle);
  return pose(a.anim, a.boucle, { cle: a.cle, horsPlanche: a.horsPlanche });
}

export function poseDe(sk: Skateur, ambiance: Ambiance): Pose {
  if (sk.chute > 0) return pose(sk.chuteSurRail ? 'p8_sk_gamelle_rail' : 'p8_sk_chute', false);
  return sk.corps.sol ? poseAuSol(sk, ambiance) : poseEnLAir(sk);
}

/** Animations du skateur hors tricks et attente (la liste complète est dans `noms-anims.ts`). */
export const ANIMS_SKATEUR: readonly string[] = [
  'p8_sk_chute',
  'p8_sk_gamelle_rail',
  'p8_sk_manual',
  'p8_sk_kickup',
  'p8_sk_ollie',
  'p8_sk_reception',
  'p8_sk_fete',
  'p8_sk_pousse',
  'p8_sk_roule',
  'p8_sk_boneless',
  'p8_sk_drop',
  'p8_sk_porte',
  'p8_sk_handplant',
  'p8_sk_wallride',
  'p8_sk_elan_debut',
  'p8_sk_elan',
  'p8_sk_depart',
];
