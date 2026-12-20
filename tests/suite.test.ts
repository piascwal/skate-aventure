import { describe, expect, it } from 'vitest';
import { niveauAJouer } from '../src/jeu/suite';

describe('niveauAJouer', () => {
  it('commence par le premier niveau', () => expect(niveauAJouer({}, 4)).toBe(1));
  it('reprend au premier niveau pas terminé', () => expect(niveauAJouer({ 1: 'B' }, 4)).toBe(2));
  it('recommence au début quand tout est fini', () =>
    expect(niveauAJouer({ 1: 'S', 2: 'A', 3: 'C', 4: 'B' }, 4)).toBe(1));
});
