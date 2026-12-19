import { describe, expect, it } from 'vitest';
import { boutonTrickLibre, consommeTrick, decodeTrick } from '../src/jeu/bouton-trick';
import { type Bouton } from '../src/jeu/entree';
import { TRICKS } from '../src/jeu/reglages';

const DT = 1 / 60;
const appui: Bouton = { tenu: true, appui: true, relache: false };
const tenu: Bouton = { tenu: true, appui: false, relache: false };
const lache: Bouton = { tenu: false, appui: false, relache: true };

describe('bouton Trick unique', () => {
  it('taper puis lâcher vite = flip', () => {
    const b = boutonTrickLibre();
    decodeTrick(b, appui, DT);
    expect(decodeTrick(b, lache, DT).tape).toBe(true);
  });

  it('tenir = grab (long une seule fois), et le lâcher ne fait pas de flip', () => {
    const b = boutonTrickLibre();
    decodeTrick(b, appui, DT);
    let longs = 0;
    for (let t = 0; t < TRICKS.appuiLong + 0.1; t += DT) if (decodeTrick(b, tenu, DT).long) longs++;
    expect(longs).toBe(1);
    expect(decodeTrick(b, tenu, DT).tenuLong).toBe(true);
    expect(decodeTrick(b, lache, DT).tape).toBe(false);
  });

  it('un appui consommé (handplant) ne fait ni flip ni grab', () => {
    const b = boutonTrickLibre();
    decodeTrick(b, appui, DT);
    consommeTrick(b);
    expect(decodeTrick(b, lache, DT).tape).toBe(false);
  });
});
