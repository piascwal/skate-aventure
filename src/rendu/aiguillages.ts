/* Embranchements : un petit panneau de rue avant chaque montée ou descente. La flèche jaune est le chemin pris
   tout seul ; la blanche, celle qui bouge, celui qu'on prend en tenant le joystick dans ce sens. */
import { type Trace, pointA } from '../jeu/geometrie/trace';
import { type Cadre, visibleX } from './vue';

/** distance avant l'embranchement où se tient le panneau */
const AVANT = 150;
/** taille d'un pixel du panneau, en unités du monde (celle des pixels de MAT) */
const PX = 2.34;
const POTEAU = 26;
const JAUNE = '#ffd84a';
const BLANC = '#f4efe4';
const ENCRE = '#1a1020';
const PLAQUE = '#3a2f55';

/** Flèche de 7 pixels de large, pointe vers le haut (sens = -1) ou vers le bas (sens = 1). */
function fleche(ctx: CanvasRenderingContext2D, x: number, y: number, sens: 1 | -1, couleur: string): void {
  ctx.fillStyle = couleur;
  for (let i = 0; i < 4; i++) {
    const l = sens === -1 ? 1 + i * 2 : 7 - i * 2;
    ctx.fillRect(x + ((7 - l) / 2) * PX, y + i * PX, l * PX, PX);
  }
  ctx.fillRect(x + 2.5 * PX, y + (sens === -1 ? 4 : -2) * PX, 2 * PX, 2 * PX);
}

/** Flèche vers la droite, de même taille : on file tout droit. */
function toutDroit(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  ctx.fillStyle = JAUNE;
  for (let i = 0; i < 4; i++) ctx.fillRect(x + (3 + i) * PX, y + (i - 0.5) * PX, PX, (7 - i * 2) * PX);
  ctx.fillRect(x, y + 2 * PX, 3 * PX, 2 * PX);
}

function panneau(c: Cadre, x: number, y: number, choix?: 'haut' | 'bas'): void {
  const ctx = c.ctx;
  const saut = Math.floor(c.temps * 3) % 2 ? PX : 0;
  ctx.fillStyle = ENCRE;
  ctx.fillRect(x - PX, y - POTEAU * PX, 2 * PX, POTEAU * PX);
  const l = 11 * PX;
  const h = 18 * PX;
  const haut = y - POTEAU * PX - h;
  ctx.fillRect(x - l / 2 - PX, haut - PX, l + 2 * PX, h + 2 * PX);
  ctx.fillStyle = PLAQUE;
  ctx.fillRect(x - l / 2, haut, l, h);
  const g = x - 3.5 * PX;
  if (choix === 'bas') toutDroit(ctx, g, haut + 2 * PX);
  else if (choix === 'haut') fleche(ctx, g, haut + 3 * PX - saut, -1, BLANC);
  else fleche(ctx, g, haut + 2 * PX, -1, JAUNE);
  if (choix === 'haut') toutDroit(ctx, g, haut + 11 * PX);
  else fleche(ctx, g, haut + 12 * PX + saut, 1, BLANC);
}

/** Dessine les panneaux visibles (repère du monde déjà posé). */
export function dessineAiguillages(c: Cadre, traces: readonly Trace[]): void {
  const [x0, x1] = visibleX(c);
  for (const t of traces) {
    for (const l of t.liens) {
      if (!l.aiguillage && !l.choix) continue;
      const s = Math.max(0, l.s - AVANT);
      const p = pointA(t, s);
      if (p.x < x0 || p.x > x1) continue;
      panneau(c, Math.round(p.x), Math.round(p.y), l.choix);
    }
  }
}
