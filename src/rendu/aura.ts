/* Effet « en feu » sur le skateur (jauge du public pleine) : un halo doré en gros pixels, léger et
   transparent, centré sur le corps (donc juste sur toutes les pentes), des ondes qui s'en échappent et des
   étincelles qui tournent autour. Dessiné derrière lui, en lumière ajoutée : il ne cache rien. */
import { centre } from '../jeu/interactions';
import { type Partie } from '../jeu/partie';
import { HAUTEUR_SKATEUR, JEU } from '../jeu/reglages';
import { type Cadre, repereMonde } from './vue';

/** taille d'un pixel du halo (unités du monde) */
const PIXEL = 2;
const RAYON = HAUTEUR_SKATEUR * 0.75;
/** couches du halo : rayon relatif, opacité */
const COUCHES: readonly [number, number][] = [
  [1, 0.14],
  [0.78, 0.18],
  [0.55, 0.22],
];
const DUREE_ONDE = 0.7;
const ETINCELLES = 6;

/** Disque en gros pixels (ligne par ligne). */
function disque(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  for (let dy = -r; dy <= r; dy += PIXEL) {
    const demi = Math.round(Math.sqrt(Math.max(0, r * r - dy * dy)) / PIXEL) * PIXEL;
    ctx.fillRect(
      Math.round((x - demi) / PIXEL) * PIXEL,
      Math.round((y + dy) / PIXEL) * PIXEL,
      demi * 2,
      PIXEL,
    );
  }
}

/** Anneau en gros pixels (contour d'un cercle). */
function anneau(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  const n = Math.max(12, Math.round((2 * Math.PI * r) / PIXEL));
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 2 * Math.PI;
    ctx.fillRect(
      Math.round((x + Math.cos(a) * r) / PIXEL) * PIXEL,
      Math.round((y + Math.sin(a) * r) / PIXEL) * PIXEL,
      PIXEL,
      PIXEL,
    );
  }
}

export function dessineAura(c: Cadre, p: Partie): void {
  const feu = p.skateur.tricks.enFeu;
  if (feu <= 0) return;
  repereMonde(c);
  const ctx = c.ctx;
  const m = centre(p);
  // plus fort au début du feu, et il faiblit dans la dernière seconde
  const force = Math.min(1, feu) * (1 + 0.5 * Math.max(0, feu - (JEU.dureeFeu - 1)));
  const pouls = 1 + 0.06 * Math.sin(c.temps * 9);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = '#ffc040';
  for (const [r, a] of COUCHES) {
    ctx.globalAlpha = a * force;
    disque(ctx, m.x, m.y, RAYON * r * pouls);
  }
  const t = (c.temps % DUREE_ONDE) / DUREE_ONDE;
  ctx.globalAlpha = (1 - t) * 0.8 * force;
  ctx.fillStyle = '#fff0a0';
  anneau(ctx, m.x, m.y, RAYON * (0.6 + t * 0.7));
  for (let i = 0; i < ETINCELLES; i++) {
    const a = c.temps * 3 + (i / ETINCELLES) * 2 * Math.PI;
    const r = RAYON * (0.85 + 0.12 * Math.sin(c.temps * 5 + i));
    ctx.globalAlpha = (0.6 + 0.4 * Math.sin(c.temps * 12 + i * 2)) * force;
    ctx.fillStyle = i % 2 ? '#ffffff' : '#7ff0ff';
    ctx.fillRect(Math.round(m.x + Math.cos(a) * r), Math.round(m.y + Math.sin(a) * r * 0.9), PIXEL, PIXEL);
  }
  ctx.restore();
}
