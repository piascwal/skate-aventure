import { describe, expect, it } from 'vitest';
import { Enregistreur, type ImageRalenti } from '../src/jeu/ralenti';

const image = (x: number, dt = 0.1): ImageRalenti => ({
  x,
  y: 0,
  angle: 0,
  sens: 1,
  planche: 0,
  progres: 0,
  anim: 'roule',
  image: 0,
  horsPlanche: false,
  camX: x,
  camY: 0,
  sol: 0,
  dt,
});

describe('Enregistreur', () => {
  it('garde l’élan, le combo et la réception du record', () => {
    const e = new Enregistreur();
    for (let x = 0; x < 20; x++) e.enregistre(image(x), false, false);
    for (let x = 20; x < 25; x++) e.enregistre(image(x), true, false);
    e.enregistre(image(25), false, true);
    for (let x = 26; x < 40; x++) e.enregistre(image(x), false, false);
    const xs = e.meilleur!.map((i) => i.x);
    expect(xs[0]).toBeGreaterThanOrEqual(9);
    expect(xs[0]).toBeLessThanOrEqual(10);
    expect(xs).toContain(24);
    expect(xs[xs.length - 1]).toBeGreaterThanOrEqual(34);
    expect(xs[xs.length - 1]).toBeLessThanOrEqual(36);
  });

  it('ne remplace pas le meilleur par un combo plus petit', () => {
    const e = new Enregistreur();
    e.enregistre(image(1), true, false);
    e.enregistre(image(2), false, true);
    for (let x = 100; x < 120; x++) e.enregistre(image(x), false, false);
    e.enregistre(image(3), true, false);
    e.enregistre(image(4), false, false);
    expect(e.meilleur!.map((i) => i.x)).toContain(1);
    expect(e.meilleur!.map((i) => i.x)).not.toContain(3);
  });

  it('borne la durée d’un très long combo', () => {
    const e = new Enregistreur();
    for (let x = 0; x < 2000; x++) e.enregistre(image(x), true, false);
    e.enregistre(image(2000), false, true);
    expect(e.meilleur!.length).toBeLessThanOrEqual(602);
  });
});
