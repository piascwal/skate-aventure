/* Les films « livre animé », par niveau. Un niveau qui n'en a pas encore garde son film en 2D (clips.ts). */
import { FILM_BARCELONE } from './film-barcelone';
import { FILM_BIG_ONE } from './film-big-one';
import { FILM_CONTEST } from './film-contest';
import { FILM_FIN } from './film-fin';
import { FILM_FISE } from './film-fise';
import { FILM_HANGAR } from './film-hangar';
import { FILM_MARSEILLE } from './film-marseille';
import { FILM_SAN_FRANCISCO } from './film-san-francisco';
import { FILM_VENICE } from './film-venice';
import { type FilmPapier } from './types';

const AVANT: Readonly<Record<number, FilmPapier>> = {
  1: FILM_MARSEILLE,
  2: FILM_HANGAR,
  3: FILM_BARCELONE,
  4: FILM_VENICE,
  5: FILM_SAN_FRANCISCO,
  6: FILM_BIG_ONE,
  7: FILM_FISE,
  8: FILM_CONTEST,
};

/** Film joué avant le niveau `n`, s'il existe. */
export const filmPapierAvant = (n: number): FilmPapier | null => AVANT[n] ?? null;

/** Film de la fin, après le contest. */
export const filmPapierFinal = (gagne: boolean): FilmPapier => (gagne ? FILM_FIN.gagne : FILM_FIN.perdu);

export const FILMS_PAPIER: readonly FilmPapier[] = [...Object.values(AVANT), ...Object.values(FILM_FIN)];
