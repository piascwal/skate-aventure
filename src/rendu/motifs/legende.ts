/* Les planches de légende : la rose, la calavera, le 13 du hangar, et le check du père et du fils. */
import { type Coin, type Pinceau } from '../pinceau';
import {
  BLANC,
  ENCRE,
  H,
  MX,
  type Motif,
  cerne,
  clair,
  etoile,
  pts,
  rayons,
  sombre,
  tampon,
  trame,
} from './outils';

/** Une rose de tatoueur, traversée par une dague. */
export const rose: Motif = (d, p) => {
  trame(d, clair(p.dominante, 0.3), (x, y) => Math.hypot(x - MX, y - 56) < 25);
  cerne(d, ENCRE, (c) => {
    c.poly('#dfe6ee', pts('13,60 19,60 18.5,104 16,114 13.5,104'));
    c.rect('#a8b4c4', 16, 60, 3, 46);
    c.rect(p.roues, 14, 7, 5, 28);
    c.rect('#8a5a2c', 14, 11, 5, 20);
    for (let y = 12; y < 30; y += 4) c.rect('#c88a4a', 14, y, 5, 1);
    c.rect(p.roues, 7, 34, 18, 4);
    c.ovale(p.roues, MX + 0.5, 6, 3.5);
  });
  cerne(d, ENCRE, (c) => {
    for (const s of [0, 1]) {
      const feuille: Coin[] = pts('16,68 25,66 31,74 26,80 18,76');
      c.poly(
        s ? p.bouts : clair(p.bouts, 0.2),
        feuille.map(([x, y]) => [s ? x : 32 - x, y] as const),
      );
    }
  });
  petales(d, p.motif);
};

function petales(d: Pinceau, rouge: string): void {
  const [nuit, vif] = [sombre(rouge, 0.45), clair(rouge, 0.25)];
  cerne(d, ENCRE, (c) => {
    for (const [x, y, rx, ry, t] of [
      [7, 53, 6, 8, rouge],
      [25, 53, 6, 8, rouge],
      [10, 65, 7, 6, rouge],
      [22, 65, 7, 6, rouge],
      [16, 46, 9, 6, rouge],
    ] as const) {
      c.ovale(nuit, x, y + 1, rx + 0.8, ry + 0.8);
      c.ovale(t, x, y, rx, ry);
    }
    c.ovale(nuit, MX, 57, 10, 9);
    c.ovale(vif, MX, 56, 9, 8);
    c.ovale(nuit, MX, 56, 7, 6.4);
    c.ovale(rouge, 15.5, 55.5, 6, 5.4);
    c.ovale(nuit, 16.5, 56, 4, 3.8);
    c.ovale(vif, 16, 55.5, 2.8, 2.6);
    c.ovale(nuit, 16.5, 56, 1.4, 1.3);
  });
  for (const [x, y] of pts('4,49 26,49 8,67'))
    d.trait(vif, 1, [
      [x, y + 3],
      [x + 1, y],
      [x + 3, y - 1],
    ]);
}

/** Un crâne en sucre, fleuri. */
export const calavera: Motif = (d, p) => {
  rayons(d, clair(p.dominante, 0.18), 12, MX, 56);
  cerne(d, ENCRE, (c) => {
    c.ovale(p.motif, MX, 52, 13, 14);
    c.rect(p.motif, 8, 60, 16, 16);
    c.ovale(p.motif, MX, 76, 8, 5);
  });
  d.miroir(sombre(p.dominante, 0.1), pts('28,56 28,62 24,66 24,74 22,70 23,63'));
  yeuxFleuris(d, p.bouts);
  d.miroir(ENCRE, pts('16,61 18.6,66 16,65'));
  d.rect(ENCRE, 8, 72, 16, 1);
  for (let x = 9; x < 24; x += 3) d.rect(ENCRE, x, 69, 1, 7);
  fleur(d, MX, 43, 2.3, p.bouts, '#ffd23c');
  for (const s of [-1, 1]) {
    d.trait('#2ab0a0', 1.2, [
      [MX + s * 5, 42],
      [MX + s * 9, 44],
      [MX + s * 10, 48],
    ]);
    d.ovale('#2ab0a0', MX + s * 7.5, 66, 1.4);
  }
  d.poly('#ff4f8a', etoile(MX, 80, 2.6, 4));
  for (const [x, y, c] of [
    [7, 10, p.bouts],
    [24, 7, '#ffb02c'],
    [16, 13, '#2ab0a0'],
    [8, 108, '#ffb02c'],
    [23, 106, p.bouts],
    [16, 113, '#2ab0a0'],
  ] as const)
    fleur(d, x, y, 2.4, c, '#fff0b0');
};

function yeuxFleuris(d: Pinceau, petale: string): void {
  for (const x of [10, 22]) {
    for (let i = 0; i < 8; i++)
      d.ovale(
        i % 2 ? petale : '#ffb02c',
        x + 4.4 * Math.cos((i * Math.PI) / 4),
        55 + 4.4 * Math.sin((i * Math.PI) / 4),
        1.7,
      );
    d.ovale(ENCRE, x, 55, 3.8);
    d.ovale(petale, x, 55, 1.2);
  }
}

function fleur(d: Pinceau, x: number, y: number, r: number, petale: string, coeur: string): void {
  cerne(d, ENCRE, (c) => {
    for (let i = 0; i < 5; i++) {
      const a = (i * 2 * Math.PI) / 5 - Math.PI / 2;
      c.ovale(petale, x + r * Math.cos(a), y + r * Math.sin(a), r * 0.85);
    }
  });
  d.ovale(coeur, x, y, r * 0.65);
}

const UN = [
  '.###.',
  '####.',
  '#.##.',
  '..##.',
  '..##.',
  '..##.',
  '..##.',
  '..##.',
  '..##.',
  '#####',
  '#####',
];

const TROIS = [
  '#####',
  '#####',
  '...##',
  '...##',
  '.####',
  '.####',
  '...##',
  '...##',
  '...##',
  '#####',
  '####.',
];

/** Le 13 porte-bonheur du hangar, sur la tôle : la planche du vainqueur. */
export const treize: Motif = (d, p) => {
  for (let x = 0; x < 32; x += 4) {
    d.rect(sombre(p.dominante, 0.2), x, 0, 1, H);
    d.rect(clair(p.dominante, 0.14), x + 1, 0, 1, H);
  }
  d.forme(p.motif, (_, y) => y < 17 || y > 103);
  d.forme(p.bouts, (x, y) => (y < 17 || y > 103) && (x + y) % 12 < 6);
  for (const y of [38, 82]) for (const x of [2, 28]) d.ovale('#c8d0e0', x + 1, y, 1.3);
  // les lauriers du vainqueur
  for (const s of [-1, 1])
    for (let i = 0; i < 7; i++) {
      const a = -0.75 + i * 0.36;
      const [x, y] = [MX + s * 12.6 * Math.cos(a), 62 + 17 * Math.sin(a)];
      cerne(d, ENCRE, (c) =>
        c.trait('#5ac06a', 2.6, [
          [x, y],
          [x + s * 1.6, y - 4],
        ]),
      );
    }
  cerne(d, ENCRE, (c) => {
    tampon(c, 6, 51, UN, { '#': p.motif }, 2);
    tampon(c, 16, 51, TROIS, { '#': p.motif }, 2);
  });
  d.forme(BLANC, (x, y) => y > 51 && y < 54 && x > 16 && x < 26);
  d.rect(BLANC, 8, 51, 4, 2);
  cerne(d, ENCRE, (c) => c.poly(p.motif, etoile(MX, 42, 5.4)));
};

/** Le check du père et du fils : deux poings qui se cognent. */
export const check: Motif = (d, p) => {
  rayons(d, clair(p.dominante, 0.22), 11, MX, 60);
  d.poly(p.motif, etoile(MX, 60, 22, 12, 0.6));
  d.poly(BLANC, etoile(MX, 60, 16, 12, 0.6));
  // MAT, en haut : bras nu, t-shirt noir
  bras(d, false, '#d98a5a', '#26262e', '#b8683c');
  // MAR-1, en bas : gant et maillot de hockey
  bras(d, true, BLANC, '#2f49b8', '#c8ccd8');
};

/** Un avant-bras et son poing fermé, qui descend du nose ; `bas` : la même chose depuis le tail. */
function bras(d: Pinceau, bas: boolean, peau: string, manche: string, ombre: string): void {
  const y = (v: number, h = 0) => (bas ? H - v - h : v);
  cerne(d, ENCRE, (c) => {
    c.rect(manche, 8, y(0, 22), 16, 22);
    c.rect(bas ? '#ffd23c' : clair(manche, 0.25), 8, y(bas ? 16 : 20, bas ? 4 : 2), 16, bas ? 4 : 2);
    c.rect(peau, 10, y(22, 18), 12, 18);
    c.rect(ombre, 18, y(22, 18), 4, 18);
    c.rect(peau, 7, y(39, 17), 18, 17);
    c.rect(peau, 8, y(56, 2), 16, 2);
    c.rect(peau, 5, y(43, 8), 3, 8);
  });
  for (const x of [11, 15, 19]) d.rect(ombre, x, y(49, 9), 1, 9);
  d.rect(ombre, 8, y(48, 1), 16, 1);
  d.rect(ombre, 5, y(50, 1), 6, 1);
  d.rect(ombre, 23, y(41, 14), 2, 14);
  if (bas) for (const v of [25, 30, 35]) d.rect(manche, 10, y(v, 2), 12, 2);
}
