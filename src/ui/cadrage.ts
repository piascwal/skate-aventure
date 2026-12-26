/* Où va la caméra : elle suit le skateur pendant la partie, ou tient une composition quand le lieu sert de vitrine à un menu. */
import { type Camera, type Vue, majCamera } from '../jeu/camera';
import { type Partie } from '../jeu/partie';

/** Place du skateur dans une vitrine : à gauche et au-dessus de sa place en jeu (part de la vue). */
export interface Cadrage {
  x: number;
  y: number;
  /** quand l'écran est debout, si le menu y est rangé autrement */
  debout?: { x: number; y: number };
}

/** écran titre : le menu est à droite */
export const CADRAGE_TITRE: Cadrage = { x: 0.22, y: 0 };
/** ce qu'on voit au-delà du mur qui ferme un niveau à gauche */
const VUE_DU_MUR = 90;

export function cadreVue(cam: Camera, p: Partie, vitrine: Cadrage | null, vue: Vue, dt: number): void {
  const { niveau } = p;
  const c = p.skateur.corps;
  const { sol } = c;
  const voute = sol !== null && niveau.traces[sol.trace]?.genre === 'voute';
  // au sol, la vitesse le long de la piste : elle ne s'inverse pas en haut d'une boucle
  // (une voûte se parcourt vers l'avant, à l'envers de son tracé)
  const avance = sol ? Math.abs(sol.vitesse) * (voute ? 1 : c.sens) : c.vx;
  // un mur ferme le niveau à gauche : on en montre un bout, sinon le wall ride se ferait au ras de l'écran
  const mur = niveau.traces[niveau.depart.trace]?.mur ? VUE_DU_MUR : 0;
  const debout = vue.hauteur > vue.largeur;
  const { x, y } = (debout && vitrine?.debout) || (vitrine ?? { x: 0, y: 0 });
  majCamera(
    cam,
    {
      x: c.x + vue.largeur * x,
      y: c.y + vue.hauteur * y,
      avance: vitrine ? 0 : avance,
      chute: sol ? 0 : c.vy,
    },
    vue,
    { xMin: niveau.xMin - mur, xMax: niveau.xMax, public: niveau.scene !== undefined },
    dt,
  );
}
