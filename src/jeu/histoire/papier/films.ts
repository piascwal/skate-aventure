/* Les films « livre animé », par niveau. Un niveau qui n'en a pas encore garde son film en 2D (clips.ts). */
import { FILM_BARCELONE } from './film-barcelone';
import { FILM_HANGAR } from './film-hangar';
import { FILM_MARSEILLE } from './film-marseille';
import { FILM_VENICE } from './film-venice';
import { type FilmPapier } from './types';

const AVANT: Readonly<Record<number, FilmPapier>> = {
  1: FILM_MARSEILLE,
  2: FILM_HANGAR,
  3: FILM_BARCELONE,
  4: FILM_VENICE,
};

/** Film joué avant le niveau `n`, s'il existe. */
export const filmPapierAvant = (n: number): FilmPapier | null => AVANT[n] ?? null;

export const FILMS_PAPIER: readonly FilmPapier[] = Object.values(AVANT);
