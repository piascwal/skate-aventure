/* Un petit pinceau de pixel art sans canvas : des formes pleines, sans lissage, posées sur une grille de couleurs. */

export type Couleurs = (string | null)[];
export type Coin = readonly [x: number, y: number];

export class Pinceau {
  readonly grille: Couleurs;

  constructor(
    readonly largeur: number,
    readonly hauteur: number,
  ) {
    this.grille = new Array<string | null>(largeur * hauteur).fill(null);
  }

  point(x: number, y: number, couleur: string | null): void {
    if (x >= 0 && y >= 0 && x < this.largeur && y < this.hauteur) this.grille[y * this.largeur + x] = couleur;
  }

  /** Peint chaque pixel dont le centre est dans la forme. */
  forme(couleur: string, dedans: (x: number, y: number) => boolean): void {
    for (let y = 0; y < this.hauteur; y++)
      for (let x = 0; x < this.largeur; x++) if (dedans(x + 0.5, y + 0.5)) this.point(x, y, couleur);
  }

  rect(couleur: string, x: number, y: number, l: number, h: number): void {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + l; i++) this.point(i, j, couleur);
  }

  ovale(couleur: string, cx: number, cy: number, rx: number, ry = rx): void {
    this.forme(couleur, (x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1);
  }

  poly(couleur: string, coins: readonly Coin[]): void {
    this.forme(couleur, (x, y) => dansLePoly(coins, x, y));
  }

  /** Le polygone et son reflet de l'autre côté du milieu. */
  miroir(couleur: string, coins: readonly Coin[]): void {
    this.poly(couleur, coins);
    this.poly(
      couleur,
      coins.map(([x, y]) => [this.largeur - x, y] as const),
    );
  }

  /** Une ligne brisée d'une certaine épaisseur. */
  trait(couleur: string, epaisseur: number, coins: readonly Coin[]): void {
    const r = (epaisseur / 2) ** 2;
    this.forme(couleur, (x, y) => coins.some((b, i) => i > 0 && distance2(coins[i - 1]!, b, x, y) <= r));
  }
}

function dansLePoly(coins: readonly Coin[], x: number, y: number): boolean {
  let dedans = false;
  coins.forEach(([ax, ay], i) => {
    const [bx, by] = coins[(i + 1) % coins.length]!;
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) dedans = !dedans;
  });
  return dedans;
}

/** Carré de la distance d'un point au segment ab. */
function distance2(a: Coin, b: Coin, x: number, y: number): number {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const long2 = dx * dx + dy * dy;
  const t = long2 ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / long2)) : 0;
  return (a[0] + t * dx - x) ** 2 + (a[1] + t * dy - y) ** 2;
}

/** Mélange deux couleurs « #rrggbb » ; `part` : ce qu'on prend de la seconde (0 à 1). */
export function melange(a: string, b: string, part: number): string {
  const canal = (c: string, i: number) => parseInt(c.slice(1 + 2 * i, 3 + 2 * i), 16);
  const mele = (i: number) => Math.round(canal(a, i) + (canal(b, i) - canal(a, i)) * part);
  return `#${[0, 1, 2].map((i) => mele(i).toString(16).padStart(2, '0')).join('')}`;
}
