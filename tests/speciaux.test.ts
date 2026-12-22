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

/** Une frame avec Trick tapé (flip) ou tenu (grab), puis rien pendant `s` secondes. */
function saute(e: ReturnType<typeof etatTricks>, s: number, flip = false, tenu = false): void {
  majAir(e, { ...repos, flip, grabAppui: tenu, grabTenu: tenu }, DT);
  for (let t = DT; t < s; t += DT) majAir(e, repos, DT);
}

describe('figures spéciales (public en feu)', () => {
  it('sans le feu, Trick tapé fait un flip', () => {
    const e = etatTricks();
    decolle(e);
    saute(e, DT, true);
    expect(e.figure?.def.famille).toBe('flip');
  });

  it('en feu, Trick tapé fait toujours un flip', () => {
    const e = etatTricks();
    e.enFeu = 5;
    decolle(e);
    saute(e, DT, true);
    expect(e.figure?.def.famille).toBe('flip');
  });

  it('en feu, Trick tenu fait une figure spéciale, tenue plus longtemps qu’un flip', () => {
    const e = etatTricks();
    e.enFeu = 5;
    decolle(e);
    saute(e, TRICKS.dureeFlip + 0.05, false, true);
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
    saute(e, TRICKS.dureeSpecial + 0.05, false, true);
    saute(e, TRICKS.dureeSpecial + 0.05, false, true);
    const [a, b] = e.combo.elements.map((x) => x.id);
    expect(a).not.toBe(b);
  });
});
