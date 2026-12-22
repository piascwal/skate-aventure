/* Dessin des tracés, avec de la matière : sol en béton granuleux (ou neige tassée) ombré en profondeur,
   bordure éclairée, tags ; boucles en anneau ; modules en planches avec coping métallique ; plateformes
   en béton peintes ; rails métalliques sur poteaux, avec un reflet qui file. */
import { type Trace } from '../jeu/geometrie/trace';
import { type Vec } from '../jeu/geometrie/vecteur';
import { type ImageRognee } from '../moteur/images';
import { hasard, tag } from './fond-outils';
import { type Palette } from './palette';
import { caisse, looping, passerelle } from './ouvrages';
import { type KitLooping, loopingDuKit } from './loopings';
import { type KitRail, railDuKit } from './rails';
import { matsDeVoute, pisteDeVoute } from './voutes';
import { type KitRampe, mezzanineDuKit, moduleDuKit } from './kit-rampe';
import { type KitJetee, gardeCorps, jeteeDuKit } from './jetee';
import { type KitBeton, bancDuKit, fondDePiscine } from './beton';

/** pièces de la banque pour les barres et les loopings, et tous les tracés du niveau (les poteaux
    descendent jusqu'à ce qui porte la barre) */
export interface KitDessin {
  rail?: KitRail | undefined;
  looping?: KitLooping | undefined;
  rampe?: KitRampe | undefined;
  jetee?: KitJetee | undefined;
  beton?: KitBeton | undefined;
  supports: readonly Trace[];
  /** tracés dessinés par une image (dessus des murs) : les pieds des barres s'y enfoncent */
  illustres: readonly number[];
  /** replay en 3D : le sol a son propre volume et rien ne clignote, on ne dessine que le reste */
  sansSol?: boolean;
}
import { motifIllustre, solIllustre } from './sol-illustre';
import { Motifs, nuance, tuileBeton, tuileBois, tuileNeige } from './textures';
import { type Cadre, visibleX } from './vue';

const EPAISSEUR_BORD = 5;
const EPAISSEUR_PLATEFORME = 16;
const ECART_TAGS = 900;

const motifs = new WeakMap<CanvasRenderingContext2D, Motifs>();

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
const hauteurs = new WeakMap<Trace, [number, number]>();

/** Une ligne haute passe souvent loin au-dessus de l'écran : son tablier n'est alors pas dessiné. */
function horsDeVue(c: Cadre, t: Trace): boolean {
  let h = hauteurs.get(t);
  if (!h) {
    const ys = t.points.map((p) => p.y);
    hauteurs.set(t, (h = [Math.min(...ys), Math.max(...ys)]));
  }
  const demi = c.vue.hauteur / 2 + 80;
  return h[1] < c.cam.y - demi || h[0] > c.cam.y + demi;
}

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

function boucles(c: Cadre, t: Trace, p: Palette, img?: ImageRognee, kit?: KitLooping): void {
  for (const [a, b] of t.boucles) {
    const pts = t.points.slice(a, b + 1);
    if (kit) {
      loopingDuKit(c, pts, kit, a % 2 === 1);
      continue;
    }
    if (img) {
      looping(c, pts);
      continue;
    }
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

function rail(c: Cadre, t: Trace, p: Palette, kit?: KitDessin): void {
  const ctx = c.ctx;
  if (t.habillage === 'garde-corps' && kit?.jetee) return gardeCorps(c, t, kit.jetee);
  if (t.habillage === 'banc' && kit?.beton) return bancDuKit(c, t, kit.beton);
  if (t.habillage === 'image') return;
  if (kit?.rail) {
    const [x0, x1] = visibleX(c);
    const fin = t.points[t.points.length - 1]!;
    if (fin.x < x0 || t.points[0]!.x > x1) return;
    railDuKit(ctx, t, kit.rail, kit);
    if (!kit.sansSol) signaleRail(ctx, t.points[0]!, c.temps);
    return;
  }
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
  if (kit?.sansSol) return;
  signaleRail(ctx, a, c.temps);
  const k = (c.temps * 0.6) % 1.4;
  if (k <= 1) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(a.x + (b.x - a.x) * k - 6, a.y + (b.y - a.y) * k - 3, 12, 3);
  }
}

/** `sol` : illustration du sol du lieu (banque), sinon matière générée. */
export function dessineTerrain(
  c: Cadre,
  traces: readonly Trace[],
  p: Palette,
  img?: ImageRognee,
  kit?: KitDessin,
): void {
  // les mâts des lignes hautes sont derrière tout ce qui se roule
  for (const t of traces) if (t.haute) matsDeVoute(c, t, kit?.supports ?? traces, kit?.looping);
  // les passerelles d'abord : le quai cache le pied de leurs piliers
  for (const t of traces)
    if (t.haute && horsDeVue(c, t)) continue;
    else if (t.genre === 'plateforme' && kit?.jetee) jeteeDuKit(c, t, kit.jetee, kit.supports);
    else if (t.genre === 'plateforme' && kit?.rampe) mezzanineDuKit(c, t, kit.rampe, kit.supports);
    else if (t.genre === 'plateforme' && img) passerelle(c, t);
  // sans le kit, les poteaux passent derrière le quai ; ceux du kit ont une platine posée dessus
  if (!kit?.rail) for (const t of traces) if (t.genre === 'rail') poteaux(c.ctx, t, p);
  for (const t of traces) if (t.genre === 'voute') matsDeVoute(c, t, kit?.supports ?? traces, kit?.looping);
  for (const t of traces) if (t.genre === 'sol') boucles(c, t, p, img, kit?.looping);
  if (!kit?.sansSol) {
    for (const t of traces) if (t.piscine && kit?.beton) fondDePiscine(c, t, kit.beton);
    for (const t of traces) if (t.genre === 'sol') sol(c, t, p, img);
  }
  for (const t of traces) {
    if (t.genre === 'module' && kit?.rampe) moduleDuKit(c, t, kit.rampe);
    else if (t.genre === 'module') module(c, t, p);
    else if (t.genre === 'plateforme' && !img) plateforme(c, t, p);
    else if (t.genre === 'rail') rail(c, t, p, kit);
    else if (t.genre === 'caisse') caisse(c, t);
    else if (t.genre === 'voute') pisteDeVoute(c, t, kit?.supports ?? traces, kit?.looping);
  }
}
