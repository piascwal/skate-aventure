/* Dessin du skateur : pose choisie par le jeu, image lue dans la planche de la banque. */
import { type Pose } from '../jeu/animation';
import { type Perso } from '../jeu/persos/types';
import { type Skateur } from '../jeu/skateur';
import { type Ressources, animsDe } from '../moteur/banque';
import { type Lecteur } from './lecteur';
import { dessinePlancheAuSol, dessinePlancheCode } from './planche-code';
import { dessineImageAnim } from './sprite';

/** Droit contre un mur, le corps est à côté : c'est la planche, au bord de l'image, qui touche le mur. */
const ECART_MUR = 14;
export const xDessin = (c: { x: number; sens: 1 | -1 }, pose: Pose): number =>
  pose.droite ? c.x - c.sens * ECART_MUR : c.x;

export function dessineSkateur(
  ctx: CanvasRenderingContext2D,
  sk: Skateur,
  pose: Pose,
  lecteur: Lecteur,
  res: Ressources,
  temps: number,
  perso: Perso,
): void {
  const anims = animsDe(res, perso.id);
  const a = anims.get(pose.anim) ?? anims.get('p8_sk_roule');
  if (!a) return;
  if (sk.invincible > 0 && Math.floor(temps * 16) % 2 === 0) return;
  const c = sk.corps;
  const auSol = c.sol !== null || sk.chute > 0;
  if (pose.horsPlanche) dessinePlancheAuSol(ctx, perso.planche, c.x, c.y, c.sens);
  const image = lecteur.image(pose, a);
  const place = {
    x: xDessin(c, pose),
    y: c.y,
    angle: pose.droite ? 0 : auSol || c.rentree || c.salto || c.guide ? c.angle : c.angle * 0.5,
    sens: c.sens,
  };
  const { planche } = pose;
  if (planche)
    dessinePlancheCode(
      ctx,
      a,
      image,
      place,
      planche.mouvement,
      planche.progres,
      perso.planche,
      planche.ecart,
    );
  dessineImageAnim(ctx, a, image, place);
}
