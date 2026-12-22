/* Caméra qui suit le skateur en regardant devant lui (plus loin quand il va vite).
   Douce dans les boucles : l'avance se calcule sur la vitesse le long de la piste (qui ne change pas de
   signe en haut d'un looping), et la hauteur suit avec une zone morte, sans à-coups. */
import { borne } from './geometrie/vecteur';

export interface Camera {
  x: number;
  y: number;
  /** décalage vers l'avant, lissé */
  regard: number;
  /** tremblement de l'image (choc, réception lourde), en unités ; décroît tout seul */
  secousse: number;
}

export interface Vue {
  /** taille visible du monde, en unités */
  largeur: number;
  hauteur: number;
}

export interface Cible {
  x: number;
  y: number;
  /** vitesse vers l'avant, signée (positive vers la droite du parcours) */
  avance: number;
  /** vitesse de chute (en l'air), 0 au sol */
  chute: number;
}

const REGARD_DEVANT = 0.3;
const DOUCEUR_REGARD = 1.6;
const DOUCEUR_X = 9;
const DOUCEUR_Y = 3.2;
/** le skateur est un peu sous le centre de l'écran */
const DECALAGE_BAS = 0.26;
/** scène avec du public devant : le cadre descend pour le montrer sous la rampe */
const DECALAGE_PUBLIC = 0.15;
/** hauteur (fraction de la vue) où le skateur peut bouger sans que la caméra suive */
const ZONE_MORTE = 0.12;
const AMORTI_SECOUSSE = 7;
/** écart maximal entre le skateur et le centre de l'écran (fraction de la vue), vers le bas puis le haut */
const BORD_BAS = 0.34;
const BORD_HAUT = 0.3;

export const creeCamera = (x: number, y: number): Camera => ({ x, y, regard: 0, secousse: 0 });

const lisse = (de: number, vers: number, douceur: number, dt: number): number =>
  de + (vers - de) * (1 - Math.exp(-douceur * dt));

export function majCamera(
  cam: Camera,
  cible: Cible,
  vue: Vue,
  limites: { xMin: number; xMax: number; public?: boolean },
  dt: number,
): void {
  const devant = borne(cible.avance * REGARD_DEVANT, -vue.largeur * 0.22, vue.largeur * 0.22);
  cam.regard = lisse(cam.regard, devant, DOUCEUR_REGARD, dt);
  cam.x = lisse(cam.x, cible.x + cam.regard, DOUCEUR_X, dt);
  const centre =
    cible.y -
    vue.hauteur * (limites.public ? DECALAGE_PUBLIC : DECALAGE_BAS) +
    borne(cible.chute * 0.12, 0, 80);
  const zone = vue.hauteur * ZONE_MORTE;
  const ecart = centre - cam.y;
  const hors = Math.abs(ecart) > zone ? ecart - Math.sign(ecart) * zone : 0;
  cam.y = lisse(cam.y, cam.y + hors, DOUCEUR_Y + Math.abs(hors) / (vue.hauteur * 0.1), dt);
  // longue descente ou ressort : le skateur ne sort jamais de l'écran
  cam.y = borne(cam.y, cible.y - vue.hauteur * BORD_BAS, cible.y + vue.hauteur * BORD_HAUT);
  const demi = vue.largeur / 2;
  // jamais au-delà du début du monde (on y verrait le vide), un peu de marge après la fin
  cam.x = borne(cam.x, limites.xMin + demi, Math.max(limites.xMin + demi, limites.xMax - demi + 200));
  cam.secousse = Math.max(0, cam.secousse - cam.secousse * AMORTI_SECOUSSE * dt - dt);
}

/** Décalage de tremblement à appliquer à l'affichage (pur : dépend du temps). */
export function decalageSecousse(cam: Camera, temps: number): { x: number; y: number } {
  if (cam.secousse <= 0) return { x: 0, y: 0 };
  return { x: Math.sin(temps * 91) * cam.secousse, y: Math.cos(temps * 77) * cam.secousse };
}

/** Taille visible du monde pour un écran donné : environ 330 unités dans la plus petite dimension. */
export function vuePour(largeurPx: number, hauteurPx: number): { vue: Vue; zoom: number } {
  const zoom = Math.min(largeurPx, hauteurPx) / 330;
  return { vue: { largeur: largeurPx / zoom, hauteur: hauteurPx / zoom }, zoom };
}
