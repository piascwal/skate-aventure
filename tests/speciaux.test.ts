import { describe, expect, it } from 'vitest';
import { TRICKS } from '../src/jeu/reglages';
import {
  ENTREE_TRICKS_VIDE as repos,
  decolle,
  etatTricks,
  majAir,
  reception,
} from '../src/jeu/tricks/figures';
import { SPECIAUX } from '../src/jeu/tricks/speciaux';

const DT = 1 / 120;
const ids = SPECIAUX.map((d) => d.id);

function saute(e: ReturnType<typeof etatTricks>, s: number, flip = false): void {
  majAir(e, { ...repos, flip }, DT);
  for (let t = DT; t < s; t += DT) majAir(e, repos, DT);
}

describe('figures spéciales (public en feu)', () => {
  it('sans le feu, Trick tapé fait un flip', () => {
    const e = etatTricks();
    decolle(e);
    saute(e, DT, true);
    expect(e.figure?.def.famille).toBe('flip');
  });

  it('en feu, Trick tapé fait une figure spéciale, tenue plus longtemps qu’un flip', () => {
    const e = etatTricks();
    e.enFeu = 5;
    decolle(e);
    saute(e, TRICKS.dureeFlip + 0.05, true);
    expect(ids).toContain(e.figure?.def.id);
    saute(e, TRICKS.dureeSpecial);
    expect(e.figure).toBeNull();
    expect(reception(e, repos, false)).not.toBe('chute');
  });

  it('jamais deux fois la même figure spéciale de suite', () => {
    const e = etatTricks();
    e.enFeu = 5;
    e.hasard.tire = () => 0;
    decolle(e);
    saute(e, TRICKS.dureeSpecial + 0.05, true);
    saute(e, TRICKS.dureeSpecial + 0.05, true);
    const [a, b] = e.combo.elements.map((x) => x.id);
    expect(a).not.toBe(b);
  });
});
