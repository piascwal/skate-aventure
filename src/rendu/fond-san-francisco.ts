/* Couches du fond de San Francisco, un matin de brume : la baie et ses collines, le grand pont suspendu rouge qui
   sort du brouillard, les tours du centre, les rangées de maisons en bois peint qui montent et descendent avec
   les rues, le tramway à câble, puis les garages et les poteaux du trottoir. Tout est dessiné en code. */
import { type CouchesIllustrees, bloc, colonnes, enImage, hasard, horizon } from './fond-outils';
import { type Palette } from './palette';
import { nuance } from './textures';
import { type Cadre } from './vue';

const ROUGE = '#d8482e';
const BRUME = '#fdeee0';
const CREME = '#fbf0e0';
const VITRE = '#5a7084';
const MAISONS = ['#f0b8a8', '#a8d4c4', '#f4d8a0', '#b8c4e4', '#e8a08c', '#d8cce8', '#f8f0dc'];

const pli = (i: number, n: number): number => Math.abs((((i % n) + n) % n) - n / 2);

export function baie(c: Cadre, p: Palette): void {
  colonnes(c, 0.06, 900, (i, x, z) => {
    const base = horizon(c, 0.06, 40);
    const h = 500 + hasard(i + 3) * 500;
    for (let n = 0; n < 8; n++) {
      const l = (1500 * (8 - n)) / 8;
      bloc(c.ctx, p.loin, x + (450 - l / 2) * z, base - (h * (n + 1) * z) / 8, l * z, (h * z) / 8 + 1);
    }
  });
  const mer = horizon(c, 0.08, 0);
  bloc(c.ctx, '#8fb8b8', 0, mer, c.largeur, c.hauteur);
  const k = Math.max(2, Math.round(c.zoom));
  for (let i = 0; i < 40; i++) {
    const l = c.largeur * 1.4;
    const x = (((hasard(i) * l - c.cam.x * c.zoom * 0.09 + c.temps * 5) % l) + l) % l;
    bloc(
      c.ctx,
      i % 3 ? '#a8ccc8' : BRUME,
      x,
      mer + 3 * k + hasard(i + 9) * 30 * k,
      (4 + hasard(i) * 8) * k,
      k,
    );
  }
}

/** Le pont suspendu : deux tours à étages, un câble en chaînette et ses suspentes. */
export function pont(c: Cadre): void {
  const base = horizon(c, 0.12, 60);
  colonnes(c, 0.12, 7600, (_i, x, z) => {
    const [t1, t2, L, tablier, haut] = [1500, 4100, 5600, 460, 1180];
    const ombre = nuance(ROUGE, -0.3);
    for (let u = 0; u < L; u += 70) {
      const milieu = u < t1 ? 0 : u > t2 ? L : (t1 + t2) / 2;
      const portee = u < t1 ? t1 : u > t2 ? L - t2 : (t2 - t1) / 2;
      const h = tablier + 40 + (haut - tablier - 40) * ((u - milieu) / portee) ** 2;
      bloc(c.ctx, ROUGE, x + u * z, base - h * z, 72 * z, 20 * z);
      if (u % 140 === 0) bloc(c.ctx, ombre, x + u * z, base - h * z, 8 * z, (h - tablier) * z);
    }
    for (const t of [t1, t2]) {
      for (const d of [-60, 36])
        bloc(c.ctx, ROUGE, x + (t + d) * z, base - (haut + 30) * z, 40 * z, (haut + 30) * z);
      for (let e = tablier + 120; e < haut; e += 170)
        bloc(c.ctx, ombre, x + (t - 60) * z, base - e * z, 130 * z, 34 * z);
      bloc(c.ctx, nuance(ROUGE, 0.25), x + (t - 60) * z, base - (haut + 30) * z, 12 * z, haut * z);
    }
    bloc(c.ctx, ROUGE, x, base - tablier * z, L * z, 46 * z);
    bloc(c.ctx, ombre, x, base - (tablier - 46) * z, L * z, 14 * z);
  });
}

/** Bancs de brouillard qui dérivent, en bandes aux bouts arrondis. */
export function brouillard(c: Cadre, prof: number, y: number, force: number, graine: number): void {
  const base = horizon(c, prof, y);
  const { ctx } = c;
  ctx.globalAlpha = force;
  colonnes(c, prof, 90 / prof, (i, x, z) => {
    const u = z / (c.zoom * prof) / prof;
    const derive = Math.sin(c.temps * 0.15 + hasard(i + graine) * 6) * 14 * u * z;
    for (let r = 0; r < 4; r++) {
      const l = (150 - r * 34 + hasard(i * 3 + r + graine) * 30) * u * z;
      bloc(ctx, BRUME, x + derive + (90 * u * z - l) / 2, base - (r * 8 + 8) * u * z, l, 8 * u * z);
    }
  });
  ctx.globalAlpha = 1;
}

/** Les tours du centre, pâles dans la brume, dont une en pyramide. */
export function centre(c: Cadre, p: Palette): void {
  const base = horizon(c, 0.2, 60);
  colonnes(c, 0.2, 150, (i, x, z) => {
    const quartier = pli(i, 26);
    if (quartier > 7) return;
    const h = (180 + (7 - quartier) * 45) * (0.6 + hasard(i) * 0.6);
    if (quartier === 1 && i % 2) {
      for (let n = 0; n < 12; n++)
        bloc(c.ctx, CREME, x + n * 6 * z, base - (n + 1) * 60 * z, (144 - n * 12) * z, 61 * z);
      return;
    }
    bloc(c.ctx, p.proche, x, base - h * z, 128 * z, c.hauteur);
    for (let f = 16; f < h - 20; f += 34)
      bloc(c.ctx, nuance(p.proche, 0.22), x + 12 * z, base - (h - f) * z, 104 * z, 10 * z);
  });
}

/** Le garage en bas, la porte et son perron. */
function rezDeChaussee(c: Cadre, couleur: string, x: number, base: number, z: number): void {
  const { ctx } = c;
  bloc(ctx, nuance(couleur, -0.4), x + 12 * z, base - 44 * z, 54 * z, c.hauteur);
  for (let r = 0; r < 4; r++)
    bloc(ctx, nuance(couleur, -0.28), x + 14 * z, base - (40 - r * 10) * z, 50 * z, 7 * z);
  bloc(ctx, '#7a3a34', x + 88 * z, base - 62 * z, 20 * z, 40 * z);
  for (let m = 0; m < 4; m++)
    bloc(
      ctx,
      m % 2 ? '#d8ccb8' : CREME,
      x + (84 - m * 3) * z,
      base - (22 - m * 6) * z,
      (30 + m * 5) * z,
      6 * z,
    );
}

/** Une maison en bois peint : garage, perron, bow-window sur deux étages, fronton en escalier. */
function maison(c: Cadre, i: number, x: number, base: number, z: number, trait: string): void {
  const { ctx } = c;
  const couleur = MAISONS[Math.floor(hasard(i * 2.7) * MAISONS.length)]!;
  const h = 196 + hasard(i + 5) * 34;
  const haut = base - h * z;
  bloc(ctx, trait, x - 2 * z, haut, 124 * z, c.hauteur);
  bloc(ctx, couleur, x, haut, 120 * z, c.hauteur);
  for (let n = 0; n < 5; n++) {
    bloc(ctx, trait, x + (n * 12 - 2) * z, haut - (n + 1) * 9 * z - 2 * z, (124 - n * 24) * z, 11 * z);
    bloc(
      ctx,
      nuance(couleur, n % 2 ? -0.1 : 0.12),
      x + n * 12 * z,
      haut - (n + 1) * 9 * z,
      (120 - n * 24) * z,
      9 * z,
    );
  }
  bloc(ctx, CREME, x, haut, 120 * z, 6 * z);
  bloc(ctx, nuance(couleur, 0.18), x + 10 * z, haut + 14 * z, 62 * z, 126 * z);
  bloc(ctx, nuance(couleur, -0.22), x + 72 * z, haut + 14 * z, 8 * z, 126 * z);
  for (const e of [22, 86]) {
    bloc(ctx, CREME, x + 10 * z, haut + (e - 8) * z, 66 * z, 4 * z);
    for (const f of [14, 32, 54]) bloc(ctx, VITRE, x + f * z, haut + e * z, (f === 32 ? 18 : 12) * z, 38 * z);
    bloc(ctx, CREME, x + 88 * z, haut + (e - 3) * z, 24 * z, 42 * z);
    bloc(ctx, hasard(i + e) < 0.3 ? '#ffe9a8' : VITRE, x + 91 * z, haut + e * z, 18 * z, 36 * z);
  }
  rezDeChaussee(c, couleur, x, base, z);
}

/** Les rues en pente : chaque maison est une marche plus haut ou plus bas que sa voisine. */
export function maisons(c: Cadre, p: Palette): void {
  colonnes(c, 0.36, 122, (i, x, z) => {
    const base = horizon(c, 0.36, 10) - (pli(i, 14) * 26 - 60) * z;
    const n = ((i % 42) + 42) % 42;
    enImage(c, `maison${n}`, [x - 6 * z, base, z], [140, 330, 290], (cc, y) =>
      maison(cc, n, 6 * z, y, z, p.trait),
    );
    bloc(c.ctx, '#a89c94', x - 2 * z, base, 124 * z, c.hauteur);
    bloc(c.ctx, '#d8ccb8', x - 2 * z, base, 124 * z, 5 * z);
  });
}

/** Le tramway à câble qui descend la rue, avec ses passagers accrochés dehors. */
export function tramway(c: Cadre): void {
  const z = c.zoom * 0.5;
  const y = horizon(c, 0.5, 20);
  const periode = 3400 * z;
  const x = ((((c.temps * 70 - c.cam.x * 0.5) * z) % periode) + periode) % periode;
  const o = x - 260 * z;
  const pose = (couleur: string, a: number, b: number, l: number, h: number) =>
    bloc(c.ctx, couleur, o + a * z, y - b * z, l * z, h * z);
  pose('#3a2430', -4, 112, 218, 98);
  pose('#8a2f34', 0, 58, 210, 40);
  pose('#e8b84a', 0, 62, 210, 4);
  pose(CREME, 0, 108, 210, 8);
  pose('#7a4a34', 30, 118, 150, 8);
  for (let f = 0; f < 6; f++) pose(f === 2 || f === 3 ? '#ffe9b0' : VITRE, 8 + f * 34, 98, 26, 32);
  for (const [i, a] of [16, 62, 150, 186].entries()) {
    pose(['#2f9c94', '#f2b84a', '#4a5a9c', '#e8e0d0'][i]!, a, 66, 14, 30);
    pose('#e8b890', a + 2, 78, 10, 12);
  }
  for (const a of [24, 160]) pose('#241a24', a, 20, 30, 18);
}

/** Au plus près : le mur du trottoir et ses garages, une bouche à incendie, les poteaux et leurs fils. */
export function trottoir(c: Cadre, p: Palette): void {
  const base = horizon(c, 0.6, 40);
  colonnes(c, 0.6, 170, (i, x, z) => {
    const haut = base - (44 + pli(i, 6) * 12) * z;
    const teinte = i % 2 ? p.mur : nuance(p.mur, 0.1);
    bloc(c.ctx, teinte, x, haut, 170 * z + 1, c.hauteur);
    bloc(c.ctx, CREME, x, haut, 170 * z + 1, 4 * z);
    bloc(c.ctx, nuance(teinte, -0.4), x, haut + 4 * z, 170 * z + 1, 2 * z);
    for (let r = 12; r < 60; r += 10) bloc(c.ctx, nuance(teinte, -0.14), x, haut + r * z, 170 * z, z);
    if (hasard(i + 2) < 0.45) {
      bloc(c.ctx, CREME, x + 44 * z, haut + 14 * z, 76 * z, c.hauteur);
      bloc(c.ctx, '#4a7a78', x + 48 * z, haut + 18 * z, 68 * z, c.hauteur);
      for (let r = 0; r < 6; r++) bloc(c.ctx, '#3a605e', x + 48 * z, haut + (26 + r * 9) * z, 68 * z, 2 * z);
    }
    if (i % 5 === 0) {
      bloc(c.ctx, ROUGE, x + 146 * z, base - 24 * z, 12 * z, 26 * z);
      bloc(c.ctx, nuance(ROUGE, 0.2), x + 143 * z, base - 18 * z, 18 * z, 5 * z);
    }
    if (i % 3 !== 0) return;
    bloc(c.ctx, '#5a4038', x + 8 * z, base - 250 * z, 7 * z, 260 * z);
    for (const t of [240, 222]) bloc(c.ctx, '#5a4038', x - 22 * z, base - t * z, 66 * z, 5 * z);
    for (let n = 0; n < 17; n++) {
      const fleche = 30 * (1 - ((n - 8) / 8) ** 2);
      for (const t of [242, 224])
        bloc(c.ctx, '#4a3a40', x + (11 + n * 30) * z, base - (t - fleche) * z, 31 * z, 1.5 * z);
    }
  });
}

/** Le bitume de la rue, sous la rangée de maisons illustrée, quand la piste plonge. */
function rue(c: Cadre, haut: number): void {
  bloc(c.ctx, '#102530', 0, haut, c.largeur, c.hauteur);
  colonnes(c, 0.45, 60, (i, x, z) =>
    bloc(c.ctx, '#24434e', x, haut + (10 + hasard(i) * 90) * z, 26 * z, 2 * z),
  );
}

/** `banque` : la baie, puis les maisons et le tramway illustrés, à la place des couches en code. */
export function sanFrancisco(c: Cadre, p: Palette, banque?: CouchesIllustrees): void {
  if (!banque?.lointain()) {
    baie(c, p);
    pont(c);
    brouillard(c, 0.12, -620, 0.8, 1);
    centre(c, p);
    brouillard(c, 0.2, -250, 0.6, 40);
  }
  if (banque?.milieu((haut) => rue(c, haut))) return;
  maisons(c, p);
  tramway(c);
  trottoir(c, p);
}
