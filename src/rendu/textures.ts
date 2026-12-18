/* Textures générées en code (aucune image) : béton granuleux et fissuré, bois de rampe en planches,
   neige tassée, grain de film. Chaque tuile est dessinée une fois puis répétée en motif ; ses pixels
   suivent le zoom du monde, ce qui garde l'aspect 8 bits. */

/** Générateur pseudo-aléatoire reproductible (mulberry32). */
export function hasardGraine(graine: number): () => number {
  let a = graine >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Éclaircit (k > 0) ou assombrit (k < 0) une couleur #rrggbb. */
export function nuance(couleur: string, k: number): string {
  const n = parseInt(couleur.slice(1), 16);
  const f = (v: number) => Math.round(Math.max(0, Math.min(255, k > 0 ? v + (255 - v) * k : v * (1 + k))));
  const r = f((n >> 16) & 255);
  const g = f((n >> 8) & 255);
  const b = f(n & 255);
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}

function toile(l: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = l;
  c.height = h;
  return [c, c.getContext('2d')!];
}

function grains(
  ctx: CanvasRenderingContext2D,
  l: number,
  h: number,
  couleurs: string[],
  part: number,
  r: () => number,
) {
  for (let i = 0; i < l * h * part; i++) {
    ctx.fillStyle = couleurs[Math.floor(r() * couleurs.length)]!;
    ctx.fillRect(Math.floor(r() * l), Math.floor(r() * h), 1, 1);
  }
}

/** Béton : grain clair et sombre, taches, fissures et joints de dalles. */
export function tuileBeton(base: string, graine = 1): HTMLCanvasElement {
  const T = 64;
  const [c, ctx] = toile(T, T);
  const r = hasardGraine(graine);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, T, T);
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = nuance(base, r() < 0.5 ? -0.08 : 0.06);
    const x = Math.floor(r() * T);
    const y = Math.floor(r() * T);
    const t = 4 + Math.floor(r() * 9);
    ctx.fillRect(x, y, t, Math.ceil(t * 0.6));
    ctx.fillRect(x + 1, y - 1, t - 2, 1);
  }
  grains(
    ctx,
    T,
    T,
    [nuance(base, -0.18), nuance(base, -0.1), nuance(base, 0.12), nuance(base, 0.2)],
    0.16,
    r,
  );
  ctx.fillStyle = nuance(base, -0.3);
  let x = Math.floor(r() * T);
  let y = 8 + Math.floor(r() * 20);
  for (let i = 0; i < 22; i++) {
    ctx.fillRect(x, y, 1, 1);
    x = (x + 1) % T;
    y = Math.max(0, Math.min(T - 1, y + Math.round(r() * 2 - 1)));
  }
  ctx.fillStyle = nuance(base, -0.22);
  ctx.fillRect(0, T - 1, T, 1);
  ctx.fillRect(T / 2 - 1, 0, 1, T);
  return c;
}

/** Bois de rampe : planches verticales, joints, veines et clous. */
export function tuileBois(base: string, graine = 2): HTMLCanvasElement {
  const [c, ctx] = toile(32, 48);
  const r = hasardGraine(graine);
  for (let p = 0; p < 4; p++) {
    ctx.fillStyle = nuance(base, (r() - 0.5) * 0.16);
    ctx.fillRect(p * 8, 0, 8, 48);
    ctx.fillStyle = nuance(base, -0.14);
    for (let v = 0; v < 3; v++)
      ctx.fillRect(p * 8 + 2 + Math.floor(r() * 4), Math.floor(r() * 40), 1, 4 + Math.floor(r() * 6));
    ctx.fillStyle = nuance(base, -0.35);
    ctx.fillRect(p * 8, 0, 1, 48);
    ctx.fillStyle = '#2a2a30';
    ctx.fillRect(p * 8 + 3, 4, 1, 1);
    ctx.fillRect(p * 8 + 3, 28, 1, 1);
  }
  grains(ctx, 32, 48, [nuance(base, 0.12), nuance(base, -0.2)], 0.06, r);
  return c;
}

/** Neige tassée : bleuté avec des paillettes. */
export function tuileNeige(base: string, graine = 3): HTMLCanvasElement {
  const T = 48;
  const [c, ctx] = toile(T, T);
  const r = hasardGraine(graine);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, T, T);
  grains(ctx, T, T, [nuance(base, -0.08), nuance(base, -0.04), '#ffffff'], 0.12, r);
  return c;
}

/** Grain de film : bruit clair et sombre très léger, posé sur toute l'image. */
export function tuileGrain(graine = 4): HTMLCanvasElement {
  const T = 128;
  const [c, ctx] = toile(T, T);
  const r = hasardGraine(graine);
  grains(ctx, T, T, ['#ffffff', '#000000'], 0.22, r);
  return c;
}

/** Motifs prêts à l'emploi, créés une seule fois par contexte. */
export class Motifs {
  private readonly cache = new Map<string, CanvasPattern | null>();

  constructor(private readonly ctx: CanvasRenderingContext2D) {}

  motif(cle: string, cree: () => HTMLCanvasElement): CanvasPattern | null {
    if (!this.cache.has(cle)) this.cache.set(cle, this.ctx.createPattern(cree(), 'repeat'));
    return this.cache.get(cle) ?? null;
  }
}
