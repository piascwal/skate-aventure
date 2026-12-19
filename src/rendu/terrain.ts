/* Dessin des tracés, avec de la matière : sol en béton granuleux (ou neige tassée) ombré en profondeur,
   bordure éclairée, tags ; boucles en anneau ; modules en planches avec coping métallique ; plateformes
   en béton peintes ; rails métalliques sur poteaux, avec un reflet qui file. */
import { type Trace } from '../jeu/geometrie/trace';
import { type Vec } from '../jeu/geometrie/vecteur';
import { type ImageRognee } from '../moteur/images';
import { hasard, tag } from './fond-outils';
import { type Palette } from './palette';
import { motifIllustre, solIllustre } from './sol-illustre';
import { Motifs, nuance, tuileBeton, tuileBois, tuileNeige } from './textures';
import { type Cadre, visibleX } from './vue';

const EPAISSEUR_BORD = 5;
const EPAISSEUR_PLATEFORME = 16;
const ECART_TAGS = 900;

const motifs = new WeakMap<CanvasRenderingContext2D, Motifs>();
/** les piliers de la passerelle descendent jusqu'au quai */
const HAUTEUR_PILIER = 300;

function matiere(c: Cadre, p: Palette, genre: 'sol' | 'module', img?: ImageRognee): CanvasPattern | string {
  if (img && genre === 'sol') return motifIllustre(c, img) ?? p.sol;
  let m = motifs.get(c.ctx);
  if (!m) motifs.set(c.ctx, (m = new Motifs(c.ctx)));
  const motif =
    genre === 'module'
      ? m.motif(`bois${p.module}`, () => tuileBois(p.module))
      : p.neige
        ? m.motif(`neige${p.sol}`, () => tuileNeige(p.sol))
        : m.motif(`beton${p.sol}`, () => tuileBeton(p.sol));
  return motif ?? (genre === 'module' ? p.module : p.sol);
}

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

function chemin(ctx: CanvasRenderingContext2D, pts: readonly Vec[], dy = 0): void {
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y + dy) : ctx.moveTo(p.x, p.y + dy)));
}

/** Ombre qui suit le relief sous la surface : la matière s'assombrit en profondeur. */
function profondeur(ctx: CanvasRenderingContext2D, pts: readonly Vec[]): void {
  ctx.lineJoin = 'round';
  for (const [dy, l, a] of [
    [70, 120, 0.16],
    [150, 140, 0.18],
    [260, 200, 0.22],
  ] as const) {
    chemin(ctx, pts, dy);
    ctx.strokeStyle = `rgba(0,0,0,${a})`;
    ctx.lineWidth = l;
    ctx.stroke();
  }
  chemin(ctx, pts, 12);
  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.lineWidth = 10;
  ctx.stroke();
}

function tags(c: Cadre, pts: readonly Vec[], p: Palette): void {
  if (p.neige) return;
  const debut = Math.ceil(pts[0]!.x / ECART_TAGS);
  for (let n = debut; n * ECART_TAGS < pts[pts.length - 1]!.x; n++) {
    if (hasard(n * 7.7) < 0.45) continue;
    const x = n * ECART_TAGS;
    const q = pts.find((v) => v.x >= x);
    if (q) tag(c, n * 5, x, q.y + 36 + hasard(n) * 30, 0.9, p.tags);
  }
}

function sol(c: Cadre, t: Trace, p: Palette, img?: ImageRognee): void {
  const plage = plageVisible(t, c);
  if (!plage) return;
  const pts = t.points.slice(plage[0], plage[1] + 1).filter((_, i) => !dansBoucle(t, i + plage[0]));
  if (pts.length < 2) return;
  if (img) {
    solIllustre(c, pts, img);
    return;
  }
  const bas = c.cam.y + c.vue.hauteur;
  const ctx = c.ctx;
  chemin(ctx, pts);
  ctx.lineTo(pts[pts.length - 1]!.x, bas);
  ctx.lineTo(pts[0]!.x, bas);
  ctx.closePath();
  ctx.fillStyle = matiere(c, p, 'sol');
  ctx.fill();
  ctx.save();
  ctx.clip();
  tags(c, pts, p);
  profondeur(ctx, pts);
  ctx.restore();
  bord(ctx, pts, p);
}

function bord(ctx: CanvasRenderingContext2D, pts: readonly Vec[], p: Palette, couleur = p.bord): void {
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  chemin(ctx, pts);
  ctx.strokeStyle = p.trait;
  ctx.lineWidth = EPAISSEUR_BORD + 3;
  ctx.stroke();
  ctx.strokeStyle = nuance(couleur, -0.25);
  ctx.lineWidth = EPAISSEUR_BORD;
  ctx.stroke();
  chemin(ctx, pts, -1);
  ctx.strokeStyle = couleur;
  ctx.lineWidth = 2;
  ctx.stroke();
}

function boucles(c: Cadre, t: Trace, p: Palette, img?: ImageRognee): void {
  for (const [a, b] of t.boucles) {
    const pts = t.points.slice(a, b + 1);
    c.ctx.lineJoin = 'round';
    chemin(c.ctx, pts);
    c.ctx.strokeStyle = p.trait;
    c.ctx.lineWidth = 32;
    c.ctx.stroke();
    c.ctx.strokeStyle = matiere(c, p, 'sol', img);
    c.ctx.lineWidth = 28;
    c.ctx.stroke();
    c.ctx.strokeStyle = 'rgba(0,0,0,0.2)';
    c.ctx.lineWidth = 12;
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
  ctx.fillStyle = matiere(c, p, 'module');
  ctx.fill();
  ctx.save();
  ctx.clip();
  chemin(ctx, pts, 18);
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 30;
  ctx.stroke();
  ctx.restore();
  bord(ctx, pts, p, '#e4e6ee');
  const fin = pts[pts.length - 1]!;
  ctx.fillStyle = p.trait;
  ctx.fillRect(fin.x - 3, fin.y - 3, 6, 6);
  ctx.fillStyle = '#f4f6ff';
  ctx.fillRect(fin.x - 2, fin.y - 2, 2, 2);
}

/** Passerelle des docks (lieu illustré) : poutre d'acier rivetée sur des piliers qui plongent au sol. */
function passerelle(c: Cadre, t: Trace, p: Palette): void {
  const pts = t.points;
  const ctx = c.ctx;
  ctx.fillStyle = '#2a1a36';
  for (let i = 0; i < pts.length; i += Math.max(1, Math.round(pts.length / Math.max(1, t.longueur / 170)))) {
    const q = pts[i]!;
    ctx.fillRect(q.x - 3, q.y + 10, 6, HAUTEUR_PILIER);
    ctx.fillRect(q.x - 12, q.y + 14, 24, 3);
    ctx.fillStyle = '#e0656a';
    ctx.fillRect(q.x + 2, q.y + 10, 1, HAUTEUR_PILIER);
    ctx.fillStyle = '#2a1a36';
  }
  chemin(ctx, pts);
  for (let i = pts.length - 1; i >= 0; i--) ctx.lineTo(pts[i]!.x, pts[i]!.y + EPAISSEUR_PLATEFORME);
  ctx.closePath();
  ctx.fillStyle = '#3d2650';
  ctx.fill();
  ctx.strokeStyle = p.trait;
  ctx.lineWidth = 2;
  ctx.stroke();
  for (let s = 8; s < t.longueur; s += 22) {
    const q = pts[Math.min(pts.length - 1, Math.round((s / t.longueur) * (pts.length - 1)))]!;
    ctx.fillStyle = '#8a5a78';
    ctx.fillRect(q.x, q.y + 9, 2, 2);
  }
  bord(ctx, pts, p);
}

function plateforme(c: Cadre, t: Trace, p: Palette): void {
  const pts = t.points;
  const ctx = c.ctx;
  chemin(ctx, pts);
  for (let i = pts.length - 1; i >= 0; i--) ctx.lineTo(pts[i]!.x, pts[i]!.y + EPAISSEUR_PLATEFORME);
  ctx.closePath();
  ctx.fillStyle = matiere(c, p, 'sol');
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.fill();
  ctx.strokeStyle = p.trait;
  ctx.lineWidth = 2;
  ctx.stroke();
  if (p.nuit || !p.neige) {
    const a = pts[0]!;
    const b = pts[pts.length - 1]!;
    for (let x = a.x; x < b.x - 8; x += 16) {
      ctx.fillStyle = p.nuit ? '#ffd84a' : nuance(p.bord, -0.1);
      ctx.fillRect(x, a.y + 4 + ((b.y - a.y) * (x - a.x)) / Math.max(1, b.x - a.x), 8, 4);
    }
  }
  bord(ctx, pts, p);
}

/** Poteaux des rails, dessinés avant le sol : leur pied disparaît derrière le bord du quai. */
function poteaux(ctx: CanvasRenderingContext2D, t: Trace, p: Palette): void {
  for (let s = 10; s < t.longueur; s += 110) {
    const q = t.points[Math.min(t.points.length - 1, Math.round((s / t.longueur) * (t.points.length - 1)))]!;
    ctx.fillStyle = p.trait;
    ctx.fillRect(q.x - 3, q.y, 6, 60);
    ctx.fillStyle = '#9aa2b4';
    ctx.fillRect(q.x - 1, q.y + 2, 2, 58);
  }
}

/** Flèche qui clignote au-dessus du début d'un rail : on le repère de loin. */
function signaleRail(ctx: CanvasRenderingContext2D, a: Vec, temps: number): void {
  const y = a.y - 64 + Math.round(Math.sin(temps * 6) * 4);
  ctx.fillStyle = Math.sin(temps * 6) > 0 ? '#fcc66c' : '#f69454';
  for (let r = 0; r < 4; r++) ctx.fillRect(a.x - 9 + r * 3, y + r * 3, 18 - r * 6, 3);
  ctx.fillStyle = '#1a1020';
  ctx.fillRect(a.x - 1, y - 10, 3, 9);
}

function rail(c: Cadre, t: Trace, p: Palette): void {
  const ctx = c.ctx;
  chemin(ctx, t.points);
  ctx.lineCap = 'round';
  ctx.strokeStyle = p.trait;
  ctx.lineWidth = 7;
  ctx.stroke();
  ctx.strokeStyle = '#b8c0d0';
  ctx.lineWidth = 4;
  ctx.stroke();
  chemin(ctx, t.points, -1);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1;
  ctx.stroke();
  const a = t.points[0]!;
  const b = t.points[t.points.length - 1]!;
  signaleRail(ctx, a, c.temps);
  const k = (c.temps * 0.6) % 1.4;
  if (k <= 1) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(a.x + (b.x - a.x) * k - 6, a.y + (b.y - a.y) * k - 3, 12, 3);
  }
}

/** `sol` : illustration du sol du lieu (banque), sinon matière générée. */
export function dessineTerrain(c: Cadre, traces: readonly Trace[], p: Palette, img?: ImageRognee): void {
  // les passerelles d'abord : le quai cache le pied de leurs piliers
  if (img) for (const t of traces) if (t.genre === 'plateforme') passerelle(c, t, p);
  for (const t of traces) if (t.genre === 'rail') poteaux(c.ctx, t, p);
  for (const t of traces) if (t.genre === 'sol') boucles(c, t, p, img);
  for (const t of traces) if (t.genre === 'sol') sol(c, t, p, img);
  for (const t of traces) {
    if (t.genre === 'module') module(c, t, p);
    else if (t.genre === 'plateforme' && !img) plateforme(c, t, p);
    else if (t.genre === 'rail') rail(c, t, p);
  }
}
