/* Les films « livre animé », par niveau. Un niveau qui n'en a pas encore garde son film en 2D (clips.ts). */
import { FILM_HANGAR } from './film-hangar';
import { FILM_PLAGE } from './film-plage';
import { FILM_PORT } from './film-port';
import { FILM_VILLE } from './film-ville';
import { type FilmPapier } from './types';

const AVANT: Readonly<Record<number, FilmPapier>> = {
  1: FILM_PORT,
  2: FILM_HANGAR,
  3: FILM_VILLE,
  4: FILM_PLAGE,
};

/** Film joué avant le niveau `n`, s'il existe. */
export const filmPapierAvant = (n: number): FilmPapier | null => AVANT[n] ?? null;

export const FILMS_PAPIER: readonly FilmPapier[] = Object.values(AVANT);
