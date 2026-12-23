/* Couches du fond du contest, place Georges-Frêche à Montpellier, la nuit (d'après les photos) : la ville sombre,
   l'hôtel de ville (une grande façade de verre bleu nuit, son hall éclairé), les galeries basses et les arbres de
   chaque côté de la place, la foule serrée derrière la scène, le portique arrière et ses projecteurs, le jury. */
import { bloc, colonnes, fenetres, hasard, horizon } from './fond-outils';
import { fouleDerriere } from './foule';
import { type Palette } from './palette';
import { ecrisTexte } from './police';
import { lampes, treillis } from './scene-contest';
import { nuance } from './textures';
import { type Cadre } from './vue';

/** milieu de la rampe dans le monde : la mairie et le jury sont centrés derrière le spine */
export const MILIEU = 535;

/** Abscisse à l'écran d'un point du monde vu dans une couche de profondeur donnée. */
const ecranX = (c: Cadre, x: number, prof: number): number => c.largeur / 2 + (x - c.cam.x) * c.zoom * prof;

export function immeubles(c: Cadre, p: Palette): void {
  const base = horizon(c, 0.14, 120);
  colonnes(c, 0.14, 170, (i, x, z) => {
    const h = 260 + hasard(i + 4) * 260;
    bloc(c.ctx, p.loin, x, base - h * z, 172 * z, c.hauteur);
    bloc(c.ctx, nuance(p.loin, 0.14), x, base - h * z, 172 * z, 5 * z);
    fenetres(c, i, x, base - h * z, 160, h, z, nuance(p.fenetre, -0.35), 0.07);
  });
}

const MAIRIE = { prof: 0.26, largeur: 1150, hauteur: 900, travees: 18, etages: 13 };
const BLEUS = ['#16275c', '#1a2e6a', '#122050', '#1f3678'];

/** Panneau de verre d'une travée : plus clair dans le renfoncement du milieu, quelques bureaux allumés. */
function panneau(
  c: Cadre,
  p: Palette,
  i: number,
  e: number,
  x: number,
  y: number,
  l: number,
  h: number,
): void {
  const n = i * 31 + e * 7;
  const creux = i >= 5 && i < 13 && e >= 7;
  const bleu = nuance(BLEUS[Math.floor(hasard(n) * BLEUS.length)]!, creux ? 0.12 : 0);
  bloc(c.ctx, bleu, x, y, l + 1, h + 1);
  bloc(c.ctx, nuance(bleu, 0.2), x, y, l + 1, Math.max(1, h * 0.1));
  bloc(c.ctx, nuance(bleu, -0.3), x, y, Math.max(1, l * 0.08), h + 1);
  if (hasard(n + 2) < 0.06) bloc(c.ctx, nuance(p.fenetre, -0.1), x + l * 0.2, y + h * 0.3, l * 0.7, h * 0.4);
}

/** L'hôtel de ville : grande façade de verre bleu, bande bleue au premier étage, hall éclairé, son nom. */
export function mairie(c: Cadre, p: Palette): void {
  const z = c.zoom * MAIRIE.prof;
  const base = horizon(c, MAIRIE.prof, 120);
  const x0 = ecranX(c, MILIEU, MAIRIE.prof) - (MAIRIE.largeur / 2) * z;
  const haut = base - MAIRIE.hauteur * z;
  const l = (MAIRIE.largeur / MAIRIE.travees) * z;
  const h = (MAIRIE.hauteur / MAIRIE.etages) * z;
  for (let e = 0; e < MAIRIE.etages; e++)
    for (let i = 0; i < MAIRIE.travees; i++) panneau(c, p, i, e, x0 + i * l, haut + e * h, l, h);
  bloc(c.ctx, '#2f7cff', x0 + 5 * l, haut + 9 * h, 8 * l, h * 0.8);
  bloc(c.ctx, '#7ab4ff', x0 + 5 * l, haut + 9 * h, 8 * l, Math.max(1, h * 0.15));
  bloc(c.ctx, '#e8d8a0', x0 + 5 * l, haut + 11 * h, 8 * l, 2 * h);
  for (let i = 0; i <= 16; i++)
    bloc(c.ctx, '#6a6a5a', x0 + (5 + i / 2) * l, haut + 11 * h, Math.max(1, 5 * z), 2 * h);
  ecrisTexte(
    c.ctx,
    'HÔTEL DE VILLE',
    x0 + 9 * l,
    haut + 10.1 * h,
    Math.max(1, Math.round(5 * z)),
    '#e8f0ff',
    'centre',
    null,
  );
  bloc(c.ctx, '#3c5cb0', x0, haut - 2 * z, MAIRIE.largeur * z, Math.max(1, 5 * z));
}

/** Les galeries basses de chaque côté de la place, éclairées de l'intérieur, et les arbres derrière. */
export function galeries(c: Cadre, p: Palette): void {
  const base = horizon(c, 0.4, 100);
  const z = c.zoom * 0.4;
  const demi = 640;
  colonnes(c, 0.4, 130, (i, x) => {
    const monde = i * 130 - MILIEU * 0.4;
    if (Math.abs(monde + 65) < demi - 130) return;
    const h = 250 + hasard(i) * 60;
    bloc(c.ctx, '#0b1220', x + 58 * z, base - h * z, 12 * z, h * z);
    bloc(c.ctx, '#0e1a22', x - 10 * z, base - (h + 70) * z, 150 * z, 90 * z);
    bloc(c.ctx, '#142630', x + 14 * z, base - (h + 92) * z, 96 * z, 40 * z);
    bloc(c.ctx, p.proche, x, base - 190 * z, 131 * z, 400 * z);
    bloc(c.ctx, '#5a5a6e', x, base - 196 * z, 131 * z, 12 * z);
    bloc(c.ctx, '#747488', x, base - 104 * z, 131 * z, 10 * z);
    bloc(c.ctx, '#4a2c1c', x + 14 * z, base - 172 * z, 44 * z, 56 * z);
    bloc(c.ctx, hasard(i + 3) < 0.6 ? '#e8a850' : '#3a2a28', x + 70 * z, base - 172 * z, 44 * z, 56 * z);
    bloc(c.ctx, '#8a6038', x + 10 * z, base - 82 * z, 110 * z, 60 * z);
  });
}

export const PROF_FOULE = 0.72;

/** Le jury sur son estrade noire, au milieu de la foule, juste derrière le spine. */
export function jury(c: Cadre): void {
  const z = c.zoom * PROF_FOULE;
  const x = ecranX(c, MILIEU, PROF_FOULE);
  const pied = horizon(c, PROF_FOULE, 30) - 158 * z;
  bloc(c.ctx, '#0d0d16', x - 74 * z, pied, 148 * z, 180 * z);
  for (let j = 0; j < 3; j++) {
    const jx = x + (-46 + j * 46) * z;
    const hoche = Math.round(Math.sin(c.temps * 2 + j * 2)) * z;
    bloc(c.ctx, ['#8a8c9c', '#24465a', '#7a5a34'][j]!, jx - 11 * z, pied - 20 * z, 22 * z, 22 * z);
    bloc(c.ctx, ['#d8a488', '#8a5a4c', '#e4b89c'][j]!, jx - 6 * z, pied - 34 * z + hoche, 12 * z, 15 * z);
    bloc(c.ctx, '#1c1418', jx - 7 * z, pied - 37 * z + hoche, 14 * z, 6 * z);
  }
  bloc(c.ctx, '#1a1a28', x - 74 * z, pied - 4 * z, 148 * z, 26 * z);
  bloc(c.ctx, '#c42a3c', x - 74 * z, pied - 6 * z, 148 * z, 3 * z);
  ecrisTexte(c.ctx, 'JURY', x, pied + 3 * z, Math.max(1, Math.round(1.8 * z)), '#ffffff', 'centre', null);
}

/** Le portique arrière : deux poteaux et une poutre en treillis, avec la rangée de projecteurs. */
export function portiqueArriere(c: Cadre): void {
  const prof = 0.8;
  const u = c.zoom * prof;
  const demi = 700 * u;
  const x = ecranX(c, MILIEU, prof);
  const base = horizon(c, prof, 40);
  const haut = base - 285 * u;
  for (const px of [x - demi, x + demi - 14 * u]) treillis(c, px, haut, 14 * u, 285 * u);
  treillis(c, x - demi, haut, 2 * demi, 14 * u);
  lampes(c, x - demi, haut + 17 * u, 2 * demi, 15, u);
}

export function contest(c: Cadre, p: Palette): void {
  immeubles(c, p);
  mairie(c, p);
  galeries(c, p);
  const z = c.zoom * PROF_FOULE;
  const base = horizon(c, PROF_FOULE, 40);
  bloc(c.ctx, '#0a0a14', 0, base - 165 * z, c.largeur, c.hauteur);
  fouleDerriere(c, base, ecranX(c, 0, PROF_FOULE), z);
  jury(c);
  portiqueArriere(c);
}
