/* L'illustration du dessous de chaque planche, debout (nose en haut), en pixel art dessiné en code. Le motif tient entre
   les deux trucks (de y = 34 à y = 86) ; la couleur dominante reste la plus présente, on reconnaît la planche en l'air. */
import { type Planche } from '../jeu/planches';
import { COUVRANTS } from './motifs';
import { type Coin, type Pinceau, melange } from './pinceau';

const NOIR = '#111114';
const BLANC = '#fff8ec';
/** milieu de la planche */
const MX = 16;
const MY = 60;

type Motif = (d: Pinceau, p: Planche) => void;

/** Rayons qui partent du milieu, dans un ton voisin de la dominante. */
function rayons(d: Pinceau, couleur: string, nombre: number, cy = MY): void {
  d.forme(
    couleur,
    (x, y) => Math.floor(((Math.atan2(y - cy, x - MX) / Math.PI + 1) / 2) * nombre * 2) % 2 === 0,
  );
}

const plusClair = (p: Planche, part = 0.25) => melange(p.dominante, '#ffffff', part);
const plusSombre = (p: Planche, part = 0.25) => melange(p.dominante, '#1a1020', part);

const AILE: readonly Coin[] = [
  [16, 54],
  [12, 50],
  [9, 43],
  [5, 35],
  [3, 43],
  [2, 52],
  [4, 60],
  [5, 66],
  [8, 67],
  [9, 72],
  [16, 72],
];

/** Un aigle, ailes levées. */
const aigle: Motif = (d, p) => {
  rayons(d, plusClair(p, 0.2), 12);
  d.miroir(p.motif, AILE);
  for (const x of [5, 8, 11]) d.miroir(melange(p.motif, p.dominante, 0.45), plume(x));
  d.poly(p.motif, [
    [12, 52],
    [20, 52],
    [20, 72],
    [22, 84],
    [16, 80],
    [10, 84],
    [12, 72],
  ]);
  d.ovale(BLANC, MX, 49, 4.5, 5.5);
  d.poly(BLANC, [
    [12, 52],
    [20, 52],
    [16, 60],
  ]);
  d.poly('#ffc23c', [
    [14, 50],
    [18, 50],
    [16, 56],
  ]);
  d.miroir(NOIR, [
    [13, 47],
    [15, 48],
    [15, 50],
    [13, 49],
  ]);
};
const plume = (x: number): Coin[] => [
  [x, 50 + (x - 6)],
  [x + 1, 50 + (x - 6)],
  [x + 1, 63 + (x - 6) / 2],
  [x, 62 + (x - 6) / 2],
];

/** Un palet et deux crosses, sur la glace rayée. */
const puck: Motif = (d, p) => {
  d.ovale(plusClair(p, 0.18), MX, MY, 14, 22);
  const crosse: Coin[] = [
    [25, 36],
    [10, 78],
    [4, 80],
  ];
  d.trait(NOIR, 5, crosse);
  d.trait(
    NOIR,
    5,
    crosse.map(([x, y]) => [32 - x, y] as const),
  );
  d.trait(p.motif, 3, crosse);
  d.trait(
    p.motif,
    3,
    crosse.map(([x, y]) => [32 - x, y] as const),
  );
  d.ovale(p.bouts, MX, 59, 10, 8);
  d.ovale(NOIR, MX, 61, 8.5, 5);
  d.rect(NOIR, 8, 57, 17, 4);
  d.ovale('#4a4a58', MX, 57, 8.5, 4);
};

/** Une ancre et son cordage. */
const ancre: Motif = (d, p) => {
  rayons(d, plusSombre(p, 0.16), 8);
  const dessine = (c: string, gros: number) => {
    d.trait(c, 3 + gros, [
      [MX, 46],
      [MX, 82],
    ]);
    d.trait(c, 3 + gros, [
      [9, 50],
      [23, 50],
    ]);
    d.trait(c, 3.4 + gros, [
      [5, 70],
      [8, 77],
      [MX, 82],
      [24, 77],
      [27, 70],
    ]);
    for (const x of [5, 27]) d.ovale(c, x, 69, 2.6 + gros / 2, 3.4 + gros / 2);
    d.ovale(c, MX, 41, 5 + gros / 2);
  };
  dessine(p.bouts, 3);
  dessine(p.motif, 0);
  d.ovale(p.bouts, MX, 41, 2.2);
  for (let y = 54; y < 80; y += 6)
    d.trait(p.bouts, 2, [
      [12, y],
      [20, y + 4],
    ]);
};

/** Des néons en chevrons, et leur lueur. */
const neon: Motif = (d, p) => {
  rayons(d, plusSombre(p, 0.16), 8);
  for (const [y, c] of [
    [38, p.motif],
    [50, '#fff27a'],
    [62, p.motif],
    [74, '#fff27a'],
  ] as const) {
    const chevron: Coin[] = [
      [5, y],
      [MX, y + 9],
      [27, y],
    ];
    d.trait(p.bouts, 6, chevron);
    d.trait(c, 3.4, chevron);
    d.trait(BLANC, 1, chevron);
  }
};

/** L'avant d'une rame de métro. */
const metro: Motif = (d, p) => {
  for (let y = 26; y < 100; y += 12)
    d.poly(plusSombre(p, 0.14), [
      [0, y],
      [32, y - 12],
      [32, y - 6],
      [0, y + 6],
    ]);
  d.ovale(p.motif, MX, 47, 11.5, 9);
  d.rect(p.motif, 4, 47, 24, 33);
  d.ovale(p.bouts, MX, 48, 10, 8);
  d.rect(p.bouts, 6, 48, 20, 30);
  d.rect(p.motif, 8, 49, 16, 13);
  d.rect('#9fe0ff', 9, 50, 6, 11);
  d.rect('#9fe0ff', 17, 50, 6, 11);
  d.rect(BLANC, 10, 51, 2, 5);
  d.rect(BLANC, 18, 51, 2, 5);
  d.rect(BLANC, 6, 65, 20, 3);
  d.rect(p.motif, 11, 43, 10, 4);
  d.rect(p.dominante, 12, 44, 8, 2);
  for (const x of [10, 22]) d.ovale(p.dominante, x, 73, 2.6);
  for (const x of [6, 23]) d.rect(p.motif, x, 80, 3, 5);
};

/** Une vague qui s'enroule devant le soleil. */
const vague: Motif = (d, p) => {
  d.ovale(p.bouts, 20, 46, 9);
  const fonce = plusSombre(p, 0.45);
  d.forme(fonce, (x, y) => y > 62 - 14 * Math.exp(-(((x - 6) / 9) ** 2)) && y < 90);
  d.ovale(fonce, 11, 55, 12, 13);
  d.ovale(p.motif, 13, 56, 11, 11);
  d.ovale(p.dominante, 15, 59, 9.5, 9);
  d.ovale(fonce, 18, 61, 7.5, 7);
  d.ovale(p.motif, 21, 51, 3.4);
  d.ovale(p.motif, 24, 55, 2.2);
  for (const [y, c] of [
    [69, p.motif],
    [73, p.dominante],
    [79, p.motif],
    [83, p.dominante],
  ] as const)
    d.forme(c, (x, v) => Math.abs(v - y - 2 * Math.sin(x / 3.2)) < 1.6);
};

/** Un gros éclair. */
const eclair: Motif = (d, p) => {
  rayons(d, plusSombre(p, 0.3), 10);
  const forme = (dx: number, dy: number): Coin[] =>
    (
      [
        [21, 34],
        [6, 62],
        [14, 62],
        [9, 87],
        [27, 54],
        [18, 54],
        [25, 34],
      ] as const
    ).map(([x, y]) => [x + dx, y + dy] as const);
  for (const [dx, dy] of [
    [-2, 0],
    [2, 0],
    [0, -2],
    [0, 2],
    [2, 3],
  ] as const)
    d.poly(p.bouts, forme(dx, dy));
  d.poly(p.motif, forme(0, 0));
  d.trait(BLANC, 1.4, [
    [21, 38],
    [10, 59],
  ]);
};

/** Une tour du pont, ses câbles et la brume. */
const pont: Motif = (d, p) => {
  d.ovale(plusClair(p, 0.25), MX, 56, 15, 17);
  const cable = (x: number) => 40 + ((MX - Math.abs(x - MX)) / MX - 1) ** 2 * 30;
  d.forme(p.bouts, (x, y) => Math.abs(y - cable(x)) < 1.2);
  d.forme(p.bouts, (x, y) => Math.floor(x) % 4 === 1 && y > cable(x) && y < 74);
  for (const x of [9, 19]) d.rect(p.bouts, x - 1, 36, 6, 50);
  for (const x of [9, 19]) d.rect(p.motif, x, 37, 4, 49);
  for (const y of [40, 50, 60]) {
    d.rect(p.bouts, 13, y - 1, 6, 5);
    d.rect(p.motif, 13, y, 6, 3);
  }
  d.rect(p.bouts, 0, 71, 32, 5);
  d.rect(p.motif, 0, 72, 32, 3);
  for (const [x, y, r] of [
    [3, 85, 5],
    [12, 87, 5],
    [21, 86, 5],
    [29, 85, 5],
  ] as const)
    d.ovale(BLANC, x, y, r, r * 0.6);
};

/** Un soleil de plomb, coupé de bandes. */
const soleil: Motif = (d, p) => {
  rayons(d, plusSombre(p, 0.22), 9);
  d.ovale(p.dominante, MX, MY, 15, 15);
  d.ovale(p.motif, MX, MY, 13);
  for (const [y, h] of [
    [60, 1],
    [64, 2],
    [68, 3],
  ] as const)
    d.rect(p.bouts, 3, y, 26, h);
  d.ovale(BLANC, 12, 53, 3, 2);
};

/** La coupe du contest, et son étoile. */
const trophee: Motif = (d, p) => {
  rayons(d, plusClair(p, 0.3), 10, 54);
  for (const x of [6, 26]) {
    d.ovale(p.motif, x, 50, 5, 6);
    d.ovale(p.bouts, x, 50, 2.6, 3.6);
  }
  d.poly(p.motif, [
    [5, 41],
    [27, 41],
    [25, 58],
    [19, 65],
    [19, 73],
    [25, 76],
    [25, 82],
    [7, 82],
    [7, 76],
    [13, 73],
    [13, 65],
    [7, 58],
  ]);
  d.poly('#ffd24a', [
    [8, 44],
    [24, 44],
    [22, 57],
    [16, 63],
    [10, 57],
  ]);
  d.rect('#ffd24a', 10, 77, 12, 3);
  const etoile = Array.from({ length: 10 }, (_, i): Coin => {
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    const r = i % 2 ? 2.6 : 6;
    return [MX + r * Math.cos(a), 52 + r * Math.sin(a)];
  });
  d.poly(BLANC, etoile);
};

/** Sans dessin à elle : un losange. */
const losange: Motif = (d, p) =>
  d.poly(p.motif, [
    [MX, 38],
    [28, MY],
    [MX, 82],
    [4, MY],
  ]);

const MOTIFS: Readonly<Record<string, Motif>> = {
  aigle,
  puck,
  ancre,
  neon,
  metro,
  vague,
  eclair,
  pont,
  soleil,
  trophee,
};

export const aSonMotif = (p: Planche): boolean => p.id in MOTIFS || p.id in COUVRANTS;
export const couvreTout = (p: Planche): boolean => p.id in COUVRANTS;

export const peintMotif: Motif = (d, p) => (COUVRANTS[p.id] ?? MOTIFS[p.id] ?? losange)(d, p);
