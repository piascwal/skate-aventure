/* Les couches du fond propres à chaque lieu, de la plus lointaine à la plus proche : le port (mer,
   grues, conteneurs, entrepôts), la ville (skyline, immeubles, panneaux, mur de briques), le skatepark
   de nuit (projecteurs, fanions, tribune) et la station (montagnes, sapins, chalets, palissade). */
import { type Ambiance } from '../jeu/niveaux/types';
import { hangar } from './fond-hangar';
import { plage } from './fond-plage';
import { contest } from './fond-contest';
import { fise } from './fond-fise';
import { bloc, colonnes, fenetres, hasard, horizon, tag } from './fond-outils';
import { type Palette } from './palette';
import { nuance } from './textures';
import { type Cadre } from './vue';

function montagnes(c: Cadre, prof: number, couleur: string, hMax: number, neige: boolean): void {
  const ctx = c.ctx;
  const base = horizon(c, prof, 60);
  colonnes(c, prof, 260, (i, x, z) => {
    const h = (0.4 + hasard(i + prof * 50) * 0.6) * hMax * z;
    const sommet = x + 130 * z;
    ctx.fillStyle = couleur;
    ctx.beginPath();
    ctx.moveTo(x - 130 * z, base);
    ctx.lineTo(sommet, base - h);
    ctx.lineTo(x + 390 * z, base);
    ctx.lineTo(x + 390 * z, c.hauteur);
    ctx.lineTo(x - 130 * z, c.hauteur);
    ctx.fill();
    if (!neige) return;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(sommet, base - h);
    ctx.lineTo(sommet - 50 * z, base - h + 60 * z);
    ctx.lineTo(sommet - 20 * z, base - h + 48 * z);
    ctx.lineTo(sommet + 8 * z, base - h + 64 * z);
    ctx.lineTo(sommet + 50 * z, base - h + 60 * z);
    ctx.fill();
  });
}

function mur(
  c: Cadre,
  p: Palette,
  prof: number,
  hauteur: number,
  details: (i: number, x: number, z: number, haut: number) => void,
) {
  const base = horizon(c, prof, 40);
  colonnes(c, prof, 160, (i, x, z) => {
    const haut = base - hauteur * z;
    bloc(c.ctx, p.mur, x, haut, 160 * z + 1, c.hauteur);
    bloc(c.ctx, nuance(p.mur, 0.18), x, haut, 160 * z + 1, 3 * z);
    bloc(c.ctx, nuance(p.mur, -0.35), x, haut + 3 * z, 160 * z + 1, 2 * z);
    details(i, x, z, haut);
    if (hasard(i * 3.1) < 0.6)
      tag(c, i * 13, x + (20 + hasard(i) * 60) * z, haut + (20 + hasard(i + 4) * 30) * z, z, p.tags);
  });
}

function port(c: Cadre, p: Palette): void {
  montagnes(c, 0.08, p.loin, 110, false);
  const mer = horizon(c, 0.2, 30);
  bloc(c.ctx, p.eau ?? '#2f6fb8', 0, mer, c.largeur, c.hauteur);
  const k = Math.max(2, Math.round(c.zoom));
  for (let i = 0; i < 50; i++) {
    const l = c.largeur * 1.5;
    const x = (((hasard(i) * l - c.cam.x * c.zoom * 0.2 + c.temps * 8) % l) + l) % l;
    bloc(c.ctx, '#7fb3e8', x, mer + 4 * k + hasard(i + 9) * 40 * k, 6 * k, k);
  }
  const base = horizon(c, 0.3, 40);
  colonnes(c, 0.3, 120, (i, x, z) => {
    const piles = Math.floor(hasard(i) * 4);
    for (let n = 0; n < piles; n++) {
      const teinte = ['#b8564a', '#4a7ab8', '#c8963a', '#4a9a6a'][Math.floor(hasard(i * 5 + n) * 4)]!;
      const couleur = nuance(teinte, -0.15);
      bloc(c.ctx, couleur, x + 4 * z, base - (n + 1) * 26 * z, 110 * z, 24 * z);
      for (let r = 10; r < 110; r += 8)
        bloc(c.ctx, nuance(couleur, -0.25), x + (4 + r) * z, base - (n + 1) * 26 * z + 2 * z, z, 20 * z);
    }
    if (i % 7 !== 0) return;
    bloc(c.ctx, p.proche, x + 50 * z, base - 300 * z, 10 * z, 300 * z);
    bloc(c.ctx, p.proche, x - 120 * z, base - 300 * z, 260 * z, 8 * z);
    bloc(
      c.ctx,
      nuance(p.proche, -0.3),
      x + 110 * z,
      base - 292 * z,
      z,
      (80 + 40 * Math.sin(c.temps * 0.5 + i)) * z,
    );
    bloc(c.ctx, '#ffd84a', x + 46 * z, base - 312 * z, 18 * z, 12 * z);
  });
  mur(c, p, 0.6, 90, (i, x, z, haut) => {
    for (let r = 0; r < 160; r += 10)
      bloc(c.ctx, nuance(p.mur, -0.12), x + r * z, haut + 5 * z, 2 * z, c.hauteur);
    if (i % 3 === 0) bloc(c.ctx, nuance(p.mur, -0.45), x + 100 * z, haut + 30 * z, 40 * z, c.hauteur);
  });
}

function ville(c: Cadre, p: Palette): void {
  const loin = horizon(c, 0.15, 40);
  colonnes(c, 0.15, 60, (i, x, z) => {
    const h = (0.4 + hasard(i + 9) * 0.6) * 260 * z;
    bloc(c.ctx, p.loin, x, loin - h, 60 * z * 0.94, c.hauteur);
  });
  const base = horizon(c, 0.35, 40);
  colonnes(c, 0.35, 90, (i, x, z) => {
    const h = (0.4 + hasard(i + 3) * 0.6) * 230;
    const haut = base - h * z;
    bloc(c.ctx, p.proche, x, haut, 84 * z, c.hauteur);
    bloc(c.ctx, nuance(p.proche, 0.12), x, haut, 84 * z, 3 * z);
    fenetres(c, i, x, haut, 84, h, z, p.fenetre, 0.5);
    if (hasard(i + 1) < 0.35) bloc(c.ctx, p.proche, x + 20 * z, haut - 24 * z, 2 * z, 24 * z);
    if (hasard(i + 2) < 0.3) bloc(c.ctx, nuance(p.proche, -0.2), x + 50 * z, haut - 18 * z, 20 * z, 18 * z);
    if (hasard(i + 5) < 0.22) {
      const pub = p.tags[Math.floor(hasard(i + 6) * p.tags.length)]!;
      bloc(c.ctx, '#111', x + 8 * z, haut + 16 * z, 66 * z, 30 * z);
      bloc(c.ctx, Math.sin(c.temps * 3 + i) > -0.8 ? pub : '#333', x + 11 * z, haut + 19 * z, 60 * z, 24 * z);
    }
  });
  mur(c, p, 0.6, 80, (i, x, z, haut) => {
    for (let r = 0; r < 80; r += 8)
      for (let b = (r / 8) % 2 ? 8 : 0; b < 160; b += 16)
        bloc(c.ctx, nuance(p.mur, -0.16), x + b * z, haut + (6 + r) * z, z, 8 * z);
    for (let r = 14; r < 80; r += 8) bloc(c.ctx, nuance(p.mur, -0.16), x, haut + r * z, 160 * z, z);
    if (i % 4 === 1) bloc(c.ctx, '#e8e0c8', x + 110 * z, haut + 18 * z, 28 * z, 38 * z);
  });
}

function parc(c: Cadre, p: Palette): void {
  const loin = horizon(c, 0.12, 40);
  colonnes(c, 0.12, 50, (i, x, z) => {
    const h = (0.3 + hasard(i + 2) * 0.7) * 200;
    bloc(c.ctx, p.loin, x, loin - h * z, 48 * z, c.hauteur);
    fenetres(c, i + 70, x, loin - h * z, 48, h, z, nuance(p.fenetre, -0.3), 0.25);
  });
  const base = horizon(c, 0.3, 40);
  colonnes(c, 0.3, 420, (i, x, z) => {
    const mx = x + 200 * z;
    bloc(c.ctx, p.proche, mx - 4 * z, base - 320 * z, 8 * z, 320 * z);
    bloc(c.ctx, '#2a2e48', mx - 26 * z, base - 340 * z, 52 * z, 24 * z);
    for (let l = 0; l < 4; l++)
      bloc(c.ctx, '#fffbe0', mx - 22 * z + l * 12 * z, base - 336 * z, 8 * z, 8 * z);
    faisceau(c, mx, base - 328 * z, z, i);
  });
  colonnes(c, 0.45, 70, (i, x, z) => {
    const y = horizon(c, 0.45, 40) - 150 * z;
    bloc(c.ctx, nuance(p.proche, 0.1), x, y + Math.sin(i) * 3 * z, 70 * z, z);
    const couleur = p.tags[((i % p.tags.length) + p.tags.length) % p.tags.length]!;
    c.ctx.fillStyle = couleur;
    c.ctx.beginPath();
    c.ctx.moveTo(x + 10 * z, y);
    c.ctx.lineTo(x + 30 * z, y);
    c.ctx.lineTo(x + 20 * z, y + (16 + Math.sin(c.temps * 3 + i) * 2) * z);
    c.ctx.fill();
  });
  mur(c, p, 0.6, 70, (i, x, z, haut) => {
    if (i % 2) bloc(c.ctx, '#101018', x + 10 * z, haut + 14 * z, 140 * z, 22 * z);
    for (let r = 0; r < 160; r += 20)
      bloc(c.ctx, nuance(p.mur, 0.1), x + r * z, haut + 40 * z, 18 * z, 3 * z);
  });
}

function faisceau(c: Cadre, x: number, y: number, z: number, i: number): void {
  const angle = Math.sin(c.temps * 0.6 + i * 1.7) * 0.5 + (i % 2 ? 0.3 : -0.3);
  const ctx = c.ctx;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.translate(x, y);
  ctx.rotate(Math.PI + angle);
  const g = ctx.createLinearGradient(0, 0, 0, -900 * z);
  g.addColorStop(0, '#fff6c040');
  g.addColorStop(1, '#fff6c000');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(-10 * z, 0);
  ctx.lineTo(10 * z, 0);
  ctx.lineTo(140 * z, -900 * z);
  ctx.lineTo(-140 * z, -900 * z);
  ctx.fill();
  ctx.restore();
}

function station(c: Cadre, p: Palette): void {
  montagnes(c, 0.1, '#e8f2fc', 380, false);
  montagnes(c, 0.2, p.loin, 260, true);
  const base = horizon(c, 0.35, 40);
  colonnes(c, 0.35, 46, (i, x, z) => {
    const h = (0.6 + hasard(i + 8) * 0.6) * 90;
    const couleur = nuance('#2f5a4e', 0.25);
    for (let e = 0; e < 4; e++) {
      const l = (34 - e * 7) * z;
      bloc(c.ctx, couleur, x + 23 * z - l / 2, base - (e + 1) * (h / 4) * z, l, (h / 4) * z + 1);
      bloc(c.ctx, '#ffffff', x + 23 * z - l / 2, base - (e + 1) * (h / 4) * z, l, 3 * z);
    }
  });
  colonnes(c, 0.45, 300, (i, x, z) => {
    if (hasard(i) < 0.5) return;
    const b = horizon(c, 0.45, 40);
    bloc(c.ctx, '#6a4a36', x, b - 70 * z, 110 * z, 70 * z);
    c.ctx.fillStyle = '#ffffff';
    c.ctx.beginPath();
    c.ctx.moveTo(x - 10 * z, b - 68 * z);
    c.ctx.lineTo(x + 55 * z, b - 112 * z);
    c.ctx.lineTo(x + 120 * z, b - 68 * z);
    c.ctx.fill();
    bloc(c.ctx, p.fenetre, x + 18 * z, b - 50 * z, 16 * z, 16 * z);
    bloc(c.ctx, p.fenetre, x + 74 * z, b - 50 * z, 16 * z, 16 * z);
  });
  mur(c, p, 0.6, 50, (_i, x, z, haut) => {
    for (let r = 0; r < 160; r += 12) bloc(c.ctx, nuance(p.mur, -0.25), x + r * z, haut, 2 * z, c.hauteur);
    bloc(c.ctx, '#ffffff', x, haut - 4 * z, 160 * z + 1, 5 * z);
  });
}

export const COUCHES: Record<Ambiance, (c: Cadre, p: Palette) => void> = {
  jour: port,
  couchant: ville,
  nuit: parc,
  neige: station,
  hangar,
  plage,
  fise,
  contest,
};
