/* La foule du contest, serrée comme sur les photos : derrière la rampe, un tapis de têtes de face éclairées par
   les projecteurs ; devant, le public vu de dos, qui lève les bras ou filme. Les rangées de derrière sont peintes une
   fois sur des bandes répétées (des centaines de têtes pour quelques images à dessiner). */
import { type Scene } from '../jeu/niveaux/types';
import { type CouchesIllustrees, bloc, hasard } from './fond-outils';
import { graine } from './scene-contest';
import { nuance as calculeNuance } from './textures';
import { type Cadre, repereMonde, visibleX } from './vue';

const PEAUX = ['#d8a488', '#b87c64', '#8a5a4c', '#e4b89c', '#6a443e'];
const CHEVEUX = ['#1c1418', '#3a2620', '#5a3c28', '#10101a', '#8a6a44'];
const HABITS = ['#3a3e58', '#5a2c38', '#24465a', '#6a6a78', '#2c2c3a', '#7a5a34', '#8a8c9c', '#30503c'];

/** une bande : LARGEUR × HAUTEUR pixels d'art, répétée le long d'une rangée */
const BANDE = { largeur: 240, hauteur: 26, tetes: 26, modeles: 4 };
const choix = (liste: readonly string[], n: number): string => liste[Math.floor(hasard(n) * liste.length)]!;

/** Couleurs déjà calculées : les mêmes reviennent pour chaque spectateur, à chaque image. */
const couleurs = new Map<string, string>();

function nuance(couleur: string, k: number): string {
  const cle = couleur + k;
  let r = couleurs.get(cle);
  if (!r) couleurs.set(cle, (r = calculeNuance(couleur, k)));
  return r;
}

let bandes: HTMLCanvasElement[] | null = null;

function peintBande(m: number): HTMLCanvasElement {
  const toile = document.createElement('canvas');
  toile.width = BANDE.largeur;
  toile.height = BANDE.hauteur;
  const ctx = toile.getContext('2d')!;
  for (let i = 0; i < BANDE.tetes; i++) {
    const n = m * 613 + i * 17;
    const x = Math.round((i / BANDE.tetes) * BANDE.largeur + hasard(n) * 4);
    const y = 3 + Math.floor(hasard(n + 1) * 6);
    bloc(ctx, choix(HABITS, n + 2), x, y + 7, 10, BANDE.hauteur);
    bloc(ctx, choix(PEAUX, n + 3), x + 2, y, 6, 8);
    bloc(ctx, choix(CHEVEUX, n + 4), x + 2, y - 1, 6, 3);
    if (hasard(n + 5) < 0.3) bloc(ctx, choix(CHEVEUX, n + 6), x + 1, y + 1, 1, 6);
  }
  return toile;
}

/** Rangées derrière la rampe, de la plus lointaine (petite, sombre) à la barrière. */
const RANGEES = 9;

/** `base` : bas de la foule à l'écran ; `gauche` : abscisse à l'écran d'un point fixe de la couche. */
export function fouleDerriere(c: Cadre, base: number, gauche: number, z: number): void {
  bandes ??= Array.from({ length: BANDE.modeles }, (_, m) => peintBande(m));
  const ctx = c.ctx;
  for (let r = 0; r < RANGEES; r++) {
    const k = r / (RANGEES - 1);
    const taille = z * (0.62 + 0.38 * k);
    const l = BANDE.largeur * taille;
    const h = BANDE.hauteur * taille;
    // les rangées du fond se resserrent
    const y = base - (150 * (1 - k) ** 0.8 + 22) * z;
    const x0 = gauche + hasard(r + 5) * l;
    const debut = Math.floor(-x0 / l);
    for (let i = debut; x0 + i * l < c.largeur; i++) {
      const m = Math.floor(hasard(i * 3 + r * 11) * BANDE.modeles);
      const saut = Math.max(0, Math.sin(c.temps * 5 + i * 2 + r * 1.7)) * 2 * z;
      ctx.drawImage(bandes[m]!, Math.round(x0 + i * l), Math.round(y - saut), Math.ceil(l), Math.ceil(h));
    }
    // le fond de la foule se perd dans la nuit
    ctx.fillStyle = `rgba(8,9,20,${0.2 + 0.25 * (1 - k)})`;
    ctx.fillRect(0, Math.round(y), c.largeur, Math.ceil(h));
  }
  flashs(c, base, gauche, z);
}

/** Flashs des téléphones dans la foule. */
export function flashs(c: Cadre, base: number, gauche: number, z: number): void {
  const t = Math.floor(c.temps * 5);
  for (let i = 0; i < 3; i++) {
    const x = (((hasard(t + i * 9) * c.largeur * 1.3 + gauche) % c.largeur) + c.largeur) % c.largeur;
    bloc(c.ctx, '#ffffff', x, base - (30 + hasard(t + i) * 130) * z, 4 * z, 4 * z);
  }
}

/** écart entre deux têtes du public de devant ; rangées sous le plancher de la scène */
const ECART = 19;
const RANGS = [
  { y: 50, ombre: -0.25, parallaxe: 1 },
  { y: 68, ombre: -0.5, parallaxe: 1.07 },
  { y: 86, ombre: -0.72, parallaxe: 1.15 },
];

/** Un spectateur de dos, liseré par la lumière de la rampe ; selon l'envie, bras levés ou téléphone. */
function deDos(c: Cadre, x: number, y: number, n: number, ombre: number, ferveur: number): void {
  const ctx = c.ctx;
  const envie = ferveur * (0.4 + hasard(n + 3) * 0.9);
  const saut = Math.abs(Math.sin(c.temps * (5 + hasard(n) * 3) + n)) * (1 + envie * 7);
  const h = y + hasard(n + 1) * 9 - saut;
  const habit = nuance(choix(HABITS, n + 2), ombre);
  const tete = nuance(choix(CHEVEUX, n + 4), ombre / 2);
  const peau = nuance(choix(PEAUX, n + 6), ombre - 0.1);
  const demi = 8 + Math.floor(hasard(n + 7) * 3);
  bloc(ctx, habit, x - demi + 2, h + 12, demi * 2 - 4, 3);
  bloc(ctx, habit, x - demi, h + 14, demi * 2, 70);
  bloc(ctx, nuance(habit, 0.35), x - demi + 2, h + 12, demi * 2 - 4, 1);
  bloc(ctx, peau, x - 3, h + 9, 6, 4);
  bloc(ctx, tete, x - 5, h + 1, 10, 9);
  bloc(ctx, tete, x - 4, h, 8, 11);
  bloc(ctx, nuance(tete, 0.4), x - 3, h, 6, 1);
  if (envie > 0.75) {
    for (const cote of [-1, 1]) {
      const bx = x + cote * (demi + 1) - 1.5;
      bloc(ctx, habit, bx, h, 3, 18);
      bloc(ctx, peau, bx, h - 4, 3, 5);
    }
  } else if (hasard(n + 5) < 0.12) {
    bloc(ctx, habit, x + 6, h - 1, 3, 17);
    bloc(ctx, '#05050a', x + 3, h - 10, 9, 10);
    bloc(ctx, '#a8d4f0', x + 4, h - 9, 7, 8);
  }
}

/** foule de dos illustrée : haut des têtes sous le plancher (u), hauteur de l'image sous ce niveau (pixels) */
const DE_DOS = { y: 52, corps: 66, parallaxe: 1.07, saut: 4 };

/** Le public de dos de la banque, qui sautille avec la ferveur ; faux si l'image n'existe pas. */
function deDosIllustre(c: Cadre, haut: number, ferveur: number, banque?: CouchesIllustrees): boolean {
  c.ctx.setTransform(1, 0, 0, 1, 0, 0);
  const saut = Math.abs(Math.sin(c.temps * 6)) * ferveur * DE_DOS.saut;
  const bas = haut + DE_DOS.y * c.zoom + DE_DOS.corps - saut;
  if (!banque?.bande('public', DE_DOS.parallaxe, bas)) return false;
  bloc(c.ctx, '#08080f', 0, Math.round(bas), c.largeur, c.hauteur);
  return true;
}

/** Le public devant la scène, sur la place : après le skateur, toujours sous le fond de la rampe. */
export function dessinePublicDevant(c: Cadre, s: Scene, ferveur: number, banque?: CouchesIllustrees): void {
  const dy = c.hauteur / 2 - c.cam.y * c.zoom;
  // rien à dessiner quand la scène est sous le bas de l'écran
  if (dy + (s.plancher + 30) * c.zoom > c.hauteur) return;
  if (deDosIllustre(c, dy + s.plancher * c.zoom, ferveur, banque)) return repereMonde(c);
  RANGS.forEach((r, rang) => {
    const z = c.zoom * r.parallaxe;
    c.ctx.setTransform(z, 0, 0, c.zoom, c.largeur / 2 - c.cam.x * z, dy);
    const [x0, x1] = visibleX(c, 30);
    for (let i = Math.floor(x0 / ECART); i * ECART < x1; i++) {
      const n = graine(i, rang);
      deDos(c, i * ECART + hasard(n) * 8, s.plancher + r.y, n, r.ombre, ferveur);
    }
  });
  repereMonde(c);
}
