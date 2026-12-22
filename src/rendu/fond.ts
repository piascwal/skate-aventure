/* Fond en parallaxe : ciel en bandes tramées, astre, nuages ou étoiles, puis les couches propres à
   chaque lieu (fond-couches.ts), de la plus lointaine à la plus proche. Tout est généré : pas d'image. */
import { type Ambiance } from '../jeu/niveaux/types';
import { COUCHES } from './fond-couches';
import { hasard } from './fond-outils';
import { type Palette } from './palette';
import { hasardGraine } from './textures';
import { type Cadre } from './vue';

/** Taille d'un « gros pixel » du fond à l'écran. */
export const pixelFond = (c: Cadre): number => Math.max(2, Math.round(c.zoom * 2));

function ciel(c: Cadre, p: Palette): void {
  const h = c.hauteur / p.ciel.length;
  const k = pixelFond(c);
  p.ciel.forEach((couleur, i) => {
    c.ctx.fillStyle = couleur;
    c.ctx.fillRect(0, Math.floor(i * h), c.largeur, Math.ceil(h) + 1);
    const suivante = p.ciel[i + 1];
    if (!suivante) return;
    // trame en damier entre deux bandes : dégradé façon 8 bits
    c.ctx.fillStyle = suivante;
    const y0 = Math.floor((i + 1) * h - 2 * k);
    for (let r = 0; r < 2; r++)
      for (let x = (r % 2) * k; x < c.largeur; x += 2 * k) c.ctx.fillRect(x, y0 + r * k, k, k);
  });
}

function astre(c: Cadre, p: Palette): void {
  const k = pixelFond(c) * 2;
  const x = c.largeur * 0.78 - c.cam.x * c.zoom * 0.01;
  const y =
    c.hauteur * (p.nuit ? 0.16 : p.eau ? 0.16 : p.neige ? 0.18 : 0.4) -
    (c.cam.y - (c.sol ?? 0)) * c.zoom * 0.02;
  c.ctx.globalAlpha = 0.18;
  c.ctx.fillStyle = p.astre;
  disque(c.ctx, x, y, 7, k);
  c.ctx.globalAlpha = 1;
  disque(c.ctx, x, y, 4.2, k);
  if (p.nuit) {
    c.ctx.fillStyle = p.ciel[1]!;
    disque(c.ctx, x + k * 2, y - k, 3.4, k);
  }
}

function disque(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, k: number): void {
  for (let dy = -Math.floor(r); dy <= Math.floor(r); dy++) {
    const demi = Math.round(Math.sqrt(r * r - dy * dy));
    ctx.fillRect(Math.round(x - demi * k), Math.round(y + dy * k), demi * 2 * k, k);
  }
}

function etoilesCiel(c: Cadre): void {
  const r = hasardGraine(7);
  const k = pixelFond(c);
  for (let i = 0; i < 90; i++) {
    const x = (r() * c.largeur * 1.2 - c.cam.x * c.zoom * 0.02) % c.largeur;
    const y = r() * c.hauteur * 0.55;
    const scintille = Math.sin(c.temps * (1 + r() * 3) + i) > 0.6;
    c.ctx.fillStyle = scintille ? '#ffffff' : '#9aa6d8';
    c.ctx.fillRect(Math.floor(x < 0 ? x + c.largeur : x), Math.floor(y), k, k);
  }
}

function nuages(c: Cadre, couleur: string): void {
  const k = pixelFond(c) * 2;
  const r = hasardGraine(11);
  for (let i = 0; i < 7; i++) {
    const l = c.largeur * 1.6;
    const base = r() * l - (c.cam.x * c.zoom * 0.05 + c.temps * (4 + r() * 6) * k * 0.3);
    const x = (((base % l) + l) % l) - c.largeur * 0.3;
    const y = c.hauteur * (0.08 + r() * 0.3) - (c.cam.y - (c.sol ?? 0)) * c.zoom * 0.03;
    const n = 3 + Math.floor(r() * 3);
    c.ctx.globalAlpha = 0.85;
    for (let j = 0; j < n; j++) {
      c.ctx.fillStyle = couleur;
      const lb = (6 + r() * 6) * k;
      c.ctx.fillRect(Math.round(x + j * 4 * k), Math.round(y - (j % 2) * 2 * k), Math.round(lb), 3 * k);
    }
    c.ctx.globalAlpha = 0.35;
    c.ctx.fillStyle = '#000000';
    c.ctx.fillRect(Math.round(x), Math.round(y + 3 * k), n * 4 * k + 4 * k, k);
    c.ctx.globalAlpha = 1;
  }
}

/** `cielIllustre` peint le ciel de la banque s'il existe (il remplace alors le dégradé, les étoiles et les nuages). */
export function dessineFond(c: Cadre, p: Palette, ambiance: Ambiance, cielIllustre?: () => boolean): void {
  c.ctx.setTransform(1, 0, 0, 1, 0, 0);
  const illustre = cielIllustre?.() ?? false;
  if (!illustre) ciel(c, p);
  if (p.nuit && !illustre) etoilesCiel(c);
  if (ambiance !== 'hangar') astre(c, p);
  if (p.nuages && !illustre) nuages(c, p.nuages);
  COUCHES[ambiance](c, p);
}

/** Flocons devant tout (ambiance neige). */
export function dessineNeige(c: Cadre): void {
  c.ctx.setTransform(1, 0, 0, 1, 0, 0);
  c.ctx.fillStyle = '#ffffff';
  const k = Math.max(2, Math.round(c.zoom * 0.8));
  for (let i = 0; i < 110; i++) {
    const vitesse = 30 + hasard(i) * 50;
    const x = (hasard(i + 1) * c.largeur - c.cam.x * c.zoom * 0.8 + Math.sin(c.temps + i) * 20) % c.largeur;
    const y = (hasard(i + 2) * c.hauteur + c.temps * vitesse * c.zoom - c.cam.y * c.zoom * 0.8) % c.hauteur;
    const t = hasard(i + 3) < 0.2 ? k * 2 : k;
    c.ctx.fillRect(Math.floor(x < 0 ? x + c.largeur : x), Math.floor(y < 0 ? y + c.hauteur : y), t, t);
  }
}
