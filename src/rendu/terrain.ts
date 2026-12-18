/* Dessin des tracés : sol rempli jusqu'en bas avec un motif de dalles, boucles en anneau, modules en
   bois, plateformes en béton, rails métalliques sur poteaux. */
import { type Trace } from '../jeu/geometrie/trace';
import { type Vec } from '../jeu/geometrie/vecteur';
import { type Palette } from './palette';
import { type Cadre, visibleX } from './vue';

const EPAISSEUR_BORD = 5;
const EPAISSEUR_PLATEFORME = 16;
const MOTIF = 24;

/** Indices des points visibles (avec un point de marge de chaque côté). */
function plageVisible(t: Trace, c: Cadre): [number, number] | null {
  const [x0, x1] = visibleX(c);
  let debut = -1;
  let fin = -1;
  for (let i = 0; i < t.points.length; i++) {
    const x = t.points[i]!.x;
    if (x < x0 || x > x1) continue;
    if (debut < 0) debut = i;
    fin = i;
  }
  if (debut < 0) return null;
  return [Math.max(0, debut - 1), Math.min(t.points.length - 1, fin + 1)];
}

const dansBoucle = (t: Trace, i: number) => t.boucles.some(([a, b]) => i > a && i < b);

function chemin(ctx: CanvasRenderingContext2D, pts: readonly Vec[]): void {
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
}

function motif(
  ctx: CanvasRenderingContext2D,
  couleur: string,
  x0: number,
  x1: number,
  y0: number,
  y1: number,
) {
  ctx.fillStyle = couleur;
  for (let y = Math.floor(y0 / MOTIF) * MOTIF; y < y1; y += MOTIF) {
    const decale = (Math.floor(y / MOTIF) & 1) * (MOTIF / 2);
    for (let x = Math.floor(x0 / MOTIF) * MOTIF - decale; x < x1; x += MOTIF)
      ctx.fillRect(x + 2, y + 2, MOTIF - 4, 3);
  }
}

function sol(c: Cadre, t: Trace, p: Palette): void {
  const plage = plageVisible(t, c);
  if (!plage) return;
  const pts = t.points.slice(plage[0], plage[1] + 1).filter((_, i) => !dansBoucle(t, i + plage[0]));
  if (pts.length < 2) return;
  const bas = c.cam.y + c.vue.hauteur;
  const ctx = c.ctx;
  chemin(ctx, pts);
  ctx.lineTo(pts[pts.length - 1]!.x, bas);
  ctx.lineTo(pts[0]!.x, bas);
  ctx.closePath();
  ctx.fillStyle = p.sol;
  ctx.fill();
  ctx.save();
  ctx.clip();
  const ys = pts.map((q) => q.y);
  motif(ctx, p.solMotif, pts[0]!.x, pts[pts.length - 1]!.x, Math.min(...ys), bas);
  ctx.restore();
  bord(ctx, pts, p);
}

function bord(ctx: CanvasRenderingContext2D, pts: readonly Vec[], p: Palette): void {
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  chemin(ctx, pts);
  ctx.strokeStyle = p.trait;
  ctx.lineWidth = EPAISSEUR_BORD + 3;
  ctx.stroke();
  ctx.strokeStyle = p.bord;
  ctx.lineWidth = EPAISSEUR_BORD;
  ctx.stroke();
}

function boucles(c: Cadre, t: Trace, p: Palette): void {
  for (const [a, b] of t.boucles) {
    const pts = t.points.slice(a, b + 1);
    c.ctx.lineJoin = 'round';
    chemin(c.ctx, pts);
    c.ctx.strokeStyle = p.trait;
    c.ctx.lineWidth = 30;
    c.ctx.stroke();
    c.ctx.strokeStyle = p.sol;
    c.ctx.lineWidth = 26;
    c.ctx.stroke();
    bord(c.ctx, pts, p);
  }
}

function module(c: Cadre, t: Trace, p: Palette): void {
  const pts = t.points;
  const base = Math.max(...pts.map((q) => q.y)) + 2;
  const ctx = c.ctx;
  chemin(ctx, pts);
  ctx.lineTo(pts[pts.length - 1]!.x, base);
  ctx.lineTo(pts[0]!.x, base);
  ctx.closePath();
  ctx.fillStyle = p.module;
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = p.moduleMotif;
  for (let x = pts[0]!.x; x < pts[pts.length - 1]!.x + 20; x += 14) ctx.fillRect(x, base - 400, 2, 400);
  ctx.restore();
  bord(ctx, pts, { ...p, bord: '#d8d8e0' });
}

function plateforme(c: Cadre, t: Trace, p: Palette): void {
  const pts = t.points;
  const ctx = c.ctx;
  chemin(ctx, pts);
  for (let i = pts.length - 1; i >= 0; i--) ctx.lineTo(pts[i]!.x, pts[i]!.y + EPAISSEUR_PLATEFORME);
  ctx.closePath();
  ctx.fillStyle = p.solMotif;
  ctx.fill();
  ctx.strokeStyle = p.trait;
  ctx.lineWidth = 2;
  ctx.stroke();
  bord(ctx, pts, p);
}

function rail(c: Cadre, t: Trace, p: Palette): void {
  const ctx = c.ctx;
  ctx.fillStyle = p.trait;
  for (let s = 10; s < t.longueur; s += 110) {
    const q = t.points[Math.min(t.points.length - 1, Math.round((s / t.longueur) * (t.points.length - 1)))]!;
    ctx.fillRect(q.x - 2, q.y, 4, 60);
  }
  chemin(ctx, t.points);
  ctx.lineCap = 'round';
  ctx.strokeStyle = p.trait;
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.strokeStyle = '#e4e8f0';
  ctx.lineWidth = 3;
  ctx.stroke();
}

export function dessineTerrain(c: Cadre, traces: readonly Trace[], p: Palette): void {
  for (const t of traces) if (t.genre === 'sol') boucles(c, t, p);
  for (const t of traces) if (t.genre === 'sol') sol(c, t, p);
  for (const t of traces) {
    if (t.genre === 'module') module(c, t, p);
    else if (t.genre === 'plateforme') plateforme(c, t, p);
    else if (t.genre === 'rail') rail(c, t, p);
  }
}
