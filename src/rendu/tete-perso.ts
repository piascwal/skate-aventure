/* La tête d'un personnage en pastille, découpée dans ses images de la banque (barre de course, classement). */
import { type Ressources, animsDe } from '../moteur/banque';
import { DENSITE, UNITE_PAR_PIXEL } from './pixels';
import { dessineImageAnim } from './sprite';

/** côté de la pastille, bord compris (pixels d'interface) */
export const COTE_TETE = 20;
/** la tête : au-dessus des épaules, un peu en avant des pieds (pixels du tampon) */
const COTE = (COTE_TETE - 2) * DENSITE;
const CENTRE_X = 4;
const HAUT = 87;

const FOND = '#6b5a8e';
const ENCRE = '#1a1020';

const pastilles = new WeakMap<object, HTMLCanvasElement>();

/** Dessinée une fois par personnage (une autre fois quand ses vraies images arrivent). */
function pastille(res: Ressources, perso: string): HTMLCanvasElement | null {
  const a = animsDe(res, perso).get('p8_sk_roule');
  if (!a) return null;
  const deja = pastilles.get(a);
  if (deja) return deja;
  const toile = document.createElement('canvas');
  toile.width = toile.height = COTE;
  const ctx = toile.getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = FOND;
  ctx.fillRect(0, 0, COTE, COTE);
  ctx.imageSmoothingEnabled = false;
  const k = 1 / UNITE_PAR_PIXEL;
  ctx.scale(k, k);
  const pieds = { x: (COTE / 2 - CENTRE_X) / k, y: HAUT / k };
  dessineImageAnim(ctx, a, 0, { ...pieds, angle: 0, sens: 1 });
  pastilles.set(a, toile);
  return toile;
}

/** Pastille aux coins coupés, centrée en (x, y), bordée de la couleur du joueur. */
export function dessineTete(
  ctx: CanvasRenderingContext2D,
  res: Ressources,
  perso: string,
  x: number,
  y: number,
  k: number,
  bord: string,
): void {
  const cote = COTE_TETE * k;
  const x0 = Math.round(x - cote / 2);
  const y0 = Math.round(y - cote / 2);
  ctx.fillStyle = ENCRE;
  ctx.fillRect(x0 - k, y0 + k, cote + 2 * k, cote - 2 * k);
  ctx.fillRect(x0 + k, y0 - k, cote - 2 * k, cote + 2 * k);
  ctx.fillStyle = bord;
  ctx.fillRect(x0, y0 + k, cote, cote - 2 * k);
  ctx.fillRect(x0 + k, y0, cote - 2 * k, cote);
  const image = pastille(res, perso);
  if (image) ctx.drawImage(image, x0 + k, y0 + k, cote - 2 * k, cote - 2 * k);
}
