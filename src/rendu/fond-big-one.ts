/* Couches du fond de The Big One, un stade plein, de nuit : le toit de l'enceinte et ses projecteurs, deux étages
   de tribunes où crépitent les flashs, l'écran géant, une méga-rampe sur son échafaudage, puis la barrière de
   piste lumineuse. Tout est dessiné en code, sans marque ni nom d'événement. */
import { type CouchesIllustrees, bloc, colonnes, enImage, hasard, horizon } from './fond-outils';
import { type Palette } from './palette';
import { nuance } from './textures';
import { type Cadre } from './vue';

const PUBLIC = ['#8a5ab8', '#5a4a9a', '#b87ac8', '#4a6ab0', '#c8a0d8', '#6a3a8a', '#e0c078'];
const FOULE = { l: 256, h: 96, rang: 12, place: 8 };
const LUMIERE = '#fdf8ff';

let foules: HTMLCanvasElement[] | null = null;

/** Une travée de tribune pleine, dessinée une fois (bras baissés, puis bras levés). */
function travees(): HTMLCanvasElement[] {
  foules ??= [0, 1].map((leve) => {
    const toile = document.createElement('canvas');
    toile.width = FOULE.l;
    toile.height = FOULE.h;
    const ctx = toile.getContext('2d')!;
    for (let r = 0; r * FOULE.rang < FOULE.h; r++) {
      const y = r * FOULE.rang;
      bloc(ctx, r % 2 ? '#22123e' : '#2a1748', 0, y, FOULE.l, FOULE.rang);
      for (let n = 0; n * FOULE.place < FOULE.l; n++) {
        const g = r * 61 + n;
        if (hasard(g) < 0.08) continue;
        const saut = leve && hasard(g + 3) < 0.5 ? 2 : 0;
        const x = n * FOULE.place + (r % 2) * 3;
        const couleur = nuance(PUBLIC[Math.floor(hasard(g + 1) * PUBLIC.length)]!, (r - 8) * 0.05);
        bloc(ctx, couleur, x, y + 5 - saut, 6, 7);
        bloc(ctx, nuance('#d8a888', (r - 9) * 0.05), x + 1, y + 1 - saut, 4, 4);
        if (saut) bloc(ctx, couleur, x, y - 1, 1, 6);
      }
    }
    return toile;
  });
  return foules;
}

/** Un étage de tribunes, du haut (`haut`) au bas, avec ses flashs et son bandeau lumineux. */
export function tribune(c: Cadre, prof: number, haut: number, h: number, couleur: string): void {
  const y = horizon(c, prof, 40) - haut * c.zoom * prof;
  const pas = (h * FOULE.l) / FOULE.h;
  colonnes(c, prof, pas, (i, x, z) => {
    const image = travees()[Math.floor(c.temps * 3 + hasard(i) * 2) % 2]!;
    const [g, l] = [Math.floor(x), Math.ceil(pas * z) + 1];
    c.ctx.drawImage(image, g, Math.floor(y), l, Math.ceil(h * z));
    bloc(c.ctx, '#0e0620', x + pas * 0.48 * z, y, pas * 0.035 * z, h * z);
    bloc(c.ctx, '#120828', x, y + h * z, pas * z + 1, c.hauteur);
    bloc(c.ctx, couleur, x, y + (h + 8) * z, pas * z + 1, h * 0.09 * z);
    for (let f = 0; f < 3; f++) {
      const g2 = Math.floor(c.temps * 5) + i * 17 + f * 5;
      if (hasard(g2) > 0.35) continue;
      const t = Math.max(2, Math.round(c.zoom * 2));
      bloc(c.ctx, '#ffffff', x + hasard(g2 + 1) * pas * z, y + hasard(g2 + 2) * h * z, t, t);
    }
  });
}

/** Le bord du toit en treillis, et une rampe de projecteurs avec ses faisceaux. */
export function toit(c: Cadre, p: Palette): void {
  const y = horizon(c, 0.14, 40) - 1400 * c.zoom * 0.14;
  colonnes(c, 0.14, 420, (i, x, z) => {
    bloc(c.ctx, p.proche, x, y, 420 * z + 1, 110 * z);
    bloc(c.ctx, '#4a2c80', x, y + 100 * z, 420 * z + 1, 16 * z);
    for (let n = 0; n < 6; n++) bloc(c.ctx, '#33205e', x + n * 70 * z, y + 14 * z, 16 * z, 86 * z);
    if (i % 2) return;
    bloc(c.ctx, '#0a0518', x + 40 * z, y + 110 * z, 340 * z, 100 * z);
    for (let l = 0; l < 6; l++) bloc(c.ctx, LUMIERE, x + (56 + l * 54) * z, y + 128 * z, 38 * z, 60 * z);
    faisceau(c, x + 210 * z, y + 160 * z, z, i);
  });
}

/** Le faisceau d'une rampe : court, les tribunes cachent le reste. */
function faisceau(c: Cadre, x: number, y: number, z: number, i: number): void {
  const { ctx } = c;
  const penche = Math.sin(c.temps * 0.5 + i * 1.7) * 190 * z;
  ctx.fillStyle = '#b890ff50';
  ctx.beginPath();
  ctx.moveTo(x - 150 * z, y);
  ctx.lineTo(x + 150 * z, y);
  ctx.lineTo(x + penche + 240 * z, y + 640 * z);
  ctx.lineTo(x + penche - 240 * z, y + 640 * z);
  ctx.fill();
}

/** un skateur en l'air, planche attrapée, en gros pixels */
const SKATEUR = [
  '......##......',
  '.....####.....',
  '.....####.....',
  '.##...##...##.',
  '..##.####.##..',
  '...########...',
  '.....####.....',
  '....######....',
  '...###..###...',
  '...##....##...',
  '.############.',
  '..##......##..',
];

/** L'écran géant : la silhouette d'un skateur en l'air, sur des bandes qui défilent. */
function ecran(c: Cadre, x: number, base: number, z: number): void {
  const pose = (couleur: string, a: number, b: number, l: number, h: number) =>
    bloc(c.ctx, couleur, x + a * z, base - b * z, l * z, h * z);
  for (const a of [40, 330]) pose('#0a0518', a, 230, 16, 240);
  pose('#0a0518', -10, 470, 410, 240);
  pose('#5a2aa8', 0, 460, 390, 220);
  const d = (c.temps * 60) % 78;
  for (let n = -1; n < 5; n++) {
    const a = Math.max(0, n * 78 + d);
    pose('#7a3ad0', a, 460, Math.max(0, Math.min(390, n * 78 + d + 39) - a), 220);
  }
  const s = 432 + Math.sin(c.temps * 1.6) * 14;
  SKATEUR.forEach((ligne, r) => {
    for (const m of ligne.matchAll(/#+/g))
      pose('#ffe14a', 105 + m.index * 13, s - r * 13, m[0].length * 13, 13);
  });
}

/** Profil de la méga-rampe : la descente et son tremplin, puis, après le vide, la réception et le quarter. */
const PROFILS: readonly (readonly (readonly [number, number])[])[] = [
  [
    [0, 500],
    [90, 500],
    ...Array.from(
      { length: 16 },
      (_, i) => [90 + (i + 1) * 24, 60 + 440 * (1 - (i + 1) / 16) ** 1.7] as const,
    ),
    [530, 78],
    [570, 118],
  ],
  [
    [760, 140],
    [980, 40],
    ...Array.from(
      { length: 14 },
      (_, i) => [980 + (i + 1) * 18, 40 + 400 * (1 - Math.sqrt(1 - ((i + 1) / 14) ** 2))] as const,
    ),
    [1300, 440],
  ],
];

/** La méga-rampe d'en face : son échafaudage, et sa piste de bois éclairée. */
function megaRampe(c: Cadre, x: number, base: number, z: number): void {
  const { ctx } = c;
  for (const profil of PROFILS) {
    const debut = profil[0]![0];
    const fin = profil.at(-1)![0];
    const trace = () => {
      ctx.beginPath();
      profil.forEach(([a, h], i) => ctx[i ? 'lineTo' : 'moveTo'](x + a * z, base - h * z));
    };
    trace();
    ctx.lineTo(x + fin * z, base + 20 * z);
    ctx.lineTo(x + debut * z, base + 20 * z);
    ctx.closePath();
    ctx.fillStyle = '#1a0d38';
    ctx.fill();
    ctx.save();
    ctx.clip();
    for (let a = debut; a < fin; a += 48) {
      bloc(ctx, '#5a3f90', x + a * z, base - 520 * z, 5 * z, 540 * z);
      for (let n = 0; n < 60; n++)
        bloc(ctx, '#3c2870', x + (a + ((n * 9) % 48)) * z, base - n * 9 * z, 6 * z, 9 * z);
    }
    for (let h = 0; h < 520; h += 96)
      bloc(ctx, '#5a3f90', x + debut * z, base - h * z, (fin - debut) * z, 4 * z);
    ctx.restore();
    trace();
    for (const [couleur, l] of [
      ['#0a0518', 24],
      ['#e0a868', 17],
      ['#fff0c4', 5],
    ] as const) {
      ctx.strokeStyle = couleur;
      ctx.lineWidth = l * z;
      ctx.stroke();
    }
  }
}

export function structures(c: Cadre): void {
  const base = horizon(c, 0.36, 40);
  colonnes(c, 0.36, 2300, (_i, x, z) => {
    enImage(c, 'mega-rampe', [x + 80 * z, base, z], [1340, 560, 540], (cc, y) => megaRampe(cc, 20 * z, y, z));
    ecran(c, x + 1650 * z, base, z);
  });
}

/** Au plus près : la barrière de piste, ses panneaux de lumière et le public debout derrière. */
export function barriere(c: Cadre, p: Palette): void {
  const base = horizon(c, 0.6, 40);
  colonnes(c, 0.6, 160, (i, x, z) => {
    for (let n = 0; n < 10; n++) {
      const g = i * 31 + n;
      const saut = Math.max(0, Math.sin(c.temps * 6 + g)) * 5 * z;
      const cx = x + (n * 16 + 2) * z;
      bloc(c.ctx, '#100720', cx, base - 62 * z - saut, 13 * z, 40 * z);
      bloc(c.ctx, '#1c0f34', cx + 3 * z, base - 72 * z - saut, 8 * z, 11 * z);
      if (hasard(g) < 0.3) bloc(c.ctx, '#100720', cx, base - 86 * z - saut, 3 * z, 26 * z);
    }
    bloc(c.ctx, p.mur, x, base - 40 * z, 160 * z + 1, c.hauteur);
    const vague = Math.floor(c.temps * 2 - i) % p.tags.length;
    const couleur = p.tags[(vague + p.tags.length) % p.tags.length]!;
    bloc(c.ctx, couleur, x + 4 * z, base - 34 * z, 152 * z, 16 * z);
    for (let n = 0; n < 4; n++)
      bloc(c.ctx, nuance(couleur, 0.45), x + (14 + n * 36) * z, base - 30 * z, 22 * z, 8 * z);
    bloc(c.ctx, '#7a5ab0', x, base - 40 * z, 160 * z + 1, 3 * z);
  });
}

/** `banque` : le stade et sa méga-rampe, puis le bord de piste illustrés, à la place des couches en code. */
export function bigOne(c: Cadre, p: Palette, banque?: CouchesIllustrees): void {
  if (!banque?.lointain()) {
    toit(c, p);
    tribune(c, 0.18, 860, 330, '#ff5ab0');
    tribune(c, 0.25, 420, 330, '#5ae0ff');
    structures(c);
  }
  if (!banque?.milieu((haut) => bloc(c.ctx, '#0c0616', 0, haut, c.largeur, c.hauteur))) barriere(c, p);
}
