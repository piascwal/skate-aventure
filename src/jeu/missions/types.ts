/* Les missions d'un niveau : ce qu'il faut réussir, et où sont les objets à trouver. Données pures. */
import { type Planche } from '../planches';

/** Piste sur laquelle un objet est posé, en x : le sol, une plateforme du niveau, ou une ligne haute. */
export type Etage = 'sol' | 'passerelle' | 'haute' | 'module';

/** Place d'un objet : `h` au-dessus d'une piste en `x`, ou au milieu de la Sky Line qui passe en `x`, ou un point. */
export type Place = { x: number; sur: Etage; h: number } | { skyLine: number } | { x: number; y: number };

export interface FicheMissions {
  /** points d'un seul combo */
  combo: number;
  /** temps à battre (s) ; absent quand le niveau n'a pas d'arrivée */
  chrono?: number;
  /** grab demandé au-dessus d'un endroit précis : un saut nommé du niveau, ou une zone */
  grab: { id: string; nom: string; direction: '↑' | '↓' | '←'; lieu: string; zone?: [number, number] };
  /** figure ou passage à réussir dans un combo encaissé (identifiant du combo) */
  passage: { id: string; nom: string };
  /** S, K, A, T, E : à prendre toutes dans la même partie */
  lettres: readonly [Place, Place, Place, Place, Place];
  /** la planche cachée du niveau, et sa place */
  planche: { modele: Planche; place: Place };
  /** points de stats : chacun ne se ramasse qu'une fois pour toutes */
  stats: readonly Place[];
}

export type IdMission =
  'score1' | 'score2' | 'score3' | 'combo' | 'lettres' | 'planche' | 'grab' | 'passage' | 'chrono';

export interface Mission {
  id: IdMission;
  texte: string;
}

/** Ce que le joueur a déjà réussi sur un niveau, gardé d'une partie à l'autre. */
export interface Acquis {
  missions: IdMission[];
  /** numéros des points de stats déjà trouvés */
  stats: number[];
}

export const acquisVide = (): Acquis => ({ missions: [], stats: [] });
