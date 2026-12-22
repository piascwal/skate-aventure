/* Dessin de la planche en code sous une pose sans planche (figures composées) : la grille de pixels de
   `planche-pixels.ts` est mise en cache par étape du flip, puis posée sous les pieds du personnage, qu'on
   trouve en lisant l'image une fois (pied le plus bas, et milieu des pieds). */
import { type Mouvement, PLANCHE_DE_BASE, type Planche } from '../jeu/planches';
import { HAUTEUR_SKATEUR } from '../jeu/reglages';
import { type Anim } from '../moteur/banque';
import { echelleGabarit } from './gabarits';
import { COTE, pixelsPlanche, rotationDe } from './planche-pixels';
import { type Placement } from './sprite';

/** étapes d'un flip (une grille en cache par étape) */
const ETAPES = 32;
/** la planche s'écarte des pieds pendant le flip (unités), puis revient */
const ECART_FLIP = 6;
/** du dessous des semelles au centre de la grille de la planche (unités) */
const SOUS_SEMELLE = 2;
/** rangées du bas de l'image où l'on cherche les pieds (pixels de la planche d'animation) */
const BANDE_PIEDS = 14;

/** poses qui tiennent la planche à bout de bras : elle est au-dessus des mains, pas sous les pieds */
const PLANCHE_EN_HAUT = new Set(['p8_suspendu']);
/** des mains au centre de la planche tenue en l'air (unités) */
const SUR_LES_MAINS = 3;

const grilles = new Map<string, HTMLCanvasElement>();
const pieds = new Map<string, { x: number; bas: number; haut: number }>();

function grilleCanvas(p: Planche, m: Mouvement, etape: number): HTMLCanvasElement {
  const cle = `${p.id}-${m}-${etape}`;
  const deja = grilles.get(cle);
  if (deja) return deja;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = COTE;
  const ctx = canvas.getContext('2d')!;
  pixelsPlanche(p, rotationDe(m, etape / ETAPES)).forEach((c, k) => {
    if (!c) return;
    ctx.fillStyle = c;
    ctx.fillRect(k % COTE, Math.floor(k / COTE), 1, 1);
  });
  grilles.set(cle, canvas);
  return canvas;
}

/** Pied le plus bas et milieu des pieds d'une image (en pixels de la case), lus une fois. */
function piedsDe(a: Anim, image: number): { x: number; bas: number; haut: number } {
  const cle = `${a.name}-${image}`;
  const deja = pieds.get(cle);
  if (deja) return deja;
  const c = document.createElement('canvas');
  c.width = a.largeur;
  c.height = a.hauteur;
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(
    a.image,
    image * a.largeur,
    a.row * a.hauteur,
    a.largeur,
    a.hauteur,
    0,
    0,
    a.largeur,
    a.hauteur,
  );
  const d = ctx.getImageData(0, 0, a.largeur, a.hauteur).data;
  const opaque = (i: number, j: number) => d[(j * a.largeur + i) * 4 + 3]! > 128;
  const colonnes = Array.from({ length: a.largeur }, (_, i) => i);
  const vide = (j: number) => !colonnes.some((i) => opaque(i, j));
  let bas = a.sol;
  while (bas > 0 && vide(bas - 1)) bas--;
  let haut = 0;
  while (haut < bas && vide(haut)) haut++;
  let somme = 0;
  let n = 0;
  for (let j = Math.max(0, bas - BANDE_PIEDS); j < bas; j++)
    for (let i = 0; i < a.largeur; i++)
      if (opaque(i, j)) {
        somme += i;
        n++;
      }
  const r = { x: n ? somme / n : a.largeur / 2, bas, haut };
  pieds.set(cle, r);
  return r;
}

/** La planche sous les pieds de l'image `image` de `a`, à `progres` (0 à 1) de son mouvement. */
export function dessinePlancheCode(
  ctx: CanvasRenderingContext2D,
  a: Anim,
  image: number,
  p: Placement,
  m: Mouvement,
  progres: number,
  planche: Planche = PLANCHE_DE_BASE,
): void {
  const k = (HAUTEUR_SKATEUR / a.hauteurDebout) * echelleGabarit(a.name);
  const pi = piedsDe(a, image);
  const etape = Math.round(progres * ETAPES) % ETAPES;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.angle);
  ctx.scale(p.sens, 1);
  if (p.alpha !== undefined) ctx.globalAlpha = p.alpha;
  ctx.imageSmoothingEnabled = false;
  const x = (pi.x - a.largeur / 2) * k;
  const ecart = ECART_FLIP * Math.sin(Math.PI * progres);
  const y = PLANCHE_EN_HAUT.has(a.name)
    ? -(a.sol - pi.haut) * k - SUR_LES_MAINS - ecart
    : -(a.sol - pi.bas) * k + SOUS_SEMELLE + ecart;
  ctx.drawImage(grilleCanvas(planche, m, etape), Math.round(x - COTE / 2), Math.round(y - COTE / 2));
  ctx.restore();
}
