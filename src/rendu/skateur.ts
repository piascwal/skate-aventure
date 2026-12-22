/* Dessin du skateur : pose choisie par le jeu, image lue dans la planche de la banque. */
import { type Pose } from '../jeu/animation';
import { type Skateur } from '../jeu/skateur';
import { type Ressources } from '../moteur/banque';
import { type Lecteur } from './lecteur';
import { dessinePlancheCode } from './planche-code';
import { dessineImageAnim, dessinePlancheAuSol } from './sprite';

export function dessineSkateur(
  ctx: CanvasRenderingContext2D,
  sk: Skateur,
  pose: Pose,
  lecteur: Lecteur,
  res: Ressources,
  temps: number,
): void {
  const a = res.anims.get(pose.anim) ?? res.anims.get('p8_sk_roule');
  if (!a) return;
  if (sk.invincible > 0 && Math.floor(temps * 16) % 2 === 0) return;
  const c = sk.corps;
  const auSol = c.sol !== null || sk.chute > 0;
  if (pose.horsPlanche) dessinePlancheAuSol(ctx, c.x, c.y, c.sens);
  const image = lecteur.image(pose, a);
  const place = {
    x: c.x,
    y: c.y,
    angle: auSol || c.rentree || c.salto || c.guide ? c.angle : c.angle * 0.5,
    sens: c.sens,
  };
  if (pose.planche) dessinePlancheCode(ctx, a, image, place, pose.planche.mouvement, pose.planche.progres);
  dessineImageAnim(ctx, a, image, place);
}
