/* Couches du fond du skatepark couvert : le grand mur du hangar percé de verrières où entre le coucher de
   soleil (rais de lumière), la charpente métallique et ses lampes, les banderoles suspendues, puis la
   palissade en contreplaqué taguée au premier plan. Tout est dessiné en code, en gros pixels. */
import { bloc, colonnes, hasard, horizon, tag } from './fond-outils';
import { type Palette } from './palette';
import { ecrisTexte } from './police';
import { nuance } from './textures';
import { type Cadre } from './vue';

const COUCHANT = ['#6a3a78', '#a64a7a', '#e0656a', '#f6965e', '#ffc46e'];
const MOTS_BANDEROLES = ['HANGAR', 'SK8', 'RIDE', '8BIT'];

/** Une verrière : cadre sombre, ciel du couchant en bandes, soleil bas, croisillons. */
function verriere(c: Cadre, x: number, haut: number, z: number, i: number): void {
  const l = 120 * z;
  const h = 220 * z;
  bloc(c.ctx, '#120a18', x - 4 * z, haut - 4 * z, l + 8 * z, h + 8 * z);
  COUCHANT.forEach((couleur, n) => bloc(c.ctx, couleur, x, haut + (n * h) / COUCHANT.length, l, h / 5 + 1));
  if (i % 3 === 0) {
    c.ctx.fillStyle = '#fff0b0';
    const r = 18 * z;
    c.ctx.fillRect(Math.floor(x + l / 2 - r), Math.floor(haut + h * 0.72), Math.ceil(2 * r), Math.ceil(r));
  }
  for (let n = 1; n < 3; n++) bloc(c.ctx, '#120a18', x + (n * l) / 3 - z, haut, 3 * z, h);
  for (let n = 1; n < 4; n++) bloc(c.ctx, '#120a18', x, haut + (n * h) / 4 - z, l, 3 * z);
}

/** Rai de lumière qui tombe en biais d'une verrière jusqu'au sol. */
function rai(c: Cadre, x: number, haut: number, z: number): void {
  const ctx = c.ctx;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = 0.07 + Math.sin(c.temps * 0.4 + x * 0.01) * 0.015;
  ctx.fillStyle = '#ffb35e';
  ctx.beginPath();
  ctx.moveTo(x, haut);
  ctx.lineTo(x + 120 * z, haut);
  ctx.lineTo(x + 420 * z, c.hauteur);
  ctx.lineTo(x + 180 * z, c.hauteur);
  ctx.fill();
  ctx.restore();
}

function murDuFond(c: Cadre, p: Palette): void {
  const base = horizon(c, 0.15, 40);
  colonnes(c, 0.15, 260, (i, x, z) => {
    const haut = base - 520 * z;
    bloc(c.ctx, p.loin, x, haut - 400 * z, 260 * z + 1, c.hauteur);
    for (let r = 0; r < 900; r += 24)
      bloc(c.ctx, nuance(p.loin, -0.12), x, haut - 400 * z + r * z, 260 * z + 1, z);
    bloc(c.ctx, nuance(p.loin, -0.3), x, haut - 400 * z, 16 * z, c.hauteur);
    verriere(c, x + 70 * z, haut, z, i);
  });
  colonnes(c, 0.15, 260, (_, x, z) => rai(c, x + 70 * z, base - 520 * z, z));
}

/** Charpente : poutre haute, treillis en zigzag et lampes suspendues qui éclairent la piste. */
function charpente(c: Cadre, p: Palette): void {
  const z0 = c.zoom * 0.3;
  const y = horizon(c, 0.3, 40) - 560 * z0;
  bloc(c.ctx, p.proche, 0, y - 40 * z0, c.largeur, 12 * z0);
  bloc(c.ctx, p.proche, 0, y + 30 * z0, c.largeur, 8 * z0);
  colonnes(c, 0.3, 140, (i, x, z) => {
    c.ctx.strokeStyle = p.proche;
    c.ctx.lineWidth = Math.max(1, 5 * z);
    c.ctx.beginPath();
    c.ctx.moveTo(x, y - 30 * z);
    c.ctx.lineTo(x + 70 * z, y + 32 * z);
    c.ctx.lineTo(x + 140 * z, y - 30 * z);
    c.ctx.stroke();
    if (i % 2) return;
    const lx = x + 70 * z;
    bloc(c.ctx, p.proche, lx - z, y + 36 * z, 2 * z, 80 * z);
    bloc(c.ctx, '#3a2a3e', lx - 14 * z, y + 112 * z, 28 * z, 10 * z);
    bloc(c.ctx, '#fff2c0', lx - 10 * z, y + 122 * z, 20 * z, 4 * z);
    c.ctx.save();
    c.ctx.globalCompositeOperation = 'lighter';
    c.ctx.globalAlpha = 0.06;
    c.ctx.fillStyle = '#ffe9a8';
    c.ctx.beginPath();
    c.ctx.moveTo(lx - 10 * z, y + 126 * z);
    c.ctx.lineTo(lx + 10 * z, y + 126 * z);
    c.ctx.lineTo(lx + 160 * z, c.hauteur);
    c.ctx.lineTo(lx - 160 * z, c.hauteur);
    c.ctx.fill();
    c.ctx.restore();
  });
}

/** Banderoles en tissu suspendues à la charpente : bord sombre, frange en dents de scie, elles ondulent. */
function banderoles(c: Cadre, p: Palette): void {
  colonnes(c, 0.45, 640, (i, x, z) => {
    const y = horizon(c, 0.45, 40) - 360 * z + Math.sin(c.temps * 1.5 + i) * 2 * z;
    const couleur = p.tags[((i % p.tags.length) + p.tags.length) % p.tags.length]!;
    const l = 150 * z;
    const h = 34 * z;
    bloc(c.ctx, '#120a18', x + 20 * z, y - 90 * z, 2 * z, 90 * z);
    bloc(c.ctx, '#120a18', x + 20 * z + l - 2 * z, y - 90 * z, 2 * z, 90 * z);
    bloc(c.ctx, '#120a18', x + 18 * z, y - 2 * z, l + 4 * z, h + 4 * z);
    bloc(c.ctx, nuance(couleur, -0.25), x + 20 * z, y, l, h);
    bloc(c.ctx, couleur, x + 20 * z, y, l, h - 6 * z);
    c.ctx.fillStyle = nuance(couleur, -0.25);
    for (let d = 0; d < 150; d += 10) {
      c.ctx.beginPath();
      c.ctx.moveTo(x + (20 + d) * z, y + h);
      c.ctx.lineTo(x + (30 + d) * z, y + h);
      c.ctx.lineTo(x + (25 + d) * z, y + h + 8 * z);
      c.ctx.fill();
    }
    const mot = MOTS_BANDEROLES[Math.floor(hasard(i * 3.3) * MOTS_BANDEROLES.length)]!;
    const k = Math.max(1, Math.round(3 * z));
    ecrisTexte(
      c.ctx,
      mot,
      x + 20 * z + l / 2,
      y + h / 2 - 3.5 * k - 2 * z,
      k,
      '#ffffff',
      'centre',
      '#120a18',
    );
  });
}

/** Palissade en contreplaqué au premier plan : panneaux, vis, tags. */
function palissade(c: Cadre, p: Palette): void {
  const base = horizon(c, 0.62, 40);
  colonnes(c, 0.62, 180, (i, x, z) => {
    const haut = base - 130 * z;
    bloc(c.ctx, nuance(p.module, -0.35), x, haut, 180 * z + 1, c.hauteur);
    bloc(c.ctx, nuance(p.module, -0.15), x, haut, 180 * z + 1, 4 * z);
    bloc(c.ctx, nuance(p.module, -0.55), x, haut, 2 * z, c.hauteur);
    for (const vy of [14, 60, 106])
      bloc(c.ctx, nuance(p.module, -0.6), x + 8 * z, haut + vy * z, 2 * z, 2 * z);
    if (hasard(i * 2.7) < 0.55)
      tag(c, i * 17, x + (20 + hasard(i) * 50) * z, haut + (30 + hasard(i + 5) * 40) * z, z, p.tags);
  });
}

export function hangar(c: Cadre, p: Palette): void {
  murDuFond(c, p);
  charpente(c, p);
  banderoles(c, p);
  palissade(c, p);
}
