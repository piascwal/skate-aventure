/* Caméra qui suit le skateur en regardant devant lui (plus loin quand il va vite). */
import { borne } from './geometrie/vecteur';

export interface Camera {
  x: number;
  y: number;
}

export interface Vue {
  /** taille visible du monde, en unités */
  largeur: number;
  hauteur: number;
}

const REGARD_DEVANT = 0.32;
const DOUCEUR_X = 7;
const DOUCEUR_Y = 4.5;
/** le skateur est un peu sous le centre de l'écran */
const DECALAGE_BAS = 0.12;

export function majCamera(
  cam: Camera,
  cible: { x: number; y: number; vx: number; vy: number },
  vue: Vue,
  limites: { xMin: number; xMax: number },
  dt: number,
): void {
  const devant = borne(cible.vx * REGARD_DEVANT, -vue.largeur * 0.25, vue.largeur * 0.25);
  const tx = cible.x + devant;
  const ty = cible.y - vue.hauteur * DECALAGE_BAS + borne(cible.vy * 0.15, -60, 90);
  cam.x += (tx - cam.x) * (1 - Math.exp(-DOUCEUR_X * dt));
  cam.y += (ty - cam.y) * (1 - Math.exp(-DOUCEUR_Y * dt));
  const demi = vue.largeur / 2;
  cam.x = borne(cam.x, limites.xMin + demi - 200, Math.max(limites.xMin + demi, limites.xMax - demi + 200));
}

/** Taille visible du monde pour un écran donné : environ 320 unités dans la plus petite dimension. */
export function vuePour(largeurPx: number, hauteurPx: number): { vue: Vue; zoom: number } {
  const zoom = Math.min(largeurPx, hauteurPx) / 330;
  return { vue: { largeur: largeurPx / zoom, hauteur: hauteurPx / zoom }, zoom };
}
