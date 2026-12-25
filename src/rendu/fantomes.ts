/* Les autres joueurs, vus en fantômes translucides avec leur pseudo (et le joueur lui-même, au ralenti). */
import { persoDe } from '../jeu/persos';
import { type Ressources, animsDe } from '../moteur/banque';
import { type EcartPlanche } from '../jeu/duo-planches';
import { type Planche, mouvementDe } from '../jeu/planches';
import { dessinePlancheAuSol, dessinePlancheCode } from './planche-code';
import { ecrisTexte } from './police';
import { dessineImageAnim } from './sprite';

export interface Fantome {
  nom: string;
  /** personnage joué (MAT si absent) */
  perso?: string;
  /** la planche sur laquelle il roule (celle du personnage si absente) */
  modele?: Planche;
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
  /** la planche s'éloigne des pieds (move à deux) */
  ecart?: EcartPlanche;
}

export function dessineFantomes(
  ctx: CanvasRenderingContext2D,
  fantomes: readonly Fantome[],
  res: Ressources,
  /** opaque et sans nom : le joueur lui-même (ralenti) */
  opaque = false,
): void {
  for (const f of fantomes) {
    const perso = persoDe(f.perso ?? 'mat');
    const anims = animsDe(res, perso.id);
    const a = anims.get(f.anim) ?? anims.get('p8_sk_roule');
    if (!a) continue;
    ctx.globalAlpha = opaque ? 1 : 0.55;
    const planche = f.modele ?? perso.planche;
    if (f.horsPlanche) dessinePlancheAuSol(ctx, planche, f.x, f.y, f.sens);
    const image = Math.min(f.image, a.frames - 1);
    const m = mouvementDe(f.planche ?? 0);
    if (m) dessinePlancheCode(ctx, a, image, f, m, f.progres ?? 0, planche, f.ecart);
    dessineImageAnim(ctx, a, image, f);
    ctx.globalAlpha = 0.9;
    if (!opaque) ecrisTexte(ctx, f.nom, f.x, f.y - 66, 1.5, '#9ff0ff', 'centre');
    ctx.globalAlpha = 1;
  }
}
