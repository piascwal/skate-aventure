/* La toile des écrans du personnage : un ou deux plateaux séparés par une grande diagonale, qui glisse quand on choisit.
   Couché, ils sont côte à côte ; debout, l'un au-dessus de l'autre. S'arrête toute seule quand on quitte l'écran. */
import { type Plateau, type Zone } from '../rendu/plateau';

/** plus petit côté de la toile (pixels) */
const PETIT_COTE = 400;
/** décalage de la diagonale entre ses deux bouts, en part du petit côté */
const PENTE = 0.22;
const TRAIT = 7;
const RAYURE = 26;
/** la place gardée en haut pour le titre */
const TITRE = 58;

export interface Reglage {
  /** le second plateau, ou rien : le panneau des stats prend sa place */
  second: Plateau | null;
  /** part de l'écran donnée au premier ; la diagonale y glisse */
  part: () => number;
  ombres: () => readonly [number, number];
  /** un personnage retombe de son saut */
  pose?: () => void;
}

type Point = readonly [number, number];

function trace(ctx: CanvasRenderingContext2D, points: readonly Point[]): void {
  ctx.beginPath();
  for (const [x, y] of points) ctx.lineTo(Math.round(x), Math.round(y));
  ctx.closePath();
}

export class ToilePlateaux {
  readonly canvas = document.createElement('canvas');
  private readonly ctx = this.canvas.getContext('2d')!;
  private part: number;
  private ombres: [number, number];
  private avant = 0;
  private vue = false;

  constructor(
    private readonly premier: Plateau,
    private readonly r: Reglage,
  ) {
    this.canvas.className = 'toile-plateaux';
    this.part = r.part();
    this.ombres = [...r.ombres()];
    requestAnimationFrame((t) => this.image(t));
  }

  private image(t: number): void {
    // montrée juste après sa création ; ensuite, la quitter arrête tout
    if (this.canvas.isConnected) this.vue = true;
    else if (this.vue) return;
    const dt = Math.min(0.05, this.avant ? (t - this.avant) / 1000 : 0);
    this.avant = t;
    if (this.vue) this.maj(dt);
    requestAnimationFrame((s) => this.image(s));
  }

  private maj(dt: number): void {
    const vers = Math.min(1, dt * 9);
    this.part += (this.r.part() - this.part) * vers;
    const but = this.r.ombres();
    this.ombres = [
      this.ombres[0] + (but[0] - this.ombres[0]) * vers,
      this.ombres[1] + (but[1] - this.ombres[1]) * vers,
    ];
    const pose = [this.premier.avance(dt), this.r.second?.avance(dt)].some(Boolean);
    if (pose) this.r.pose?.();
    this.dessine();
  }

  private dessine(): void {
    const { clientWidth: cl, clientHeight: ch } = this.canvas;
    if (!cl || !ch) return;
    const k = PETIT_COTE / Math.min(cl, ch);
    const [l, h] = [Math.round(cl * k), Math.round(ch * k)];
    if (this.canvas.width !== l || this.canvas.height !== h) {
      this.canvas.width = l;
      this.canvas.height = h;
    }
    this.ctx.imageSmoothingEnabled = false;
    if (l > h) this.couche(l, h);
    else this.debout(l, h);
  }

  /** Côte à côte. */
  private couche(l: number, h: number): void {
    const x = l * this.part;
    const p = (h * PENTE) / 2;
    const zone = (de: number, a: number): Zone => ({
      x: de - p,
      y: 0,
      l: a - de + p * 2,
      h,
      centre: (de + a) / 2,
      large: a - de - p,
      sol: Math.round(h * 0.78),
      nom: TITRE,
    });
    const coins: Point[] = [
      [0, 0],
      [x + p, 0],
      [x - p, h],
      [0, h],
    ];
    const autres: Point[] = [
      [x + p, 0],
      [l, 0],
      [l, h],
      [x - p, h],
    ];
    this.cotes([coins, zone(0, x)], [autres, zone(x, l)], [coins[1]!, coins[2]!]);
  }

  /** L'un au-dessus de l'autre. */
  private debout(l: number, h: number): void {
    const y = h * this.part;
    const p = (l * PENTE) / 4;
    const zone = (de: number, a: number, haut: number): Zone => ({
      x: 0,
      y: de - p,
      l,
      h: a - de + p * 2,
      centre: l / 2,
      large: l,
      sol: Math.round(a - Math.max(60, (a - de) * 0.2)),
      nom: de + haut,
    });
    const coins: Point[] = [
      [0, 0],
      [l, 0],
      [l, y - p],
      [0, y + p],
    ];
    const autres: Point[] = [
      [l, y - p],
      [l, h],
      [0, h],
      [0, y + p],
    ];
    this.cotes([coins, zone(0, y, TITRE)], [autres, zone(y, h, 34)], [coins[2]!, coins[3]!]);
  }

  private cotes(a: [Point[], Zone], b: [Point[], Zone], bord: [Point, Point]): void {
    const { ctx } = this;
    const decoupe = (points: Point[], dessin: () => void) => {
      ctx.save();
      trace(ctx, points);
      ctx.clip();
      dessin();
      ctx.restore();
    };
    decoupe(a[0], () => this.premier.dessine(ctx, a[1], this.ombres[0]));
    const { second } = this.r;
    if (second) decoupe(b[0], () => second.dessine(ctx, b[1], this.ombres[1]));
    else decoupe(b[0], () => this.panneau(b[1], bord));
    this.scotch(bord);
  }

  /** À la place du second plateau : des rayures sombres, parallèles à la diagonale. */
  private panneau(z: Zone, [[x1, y1], [x2, y2]]: [Point, Point]): void {
    const { ctx } = this;
    ctx.fillStyle = '#241a33';
    ctx.fillRect(z.x, z.y, z.l, z.h);
    ctx.strokeStyle = '#2d2140';
    ctx.lineWidth = RAYURE;
    const enLargeur = Math.abs(x2 - x1) > Math.abs(y2 - y1);
    for (let d = RAYURE; d < z.l + z.h; d += RAYURE * 2) {
      const [dx, dy] = enLargeur ? [0, d] : [d, 0];
      ctx.beginPath();
      ctx.moveTo(x1 + dx, y1 + dy);
      ctx.lineTo(x2 + dx, y2 + dy);
      ctx.stroke();
    }
  }

  /** La bande crème entre les deux, bordée d'encre. */
  private scotch([[x1, y1], [x2, y2]]: [Point, Point]): void {
    for (const [epais, couleur] of [
      [TRAIT * 2, '#1a1020'],
      [TRAIT, '#ffecb2'],
    ] as const) {
      this.ctx.strokeStyle = couleur;
      this.ctx.lineWidth = epais;
      this.ctx.beginPath();
      this.ctx.moveTo(x1, y1);
      this.ctx.lineTo(x2, y2);
      this.ctx.stroke();
    }
  }
}
