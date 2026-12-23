/* Ce que partagent les morceaux de la page de leur vidéo : couleurs, boîtes, nombres et rebond d'entrée. */
import { type Calque } from './clip';

export const BLANC = '#fff2d6';
export const NUIT = '#1a1a24';
export const ROUGE = '#ff4a3c';
export const OR = '#ffd84a';

export type Boite = readonly [x: number, y: number, l: number, h: number];

export function boite(c: Calque, couleur: string, [x, y, l, h]: Boite): void {
  c.ctx.fillStyle = couleur;
  c.ctx.fillRect(x, y, l, h);
}

export const MILLION = 1e6;
/** 21400 → « 21 400 », 9800000 → « 9,8 M » */
export const nombre = (n: number): string =>
  n >= MILLION
    ? `${(Math.floor(n / (MILLION / 10)) / 10).toFixed(1).replace('.0', '').replace('.', ',')} M`
    : String(n).replace(/\B(?=(\d{3})+$)/g, ' ');

export const GRIS = '#a89fc0';
export const FOND = '#221d30';
export const LIGNE = '#3a3350';
export const ENTREE = 0.3;
/** petit rebond d'entrée : 0 hors champ, 1 en place */
export const surgit = (u: number): number => (u >= 1 ? 1 : 1 + 2.7 * (u - 1) ** 3 + 1.7 * (u - 1) ** 2);
