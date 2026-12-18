/* Les autres joueurs, vus en fantômes translucides avec leur pseudo. */
import { type Ressources } from '../moteur/banque';
import { ecrisTexte } from './police';
import { dessineImageAnim, dessinePlancheAuSol } from './sprite';

export interface Fantome {
  nom: string;
  x: number;
  y: number;
  angle: number;
  sens: 1 | -1;
  anim: string;
  image: number;
  horsPlanche: boolean;
}

export function dessineFantomes(
  ctx: CanvasRenderingContext2D,
  fantomes: readonly Fantome[],
  res: Ressources,
): void {
  for (const f of fantomes) {
    const a = res.anims.get(f.anim);
    if (!a) continue;
    ctx.globalAlpha = 0.55;
    if (f.horsPlanche) dessinePlancheAuSol(ctx, f.x, f.y, f.sens);
    dessineImageAnim(ctx, a, Math.min(f.image, a.frames - 1), f);
    ctx.globalAlpha = 0.9;
    ecrisTexte(ctx, f.nom, f.x, f.y - 66, 1.5, '#9ff0ff', 'centre');
    ctx.globalAlpha = 1;
  }
}
