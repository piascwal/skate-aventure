/* La scène du contest, vue de profil comme la piste : plancher et plateaux portés par un échafaudage planté sur
   la place (tubes, croisillons, platines), bâches sous le plancher, garde-corps, et le public debout devant, vu de
   dos, plus bas que la rampe pour ne jamais cacher le skateur. Dessiné en code, en attendant les images. */
import { type Scene } from '../jeu/niveaux/types';
import { bloc, hasard } from './fond-outils';
import { type Palette } from './palette';
import { ecrisTexte } from './police';
import { nuance } from './textures';
import { type Cadre, repereMonde, visibleX } from './vue';

const TUBE = '#8c92b8';
const TUBE_OMBRE = '#4c4f7a';
const TRAVEE = 65;
const EPAISSEUR_PLANCHER = 10;
const BACHE = { haut: 14, hauteur: 26, largeur: 190 };
const BACHES = [
  { mot: 'CONTEST', fond: '#ff3a6a', encre: '#ffffff' },
  { mot: 'MONTPELLIER', fond: '#2a2f7a', encre: '#ffe14a' },
  { mot: 'SPINE RAMP', fond: '#18a8c8', encre: '#ffffff' },
];

function tube(c: Cadre, x0: number, y0: number, x1: number, y1: number, l = 3): void {
  const ctx = c.ctx;
  for (const [couleur, epaisseur, d] of [
    [TUBE_OMBRE, l, 0],
    [TUBE, l / 3, -l / 4],
  ] as const) {
    ctx.strokeStyle = couleur;
    ctx.lineWidth = epaisseur;
    ctx.beginPath();
    ctx.moveTo(x0 + d, y0);
    ctx.lineTo(x1 + d, y1);
    ctx.stroke();
  }
}

/** Échafaudage de `haut` à `bas` : montants réguliers, traverses, un croisillon par travée. */
function echafaudage(c: Cadre, x0: number, x1: number, haut: number, bas: number): void {
  const n = Math.max(1, Math.round((x1 - x0) / TRAVEE));
  const pas = (x1 - x0) / n;
  const etages = Math.max(1, Math.round((bas - haut) / TRAVEE));
  const h = (bas - haut) / etages;
  for (let e = 0; e < etages; e++) {
    const y = haut + e * h;
    for (let i = 0; i < n; i++) {
      const x = x0 + i * pas;
      if ((i + e) % 2) tube(c, x, y, x + pas, y + h, 2);
      else tube(c, x + pas, y, x, y + h, 2);
    }
    tube(c, x0, y + h - 2, x1, y + h - 2);
  }
  for (let i = 0; i <= n; i++) {
    const x = Math.min(x1 - 2, Math.max(x0 + 2, x0 + i * pas));
    tube(c, x, haut, x, bas, 4);
    bloc(c.ctx, TUBE_OMBRE, x - 5, bas - 3, 10, 3);
  }
}

function plancher(c: Cadre, x0: number, x1: number, y: number, p: Palette): void {
  bloc(c.ctx, p.trait, x0, y, x1 - x0, EPAISSEUR_PLANCHER);
  bloc(c.ctx, nuance(p.module, -0.35), x0, y + 1, x1 - x0, EPAISSEUR_PLANCHER - 3);
  bloc(c.ctx, nuance(p.module, -0.1), x0, y + 1, x1 - x0, 2);
}

function baches(c: Cadre, s: Scene): void {
  const n = Math.floor((s.x1 - s.x0) / BACHE.largeur);
  const marge = (s.x1 - s.x0 - n * BACHE.largeur) / 2;
  for (let i = 0; i < n; i++) {
    const b = BACHES[i % BACHES.length]!;
    const x = s.x0 + marge + i * BACHE.largeur;
    const y = s.plancher + BACHE.haut;
    bloc(c.ctx, nuance(b.fond, -0.45), x + 3, y, BACHE.largeur - 6, BACHE.hauteur);
    bloc(c.ctx, b.fond, x + 4, y + 1, BACHE.largeur - 8, BACHE.hauteur - 4);
    ecrisTexte(c.ctx, b.mot, x + BACHE.largeur / 2, y + 6, 1.8, b.encre, 'centre', null);
  }
}

/** Garde-corps d'un plateau, derrière la piste : une bâche sombre tendue, qui ne ressemble pas à une barre. */
function gardeCorps(c: Cadre, x0: number, x1: number, y: number): void {
  bloc(c.ctx, '#17153a', x0, y - 46, x1 - x0, 46);
  bloc(c.ctx, '#262258', x0 + 2, y - 44, x1 - x0 - 4, 40);
  bloc(c.ctx, '#3c3780', x0 + 2, y - 44, x1 - x0 - 4, 2);
  for (let x = x0; x < x1; x += 52) bloc(c.ctx, '#17153a', x, y - 46, 3, 46);
}

/** L'arête du spine : pleine entre les deux courbes, coiffée de ses deux copings. */
function spine(c: Cadre, s: Scene, p: Palette): void {
  const { x0, x1, y } = s.spine;
  bloc(c.ctx, nuance(p.module, -0.3), x0, y, x1 - x0, s.plancher - y);
  bloc(c.ctx, p.trait, x0 - 2, y - 2, x1 - x0 + 4, 7);
  bloc(c.ctx, '#c8ccd8', x0 - 1, y - 1, x1 - x0 + 2, 4);
}

/** Tout ce qui porte la rampe : dessiné avant elle. */
export function dessineScene(c: Cadre, s: Scene, p: Palette): void {
  repereMonde(c);
  bloc(c.ctx, '#2a2850', s.x0 - 2000, s.place, s.x1 - s.x0 + 4000, 600);
  bloc(c.ctx, '#4a4678', s.x0 - 2000, s.place, s.x1 - s.x0 + 4000, 3);
  echafaudage(c, s.x0, s.x1, s.plancher + EPAISSEUR_PLANCHER, s.place);
  for (const q of s.plateaux) {
    echafaudage(c, q.x0, q.x1, q.y + EPAISSEUR_PLANCHER, s.plancher);
    plancher(c, q.x0, q.x1, q.y + 2, p);
    gardeCorps(c, q.x0 + 4, q.x1 - 4, q.y);
  }
  plancher(c, s.x0, s.x1, s.plancher + 2, p);
  baches(c, s);
  spine(c, s, p);
}

/** écart entre deux têtes, et hauteur de la première rangée sous le plancher de la scène */
const ECART_TETES = 21;
const RANGS = [
  { y: 48, couleur: '#3d3474', parallaxe: 1 },
  { y: 74, couleur: '#1d1942', parallaxe: 1.12 },
];
const PEAUX = ['#a8705e', '#c88a70', '#7a4a48', '#d8a088'];

/** Un spectateur de dos : épaules, tête, et selon l'envie les bras levés ou un téléphone allumé. */
function deDos(c: Cadre, x: number, y: number, n: number, couleur: string, ferveur: number): void {
  const ctx = c.ctx;
  const envie = ferveur * (0.6 + hasard(n + 3) * 0.7);
  const saut = Math.abs(Math.sin(c.temps * (5 + hasard(n) * 3) + n)) * (1 + envie * 9);
  const h = y + hasard(n + 1) * 8 - saut;
  const habit = nuance(couleur, hasard(n + 2) * 0.22);
  bloc(ctx, habit, x - 10, h + 12, 20, 60);
  bloc(ctx, nuance(habit, 0.35), x - 10, h + 12, 20, 2);
  bloc(ctx, couleur, x - 5, h, 10, 11);
  bloc(ctx, nuance(couleur, 0.45), x - 5, h, 10, 2);
  if (envie > 0.45) {
    bloc(ctx, habit, x - 13, h - 8, 4, 24);
    bloc(ctx, habit, x + 9, h - 8, 4, 24);
    const peau = nuance(PEAUX[Math.floor(hasard(n + 6) * PEAUX.length)]!, -0.35);
    bloc(ctx, peau, x - 13, h - 12, 4, 5);
    bloc(ctx, peau, x + 9, h - 12, 4, 5);
  } else if (hasard(n + 5) < 0.16) {
    bloc(ctx, habit, x + 6, h - 2, 4, 18);
    bloc(ctx, '#0e0c22', x + 3, h - 11, 9, 10);
    bloc(ctx, '#bfe8ff', x + 4, h - 10, 7, 8);
  }
}

/** Le public devant la scène, sur la place : dessiné après le skateur, toujours sous le fond de la rampe. */
export function dessinePublicDevant(c: Cadre, s: Scene, p: Palette, ferveur: number): void {
  for (const [rang, r] of RANGS.entries()) {
    const z = c.zoom * r.parallaxe;
    // les rangées défilent plus ou moins vite, mais restent accrochées à la hauteur de la scène
    const dy = c.hauteur / 2 - c.cam.y * c.zoom;
    c.ctx.setTransform(z, 0, 0, c.zoom, c.largeur / 2 - c.cam.x * z, dy);
    const [x0, x1] = visibleX(c, 40);
    for (let i = Math.floor(x0 / ECART_TETES); i * ECART_TETES < x1; i++) {
      const n = i * 7 + rang * 131;
      const x = i * ECART_TETES + hasard(n) * 9 + rang * 10;
      deDos(c, x, s.plancher + r.y, n, r.couleur, p.nuit ? ferveur : ferveur * 0.9);
    }
  }
  repereMonde(c);
}
