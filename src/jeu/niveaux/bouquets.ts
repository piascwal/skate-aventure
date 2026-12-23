/* Le bouquet final de chaque niveau : un long enchaînement de Sky Lines, sur le chemin, juste avant l'arrivée. On
   le prend sans rien choisir ; entre deux modules, un vide pour placer un trick ou un relais. Chaque lieu a le
   sien. Trop lent, ou un module raté : on continue sur le sol, qui passe dessous. */
import { type Trace } from '../geometrie/trace';
import { type Constructeur } from './constructeur';
import { fusee, jumelles, marche, serpent } from './enchainements';
import { adosse } from './massifs';
import { type Piste, creux, tremplinDeVol, voute } from './voltige';

/** longueur de sol à ajouter au niveau pour son bouquet */
export const LONGUEUR_BOUQUET = 6400;
/** du début du bouquet à son premier tremplin : la place de l'élan */
const ELAN = 600;

const couche = (k: Constructeur, sol: Trace, x: number): Piste =>
  tremplinDeVol(k, sol, x, 200, 46, 'toujours');
const vertical = (k: Constructeur, sol: Trace, x: number, rayon = 150): Piste =>
  tremplinDeVol(k, sol, x, rayon, 90, 'toujours');

function debut(k: Constructeur, sol: Trace, x: number): number {
  k.balise(sol, x);
  return x + ELAN;
}

/** Marseille : l'escalier du ciel, trois marches et une barre, pour apprendre à placer un trick à chaque vide. */
export function bouquetDuPort(k: Constructeur, sol: Trace, x0: number): void {
  const m = marche(k, couche(k, sol, debut(k, sol, x0)), 1.05);
  marche(k, marche(k, m, 1.1, 380), 1.3);
}

/** Barcelone : de façade en façade, une voûte, une marche, une voûte. */
export function bouquetDeLaVille(k: Constructeur, sol: Trace, x0: number): void {
  const x = debut(k, sol, x0);
  const v1 = voute(k, tremplinDeVol(k, sol, x, 190, 56, 'toujours'), 0.34, 380, 5);
  const m = marche(k, marche(k, v1, 0.68), 1.1);
  const v2 = voute(k, m, 0.34, 400, 5);
  adosse(k, v1);
  adosse(k, v2);
  marche(k, v2, 0.72);
}

/** Venice Beach : la houle, deux pistes en vagues séparées par un vide. */
export function bouquetDeLaPlage(k: Constructeur, sol: Trace, x0: number): void {
  const s = serpent(k, couche(k, sol, debut(k, sol, x0)), 0.95, 3);
  serpent(k, s, 1.15, 2, 40);
}

/** San Francisco : les collines, on monte de toit en toit, puis la descente en lacets et la dernière marche. */
export function bouquetDesCollines(k: Constructeur, sol: Trace, x0: number): void {
  const m = marche(k, marche(k, couche(k, sol, debut(k, sol, x0)), 0.95), 0.95);
  marche(k, serpent(k, m, 1.05, 3, 160), 1.3);
}

/** The Big One : le double looping suspendu, puis la fusée. */
export function bouquetDuBigOne(k: Constructeur, sol: Trace, x0: number): void {
  const x = debut(k, sol, x0);
  marche(k, jumelles(k, vertical(k, sol, x), 0.42, 150), 1.45, 380);
  marche(k, fusee(k, vertical(k, sol, x + 4100), 0.42, 150), 1.7);
}

/** Le FISE : tout à la suite, fusée, marche à barre, voûte, creux, voûte, dernière marche. */
export function bouquetDuFise(k: Constructeur, sol: Trace, x0: number): void {
  const f = fusee(k, vertical(k, sol, debut(k, sol, x0)), 0.42, 150);
  const m = marche(k, f, 1.6, 380);
  const v1 = voute(k, m, 0.34, 360, 34);
  const v2 = voute(k, creux(k, v1, 0.32, 300, 54), 0.32, 420, 5);
  marche(k, v2, 0.68);
}
