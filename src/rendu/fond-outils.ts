/* Outils communs aux couches du fond : colonnes en parallaxe, ligne d'horizon, tags sur les murs. */
import { ecrisTexte } from './police';
import { nuance } from './textures';
import { type Cadre } from './vue';

export const hasard = (n: number): number => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/** Ligne d'horizon à l'écran pour une couche de profondeur donnée (le sol du monde est vers y = 0). */
export const horizon = (c: Cadre, profondeur: number, y: number): number =>
  c.hauteur / 2 + (y + (c.sol ?? 0) - c.cam.y) * c.zoom * profondeur;

/**
 * Appelle `dessine` pour chaque colonne visible d'une couche : `i` numéro de colonne (stable), `x`
 * position du bord gauche à l'écran, `z` échelle de la couche (pixels par unité).
 */
export function colonnes(
  c: Cadre,
  profondeur: number,
  pas: number,
  dessine: (i: number, x: number, z: number) => void,
): void {
  const z = c.zoom * profondeur;
  const debut = Math.floor((c.cam.x * profondeur - c.largeur / 2 / z) / pas) - 2;
  const n = Math.ceil(c.largeur / (pas * z)) + 4;
  for (let i = debut; i < debut + n; i++) dessine(i, c.largeur / 2 + (i * pas - c.cam.x * profondeur) * z, z);
}

/** Rectangle aligné sur la grille des pixels. */
export function bloc(
  ctx: CanvasRenderingContext2D,
  couleur: string,
  x: number,
  y: number,
  l: number,
  h: number,
) {
  ctx.fillStyle = couleur;
  ctx.fillRect(Math.floor(x), Math.floor(y), Math.ceil(l), Math.ceil(h));
}

const MOTS = ['SK8', 'RIDE', 'MAT', 'CLEM', 'RORO', 'GNAR', 'FLIP', 'OLLIE', 'ZAP', 'KRU', 'GRIND', '8BIT'];

/** Tag bombé : mot en pixels, contour sombre et coulures. */
export function tag(c: Cadre, graine: number, x: number, y: number, z: number, couleurs: string[]): void {
  const mot = MOTS[Math.floor(hasard(graine) * MOTS.length)]!;
  const couleur = couleurs[Math.floor(hasard(graine + 1) * couleurs.length)]!;
  const k = Math.max(1, Math.round(z * (1.6 + hasard(graine + 2))));
  c.ctx.globalAlpha = 0.85;
  ecrisTexte(c.ctx, mot, x, y, k, couleur, 'gauche', nuance(couleur, -0.6));
  c.ctx.fillStyle = couleur;
  for (let d = 0; d < 3; d++) {
    const dx = x + hasard(graine + d * 7) * mot.length * 6 * k;
    c.ctx.fillRect(Math.floor(dx), Math.floor(y + 7 * k), k, Math.ceil(k * (2 + hasard(graine + d) * 5)));
  }
  c.ctx.globalAlpha = 1;
}

/** Fenêtres allumées au hasard sur une façade. */
export function fenetres(
  c: Cadre,
  graine: number,
  x: number,
  haut: number,
  l: number,
  h: number,
  z: number,
  couleur: string,
  part = 0.55,
): void {
  for (let fy = 12; fy < h - 10; fy += 16)
    for (let fx = 8; fx < l - 10; fx += 14) {
      if (hasard(graine * 31 + fy * 7 + fx) > part) continue;
      bloc(c.ctx, couleur, x + fx * z, haut + fy * z, 5 * z, 7 * z);
    }
}
