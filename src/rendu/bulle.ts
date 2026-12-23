/* Une bulle de bande dessinée en pixels au-dessus de celui qui filme : ce qu'il dit de ce qu'il vient de voir. */
import { HAUTEUR_GLYPHE, ecrisTexte, largeurTexte } from './police';

const TAILLE = 1.5;
const MARGE = 4;
/** elle éclot en ce temps-là (s) */
const ECLOSION = 0.1;

/** `x`, `y` : la pointe de la bulle ; elle s'étale du côté `cote`, pour ne pas couvrir le joueur. */
export function dessineBulle(
  ctx: CanvasRenderingContext2D,
  texte: string,
  x: number,
  y: number,
  cote: 1 | -1,
  temps: number,
): void {
  const k = Math.min(1, temps / ECLOSION);
  const l = Math.ceil(largeurTexte(texte, TAILLE)) + MARGE * 2;
  const h = Math.ceil(HAUTEUR_GLYPHE * TAILLE) + MARGE * 2;
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.scale(k, k);
  const gauche = cote > 0 ? -8 : 8 - l;
  const boite = (e: number, couleur: string) => {
    ctx.fillStyle = couleur;
    ctx.fillRect(gauche + 2 - e, -h - 5 - e, l - 4 + e * 2, h + e * 2);
    ctx.fillRect(gauche - e, -h - 3 - e, l + e * 2, h - 4 + e * 2);
  };
  boite(1, '#16121f');
  ctx.fillRect(-4, -5, 8, 3);
  ctx.fillRect(-2, -3, 4, 3);
  boite(0, '#ffffff');
  ctx.fillRect(-3, -6, 6, 3);
  ctx.fillRect(-1, -3, 2, 2);
  ecrisTexte(ctx, texte, gauche + l / 2, -h - 5 + MARGE, TAILLE, '#16121f', 'centre', null);
  ctx.restore();
}
