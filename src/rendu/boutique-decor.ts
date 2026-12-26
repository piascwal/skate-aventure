/* Le décor de la boutique de skates : l'image `boutique-fond` de la banque si elle est là, sinon la même composition
   dessinée en code (spots, mur en lattes, étagère garnie, parquet), et l'enseigne au néon par-dessus. */
import { type PlanBoutique } from './boutique-plan';
import { type ImageRognee } from '../moteur/images';
import { HAUTEUR_GLYPHE, ecrisTexte, largeurTexte } from './police';

type Ctx = CanvasRenderingContext2D;

const ENCRE = '#1a1020';
const LATTE = 11;
const PAS_SPOT = 64;
/** entre deux planches de l'étagère, sur un écran debout */
const PAS_ETAGERE = 32;
const AFFAIRES = ['chaussure', 'casque', 'roues', 'bonnet', 'boite', 'plante', 'chaussure', 'radio'] as const;
const VIVES = ['#e83f6a', '#1fb7c4', '#ffb020', '#7a5cf0', '#f2f2f2', '#d8482e'];

function rect(ctx: Ctx, couleur: string, x: number, y: number, l: number, h: number): void {
  ctx.fillStyle = couleur;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(l), Math.round(h));
}

/** Hasard toujours pareil : le décor ne change pas d'une ouverture à l'autre. */
const hasard = (n: number): number => {
  const s = Math.sin(n * 127.1) * 43758.5453;
  return s - Math.floor(s);
};

function mur(ctx: Ctx, p: PlanBoutique): void {
  for (let y = 0, i = 0; y < p.etagere + 20; y += LATTE, i++) {
    rect(ctx, i % 2 ? '#38234a' : '#352146', 0, y, p.largeur, LATTE);
    rect(ctx, '#4a3060', 0, y, p.largeur, 1);
    rect(ctx, '#21142f', 0, y + LATTE - 2, p.largeur, 2);
    for (let k = 0; k < p.largeur / 60; k++) {
      const x = hasard(i * 31 + k) * p.largeur;
      rect(ctx, '#2c1b3c', x, y + 3 + Math.floor(hasard(i + k * 7) * 4), 8 + hasard(k + i * 3) * 22, 1);
    }
  }
}

/** Un cône de lumière en bandes tramées : un pixel sur deux au bord, plein au milieu. */
function lumiere(ctx: Ctx, x: number, haut: number, bas: number): void {
  for (let y = haut; y < bas; y++) {
    const t = (y - haut) / (bas - haut);
    const demi = 6 + t * 40;
    ctx.fillStyle = `rgba(255, 196, 110, ${(0.2 * (1 - t) + 0.035).toFixed(3)})`;
    ctx.fillRect(Math.round(x - demi * 0.62), y, Math.round(demi * 1.24), 1);
    for (let i = -demi + (y % 2); i < demi; i += 2) ctx.fillRect(Math.round(x + i), y, 1, 1);
  }
}

function plafond(ctx: Ctx, p: PlanBoutique): void {
  rect(ctx, '#150d1f', 0, 0, p.largeur, 9);
  rect(ctx, '#5a5566', 0, 3, p.largeur, 3);
  rect(ctx, '#8a8596', 0, 3, p.largeur, 1);
  const n = Math.max(3, Math.round(p.largeur / PAS_SPOT));
  for (let i = 0; i < n; i++) {
    const x = ((i + 0.5) * p.largeur) / n;
    lumiere(ctx, x, 17, p.etagere);
    rect(ctx, ENCRE, x - 1, 6, 2, 5);
    rect(ctx, ENCRE, x - 5, 9, 10, 8);
    rect(ctx, '#4b4658', x - 4, 10, 8, 5);
    rect(ctx, '#ffe9a8', x - 4, 15, 8, 2);
  }
}

function chaussure(ctx: Ctx, x: number, y: number, c: string): void {
  for (const d of [0, 11]) {
    rect(ctx, ENCRE, x + d, y - 11, 9, 11);
    rect(ctx, ENCRE, x + d + 3, y - 7, 15, 7);
    rect(ctx, c, x + d + 1, y - 10, 7, 7);
    rect(ctx, c, x + d + 4, y - 6, 13, 3);
    rect(ctx, '#f2f2f2', x + d + 1, y - 3, 16, 2);
    rect(ctx, '#f2f2f2', x + d + 5, y - 8, 3, 1);
  }
}

function casque(ctx: Ctx, x: number, y: number, c: string): void {
  rect(ctx, ENCRE, x + 3, y - 14, 16, 14);
  rect(ctx, ENCRE, x, y - 11, 22, 9);
  rect(ctx, c, x + 4, y - 13, 14, 3);
  rect(ctx, c, x + 1, y - 10, 20, 7);
  for (const d of [5, 10, 15]) rect(ctx, ENCRE, x + d, y - 10, 2, 4);
  rect(ctx, '#ffffff', x + 4, y - 12, 4, 1);
}

function roues(ctx: Ctx, x: number, y: number, c: string): void {
  for (const [dx, dy] of [
    [0, 0],
    [9, 0],
    [18, 0],
    [4, 8],
    [13, 8],
  ] as const) {
    rect(ctx, ENCRE, x + dx, y - dy - 8, 8, 8);
    rect(ctx, c, x + dx + 1, y - dy - 7, 6, 6);
    rect(ctx, '#ffffff', x + dx + 2, y - dy - 6, 1, 3);
    rect(ctx, ENCRE, x + dx + 3, y - dy - 5, 2, 2);
  }
}

function bonnet(ctx: Ctx, x: number, y: number, c: string): void {
  for (const d of [0, 6, 12]) {
    rect(ctx, ENCRE, x + d / 4, y - d - 7, 22 - d / 2, 7);
    rect(ctx, d === 6 ? '#ffecb2' : c, x + d / 4 + 1, y - d - 6, 20 - d / 2, 4);
  }
}

function boite(ctx: Ctx, x: number, y: number, c: string): void {
  rect(ctx, ENCRE, x, y - 15, 24, 15);
  rect(ctx, c, x + 1, y - 14, 22, 13);
  rect(ctx, ENCRE, x, y - 10, 24, 1);
  rect(ctx, '#ffecb2', x + 8, y - 7, 8, 4);
}

function plante(ctx: Ctx, x: number, y: number): void {
  rect(ctx, ENCRE, x + 3, y - 9, 13, 9);
  rect(ctx, '#d8683c', x + 4, y - 8, 11, 7);
  for (const [dx, h] of [
    [0, 14],
    [4, 20],
    [8, 23],
    [12, 18],
    [16, 13],
  ] as const) {
    rect(ctx, ENCRE, x + dx, y - h - 1, 5, h - 7);
    rect(ctx, dx % 8 ? '#2f8f5a' : '#49b86c', x + dx + 1, y - h, 3, h - 9);
  }
}

function radio(ctx: Ctx, x: number, y: number): void {
  rect(ctx, ENCRE, x + 5, y - 20, 22, 2);
  rect(ctx, ENCRE, x, y - 17, 32, 17);
  rect(ctx, '#8a8596', x + 1, y - 16, 30, 15);
  rect(ctx, '#1fb7c4', x + 11, y - 14, 10, 4);
  for (const d of [3, 21]) {
    rect(ctx, ENCRE, x + d, y - 11, 8, 8);
    rect(ctx, '#4b4658', x + d + 1, y - 10, 6, 6);
  }
}

function etagere(ctx: Ctx, p: PlanBoutique): void {
  const { etagere: y, parquet, largeur } = p;
  rect(ctx, '#5c3520', 0, y + 4, largeur, parquet - y - 4);
  rect(ctx, '#3e2218', 0, parquet - 5, largeur, 5);
  for (let x = 20; x < largeur; x += 92) {
    rect(ctx, ENCRE, x, y + 4, 3, parquet - y - 4);
    rect(ctx, '#a8683a', x + 1, y + 4, 1, parquet - y - 4);
  }
  rect(ctx, ENCRE, 0, y - 1, largeur, 7);
  rect(ctx, '#e0a05a', 0, y, largeur, 2);
  rect(ctx, '#b87440', 0, y + 2, largeur, 3);
  for (let bas = parquet - 5 - PAS_ETAGERE; bas - y > 24; bas -= PAS_ETAGERE) {
    rect(ctx, ENCRE, 0, bas, largeur, 4);
    rect(ctx, '#b87440', 0, bas + 1, largeur, 2);
  }
  const dessins = { chaussure, casque, roues, bonnet, boite, plante, radio };
  for (let i = 0, x = 6; x < largeur; i++, x += 42) {
    const c = VIVES[Math.floor(hasard(i + 3) * VIVES.length)]!;
    dessins[AFFAIRES[i % AFFAIRES.length]!](ctx, x, y - 1, c);
    for (let bas = parquet - 5, n = 1; bas - y > 24; bas -= PAS_ETAGERE, n++)
      dessins[AFFAIRES[(i * 3 + 2 * n) % AFFAIRES.length]!](
        ctx,
        x + 8 * (n % 3),
        bas,
        VIVES[(i * 5 + n) % 6]!,
      );
    dessins[AFFAIRES[(i * 3 + 2) % 5]!](ctx, x + 8, parquet - 5, VIVES[(i * 5 + 1) % 6]!);
  }
}

function parquet(ctx: Ctx, p: PlanBoutique): void {
  rect(ctx, '#3a2233', 0, p.parquet, p.largeur, p.hauteur - p.parquet);
  rect(ctx, ENCRE, 0, p.parquet, p.largeur, 2);
  for (let y = p.parquet + 9, i = 0; y < p.hauteur; y += 9 + i, i++) {
    rect(ctx, '#2a1726', 0, y, p.largeur, 1);
    for (let x = (i * 47) % 90; x < p.largeur; x += 90) rect(ctx, '#2a1726', x, y - 9 - i, 1, 10 + i);
  }
}

/** L'image couvre tout l'écran, coupée au milieu à gauche et à droite ; en hauteur, le mur reste derrière les planches. */
function illustre(ctx: Ctx, p: PlanBoutique, img: ImageRognee): void {
  const k = Math.max(p.largeur / img.largeur, p.hauteur / img.hauteur);
  const [l, h] = [img.largeur * k, img.hauteur * k];
  const y = Math.min(0, Math.max(p.hauteur - h, (p.hauteur - h) * 0.6));
  ctx.drawImage(img.source, img.sx, img.sy, img.largeur, img.hauteur, (p.largeur - l) / 2, y, l, h);
}

export function peintDecor(ctx: Ctx, p: PlanBoutique, img: ImageRognee | undefined): void {
  ctx.imageSmoothingEnabled = false;
  if (img) return illustre(ctx, p, img);
  mur(ctx, p);
  plafond(ctx, p);
  etagere(ctx, p);
  parquet(ctx, p);
}

/** Le néon grésille de temps en temps. */
const eteint = (t: number): boolean => t % 7 > 6.6 && Math.floor(t * 18) % 3 === 0;

export function dessineEnseigne(ctx: Ctx, p: PlanBoutique, temps: number): void {
  const mots = ['SKATE', 'SHOP'] as const;
  const k = 3;
  const [l1, l2] = mots.map((m) => largeurTexte(m, k)) as [number, number];
  const l = l1 + l2 + 6 * k;
  const x = Math.round((p.largeur - l) / 2);
  const y = Math.round(p.enseigne - (HAUTEUR_GLYPHE * k) / 2);
  rect(ctx, ENCRE, x - 12, y - 7, l + 24, HAUTEUR_GLYPHE * k + 14);
  rect(ctx, '#2a1838', x - 10, y - 5, l + 20, HAUTEUR_GLYPHE * k + 10);
  const neon = (m: string, x0: number, vif: string, halo: string, coeur: string) => {
    ctx.globalAlpha = 0.35;
    for (const [i, j] of [
      [-2, 0],
      [2, 0],
      [0, -2],
      [0, 2],
    ] as const)
      ecrisTexte(ctx, m, x0 + i, y + j, k, halo, 'gauche', null);
    ctx.globalAlpha = 1;
    ecrisTexte(ctx, m, x0, y, k, vif, 'gauche', null);
    ctx.globalAlpha = 0.55;
    ecrisTexte(ctx, m, x0, y - 1, k, coeur, 'gauche', null);
    ctx.globalAlpha = 1;
  };
  neon(mots[0], x, '#ff5aa8', '#e8208a', '#ffc4e4');
  if (eteint(temps)) ecrisTexte(ctx, mots[1], x + l1 + 6 * k, y, k, '#2c5a66', 'gauche', null);
  else neon(mots[1], x + l1 + 6 * k, '#3ae0ff', '#1488c0', '#d4f8ff');
}
