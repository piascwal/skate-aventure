/* Couches du fond du contest, place Georges-Frêche à Montpellier, à la nuit tombante : les immeubles de Port
   Marianne, l'hôtel de ville (un grand cube bleu nuit de verre et d'acier, percé de vides où l'on voit le
   ciel), les palmiers et les tours de projecteurs, puis la tribune pleine derrière la scène avec le jury. */
import { bloc, colonnes, fenetres, hasard, horizon } from './fond-outils';
import { type Palette } from './palette';
import { ecrisTexte } from './police';
import { nuance } from './textures';
import { type Cadre } from './vue';

/** milieu de la rampe dans le monde : la mairie et le jury sont centrés derrière le spine */
const MILIEU = 535;
const PUBLIC = ['#c84a68', '#3a88b8', '#d8b04a', '#b8b8d8', '#6aa858', '#c87840', '#9468b8'];

/** Abscisse à l'écran d'un point du monde vu dans une couche de profondeur donnée. */
const ecranX = (c: Cadre, x: number, prof: number): number =>
  c.largeur / 2 + (x - MILIEU) * c.zoom * prof - (c.cam.x - MILIEU) * c.zoom * prof;

function immeubles(c: Cadre, p: Palette): void {
  const base = horizon(c, 0.14, 120);
  colonnes(c, 0.14, 150, (i, x, z) => {
    const h = 260 + hasard(i + 4) * 330;
    bloc(c.ctx, p.loin, x, base - h * z, 132 * z, c.hauteur);
    bloc(c.ctx, nuance(p.loin, 0.18), x, base - h * z, 132 * z, 5 * z);
    for (let e = 34; e < h; e += 34)
      bloc(c.ctx, nuance(p.loin, -0.25), x, base - (h - e) * z, 132 * z, 3 * z);
    fenetres(c, i, x, base - h * z, 132, h, z, nuance(p.fenetre, -0.15), 0.16);
  });
}

const MAIRIE = { prof: 0.24, largeur: 1240, hauteur: 1010, colonnes: 20, etages: 12 };
/** vides percés dans le cube, en colonnes et en étages : [colonne, étage du haut, largeur, hauteur] */
const VIDES: readonly [number, number, number, number][] = [
  [3, 2, 5, 3],
  [11, 1, 6, 4],
  [7, 7, 6, 5],
];

const dansUnVide = (col: number, et: number): boolean =>
  VIDES.some(([a, b, l, h]) => col >= a && col < a + l && et >= b && et < b + h);

/** L'hôtel de ville : façade de panneaux bleus, vides ouverts sur le ciel, bandeau de panneaux solaires. */
function mairie(c: Cadre, p: Palette): void {
  const z = c.zoom * MAIRIE.prof;
  const base = horizon(c, MAIRIE.prof, 130);
  const x0 = ecranX(c, MILIEU, MAIRIE.prof) - (MAIRIE.largeur / 2) * z;
  const haut = base - MAIRIE.hauteur * z;
  const lp = (MAIRIE.largeur / MAIRIE.colonnes) * z;
  const hp = (MAIRIE.hauteur / MAIRIE.etages) * z;
  for (let e = 0; e < MAIRIE.etages; e++)
    for (let i = 0; i < MAIRIE.colonnes; i++) {
      const x = x0 + i * lp;
      const y = haut + e * hp;
      if (dansUnVide(i, e)) {
        // sous le plafond et contre le bord gauche du vide, l'épaisseur du bâtiment
        if (!dansUnVide(i, e - 1)) bloc(c.ctx, '#0c1238', x, y, lp + 1, hp * 0.35);
        if (!dansUnVide(i - 1, e)) bloc(c.ctx, '#16205a', x, y, lp * 0.4, hp + 1);
        continue;
      }
      const n = i * 31 + e * 7;
      const bleu = ['#1c3a94', '#2348aa', '#18307e', '#2c5abc'][Math.floor(hasard(n) * 4)]!;
      bloc(c.ctx, bleu, x, y, lp + 1, hp + 1);
      bloc(c.ctx, nuance(bleu, 0.22), x, y, lp + 1, Math.max(1, 4 * z));
      if (hasard(n + 2) < 0.24) bloc(c.ctx, p.fenetre, x + lp * 0.2, y + hp * 0.35, lp * 0.6, hp * 0.35);
      else bloc(c.ctx, nuance(bleu, -0.25), x + lp * 0.15, y + hp * 0.3, lp * 0.7, hp * 0.45);
    }
  bloc(c.ctx, '#0e1440', x0 - 8 * z, haut - 22 * z, (MAIRIE.largeur + 16) * z, 24 * z);
  bloc(c.ctx, '#5a86e0', x0 - 8 * z, haut - 24 * z, (MAIRIE.largeur + 16) * z, Math.max(1, 4 * z));
}

function palmiers(c: Cadre): void {
  const base = horizon(c, 0.36, 130);
  colonnes(c, 0.36, 330, (i, x, z) => {
    const h = (300 + hasard(i) * 90) * z;
    bloc(c.ctx, '#2a2048', x, base - h, 11 * z, h);
    for (const [dx, dy, l] of [
      [-52, 8, 50],
      [-36, -10, 44],
      [-4, -20, 20],
      [18, -10, 44],
      [14, 8, 50],
    ] as const)
      bloc(c.ctx, dy < 0 ? '#2e5a5e' : '#1e4048', x + dx * z, base - h + dy * z, l * z, 11 * z);
  });
}

/** Tours de projecteurs, et leurs faisceaux qui se croisent sur la rampe. */
function projecteurs(c: Cadre): void {
  const base = horizon(c, 0.5, 130);
  const z = c.zoom * 0.5;
  for (const [n, dx] of [-900, -330, 330, 900].entries()) {
    const x = ecranX(c, MILIEU + dx, 0.5);
    const haut = base - 560 * z;
    const vise = x - Math.sign(dx) * (260 + Math.sin(c.temps * 0.6 + n) * 90) * z;
    c.ctx.globalAlpha = 0.1;
    c.ctx.fillStyle = n % 2 ? '#ffd8f0' : '#c8ecff';
    c.ctx.beginPath();
    c.ctx.moveTo(x - 14 * z, haut);
    c.ctx.lineTo(x + 14 * z, haut);
    c.ctx.lineTo(vise + 150 * z, base);
    c.ctx.lineTo(vise - 150 * z, base);
    c.ctx.fill();
    c.ctx.globalAlpha = 1;
    bloc(c.ctx, '#17163a', x - 9 * z, haut, 5 * z, 560 * z);
    bloc(c.ctx, '#17163a', x + 4 * z, haut, 5 * z, 560 * z);
    for (let e = 0; e < 560; e += 28) bloc(c.ctx, '#17163a', x - 9 * z, haut + e * z, 18 * z, 4 * z);
    bloc(c.ctx, '#0e0c22', x - 34 * z, haut - 30 * z, 68 * z, 34 * z);
    for (let l = 0; l < 6; l++)
      bloc(
        c.ctx,
        '#fff8e0',
        x + (-29 + (l % 3) * 21) * z,
        haut + (-26 + Math.floor(l / 3) * 15) * z,
        15 * z,
        10 * z,
      );
  }
}

const TRIBUNE = { prof: 0.72, rangs: 6, pas: 25, haut: 205 };

/** La tribune derrière la scène : rangées de spectateurs de face, qui sautent un peu. */
function tribune(c: Cadre, p: Palette): void {
  const base = horizon(c, TRIBUNE.prof, 40);
  colonnes(c, TRIBUNE.prof, 200, (i, x, z) => {
    for (let r = 0; r < TRIBUNE.rangs; r++) {
      const y = base - (TRIBUNE.haut - r * TRIBUNE.pas) * z;
      bloc(c.ctx, nuance(p.mur, r % 2 ? -0.42 : -0.34), x, y, 200 * z + 1, TRIBUNE.pas * z + 1);
      bloc(c.ctx, nuance(p.mur, -0.55), x, y + (TRIBUNE.pas - 3) * z, 200 * z + 1, 3 * z);
      for (let n = 0; n < 10; n++) {
        const g = i * 97 + r * 13 + n;
        if (hasard(g) < 0.1) continue;
        const saut = Math.max(0, Math.sin(c.temps * 6 + g)) * 3 * z;
        const cx = x + (6 + n * 20 + (r % 2) * 9) * z;
        const habit = PUBLIC[Math.floor(hasard(g + 1) * PUBLIC.length)]!;
        bloc(c.ctx, nuance(habit, -0.55), cx, y + 5 * z - saut, 13 * z, 17 * z);
        bloc(c.ctx, '#7c5a68', cx + 3 * z, y - 4 * z - saut, 7 * z, 8 * z);
        bloc(c.ctx, '#2a1c38', cx + 3 * z, y - 6 * z - saut, 7 * z, 3 * z);
        if (hasard(g + Math.floor(c.temps * 2)) < 0.006)
          bloc(c.ctx, '#ffffff', cx + 2 * z, y - 2 * z, 8 * z, 8 * z);
      }
    }
    // jupe pleine sous les gradins
    bloc(
      c.ctx,
      nuance(p.mur, -0.6),
      x,
      base - (TRIBUNE.haut - TRIBUNE.rangs * TRIBUNE.pas) * z,
      200 * z + 1,
      400 * z,
    );
  });
}

/** Le jury sur son estrade, au-dessus de la tribune, juste derrière le spine. */
function jury(c: Cadre): void {
  const z = c.zoom * TRIBUNE.prof;
  const x = ecranX(c, MILIEU, TRIBUNE.prof);
  const pied = horizon(c, TRIBUNE.prof, 40) - (TRIBUNE.haut - 12) * z;
  bloc(c.ctx, '#17163a', x - 92 * z, pied - 96 * z, 5 * z, 100 * z);
  bloc(c.ctx, '#17163a', x + 87 * z, pied - 96 * z, 5 * z, 100 * z);
  bloc(c.ctx, '#ff3a6a', x - 98 * z, pied - 104 * z, 196 * z, 14 * z);
  bloc(c.ctx, '#c82a54', x - 98 * z, pied - 92 * z, 196 * z, 4 * z);
  for (let j = 0; j < 3; j++) {
    const jx = x + (-58 + j * 58) * z;
    const hoche = Math.round(Math.sin(c.temps * 2 + j * 2)) * z;
    bloc(c.ctx, ['#d8b04a', '#3a88b8', '#b8b8d8'][j]!, jx - 13 * z, pied - 48 * z, 26 * z, 30 * z);
    bloc(c.ctx, ['#c88a70', '#8a5a50', '#d8a088'][j]!, jx - 8 * z, pied - 66 * z + hoche, 16 * z, 18 * z);
    bloc(c.ctx, '#2a1c38', jx - 9 * z, pied - 69 * z + hoche, 18 * z, 6 * z);
  }
  bloc(c.ctx, '#2a2f7a', x - 88 * z, pied - 26 * z, 176 * z, 30 * z);
  bloc(c.ctx, '#5a62c8', x - 88 * z, pied - 28 * z, 176 * z, 4 * z);
  ecrisTexte(c.ctx, 'JURY', x, pied - 19 * z, Math.max(1, Math.round(2.4 * z)), '#ffe14a', 'centre', null);
}

export function contest(c: Cadre, p: Palette): void {
  immeubles(c, p);
  mairie(c, p);
  palmiers(c);
  projecteurs(c);
  tribune(c, p);
  jury(c);
}
