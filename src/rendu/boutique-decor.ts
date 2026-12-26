/* Le décor de la boutique de skates : l'image `boutique-fond` de la banque, recomposée à la hauteur de l'écran, et l'enseigne
   au néon par-dessus. */
import { type PlanBoutique } from './boutique-plan';
import { type ImageRognee } from '../moteur/images';
import { HAUTEUR_GLYPHE, ecrisTexte, largeurTexte } from './police';

type Ctx = CanvasRenderingContext2D;

const ENCRE = '#1a1020';
/** lignes de l'image : deux lattes de mur sans rien dessus, hors de la lumière des spots, le dessus de l'étagère, et le parquet sans l'ombre du meuble */
const LATTES = { de: 178, a: 200 };
const ETAGERE = 267;
const PARQUET = { de: 342, a: 378 };

function rect(ctx: Ctx, couleur: string, x: number, y: number, l: number, h: number): void {
  ctx.fillStyle = couleur;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(l), Math.round(h));
}

/** L'image garde ses vrais pixels et sa largeur est coupée au milieu. L'étagère se pose où le plan la veut : sur un écran bas,
    le plafond dépasse en haut ; sur un écran haut, on ajoute des lattes au mur, puis du parquet en bas. */
export function peintDecor(ctx: Ctx, p: PlanBoutique, img: ImageRognee | undefined): void {
  if (!img) return;
  ctx.imageSmoothingEnabled = false;
  const k = Math.max(1, p.largeur / img.largeur);
  const x = Math.round((p.largeur - img.largeur * k) / 2);
  const bande = (de: number, a: number, y: number) =>
    ctx.drawImage(img.source, img.sx, img.sy + de, img.largeur, a - de, x, y, img.largeur * k, (a - de) * k);
  const mur = (LATTES.a - LATTES.de) * k;
  const rangs = Math.max(0, Math.ceil((p.etagere - ETAGERE * k) / mur));
  const haut = Math.round(p.etagere - ETAGERE * k - rangs * mur);
  bande(0, LATTES.a, haut);
  for (let i = 1; i <= rangs; i++) bande(LATTES.de, LATTES.a, haut + LATTES.de * k + i * mur);
  bande(LATTES.a, img.hauteur, haut + LATTES.a * k + rangs * mur);
  const sol = (PARQUET.a - PARQUET.de) * k;
  for (let y = haut + img.hauteur * k + rangs * mur; y < p.hauteur; y += sol) bande(PARQUET.de, PARQUET.a, y);
}

/** Le néon grésille de temps en temps. */
const eteint = (t: number): boolean => t % 7 > 6.6 && Math.floor(t * 18) % 3 === 0;

export function dessineEnseigne(ctx: Ctx, p: PlanBoutique, temps: number): void {
  const mots = ['SKATE', 'SHOP'] as const;
  const k = 3;
  const [l1, l2] = mots.map((m) => largeurTexte(m, k)) as [number, number];
  const l = l1 + l2 + 6 * k;
  const x = Math.round((p.largeur - l) / 2);
  const y = Math.round(p.enseigne - (HAUTEUR_GLYPHE * k) / 2);
  rect(ctx, ENCRE, x - 12, y - 7, l + 24, HAUTEUR_GLYPHE * k + 14);
  rect(ctx, '#2a1838', x - 10, y - 5, l + 20, HAUTEUR_GLYPHE * k + 10);
  const neon = (m: string, x0: number, vif: string, halo: string, coeur: string) => {
    ctx.globalAlpha = 0.35;
    for (const [i, j] of [
      [-2, 0],
      [2, 0],
      [0, -2],
      [0, 2],
    ] as const)
      ecrisTexte(ctx, m, x0 + i, y + j, k, halo, 'gauche', null);
    ctx.globalAlpha = 1;
    ecrisTexte(ctx, m, x0, y, k, vif, 'gauche', null);
    ctx.globalAlpha = 0.55;
    ecrisTexte(ctx, m, x0, y - 1, k, coeur, 'gauche', null);
    ctx.globalAlpha = 1;
  };
  neon(mots[0], x, '#ff5aa8', '#e8208a', '#ffc4e4');
  if (eteint(temps)) ecrisTexte(ctx, mots[1], x + l1 + 6 * k, y, k, '#2c5a66', 'gauche', null);
  else neon(mots[1], x + l1 + 6 * k, '#3ae0ff', '#1488c0', '#d4f8ff');
}
