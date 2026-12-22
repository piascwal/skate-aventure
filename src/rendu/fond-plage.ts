/* Couches du fond de la plage de Californie, en plein midi : l'océan et ses rouleaux (avec des surfeurs), la
   jetée lointaine et sa grande roue, les palmiers, les maisons de plage et la tour du sauveteur, puis le sable
   et ses parasols au premier plan. Tout est dessiné en code, en gros pixels ; ombres teintées de bleu. */
import { bloc, colonnes, hasard, horizon } from './fond-outils';
import { type Palette } from './palette';
import { nuance } from './textures';
import { type Cadre } from './vue';

const MAISONS = ['#f2a6a0', '#9ad8d0', '#f6d27a', '#c8b4f0', '#ffffff'];
const PARASOLS = ['#ff5a6a', '#2fb4e8', '#ffd84a', '#ff8a2a'];

function ocean(c: Cadre, p: Palette): void {
  const mer = horizon(c, 0.1, -40);
  bloc(c.ctx, p.eau ?? '#1c86c0', 0, mer, c.largeur, c.hauteur);
  bloc(c.ctx, nuance(p.eau ?? '#1c86c0', 0.25), 0, mer, c.largeur, Math.max(2, c.zoom * 2));
  const k = Math.max(2, Math.round(c.zoom));
  for (let i = 0; i < 70; i++) {
    const l = c.largeur * 1.5;
    const x = (((hasard(i) * l - c.cam.x * c.zoom * 0.12 + c.temps * 10) % l) + l) % l;
    const y = mer + 6 * k + hasard(i + 9) * 60 * k;
    bloc(c.ctx, i % 3 ? '#8fd8f4' : '#ffffff', x, y, (4 + hasard(i + 3) * 8) * k, k);
  }
  // rouleaux qui déferlent, avec un surfeur sur certains
  colonnes(c, 0.16, 520, (i, x, z) => {
    const y = horizon(c, 0.16, -10) + Math.sin(c.temps * 1.2 + i) * 3 * z;
    bloc(c.ctx, '#e8f8ff', x, y, 160 * z, 6 * z);
    bloc(c.ctx, nuance(p.eau ?? '#1c86c0', -0.2), x + 6 * z, y + 6 * z, 150 * z, 4 * z);
    if (hasard(i * 1.7) < 0.5) return;
    bloc(c.ctx, '#ffd84a', x + 60 * z, y - 2 * z, 22 * z, 3 * z);
    bloc(c.ctx, '#2a2030', x + 68 * z, y - 16 * z, 5 * z, 14 * z);
  });
}

/** La jetée au loin, sur pilotis, avec sa grande roue. */
function jeteeLointaine(c: Cadre, p: Palette): void {
  const z = c.zoom * 0.14;
  const base = horizon(c, 0.14, -30);
  const x0 = c.largeur * 0.55 - c.cam.x * z;
  const l = 2600 * z;
  const x = (((x0 % (l * 2)) + l * 2) % (l * 2)) - l * 0.5;
  bloc(c.ctx, p.proche, x, base - 40 * z, l, 8 * z);
  for (let n = 0; n < l; n += 60 * z) bloc(c.ctx, p.proche, x + n, base - 32 * z, 4 * z, 40 * z);
  const r = 170 * z;
  const cx = x + l * 0.7;
  const cy = base - 40 * z - r - 10 * z;
  c.ctx.strokeStyle = p.proche;
  c.ctx.lineWidth = Math.max(1, 4 * z);
  c.ctx.beginPath();
  c.ctx.arc(cx, cy, r, 0, 2 * Math.PI);
  c.ctx.stroke();
  for (let n = 0; n < 12; n++) {
    const a = (n / 12) * 2 * Math.PI + c.temps * 0.1;
    bloc(
      c.ctx,
      MAISONS[n % MAISONS.length]!,
      cx + Math.cos(a) * r - 5 * z,
      cy + Math.sin(a) * r - 5 * z,
      10 * z,
      10 * z,
    );
  }
  bloc(c.ctx, p.proche, cx - 3 * z, cy, 6 * z, r + 10 * z);
}

function palmier(c: Cadre, x: number, sol: number, z: number, h: number, i: number): void {
  const ctx = c.ctx;
  for (let n = 0; n < h; n += 6) {
    const dx = Math.sin(n / h) * 30 * (i % 2 ? 1 : -1);
    bloc(ctx, n % 12 ? '#8a5a3a' : '#6a4028', x + dx * z, sol - n * z, 8 * z, 7 * z);
  }
  const tx = x + Math.sin(1) * 30 * (i % 2 ? 1 : -1) * z;
  const ty = sol - h * z;
  ctx.fillStyle = '#2f8a4a';
  for (let f = 0; f < 6; f++) {
    const a = (f / 6) * Math.PI * 2 + Math.sin(c.temps + i) * 0.05;
    for (let n = 0; n < 9; n++) {
      const d = n * 7;
      const chute = (n * n * 0.5) / 2;
      ctx.fillRect(
        Math.floor(tx + Math.cos(a) * d * z),
        Math.floor(ty + (Math.sin(a) * d * 0.4 + chute) * z),
        Math.ceil(7 * z),
        Math.ceil(5 * z),
      );
    }
  }
}

/** Maisons de plage colorées, palmiers et tour du sauveteur. */
function rivage(c: Cadre, p: Palette): void {
  const base = horizon(c, 0.4, 40);
  colonnes(c, 0.4, 230, (i, x, z) => {
    const couleur = MAISONS[Math.floor(hasard(i * 2.3) * MAISONS.length)]!;
    const h = 90 + hasard(i) * 60;
    bloc(c.ctx, p.trait, x + 8 * z, base - (h + 2) * z, 154 * z, (h + 2) * z);
    bloc(c.ctx, couleur, x + 10 * z, base - h * z, 150 * z, h * z);
    bloc(c.ctx, nuance(couleur, -0.35), x + 10 * z, base - h * z, 150 * z, 8 * z);
    bloc(c.ctx, nuance(couleur, -0.2), x + 120 * z, base - h * z, 40 * z, h * z);
    for (let f = 0; f < 3; f++)
      bloc(c.ctx, '#3a5a7a', x + (26 + f * 32) * z, base - (h - 30) * z, 18 * z, 22 * z);
    if (i % 4 === 0) {
      bloc(c.ctx, '#f04a3a', x + 170 * z, base - 120 * z, 50 * z, 34 * z);
      bloc(c.ctx, '#ffffff', x + 170 * z, base - 100 * z, 50 * z, 4 * z);
      bloc(c.ctx, p.proche, x + 176 * z, base - 86 * z, 4 * z, 86 * z);
      bloc(c.ctx, p.proche, x + 210 * z, base - 86 * z, 4 * z, 86 * z);
    }
  });
  const sol = horizon(c, 0.55, 40);
  colonnes(c, 0.55, 380, (i, x, z) => {
    if (hasard(i * 3.9) < 0.35) return;
    palmier(c, x + 80 * z, sol, z, 230 + hasard(i) * 120, i);
  });
}

/** Sable au premier plan, parasols et serviettes. */
function sable(c: Cadre, p: Palette): void {
  const haut = horizon(c, 0.7, 40) - 40 * c.zoom * 0.7;
  bloc(c.ctx, p.mur, 0, haut, c.largeur, c.hauteur);
  bloc(c.ctx, nuance(p.mur, 0.15), 0, haut, c.largeur, 3 * c.zoom * 0.7);
  colonnes(c, 0.7, 260, (i, x, z) => {
    for (let g = 0; g < 6; g++)
      bloc(
        c.ctx,
        nuance(p.mur, -0.12),
        x + hasard(i * 7 + g) * 240 * z,
        haut + (8 + hasard(i + g) * 30) * z,
        3 * z,
        2 * z,
      );
    if (hasard(i * 5.1) < 0.4) return;
    const couleur = PARASOLS[Math.floor(hasard(i * 1.3) * PARASOLS.length)]!;
    const px = x + 120 * z;
    bloc(c.ctx, '#f0f0f0', px - z, haut - 40 * z, 3 * z, 50 * z);
    for (let n = 0; n < 6; n++)
      bloc(
        c.ctx,
        n % 2 ? '#ffffff' : couleur,
        px - (30 - n * 10) * z,
        haut - (44 + Math.abs(2.5 - n) * -3) * z,
        10 * z,
        8 * z,
      );
    bloc(c.ctx, PARASOLS[(i + 1) % PARASOLS.length]!, px + 10 * z, haut + 6 * z, 40 * z, 8 * z);
  });
}

export function plage(c: Cadre, p: Palette): void {
  ocean(c, p);
  jeteeLointaine(c, p);
  rivage(c, p);
  sable(c, p);
}
