/* Les planches du voyage : la grande tour de Paris, le festival, l'espace. */
import { type Pinceau } from '../pinceau';
import { BLANC, ENCRE, H, MX, type Motif, cerne, clair, pts, sombre, trame, trios } from './outils';

/** La grande tour de fer, sur toute la hauteur, au soleil couchant. */
export const tour: Motif = (d, p) => {
  d.rect(clair(p.dominante, 0.3), 0, 62, 32, 40);
  trame(d, clair(p.dominante, 0.3), (_, y) => y > 54 && y < 62);
  d.ovale(p.bouts, MX, 58, 11);
  for (const [x, y, l] of trios('0,44,9 22,50,10 2,76,8 25,80,7 20,12,9 3,20,8')) {
    d.rect(BLANC, x, y, l, 2);
    d.rect(BLANC, x + 2, y - 1, l - 4, 1);
  }
  const demi = (y: number) => 0.9 + 12.5 * ((y - 12) / 92) ** 2.5;
  const dedans = (x: number, y: number) => y > 12 && y < 105 && Math.abs(x - MX) < demi(y);
  const vide = (x: number, y: number) =>
    (y > 80 && ((x - MX) / 7) ** 2 + ((y - 105) / 19) ** 2 < 1) ||
    (y > 62 && y < 76 && Math.abs(x - MX) < demi(y) - 2.6);
  d.forme(p.motif, (x, y) => dedans(x, y) && !vide(x, y));
  // le treillis
  const croix = (x: number, y: number) =>
    (Math.floor(x) + Math.floor(y)) % 5 === 0 || (Math.floor(x) - Math.floor(y) + 200) % 5 === 0;
  d.forme('#8a5a9a', (x, y) => dedans(x, y) && !vide(x, y) && Math.abs(x - MX) < demi(y) - 1 && croix(x, y));
  d.forme(
    p.motif,
    (x, y) => dedans(x, y) && vide(x, y) && y < 76 && Math.abs(Math.abs(x - MX) - Math.abs(y - 69) / 3) < 0.7,
  );
  for (const [y, l] of pts('44,3 60,5 78,9')) {
    d.rect(ENCRE, MX - l, y, 2 * l, 3);
    d.rect(p.bouts, MX - l + 1, y + 1, 2 * l - 2, 1);
  }
  d.rect(p.motif, MX - 1, 5, 2, 9);
  d.rect(sombre(p.motif, 0.4), 0, 105, 32, H - 105);
  for (const [x, h] of pts('1,4 8,2 21,3 27,5')) {
    d.rect(sombre(p.motif, 0.4), x, 105 - h, 5, h);
    d.rect(p.bouts, x + 1, 108, 2, 3);
  }
};

/** Le festival au bord de la rivière : fanions, rampe, un rider en l'air et des confettis. */
export const festival: Motif = (d, p) => {
  const teintes = [p.bouts, '#ffc23c', '#3ac0d8', '#4ab86a', p.motif];
  for (let i = 0; i < 34; i++)
    d.rect(teintes[i % 5]!, (i * 13 + 5) % 31, (i * 29 + 7) % 84, 1 + (i % 2), 2 - (i % 2));
  d.ovale('#ffc23c', 21, 47, 8.5);
  for (const y0 of [36, 4]) {
    d.forme(p.motif, (x, y) => Math.abs(y - (y0 + 3 - ((x - MX) / 9) ** 2 * 1.2)) < 0.6);
    for (let i = 0; i < 5; i++) {
      const x = 1 + i * 6.3;
      const y = y0 + 3.4 - ((x + 2.5 - MX) / 9) ** 2 * 1.2;
      d.poly(teintes[i]!, [
        [x, y],
        [x + 5, y],
        [x + 2.5, y + 6],
      ]);
    }
  }
  // la rampe, puis la rivière
  const courbe = (x: number, bas: number) =>
    bas - 24 * (1 - Math.sqrt(Math.max(0, 1 - ((29 - x) / 29) ** 2)));
  d.forme(p.motif, (x, y) => y < 104 && y > courbe(x, 84));
  d.forme('#c88a4a', (x, y) => y < 104 && y > courbe(x, 86));
  d.forme('#a86c34', (x, y) => y < 104 && y > courbe(x, 86) && Math.floor(y - courbe(x, 86)) % 5 === 4);
  d.rect(p.bouts, 0, 59, 4, 2);
  d.rect('#3ac0d8', 0, 103, 32, 17);
  for (let y = 105; y < 119; y += 4) for (let x = (y % 8) - 5; x < 32; x += 9) d.rect(BLANC, x, y, 5, 1);
  rider(d, p.motif, p.bouts);
};

function rider(d: Pinceau, corps: string, planche: string): void {
  cerne(d, BLANC, (c) => {
    c.ovale(corps, 21, 46, 2.6);
    c.trait(corps, 4, pts('20,50 17,56'));
    c.trait(corps, 2, pts('20,51 27,47'));
    c.trait(corps, 2, pts('19,51 12,50'));
    c.trait(corps, 2.4, pts('17,57 22,60 20,65'));
    c.trait(corps, 2.4, pts('17,57 13,60 13,64'));
    c.trait(planche, 2, pts('9,65 12,66.5 23,67.5 26,66.5'));
  });
}

/** Une planète à anneaux et un petit astronaute qui dérive. */
export const espace: Motif = (d, p) => {
  for (let i = 0; i < 46; i++) d.point((i * 19 + 3) % 32, (i * 37 + 11) % 120, i % 4 ? '#8a90d8' : BLANC);
  for (const [x, y] of pts('6,42 26,80 9,9')) {
    d.rect(BLANC, x - 2, y, 5, 1);
    d.rect(BLANC, x, y - 2, 1, 5);
  }
  const anneau = (x: number, y: number, r: number) => {
    const [u, v] = [(x - MX) * 0.9 + (y - 54) * 0.43, (y - 54) * 0.9 - (x - MX) * 0.43];
    return Math.abs(Math.hypot(u, v * 3.4) - r) < 1.7 && v;
  };
  const bande = (devant: boolean) => {
    for (const [r, c] of [
      [16.5, p.bouts],
      [13, '#d88af0'],
    ] as const)
      d.forme(c, (x, y) => {
        const v = anneau(x, y, r);
        return v !== false && v > 0 === devant;
      });
  };
  bande(false);
  cerne(d, ENCRE, (c) => {
    c.ovale(p.motif, MX, 54, 9.5);
    c.forme(
      '#f08a5a',
      (x, y) => Math.hypot(x - MX, y - 54) < 9.4 && Math.floor((y + x * 0.45) / 3) % 3 === 0,
    );
    c.forme('#c85a5a', (x, y) => Math.hypot(x - MX, y - 54) < 9.4 && Math.hypot(x - 13, y - 51) > 9.6);
  });
  bande(true);
  astronaute(d, p.bouts);
  d.ovale('#6a70b8', 16, 116, 18, 10);
  for (const [x, y, r] of trios('9,112,2.4 21,110,1.8 17,115,1.6')) d.ovale('#4a4f94', x, y, r);
};

function astronaute(d: Pinceau, reflet: string): void {
  cerne(d, ENCRE, (c) => {
    c.rect(BLANC, 8, 74, 7, 8);
    c.ovale(BLANC, 11.5, 72, 4);
    c.trait(BLANC, 2.4, pts('8,76 4,73'));
    c.trait(BLANC, 2.4, pts('15,76 19,79'));
    c.trait(BLANC, 2.6, pts('9.5,82 8,86'));
    c.trait(BLANC, 2.6, pts('13.5,82 15,85'));
  });
  d.ovale('#3a4aa0', 12, 72, 2.6, 2);
  d.rect(reflet, 11, 71, 1, 1);
  d.rect('#e0332e', 10, 78, 2, 2);
}
