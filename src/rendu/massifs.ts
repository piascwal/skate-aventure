/* Les massifs (niveaux/massifs.ts) : derrière la piste, la maçonnerie du lieu quand la banque l'a (port, ville),
   sinon une falaise ou du béton dessinés en code. Un couronnement suit le dessus, où l'on roule. */
import { type Trace } from '../jeu/geometrie/trace';
import { type Vec } from '../jeu/geometrie/vecteur';
import { type Ambiance, type Massif, type Niveau } from '../jeu/niveaux/types';
import { type Ressources } from '../moteur/banque';
import { type ImageRognee } from '../moteur/images';
import { solSous } from '../jeu/geometrie/support';
import { PALETTES } from './palette';
import { UNITE_PAR_PIXEL } from './pixels';
import { hasardGraine, nuance } from './textures';
import { tuileEchafaudage, tuileFacades } from './tuiles-lieux';
import { type Cadre, visibleX } from './vue';

/** la façade seule, dans la fiche « <lieu>-mur » de la banque */
const CORPS = 1;
/** épaisseur du couronnement, et de son ombre sur la façade */
const COURONNEMENT = 9;
const OMBRE = 7;
/** le pied descend sous le sol, qui le cache */
const SOUS_LE_SOL = 30;
/** écart entre deux points du pied */
const PAS_PIED = 40;
const TUILE = 128;
const TUILE_ROCHE = 192;
/** le pied d'une falaise s'évase de chaque côté, en marches irrégulières */
const EVASEMENT = 110;
const MARCHES = 7;
const ENCRE = '#1a1020';

const TUILES = {
  roche: tuileRoche,
  beton: tuilePanneaux,
  facades: tuileFacades,
  echafaudage: tuileEchafaudage,
};

/** Matière en code par ambiance, et couleur. */
const MATIERES: Partial<Record<Ambiance, { genre: keyof typeof TUILES; couleur: string }>> = {
  plage: { genre: 'roche', couleur: '#b48a62' },
  'san-francisco': { genre: 'facades', couleur: '#e8b89a' },
  'big-one': { genre: 'echafaudage', couleur: '#3e2c70' },
  fise: { genre: 'beton', couleur: '#b9ab98' },
};
const MATIERE_DEFAUT = { genre: 'beton', couleur: '#8a8494' } as const;

function toile(l: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = l;
  c.height = h;
  return [c, c.getContext('2d')!];
}

/** Falaise : des blocs irréguliers qui se raccordent d'une tuile à l'autre, éclairés par le haut. */
function tuileRoche(base: string): HTMLCanvasElement {
  const T = TUILE_ROCHE;
  const [c, ctx] = toile(T, T);
  const r = hasardGraine(11);
  // de gros blocs, et des petits serrés entre eux (le poids agrandit la cellule)
  const blocs = Array.from({ length: 34 }, (_, i) => ({ x: r() * T, y: r() * T, k: r(), p: i < 9 ? 11 : 0 }));
  const ecart = (a: number, b: number) => ((a - b + 1.5 * T) % T) - T / 2;
  const tons = [-0.38, -0.2, -0.12, -0.05, 0, 0.07, 0.16].map((k) => nuance(base, k));
  for (let y = 0; y < T; y++)
    for (let x = 0; x < T; x++) {
      let [d1, d2, bloc, dy] = [Infinity, Infinity, 0, 0];
      blocs.forEach((b, i) => {
        const ey = ecart(y, b.y);
        const d = Math.hypot(ecart(x, b.x) * 0.85, ey * 1.2) - b.p;
        if (d < d1) [d2, d1, bloc, dy] = [d1, d, i, ey];
        else if (d < d2) d2 = d;
      });
      const bord = d2 - d1;
      const lumiere = bord < 6 && blocs[bloc]!.p ? (dy < -2 ? 2 : dy > 2 ? -2 : 0) : 0;
      const ton = 3 + Math.round(blocs[bloc]!.k * 1.4) + lumiere - (r() < 0.07 ? 1 : 0);
      ctx.fillStyle = tons[bord < 1.5 ? 0 : Math.max(1, Math.min(6, ton))]!;
      ctx.fillRect(x, y, 1, 1);
    }
  return c;
}

/** Béton banché : grands panneaux, trous de coffrage, coulures. */
function tuilePanneaux(base: string): HTMLCanvasElement {
  const [c, ctx] = toile(TUILE, TUILE);
  const r = hasardGraine(7);
  const pose = (couleur: string, x: number, y: number, l: number, h: number) => {
    ctx.fillStyle = couleur;
    ctx.fillRect(x, y, l, h);
  };
  pose(base, 0, 0, TUILE, TUILE);
  const D = TUILE / 2;
  for (const [i, j] of [
    [0, 0],
    [1, 0],
    [0, 1],
    [1, 1],
  ] as const) {
    const [x, y] = [i * D, j * D];
    pose(nuance(base, (r() - 0.5) * 0.12), x, y, D, D);
    for (let n = 0; n < 5; n++)
      pose(nuance(base, -0.1), x + 4 + Math.floor(r() * 54), y, 1, 8 + Math.floor(r() * 34));
    pose(nuance(base, 0.16), x, y + 1, D, 1);
    pose(nuance(base, -0.35), x, y, D, 1);
    pose(nuance(base, -0.35), x, y, 1, D);
    for (const [a, b] of [
      [12, 14],
      [50, 14],
      [12, 48],
      [50, 48],
    ] as const)
      pose(nuance(base, -0.45), x + a, y + b, 3, 3);
  }
  for (let n = 0; n < 900; n++)
    pose(nuance(base, r() < 0.5 ? -0.12 : 0.1), Math.floor(r() * TUILE), Math.floor(r() * TUILE), 1, 1);
  return c;
}

const motifs = new Map<string, CanvasPattern | null>();
const imagesLues = new WeakMap<ImageRognee, CanvasPattern | null>();

function motifDImage(ctx: CanvasRenderingContext2D, img: ImageRognee): CanvasPattern | null {
  if (!imagesLues.has(img)) {
    const [c, x] = toile(img.largeur, img.hauteur);
    x.drawImage(img.source, img.sx, img.sy, img.largeur, img.hauteur, 0, 0, img.largeur, img.hauteur);
    imagesLues.set(img, ctx.createPattern(c, 'repeat'));
  }
  return imagesLues.get(img) ?? null;
}

function motifDuLieu(ctx: CanvasRenderingContext2D, n: Niveau, res: Ressources): CanvasPattern | null {
  const img = n.lieu ? res.props.get(`${n.lieu}-mur`)?.images[CORPS] : undefined;
  if (img) return motifDImage(ctx, img);
  if (!motifs.has(n.ambiance)) {
    const { genre, couleur } = MATIERES[n.ambiance] ?? MATIERE_DEFAUT;
    motifs.set(n.ambiance, ctx.createPattern(TUILES[genre](couleur), 'repeat'));
  }
  return motifs.get(n.ambiance) ?? null;
}

interface Contour {
  x0: number;
  x1: number;
  chemin: Path2D;
  dessus: Path2D;
}
const contours = new WeakMap<Massif, Contour>();

/** Le flanc d'une falaise, de haut en bas : de plus en plus large, par à-coups. */
function flanc(haut: Vec, yBas: number, cote: 1 | -1): Vec[] {
  const r = hasardGraine(Math.round(haut.x));
  return Array.from({ length: MARCHES }, (_, i) => {
    const k = (i + 1) / MARCHES;
    return {
      x: haut.x + cote * EVASEMENT * k * (0.6 + 0.4 * k + (r() - 0.5) * 0.3),
      y: haut.y + (yBas - haut.y) * (k === 1 ? 1 : k - 0.5 / MARCHES + (r() - 0.5) * 0.08),
    };
  });
}

/** Contour du massif : son dessus, et son pied qui suit le sol (calculé une seule fois). */
function contourDe(m: Massif, traces: readonly Trace[], roche: boolean): Contour {
  const deja = contours.get(m);
  if (deja) return deja;
  const sols = traces.filter((t) => t.genre === 'sol');
  const a = m.dessus[0]!;
  const b = m.dessus[m.dessus.length - 1]!;
  const pied: Vec[] = [];
  let y = Math.max(a.y, b.y);
  for (let x = b.x; ; x = Math.max(a.x, x - PAS_PIED)) {
    y = solSous(sols, x, Math.min(a.y, b.y)) ?? y;
    pied.push({ x, y: y + SOUS_LE_SOL });
    if (x <= a.x) break;
  }
  const chemin = new Path2D();
  const dessus = new Path2D();
  m.dessus.forEach((p, i) => {
    chemin[i ? 'lineTo' : 'moveTo'](p.x, p.y);
    dessus[i ? 'lineTo' : 'moveTo'](p.x, p.y);
  });
  const flancs = roche
    ? { droit: flanc(b, pied[0]!.y, 1), gauche: flanc(a, pied[pied.length - 1]!.y, -1).reverse() }
    : { droit: [], gauche: [] };
  for (const p of [...flancs.droit, ...pied, ...flancs.gauche]) chemin.lineTo(p.x, p.y);
  chemin.closePath();
  const c = { x0: a.x - EVASEMENT, x1: b.x + EVASEMENT, chemin, dessus };
  contours.set(m, c);
  return c;
}

/** Couronnement : une bande qui suit le dessus, son liseré clair et son ombre sur la façade. */
function couronnement(ctx: CanvasRenderingContext2D, dessus: Path2D, bord: string, tranche: string): void {
  ctx.save();
  for (const [couleur, bas, epaisseur] of [
    ['#00000040', COURONNEMENT + OMBRE / 2, OMBRE],
    [tranche, COURONNEMENT / 2, COURONNEMENT],
    [bord, 1.5, 3],
  ] as const) {
    ctx.translate(0, bas);
    ctx.strokeStyle = couleur;
    ctx.lineWidth = epaisseur;
    ctx.stroke(dessus);
    ctx.translate(0, -bas);
  }
  ctx.restore();
}

/** Dessine les massifs visibles, derrière tout ce qui se roule (repère du monde déjà posé). */
export function dessineMassifs(c: Cadre, n: Niveau, res: Ressources): void {
  const [x0, x1] = visibleX(c);
  const ctx = c.ctx;
  const roche = MATIERES[n.ambiance]?.genre === 'roche';
  const vus = n.massifs.map((m) => contourDe(m, n.traces, roche)).filter((k) => k.x1 >= x0 && k.x0 <= x1);
  const motif = vus.length ? motifDuLieu(ctx, n, res) : null;
  if (!motif) return;
  // une seule origine pour tous : deux massifs voisins se fondent l'un dans l'autre
  motif.setTransform(new DOMMatrix([UNITE_PAR_PIXEL, 0, 0, UNITE_PAR_PIXEL, 0, 0]));
  ctx.lineJoin = 'round';
  ctx.strokeStyle = ENCRE;
  ctx.lineWidth = 5;
  for (const k of vus) ctx.stroke(k.chemin);
  ctx.fillStyle = motif;
  for (const k of vus) ctx.fill(k.chemin);
  const p = PALETTES[n.ambiance];
  for (const k of vus) couronnement(ctx, k.dessus, p.bord, nuance(p.sol, -0.15));
}
