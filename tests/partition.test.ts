import { describe, expect, it } from 'vitest';
import { MESURE, type GenreMusique, partition } from '../src/jeu/musique/partition';

const GENRES: GenreMusique[] = ['calme', 'ska', 'doute', 'montee', 'refrain', 'envol', 'final'];
/** gamme de ré majeur, en demi-tons au-dessus de ré */
const GAMME = [0, 2, 4, 5, 7, 9, 11];

describe('bande son des films', () => {
  it('chaque section commence à sa mesure et ne déborde pas', () => {
    for (const genre of GENRES) {
      const notes = partition([
        { genre: 'calme', mesures: 1 },
        { genre, mesures: 4 },
      ]).filter((n) => n.t >= MESURE - 1e-6);
      expect(notes[0]!.t, genre).toBeCloseTo(MESURE);
      expect(Math.max(...notes.map((n) => n.t)), genre).toBeLessThan(5 * MESURE);
    }
  });

  it('personne ne joue de fausse note, dans tous les tons', () => {
    for (const ton of [0, 3, -2])
      for (const n of partition(
        GENRES.map((genre) => ({ genre, mesures: 8 })),
        ton,
      ))
        if (n.note && n.instrument !== 'tom')
          expect(GAMME, `${n.instrument} ${n.note}`).toContain((((n.note - ton - 62) % 12) + 12) % 12);
  });

  it('la montée finit par un silence, juste avant le refrain', () => {
    const fin = 2 * MESURE;
    const notes = partition([{ genre: 'montee', mesures: 2 }]);
    expect(Math.max(...notes.map((n) => n.t + n.duree))).toBeLessThan(fin - 0.08);
  });
});
