/* Les planches d'animaux : faucon, carpes, pieuvre. */
import { type Coin, type Pinceau } from '../pinceau';
import { BLANC, ENCRE, MX, type Motif, cerne, clair, ondule, pts, rayons, sombre, trios } from './outils';

/** La tête d'un faucon, de profil, lancé à travers les nuages. */
export const faucon: Motif = (d, p) => {
  for (const [x, y0, y1] of trios('3,2,30 8,0,16 14,4,34 24,0,20 28,8,40 29,60,84'))
    d.rect(clair(p.dominante, 0.3), x, y0, 1, y1 - y0);
  cerne(d, ENCRE, (c) => {
    // le poitrail, plumes en pointes
    c.poly('#f4e6cc', pts('7,60 24,62 24,76 21,92 14,102 7,90 5,76'));
    c.poly(p.motif, pts('3,52 9,52 9,70 6,75 8,80 5,86 7,92 3,96 1,84 1,66'));
    c.ovale('#f4e6cc', 15, 55, 11, 11);
    // la calotte et la moustache sombres
    c.poly(p.motif, pts('4,60 3,50 6,42 12,37 19,37 25,42 26,50 20,50 19,56 18,66 15,68 13,56 9,54 8,64'));
    c.poly('#5f688e', pts('7,46 12,40 18,40 22,43 14,43 9,48'));
  });
  cerne(d, ENCRE, (c) => {
    c.poly(p.bouts, pts('22,46 27,46 31,51 31,60 28,57 23,57'));
    c.poly('#5a5f78', pts('28,48 31,51 31,60 28,55'));
  });
  d.ovale(p.bouts, 18.5, 49, 3.3);
  d.ovale(ENCRE, 19, 49, 2.1);
  d.rect(BLANC, 19, 48, 1, 1);
  d.trait(ENCRE, 1.4, pts('13,45 22,47'));
  d.rect(ENCRE, 25, 50, 2, 1);
  for (let y = 69; y < 90; y += 5)
    for (let x = 9 + (y % 2) * 3; x < 19; x += 6)
      d.poly('#a8794e', [
        [x, y],
        [x + 4, y],
        [x + 2, y + 3],
      ]);
  for (const [x, y, r] of trios('2,112,7 13,116,7 24,113,7 31,108,6')) d.ovale(BLANC, x, y, r, r * 0.7);
};

/** Deux carpes qui tournent l'une autour de l'autre. */
export const carpe: Motif = (d, p) => {
  for (const [cx, cy] of pts('6,12 27,30 4,92 24,110 16,60'))
    for (const r of [5, 9, 13])
      d.forme(clair(p.dominante, 0.45), (x, y) => Math.abs(Math.hypot(x - cx, y - cy) - r) < 0.55);
  poisson(d, false, BLANC, p.motif);
  poisson(d, true, p.motif, BLANC);
  for (const [x, y] of pts('23,8 7,107')) {
    d.ovale('#3a9a6a', x, y, 5.5, 4);
    d.poly(p.dominante, [
      [x, y],
      [x + 6, y - 3],
      [x + 6, y + 1],
    ]);
    d.ovale('#ff9ac0', x - 1, y, 1.8);
  }
};

/** Une carpe courbée en virgule ; `bas` : celle d'en bas, la même vue après un demi-tour. */
function poisson(d: Pinceau, bas: boolean, corps: string, taches: string): void {
  const t = ([x, y]: Coin): Coin => (bas ? [32 - x, 120 - y] : [x, y]);
  const dans = (f: (x: number, y: number) => boolean) => (x: number, y: number) =>
    bas ? f(32 - x, 120 - y) : f(x, y);
  const axe = (y: number) => 9 + 9 * ((y - 56) / 22) ** 2;
  const epais = (y: number) => 5.2 * Math.sqrt(Math.max(0, 1 - ((y - 49) / 17) ** 2)) + (y > 56 ? 0.8 : 0);
  const forme = ondule(axe, 32, 70, epais);
  cerne(d, ENCRE, (c) => {
    c.poly(
      corps,
      pts('18,66 28,70 22,73 20,80 14,70').map((q) => t(q as unknown as Coin)),
    );
    c.poly(
      clair(taches, 0.4),
      pts('5,46 0,52 2,57 7,53').map((q) => t(q as unknown as Coin)),
    );
    c.poly(
      clair(taches, 0.4),
      pts('14,45 20,50 18,54 13,52').map((q) => t(q as unknown as Coin)),
    );
    c.forme(corps, dans(forme));
  });
  d.forme(
    taches,
    dans(
      (x, y) =>
        forme(x, y) &&
        (Math.hypot(x - 14, y - 39) < 3.6 || Math.hypot(x - 8, y - 50) < 4 || Math.hypot(x - 11, y - 62) < 3),
    ),
  );
  for (const q of pts('11,36 17,37')) {
    const [x, y] = t(q);
    d.rect(ENCRE, Math.floor(x), Math.floor(y), 1, 2);
  }
}

/** Une pieuvre dont les bras descendent jusqu'au tail. */
export const pieuvre: Motif = (d, p) => {
  rayons(d, sombre(p.dominante, 0.25), 9, MX, 48);
  const bras = (i: number) => {
    const depart = 7 + i * 6;
    return (y: number) =>
      depart + Math.sin((y - 60) / (7 + (i % 2) * 2) + i * 1.7) * Math.min(6, (y - 58) / 4);
  };
  for (const i of [1, 2, 0, 3])
    cerne(d, ENCRE, (c) => {
      const bas = 100 + (i % 2) * 14;
      const f = ondule(bras(i), 58, bas, (y) => Math.max(0.7, 3.3 * (1 - (y - 58) / (bas - 52))));
      c.forme(i % 3 ? p.motif : sombre(p.motif, 0.18), f);
      c.forme(p.bouts, (x, y) => f(x, y) && x - bras(i)(y) > 0.8 && Math.floor(y) % 4 < 2);
    });
  cerne(d, ENCRE, (c) => {
    c.ovale(p.motif, MX, 47, 11.5, 13);
    c.ovale(p.motif, MX, 57, 9, 5.5);
    c.ovale(clair(p.motif, 0.35), 11, 40, 3, 4);
  });
  for (const [x, y] of pts('20,38 23,42 18,42')) d.rect(sombre(p.motif, 0.3), x, y, 2, 2);
  for (const x of [11, 21]) {
    d.ovale(ENCRE, x, 54, 4.2);
    d.ovale(BLANC, x, 54, 3.2);
    d.rect(ENCRE, x - 1, 53, 3, 3);
  }
  for (const [x, y, r] of trios('6,10,2.6 24,7,1.8 20,13,1.4 4,38,1.6')) {
    d.ovale(p.bouts, x, y, r);
    d.ovale(p.dominante, x, y, r - 0.9);
  }
};
