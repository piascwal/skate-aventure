/* Les films « livre animé », par niveau. Un niveau qui n'en a pas encore garde son film en 2D (clips.ts). */
import { FILM_PORT } from './film-port';
import { type FilmPapier } from './types';

const AVANT: Readonly<Record<number, FilmPapier>> = { 1: FILM_PORT };

/** Film joué avant le niveau `n`, s'il existe. */
export const filmPapierAvant = (n: number): FilmPapier | null => AVANT[n] ?? null;

export const FILMS_PAPIER: readonly FilmPapier[] = Object.values(AVANT);
