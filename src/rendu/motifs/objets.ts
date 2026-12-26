/* Les planches d'objets : borne d'arcade, pizza, radio, freestyle, caméra, flammes. */
import { type Coin } from '../pinceau';
import { BLANC, ENCRE, MX, type Motif, cerne, clair, pts, sombre, tampon, trame, trios } from './outils';

const MONSTRE = [
  '.#........#.',
  '..#..##..#..',
  '...######...',
  '..########..',
  '.###oooo###.',
  '.##oo##oo##.',
  '.##oo##oo##.',
  '.###oooo###.',
  '#.########.#',
  '#.#.#..#.#.#',
];

const VAISSEAU = ['...##...', '...##...', '.##oo##.', '##oooo##', '########', '#.#..#.#'];

/** Un monstre de borne d'arcade, sa troupe et le vaisseau qui l'attend. */
export const borne: Motif = (d, p) => {
  const fonce = sombre(p.dominante, 0.18);
  d.forme(fonce, (x, y) => Math.floor(x / 4) % 2 === Math.floor(y / 4) % 2);
  tampon(d, 4, 38, MONSTRE, { '#': p.motif, o: BLANC }, 2);
  for (const [x, y] of pts('10,4 10,106'))
    tampon(d, x, y, MONSTRE, { '#': y < 60 ? p.bouts : p.motif, o: BLANC });
  for (const [x, y] of pts('9,62 21,66')) d.rect(p.bouts, x, y, 2, 5);
  tampon(d, 12, 74, VAISSEAU, { '#': p.bouts, o: BLANC });
  d.rect(p.motif, 15, 69, 2, 4);
};

/** Une part de pizza qui dégouline : c'est le père qui paie. */
export const pizza: Motif = (d, p) => {
  for (let y = 4; y < 120; y += 12)
    for (let x = (y / 4) % 2 ? 4 : 12; x < 32; x += 16) d.rect(clair(p.dominante, 0.45), x, y, 3, 3);
  cerne(d, ENCRE, (c) => {
    c.poly(p.motif, pts('3,40 29,40 17,88 15,88'));
    for (const [x, y, h] of trios('8,58,11 22,66,12 15,86,9')) {
      c.rect(p.motif, x, y, 3, h);
      c.ovale(p.motif, x + 1.5, y + h, 2.4);
    }
    c.ovale('#c8743a', MX, 39, 15, 5);
    c.ovale('#e8a05a', MX, 37.5, 13, 2.6);
  });
  for (const [x, y] of pts('10,49 21,52 15,64 17,76')) {
    d.ovale(sombre(p.bouts, 0.35), x, y + 0.5, 3.8);
    d.ovale(p.bouts, x, y, 3.3);
    d.rect(clair(p.bouts, 0.4), x - 2, y - 2, 2, 1);
  }
  for (const [x, y] of pts('15,47 11,57 20,61')) d.rect('#2f7a3a', x, y, 2, 2);
  trame(d, clair(p.motif, 0.5), (x, y) => x > 7 && x < 11 && y > 43 && y < 47);
};

/** La grosse radio posée au bord du spot. */
export const radio: Motif = (d, p) => {
  for (let r = 60; r > 14; r -= 12)
    d.forme(
      r % 24 ? p.dominante : clair(p.dominante, 0.25),
      (x, y) => Math.hypot(x - MX, (y - 60) * 0.8) < r,
    );
  cerne(d, ENCRE, (c) => {
    c.rect('#8a8fa0', 7, 34, 18, 3);
    c.rect('#8a8fa0', 7, 34, 3, 8);
    c.rect('#8a8fa0', 22, 34, 3, 8);
    c.rect('#c8ccd8', 3, 41, 26, 44);
    c.rect('#e8ecf4', 3, 41, 26, 2);
    c.rect('#8a8fa0', 3, 82, 26, 3);
  });
  d.rect(p.motif, 6, 45, 20, 9);
  for (let x = 0; x < 9; x++) {
    const h = [2, 4, 6, 3, 5, 7, 4, 2, 3][x]!;
    d.rect(h > 5 ? '#ff4f6a' : '#8af0a0', 7 + x * 2, 53 - h, 1, h);
  }
  for (const y of [64, 76]) {
    d.ovale(ENCRE, MX, y, 5.6);
    d.ovale('#5a6078', MX, y, 4.4);
    d.ovale(p.motif, MX, y, 3);
    d.ovale(p.bouts, MX, y, 1.4);
  }
  for (const [i, c] of [p.bouts, '#ff4f6a', '#5ad0e8'].entries())
    for (const x of [5, 24]) d.rect(c, x, 60 + i * 7, 3, 3);
  for (const [x, y] of pts('6,9 20,6 8,108 21,105')) {
    d.ovale(p.motif, x + 1, y + 5, 2.2, 1.8);
    d.rect(p.motif, x + 2, y - 2, 1, 7);
    d.rect(p.motif, x + 2, y - 2, 4, 2);
  }
};

/** Bois verni, rayures rétro qui s'enroulent, et une planche qui tourne sur elle-même. */
export const freestyle: Motif = (d, p) => {
  d.forme(sombre(p.dominante, 0.12), (x, y) => Math.sin(x * 1.9 + Math.sin(y / 17) * 2.4) > 0.72);
  // les rayures descendent à gauche, font le tour du rond et repartent à droite
  ['#7a2e1c', '#d8482e', '#f0962e', '#f4d060'].forEach((c, i) => {
    const r = 15.5 - i * 1.8;
    d.forme(c, (x, y) => y < 60 && Math.abs(x - (MX - r)) < 1);
    d.forme(c, (x, y) => y > 60 && Math.abs(x - (MX + r)) < 1);
    d.forme(c, (x, y) => Math.abs(Math.hypot(x - MX, y - 60) - r) < 1);
  });
  d.ovale(p.bouts, MX, 60, 9.2);
  // le poirier sur la planche qui roule, la plus vieille figure du freestyle
  cerne(d, BLANC, (c) => {
    c.trait(ENCRE, 2, pts('7,65 9,67 23,67 25,65'));
    for (const x of [11, 21]) c.ovale('#d8482e', x, 69.6, 1.7);
    for (const membre of ['11.5,65 13.5,56', '20.5,65 18.5,56', '16,48 10,45 7,48', '16,48 20,43 25,39'])
      c.trait(p.motif, 2.2, pts(membre));
    c.trait(p.motif, 4.4, pts('16,56 16,49'));
    c.ovale(p.motif, MX, 61.6, 2.4);
  });
};

/** La caméra de poche avec laquelle ils se filment, dans son viseur. */
export const camera: Motif = (d, p) => {
  for (let y = 0; y < 120; y += 3) d.rect(sombre(p.dominante, 0.1), 0, y, 32, 1);
  const mires = ['#f4f0e8', '#f0d03c', '#3cc8d8', '#4ac05a', '#d84ab0', '#e0332e', '#3a4ad0'];
  mires.forEach((c, i) => {
    d.rect(c, 2 + i * 4, 0, 4, 15);
    d.rect(c, 2 + i * 4, 106, 4, 14);
  });
  for (const [x, y, sx, sy] of [
    [4, 37, 1, 1],
    [27, 37, -1, 1],
    [4, 83, 1, -1],
    [27, 83, -1, -1],
  ] as const)
    for (let i = 0; i < 5; i++) {
      d.point(x + i * sx, y, p.motif);
      d.point(x, y + i * sy, p.motif);
    }
  cerne(d, ENCRE, (c) => {
    c.rect('#4a4e62', 9, 50, 17, 20);
    c.rect('#6a7088', 9, 50, 17, 3);
    c.rect('#363a4c', 11, 45, 9, 5);
    c.rect('#363a4c', 11, 70, 7, 8);
    c.rect('#2b2b38', 4, 54, 6, 11);
    c.rect('#8a90a8', 3, 53, 2, 13);
  });
  d.ovale('#5ad0f0', 20, 60, 4);
  d.ovale('#17171f', 20, 60, 2.4);
  d.rect(BLANC, 18, 58, 1, 1);
  d.rect(p.bouts, 12, 55, 3, 3);
  d.rect('#c8ccd8', 12, 61, 3, 1);
  d.rect('#c8ccd8', 12, 63, 3, 1);
  d.ovale(p.bouts, 9, 41.5, 2);
  tampon(d, 13, 40, ['##.###.###', '#..##..#..', '#..###.###'], { '#': p.motif });
};

const langue = (x: number, haut: number, l: number): Coin[] => [
  [x - l, 120],
  [x - l, haut + 34],
  [x - l * 0.2, haut + 18],
  [x - l * 0.5, haut + 8],
  [x + l * 0.4, haut],
  [x + l * 0.3, haut + 12],
  [x + l, haut + 26],
  [x + l, 120],
];

/** Des flammes qui remontent du tail. */
export const flammes: Motif = (d, p) => {
  const couches = [
    ['#a8201c', 0],
    [p.motif, 11],
    [p.bouts, 24],
    [BLANC, 40],
  ] as const;
  for (const [c, bas] of couches)
    for (const [x, h, l] of trios('4,62,7 13,44,7 21,56,6 29,38,6'))
      d.poly(c, langue(x, h + bas, Math.max(2, l - bas / 9)));
  for (const [x, y] of pts('8,36 20,40 24,14 12,9 5,50')) d.rect(p.motif, x, y, 2, 2);
};
