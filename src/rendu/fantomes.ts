/* Les autres joueurs, vus en fantômes translucides avec leur pseudo (et le joueur lui-même, au ralenti). */
import { type Ressources } from '../moteur/banque';
import { mouvementDe } from '../jeu/planches';
import { dessinePlancheCode } from './planche-code';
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
  /** planche dessinée en code (numéro du mouvement, 0 = aucune) et où en est son mouvement */
  planche?: number;
  progres?: number;
}

export function dessineFantomes(
  ctx: CanvasRenderingContext2D,
  fantomes: readonly Fantome[],
  res: Ressources,
  /** opaque et sans nom : le joueur lui-même (ralenti) */
  opaque = false,
): void {
  for (const f of fantomes) {
    const a = res.anims.get(f.anim);
    if (!a) continue;
    ctx.globalAlpha = opaque ? 1 : 0.55;
    if (f.horsPlanche) dessinePlancheAuSol(ctx, f.x, f.y, f.sens);
    const image = Math.min(f.image, a.frames - 1);
    const m = mouvementDe(f.planche ?? 0);
    if (m) dessinePlancheCode(ctx, a, image, f, m, f.progres ?? 0);
    dessineImageAnim(ctx, a, image, f);
    ctx.globalAlpha = 0.9;
    if (!opaque) ecrisTexte(ctx, f.nom, f.x, f.y - 66, 1.5, '#9ff0ff', 'centre');
    ctx.globalAlpha = 1;
  }
}
