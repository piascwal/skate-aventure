/* Les illustrations de la collection (`jeu/collection.ts`), par planche : elles couvrent tout le dessous, nose et tail compris. */
import { carpe, faucon, pieuvre } from './animaux';
import { calavera, check, rose, treize } from './legende';
import { borne, camera, flammes, freestyle, pizza, radio } from './objets';
import { type Motif } from './outils';
import { dragon, vipere } from './reptiles';
import { espace, festival, tour } from './voyage';

export const COUVRANTS: Readonly<Record<string, Motif>> = {
  borne,
  pizza,
  radio,
  freestyle,
  camera,
  flammes,
  festival,
  pieuvre,
  espace,
  carpe,
  rose,
  faucon,
  tour,
  calavera,
  vipere,
  dragon,
  treize,
  check,
};
