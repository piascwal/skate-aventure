/* Le personnage sur sa planche, en petit, pour le choisir dans le salon. */
import { type Perso } from '../jeu/persos/types';
import { type Ressources, animsDe } from '../moteur/banque';
import { dessineImageAnim } from '../rendu/sprite';
import { HAUTEUR_SKATEUR } from '../jeu/reglages';
import { UNITE_PAR_PIXEL } from '../rendu/pixels';

/** place laissée autour du personnage debout (unités du monde) */
const LARGEUR = HAUTEUR_SKATEUR * 0.85;
const HAUTEUR = HAUTEUR_SKATEUR * 1.1;

export function vignettePerso(res: Ressources, perso: Perso): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.className = 'vignette-perso';
  const k = 1 / UNITE_PAR_PIXEL;
  canvas.width = Math.round(LARGEUR * k);
  canvas.height = Math.round(HAUTEUR * k);
  const a = animsDe(res, perso.id).get('p8_sk_roule');
  const ctx = canvas.getContext('2d');
  if (!a || !ctx) return canvas;
  ctx.imageSmoothingEnabled = false;
  ctx.scale(k, k);
  dessineImageAnim(ctx, a, 0, { x: LARGEUR / 2, y: HAUTEUR - 1, angle: 0, sens: 1 });
  return canvas;
}
