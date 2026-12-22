/* La matière du sol dessiné en code : ce qu'on voit sous la surface (béton, ou l'échafaudage d'une méga-rampe),
   l'ombre en profondeur, les tags, et la surface elle-même (planches, ou trottoir et rails d'une rue). */
import { type Vec } from '../jeu/geometrie/vecteur';
import { type ImageRognee } from '../moteur/images';
import { hasard, tag } from './fond-outils';
import { type Palette } from './palette';
import { motifIllustre } from './sol-illustre';
import { Motifs, nuance, tuileBeton, tuileBois } from './textures';
import { tuileEchafaudage } from './tuiles-lieux';
import { type Cadre } from './vue';

const ECART_TAGS = 900;

const motifs = new WeakMap<CanvasRenderingContext2D, Motifs>();

export function matiere(
  c: Cadre,
  p: Palette,
  genre: 'sol' | 'module',
  img?: ImageRognee,
): CanvasPattern | string {
  if (img && genre === 'sol') return motifIllustre(c, img) ?? p.sol;
  let m = motifs.get(c.ctx);
  if (!m) motifs.set(c.ctx, (m = new Motifs(c.ctx)));
  const motif =
    genre === 'module'
      ? m.motif(`bois${p.module}`, () => tuileBois(p.module))
      : p.echafaudage
        ? m.motif(`planches${p.sol}`, () => tuileBois(p.sol))
        : m.motif(`beton${p.sol}`, () => tuileBeton(p.sol));
  return motif ?? (genre === 'module' ? p.module : p.sol);
}

export function chemin(ctx: CanvasRenderingContext2D, pts: readonly Vec[], dy = 0): void {
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y + dy) : ctx.moveTo(p.x, p.y + dy)));
}

/** Ombre qui suit le relief sous la surface : la matière s'assombrit en profondeur. */
export function profondeur(ctx: CanvasRenderingContext2D, pts: readonly Vec[]): void {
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

export function tags(c: Cadre, pts: readonly Vec[], p: Palette): void {
  if (p.echafaudage) return;
  const debut = Math.ceil(pts[0]!.x / ECART_TAGS);
  for (let n = debut; n * ECART_TAGS < pts[pts.length - 1]!.x; n++) {
    if (hasard(n * 7.7) < 0.45) continue;
    const x = n * ECART_TAGS;
    const q = pts.find((v) => v.x >= x);
    if (q) tag(c, n * 5, x, q.y + 36 + hasard(n) * 30, 0.9, p.tags);
  }
}

/** Ce qu'on voit sous la surface : la terre du lieu, ou l'échafaudage qui porte la méga-rampe. */
export function dessous(c: Cadre, p: Palette): CanvasPattern | string {
  const surface = matiere(c, p, 'sol');
  const { echafaudage } = p;
  if (!echafaudage) return surface;
  return (
    motifs.get(c.ctx)?.motif(`echafaudage${echafaudage}`, () => tuileEchafaudage(echafaudage)) ?? echafaudage
  );
}

/** Une rue : trottoir, puis les rails du tramway. Une méga-rampe : ses planches. */
export function surface(c: Cadre, pts: readonly Vec[], p: Palette): void {
  const { ctx } = c;
  const bande = (dy: number, epaisseur: number, couleur: CanvasPattern | string) => {
    chemin(ctx, pts, dy);
    ctx.strokeStyle = couleur;
    ctx.lineWidth = epaisseur;
    ctx.stroke();
  };
  if (p.echafaudage) {
    bande(18, 36, p.trait);
    bande(16, 32, matiere(c, p, 'sol'));
  }
  if (!p.rue) return;
  bande(8, 10, p.rue.trottoir);
  bande(14, 2, p.trait);
  for (const dy of [24, 40]) {
    bande(dy + 2, 2, p.trait);
    bande(dy, 2, p.rue.rails);
  }
  bande(32, 2, nuance(p.sol, -0.45));
}
