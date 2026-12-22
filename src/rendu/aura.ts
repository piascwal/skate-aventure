/* Effet « en feu » sur le skateur (jauge du public pleine) : une aura de flammes en gros pixels qui lèche
   sa silhouette, plus haute et plus vive au début, et des braises qui montent. Dessinée derrière lui. */
import { centre } from '../jeu/interactions';
import { type Partie } from '../jeu/partie';
import { HAUTEUR_SKATEUR, JEU } from '../jeu/reglages';
import { type Cadre, repereMonde } from './vue';

/** taille d'un pixel de flamme (unités du monde) */
const PIXEL = 2;
const LANGUES = 9;
const LARGEUR = 46;
/** couleurs du bord vers le cœur */
const COULEURS = ['#7a1410', '#e0381e', '#ff8a1a', '#ffe060'];
const BRAISES = 7;

const bruit = (n: number) => {
  const s = Math.sin(n * 127.1) * 43758.5;
  return s - Math.floor(s);
};

/** Une langue de flamme : une colonne qui ondule, plus étroite en haut, de plus en plus claire vers le cœur. */
function langue(ctx: CanvasRenderingContext2D, x: number, bas: number, haut: number, couche: number): void {
  ctx.fillStyle = COULEURS[couche]!;
  const largeur = (6 - couche * 1.4) * PIXEL;
  for (let y = bas; y > bas - haut; y -= PIXEL) {
    const f = (bas - y) / haut;
    const l = Math.max(PIXEL, Math.round((largeur * (1 - f)) / PIXEL) * PIXEL);
    ctx.fillRect(Math.round((x - l / 2) / PIXEL) * PIXEL, Math.round(y / PIXEL) * PIXEL, l, PIXEL);
  }
}

export function dessineAura(c: Cadre, p: Partie): void {
  const feu = p.skateur.tricks.enFeu;
  if (feu <= 0) return;
  repereMonde(c);
  const ctx = c.ctx;
  const m = centre(p);
  const bas = m.y + HAUTEUR_SKATEUR / 2;
  // plus fort au début du feu, et il faiblit dans la dernière seconde
  const force = Math.min(1, feu) * (1 + 0.4 * Math.max(0, feu - (JEU.dureeFeu - 1)));
  for (let couche = 0; couche < COULEURS.length; couche++)
    for (let i = 0; i < LANGUES; i++) {
      const x = m.x - LARGEUR / 2 + (i / (LANGUES - 1)) * LARGEUR;
      const bord = 1 - Math.abs(i / (LANGUES - 1) - 0.5) * 1.4;
      const onde = 0.75 + 0.25 * Math.sin(c.temps * 14 + i * 1.9 + couche);
      const haut = HAUTEUR_SKATEUR * 1.7 * bord * onde * force * (1 - couche * 0.2);
      langue(ctx, x, bas, haut, couche);
    }
  for (let i = 0; i < BRAISES; i++) {
    const t = (c.temps * 0.9 + bruit(i)) % 1;
    const x = m.x + (bruit(i + 9) - 0.5) * LARGEUR * 1.3 + Math.sin(c.temps * 6 + i) * 3;
    const y = bas - t * HAUTEUR_SKATEUR * 2;
    ctx.globalAlpha = 1 - t;
    ctx.fillStyle = COULEURS[2 + (i % 2)]!;
    ctx.fillRect(Math.round(x), Math.round(y), PIXEL, PIXEL);
  }
  ctx.globalAlpha = 1;
}
