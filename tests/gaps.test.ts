import { describe, expect, it } from 'vitest';
import { gapFranchi } from '../src/jeu/gaps';
import { NIVEAUX } from '../src/jeu/niveaux';

const gaps = [{ nom: 'TROU', x0: 1000, x1: 1300, vers: 2, points: 500 }];

describe('sauts spéciaux', () => {
  it('décoller avant, se poser après, sur le bon tracé : le gap est franchi', () => {
    expect(gapFranchi(gaps, 950, 1350, 2)?.nom).toBe('TROU');
  });

  it('trop court, trop loin avant, ou posé ailleurs : rien', () => {
    expect(gapFranchi(gaps, 950, 1200, 2)).toBeNull();
    expect(gapFranchi(gaps, 10, 1350, 2)).toBeNull();
    expect(gapFranchi(gaps, 950, 1350, 0)).toBeNull();
    expect(gapFranchi(gaps, 1100, 1350, 2)).toBeNull();
  });

  it('le port a ses sauts spéciaux, chacun avec un nom et des points', () => {
    const n = NIVEAUX[0]!();
    expect(n.gaps.length).toBeGreaterThanOrEqual(4);
    for (const g of n.gaps) expect(g.x1).toBeGreaterThan(g.x0);
  });
});
