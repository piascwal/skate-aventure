/* La planche de skate en volume, qu'on tourne dans tous les sens : plateau aux bouts relevés, tranche, trucks et roues en
   facettes texturées, éclairées par paliers (pas de dégradé lisse) et posées sur une grille de pixels, contour noir compris.
   Sert à l'observer de près dans la boutique, et au skate coin. Calcul pur, sans canvas. */
import { type Planche } from '../jeu/planches';
import { type Couleurs } from './pinceau';
import { DECK, demiLargeur, dessousDe } from './planche-deck';

type V3 = readonly [number, number, number];
type Rvb = readonly [number, number, number];

/** Quatre coins ; `uv` (0 à 1 en travers et le long) quand la facette porte une image, sinon une couleur unie. */
interface Facette {
  coins: readonly [V3, V3, V3, V3];
  uv?: readonly (readonly [number, number])[];
  image?: readonly (Rvb | null)[];
  couleur: Rvb;
}

export interface Vue3D {
  /** autour de l'axe vertical de l'écran (radians) : 0 montre le dessous, un demi-tour le grip */
  tour: number;
  /** vers nous ou vers le fond */
  bascule: number;
  /** penchée sur le côté, dans le plan de l'écran */
  penche: number;
  /** pixels par unité (la planche mesure 30 unités de long) */
  echelle: number;
}

/** Proportions par rapport à une vraie planche : [le long, en épaisseur, en travers]. */
export type Proportions = V3;
const NATUREL: Proportions = [1, 1, 1];

const DEMI_LONGUEUR = 15;
const DEMI_LARGEUR = 4;
const DEBUT_BOUT = 9;
const HAUT_DU_BOUT = 2.8;
const EPAISSEUR = 0.8;
const AXE_TRUCK = 9;
const RAYON_ROUE = 1.55;
/** facettes le long de la planche ; tours de roue */
const PAS_LONG = 44;
const COTES_ROUE = 12;
/** distance de l'œil (unités) : un peu de perspective */
const OEIL = 90;
/** d'où vient la lumière : en haut à gauche, devant (unités de l'écran, y vers le haut) */
const LUMIERE: V3 = [-0.42, 0.45, 0.79];
const PALIERS = [0.5, 0.66, 0.82, 1, 1.14];
const NOIR: Rvb = [17, 17, 20];

const rvb = (c: string): Rvb => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)) as unknown as Rvb;
const image = (c: Couleurs): (Rvb | null)[] => c.map((x) => (x ? rvb(x) : null));

/** Le grip : noir, un peu de grain, et les huit vis des trucks. */
function dessusDe(p: Planche): Couleurs {
  const vis = (x: number, y: number) =>
    [11, 20].includes(x) && [20, 28, DECK.h - 29, DECK.h - 21].includes(y);
  return Array.from({ length: DECK.l * DECK.h }, (_, k) => {
    const x = k % DECK.l;
    const y = Math.floor(k / DECK.l);
    if (vis(x, y)) return '#c8ccd4';
    return (x * 7 + y * 13) % 11 === 0 ? '#3c3c48' : p.grip;
  });
}

const relief = (x: number) =>
  HAUT_DU_BOUT * (Math.max(0, Math.abs(x) - DEBUT_BOUT) / (DEMI_LONGUEUR - DEBUT_BOUT)) ** 1.6;

/** Les tranches de la planche en travers, plus serrées aux bouts : ils restent ronds. */
function coupes(): { x: number; y: number; demi: number; u: number }[] {
  return Array.from({ length: PAS_LONG + 1 }, (_, i) => {
    const x = -DEMI_LONGUEUR * Math.cos((Math.PI * i) / PAS_LONG);
    const u = (x / DEMI_LONGUEUR + 1) / 2;
    return { x, y: relief(x), demi: DEMI_LARGEUR * demiLargeur(u), u };
  });
}

function plateau(p: Planche): Facette[] {
  const dessous = image(dessousDe(p));
  const dessus = image(dessusDe(p));
  const tranche = rvb(p.dominante);
  const c = coupes();
  return c.slice(1).flatMap((b, i) => {
    const a = c[i]!;
    const large = (d: number) => (d / DEMI_LARGEUR + 1) / 2;
    const uv = [
      [large(-a.demi), a.u],
      [large(a.demi), a.u],
      [large(b.demi), b.u],
      [large(-b.demi), b.u],
    ] as const;
    const face = (h: number): Facette['coins'] => [
      [a.x, a.y + h, -a.demi],
      [a.x, a.y + h, a.demi],
      [b.x, b.y + h, b.demi],
      [b.x, b.y + h, -b.demi],
    ];
    const cote = (s: 1 | -1): Facette => ({
      coins: [
        [a.x, a.y, s * a.demi],
        [a.x, a.y + EPAISSEUR, s * a.demi],
        [b.x, b.y + EPAISSEUR, s * b.demi],
        [b.x, b.y, s * b.demi],
      ],
      couleur: tranche,
    });
    return [
      { coins: face(0), uv, image: dessous, couleur: tranche },
      { coins: face(EPAISSEUR), uv, image: dessus, couleur: rvb(p.grip) },
      cote(1),
      cote(-1),
    ];
  });
}

/** Un bloc droit, de coin à coin. */
function bloc([x0, y0, z0]: V3, [x1, y1, z1]: V3, couleur: Rvb): Facette[] {
  const f = (...coins: [V3, V3, V3, V3]): Facette => ({ coins, couleur });
  return [
    f([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]),
    f([x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]),
    f([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]),
    f([x0, y0, z0], [x0, y1, z0], [x0, y1, z1], [x0, y0, z1]),
    f([x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]),
  ];
}

/** Un cylindre couché en travers : bande de roulement, puis les deux flancs (moyeu au milieu). */
function roue(cx: number, cz: number, couleur: Rvb, moyeu: Rvb): Facette[] {
  const y = -2.1;
  const point = (i: number, z: number, r = RAYON_ROUE): V3 => {
    const a = (2 * Math.PI * i) / COTES_ROUE;
    return [cx + Math.cos(a) * r, y + Math.sin(a) * r, z];
  };
  const [z0, z1] = [cz - 0.8, cz + 0.8];
  const milieu = (z: number): V3 => [cx, y, z];
  return Array.from({ length: COTES_ROUE }, (_, i): Facette[] => {
    const flanc = (z: number, r: number, c: Rvb): Facette => ({
      coins: [milieu(z), point(i, z, r), point(i + 1, z, r), milieu(z)],
      couleur: c,
    });
    return [
      { coins: [point(i, z0), point(i, z1), point(i + 1, z1), point(i + 1, z0)], couleur },
      flanc(z0, RAYON_ROUE, couleur),
      flanc(z1, RAYON_ROUE, couleur),
      flanc(z0 - 0.02, 0.6, moyeu),
      flanc(z1 + 0.02, 0.6, moyeu),
    ];
  }).flat();
}

function trains(p: Planche): Facette[] {
  const metal = rvb(p.trucks);
  const sombre = metal.map((c) => c * 0.6) as unknown as Rvb;
  return [-AXE_TRUCK, AXE_TRUCK].flatMap((x) => [
    ...bloc([x - 1.9, -0.5, -1.3], [x + 1.9, 0, 1.3], sombre),
    ...bloc([x - 0.8, -1.7, -1], [x + 0.8, -0.5, 1], metal),
    ...bloc([x - 0.45, -2.5, -3.2], [x + 0.45, -1.6, 3.2], metal),
    ...[-3.6, 3.6].flatMap((z) => roue(x, z, rvb(p.roues), sombre)),
  ]);
}

const modeles = new Map<string, Facette[]>();

function modele(p: Planche): Facette[] {
  const deja = modeles.get(p.id);
  if (deja) return deja;
  const m = [...plateau(p), ...trains(p)];
  modeles.set(p.id, m);
  return m;
}

/** De la planche (x le long, y vers le grip, z en travers) à l'écran (droite, haut, vers nous). */
function oriente(v: Vue3D, k: Proportions): (p: V3) => V3 {
  const [ct, st] = [Math.cos(v.tour), Math.sin(v.tour)];
  const [cb, sb] = [Math.cos(v.bascule), Math.sin(v.bascule)];
  const [cp, sp] = [Math.cos(v.penche), Math.sin(v.penche)];
  return ([x, y, z]) => {
    // debout, nose en haut, le dessous vers nous
    const [d, h, n] = [z * k[2], -x * k[0], -(y - 0.4) * k[1]];
    const [x1, z1] = [d * ct + n * st, n * ct - d * st];
    const [y2, z2] = [h * cb - z1 * sb, h * sb + z1 * cb];
    return [x1 * cp - y2 * sp, x1 * sp + y2 * cp, z2];
  };
}

function eclaire(a: V3, b: V3, c: V3, d: V3): number {
  // les diagonales : justes même quand deux coins se confondent (au bout du nose)
  const [u, v] = [c.map((x, i) => x - a[i]!), d.map((x, i) => x - b[i]!)] as unknown as [V3, V3];
  let n: V3 = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  if (n[2] < 0) n = [-n[0], -n[1], -n[2]];
  const force = (n[0] * LUMIERE[0] + n[1] * LUMIERE[1] + n[2] * LUMIERE[2]) / (Math.hypot(...n) || 1);
  const rang = Math.round(((force + 0.35) / 1.35) * (PALIERS.length - 1));
  return PALIERS[Math.max(0, Math.min(PALIERS.length - 1, rang))]!;
}

/** Image RVBA de `largeur` pixels, la planche au milieu. */
export class ToilePlanche {
  readonly pixels: Uint8ClampedArray<ArrayBuffer>;
  private readonly profondeur: Float32Array;

  constructor(
    readonly largeur: number,
    readonly hauteur: number,
  ) {
    this.pixels = new Uint8ClampedArray(largeur * hauteur * 4);
    this.profondeur = new Float32Array(largeur * hauteur);
  }

  dessine(p: Planche, v: Vue3D, proportions = NATUREL): this {
    this.pixels.fill(0);
    this.profondeur.fill(-Infinity);
    const place = oriente(v, proportions);
    for (const f of modele(p)) {
      const [a, b, c, d] = f.coins.map(place) as [V3, V3, V3, V3];
      const lumiere = eclaire(a, b, c, d);
      const [pa, pb, pc, pd] = [a, b, c, d].map((q) => this.ecran(q, v.echelle)) as [V3, V3, V3, V3];
      this.triangle([pa, pb, pc], [0, 1, 2], f, lumiere);
      this.triangle([pa, pc, pd], [0, 2, 3], f, lumiere);
    }
    this.contoure();
    return this;
  }

  private ecran([x, y, z]: V3, echelle: number): V3 {
    const k = (echelle * OEIL) / (OEIL - z);
    return [this.largeur / 2 + x * k, this.hauteur / 2 - y * k, z];
  }

  private triangle([a, b, c]: [V3, V3, V3], rangs: readonly number[], f: Facette, lumiere: number): void {
    const aire = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
    if (Math.abs(aire) < 1e-6) return;
    const borne = (i: 0 | 1, max: number) => [
      Math.max(0, Math.floor(Math.min(a[i], b[i], c[i]) - 0.5)),
      Math.min(max - 1, Math.ceil(Math.max(a[i], b[i], c[i]) - 0.5)),
    ];
    const [x0, x1] = borne(0, this.largeur) as [number, number];
    const [y0, y1] = borne(1, this.hauteur) as [number, number];
    const uv = f.uv && rangs.map((r) => f.uv![r]!);
    for (let j = y0; j <= y1; j++)
      for (let i = x0; i <= x1; i++) {
        const [px, py] = [i + 0.5, j + 0.5];
        const wb = ((px - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (py - a[1])) / aire;
        const wc = ((b[0] - a[0]) * (py - a[1]) - (px - a[0]) * (b[1] - a[1])) / aire;
        const wa = 1 - wb - wc;
        if (wa < -1e-4 || wb < -1e-4 || wc < -1e-4) continue;
        const k = j * this.largeur + i;
        const z = wa * a[2] + wb * b[2] + wc * c[2];
        if (z <= this.profondeur[k]!) continue;
        const u = uv && wa * uv[0]![0] + wb * uv[1]![0] + wc * uv[2]![0];
        const t = uv && wa * uv[0]![1] + wb * uv[1]![1] + wc * uv[2]![1];
        this.profondeur[k] = z;
        this.pose(k, u === undefined ? f.couleur : texel(f, u, t!), lumiere);
      }
  }

  private pose(k: number, c: Rvb, lumiere: number): void {
    for (let i = 0; i < 3; i++) this.pixels[k * 4 + i] = c[i]! * lumiere;
    this.pixels[k * 4 + 3] = 255;
  }

  private contoure(): void {
    const { largeur: l, profondeur: z } = this;
    const plein = (k: number) => (z[k] ?? -Infinity) > -Infinity;
    for (let k = 0; k < z.length; k++) {
      if (plein(k)) continue;
      const i = k % l;
      if ((i > 0 && plein(k - 1)) || (i < l - 1 && plein(k + 1)) || plein(k - l) || plein(k + l))
        this.pose(k, NOIR, 1);
    }
  }
}

function texel(f: Facette, u: number, v: number): Rvb {
  const i = Math.max(0, Math.min(DECK.l - 1, Math.floor(u * DECK.l)));
  const j = Math.max(0, Math.min(DECK.h - 1, Math.floor(v * DECK.h)));
  return f.image?.[j * DECK.l + i] ?? f.couleur;
}
