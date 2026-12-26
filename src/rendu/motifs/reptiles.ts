/* Les planches à écailles : la vipère et le dragon. */
import { type Coin, type Pinceau } from '../pinceau';
import { BLANC, ENCRE, MX, type Motif, cerne, clair, ondule, pts, sombre, trame } from './outils';

const TETE: readonly Coin[] = pts('16,36 21,37 25,42 27,48 23,52 20,58 16,60');

/** Une vipère enroulée autour d'une crosse de hockey, crocs dehors. */
export const vipere: Motif = (d, p) => {
  d.forme(sombre(p.dominante, 0.18), (x, y) => (x + y) % 16 < 8);
  const axe = (y: number) => MX + 8 * Math.sin((y - 57) / 6);
  const epais = (y: number) => (y > 100 ? Math.max(0.6, 4 - (y - 100) / 4.5) : 4);
  const corps = ondule(axe, 54, 116, epais);
  const devant = (y: number) => Math.cos((y - 57) / 6) > 0;
  const crosse = (c: Pinceau) => {
    c.trait('#e8b878', 3.4, [
      [MX, 4],
      [MX, 104],
      [6, 111],
    ]);
    c.trait('#c08a4a', 1, pts('17.5,4 17.5,103'));
    for (let y = 5; y < 17; y += 4) c.rect(BLANC, 14, y, 4, 2);
    for (const x of [6, 9, 12]) c.rect(ENCRE, x, 106, 1, 6);
  };
  cerne(d, ENCRE, crosse);
  cerne(d, ENCRE, (c) => {
    c.forme(p.motif, (x, y) => corps(x, y) && (devant(y) || Math.abs(x - MX) > 2.5));
    c.forme('#6ab82c', (x, y) => corps(x, y) && x - axe(y) > 1.6 && (devant(y) || Math.abs(x - MX) > 2.5));
    c.forme(
      p.bouts,
      (x, y) => corps(x, y) && devant(y) && Math.abs(x - axe(y)) + Math.abs((y % 6) - 3) < 2.2,
    );
  });
  tete(d, p.motif, p.bouts);
};

function tete(d: Pinceau, peau: string, fonce: string): void {
  cerne(d, ENCRE, (c) => {
    c.miroir(peau, TETE);
    // la gueule ouverte
    c.ovale('#8a1030', MX, 57, 6.5, 8);
    c.ovale('#e8405a', MX, 60, 4, 4);
  });
  d.miroir('#6ab82c', pts('16,38 18,40 17,48 16,49'));
  for (const s of [-1, 1]) {
    const x = MX + s * 6;
    d.poly(ENCRE, [
      [x - 3 * s, 48],
      [x + 3.5 * s, 43],
      [x + 3 * s, 48],
      [x, 50],
    ]);
    d.poly('#ffd23c', [
      [x - 2 * s, 48],
      [x + 2.5 * s, 44.5],
      [x + 2 * s, 47.5],
      [x, 49],
    ]);
    d.poly(BLANC, [
      [MX + s * 2, 51],
      [MX + s * 5, 51],
      [MX + s * 3.4, 59],
    ]);
  }
  d.rect(fonce, 14, 45, 1, 2);
  d.rect(fonce, 17, 45, 1, 2);
  // la langue
  d.rect('#ff5a7a', 15, 60, 2, 8);
  for (const [x, y] of pts('14,68 13,69 17,68 18,69')) d.rect('#ff5a7a', x, y, 1, 2);
}

/** Un dragon qui serpente du tail au nose, dans les nuages. */
export const dragon: Motif = (d, p) => {
  trame(d, clair(p.dominante, 0.12), (x, y) => Math.sin(x / 5) + Math.sin(y / 9) > 0.7);
  const axe = (y: number) => MX - 8.5 * Math.cos((y - 46) / 11.5);
  const epais = (y: number) => (y > 92 ? Math.max(0.5, 4.6 - (y - 92) / 5.5) : 4.6);
  const corps = ondule(axe, 48, 117, epais);
  cerne(d, ENCRE, (c) => {
    // la crête, d'un côté du corps
    c.forme(p.bouts, (x, y) => y > 50 && y < 112 && x - axe(y) > 0 && x - axe(y) < epais(y) + 5 - (y % 5));
    c.forme(p.motif, corps);
    c.forme('#fff0b0', (x, y) => corps(x, y) && x - axe(y) < -epais(y) * 0.3);
  });
  d.forme(
    '#c87a18',
    (x, y) =>
      corps(x, y) && x - axe(y) > -epais(y) * 0.3 && (Math.floor(x) + 2 * Math.floor(y / 2)) % 4 === 0,
  );
  d.forme('#d8a050', (x, y) => corps(x, y) && x - axe(y) < -epais(y) * 0.3 && Math.floor(y) % 3 === 0);
  teteDragon(d, p.motif, p.bouts);
  for (const [x, y] of pts('27,78 4,100 6,10 24,7')) {
    d.ovale(BLANC, x, y, 5, 2.6);
    d.ovale(BLANC, x - 2, y - 2, 2.6);
    d.ovale(clair(p.dominante, 0.6), x + 1, y + 1, 3, 1);
  }
};

function teteDragon(d: Pinceau, peau: string, rouge: string): void {
  cerne(d, ENCRE, (c) => {
    // crinière et cornes
    for (const [x, y] of pts('2,34 1,42 2,50'))
      c.poly(rouge, [
        [12, y + 4],
        [x, y],
        [12, y + 12],
      ]);
    c.trait('#fff0b0', 2, pts('10,41 7,34 9,29'));
    c.trait('#fff0b0', 2, pts('16,39 16,32 20,28'));
    // le crâne, le museau, la mâchoire
    c.ovale(peau, 12, 47, 8, 7);
    c.poly(peau, pts('12,41 21,43 29,46 30,51 18,53 11,53'));
    c.poly(peau, pts('9,52 16,56 26,58 25,61 13,60'));
  });
  d.poly('#8a1030', pts('15,53 28,51 25,57 17,56'));
  for (const x of [18, 22, 26])
    d.poly(BLANC, [
      [x, 51.5],
      [x + 2.4, 51.5],
      [x + 1.2, 55],
    ]);
  d.ovale(BLANC, 15, 46, 2.6, 2);
  d.rect(ENCRE, 15, 45, 2, 2);
  d.trait(rouge, 1.6, pts('11,43 18,43'));
  d.rect(ENCRE, 27, 47, 1, 1);
  d.trait(rouge, 1, pts('28,49 31,56 29,63'));
}
