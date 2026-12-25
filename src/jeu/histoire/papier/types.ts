/* Films « livre animé » : les personnages et les fonds du jeu sont des découpages de papier debout dans un
   petit théâtre, filmé par une vraie caméra 3D. Description pure (aucun dessin) : ce qu'il y a dans chaque
   plan, et quand. Unités du monde (MAT mesure 48), x vers la droite, y vers le haut, z vers le spectateur. */
import { type Foule } from './foule';
import { type QuiLegende } from './legendes';
import { type Trace } from '../../geometrie/trace';
import { type Son } from '../../partie';
import { type Section } from '../../musique/partition';
import { type Facile, type Mot } from '../clip';

export type QuiPapier = 'mat' | 'mar-1';

/** Lieu illustré du jeu (props « <lieu>-ciel », « -lointain », « -milieu », « -sol »…). */
export type LieuPapier =
  'port' | 'hangar' | 'ville' | 'plage' | 'san-francisco' | 'big-one' | 'fise' | 'contest';

/** Position d'un acteur à l'instant t du plan. */
export interface ClePapier {
  t: number;
  /** le long du parcours du plan (remplace x et y), pour un acteur « surPiste » */
  s?: number;
  x?: number;
  y?: number;
  z?: number;
  /** angle en degrés (positif : penché vers l'arrière quand il va à droite) */
  a?: number;
  /** hauteur d'un saut en cloche entre la clé d'avant et celle-ci */
  arc?: number;
  f?: Facile;
}

export interface PistePapier {
  qui: QuiPapier;
  anim: string;
  debut: number;
  fin: number;
  cles: readonly ClePapier[];
  /** 1 : regarde à droite ; il se retourne comme une feuille de papier quand son sens change */
  sens?: 1 | -1;
  /** images de l'animation à montrer, dans cet ordre (toutes sinon) */
  images?: readonly number[];
  boucle?: boolean;
  /** roule sur le parcours du plan (clés en `s`) */
  surPiste?: boolean;
}

type Quand = readonly [number, number];

/** Une légende (ou un petit nouveau) : une image par pose. */
export interface Figurant {
  qui: QuiLegende;
  cles: readonly ClePapier[];
  sens?: 1 | -1;
  /** roule sur le parcours du plan (clés en `s`) */
  surPiste?: boolean;
  /** quand elle est là (tout le plan sinon) */
  la?: Quand;
  /** instants où elle parle, montre du doigt, lève les bras, roule ; le reste du temps, elle regarde */
  parle?: readonly Quand[];
  montre?: readonly Quand[];
  crie?: readonly Quand[];
  roule?: readonly Quand[];
}

/** Un module de la banque posé sur le plateau : ses morceaux, mis bout à bout. */
export interface ObjetPapier {
  prop: string;
  /** rang des images du prop, de gauche à droite */
  morceaux: readonly number[];
  /** milieu de l'objet */
  x: number;
  z: number;
  h: number;
}

/** Morceau du monde occupé par un lieu : son sol va de x0 à x1 ; son décor se déplie à `ouvre` (s) et se
    replie à `ferme`. Sans `ouvre`, il est déjà debout au début du plan. */
export interface DecorPapier {
  lieu: LieuPapier;
  x0: number;
  x1: number;
  ouvre?: number;
  ferme?: number;
  /** durée du dépliage (s), s'il doit être plus lent que d'habitude */
  lenteur?: number;
  /** instant où le public se lève (déjà là si absent) ; null : personne */
  foule?: number | null;
}

/** Caméra : elle tourne autour du point visé. `tour` : angle autour de la scène (0 : de face, positif : depuis
    la droite) ; `haut` : angle au-dessus du sol ; en degrés. `suit` ajoute la position d'un acteur au point visé. */
export interface PriseCamera {
  t: number;
  x: number;
  y: number;
  z?: number;
  dist: number;
  tour?: number;
  haut?: number;
  /** inclinaison de l'image (degrés) */
  roulis?: number;
  f?: Facile;
}

/** Sauts du père et du fils pendant qu'ils roulent ensemble. */
export interface PisteDuo {
  mat: readonly Saut[];
  mar1: readonly Saut[];
}

export interface Saut {
  /** instant du saut */
  t: number;
  duree: number;
  hauteur: number;
  anim: string;
}

export interface Affiche {
  debut: number;
  x: number;
  z: number;
  lignes: readonly string[];
}

/** Un sticker par lieu, gagné quand sa vidéo est tournée. */
export type Sticker = LieuPapier;

/** La planche de l'équipe, en très gros, face à la caméra : le dernier sticker vient s'y coller. */
export interface PlancheStickers {
  x: number;
  y: number;
  z: number;
  /** dans l'ordre du voyage */
  stickers: readonly Sticker[];
  /** instant où le dernier claque sur la planche (sans sticker : la planche attend) */
  colle: number;
}

/** Ce qu'on voit dans leur vidéo quand elle joue : un saut, la gamelle du père, la course… */
export type GenreExtrait = 'saut' | 'gamelle' | 'course' | 'looping' | 'pente' | 'crash' | 'duo';

export interface Commentaire {
  t: number;
  de: string;
  texte: string;
}

/** Leur vidéo en ligne : elle joue, ses vues grimpent, et les commentaires arrivent à côté. */
export interface Ecran {
  debut: number;
  /** numéro de la vidéo */
  numero: number;
  lieu: Sticker;
  titre: string;
  extrait: GenreExtrait;
  de: number;
  vers: number;
  /** les vues grimpent de `debut` à cet instant */
  jusque: number;
  /** ceux qu'on a le temps de lire */
  commentaires: readonly Commentaire[];
  /** tous les autres, qui défilent dessous */
  foule: Foule;
}

export interface PlanPapier {
  duree: number;
  decors: readonly DecorPapier[];
  pistes: readonly PistePapier[];
  figurants?: readonly Figurant[];
  objets?: readonly ObjetPapier[];
  camera: readonly PriseCamera[];
  suit?: QuiPapier;
  mots: readonly Mot[];
  /** piste en ruban (tremplin, looping…) */
  parcours?: Trace;
  /** la piste est pleine jusqu'au sol (une rue en pente, une méga-rampe), pas suspendue */
  plein?: boolean;
  /** affiche de papier qui tombe du ciel */
  affiche?: Affiche;
  planche?: PlancheStickers;
  ecran?: Ecran;
  /** vu dans le viseur de leur caméra : numéro de la vidéo qu'ils tournent */
  viseur?: number;
  /** bruitages du jeu, à leur instant */
  sons?: readonly (readonly [number, Son])[];
  secousses?: readonly number[];
  flashs?: readonly number[];
  /** ce que joue l'orchestre pendant le plan : autant de mesures que dure le plan */
  musique: readonly Section[];
  /** excitation du public (0 à 1) */
  ferveur?: number;
  /** le plan enchaîne sans volet avec le précédent */
  raccord?: boolean;
}

export interface FilmPapier {
  /** décalage de la musique, en demi-tons : chaque film a sa couleur */
  ton?: number;
  plans: readonly PlanPapier[];
}
