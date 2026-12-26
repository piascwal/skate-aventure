/* Où tout se place dans la boutique, selon l'écran : le mur défile par pages de dix planches, une rangée en paysage, deux
   rangées de cinq debout.
   En pixels de la boutique (un pixel vaut `taille` pixels de l'écran, toujours un nombre entier). Calcul pur. */
import { DEBOUT } from './planche-deck';

export interface Rect {
  x: number;
  y: number;
  l: number;
  h: number;
}

export interface PlanBoutique {
  /** taille d'un pixel de la boutique, en pixels de l'écran */
  taille: number;
  largeur: number;
  hauteur: number;
  debout: boolean;
  /** milieu de l'enseigne */
  enseigne: number;
  /** les places d'une page, étiquette comprise */
  places: Rect[];
  /** dessus de l'étagère, et du parquet */
  etagere: number;
  parquet: number;
  /** la planche qu'on observe : son centre, et ses pixels par unité */
  vitrine: { x: number; y: number; echelle: number };
}

/** planches sur une page du mur */
export const PAR_PAGE = 10;
export const pagesPour = (n: number): number => Math.max(1, Math.ceil(n / PAR_PAGE));
/** place minimale d'une planche, et marge des côtés (l'encoche du téléphone) */
const PAS = 48;
const COTE = 0.055;
/** sous la planche : son étiquette */
export const ETIQUETTE = 20;
const HAUT_PLACE = DEBOUT.h + ETIQUETTE;
/** au-dessus et au-dessous des planches : l'enseigne, puis l'étagère et les boutons */
const MARGES = { couche: { haut: 44, bas: 84 }, debout: { haut: 84, bas: 170 } };
const LONGUEUR_PLANCHE = 30;

/** Le plus gros pixel entier qui laisse la place à tout. */
const tailleDuPixel = (l: number, h: number, colonnes: number, hauteur: number): number =>
  Math.max(1, Math.floor(Math.min((l * (1 - 2 * COTE)) / (colonnes * PAS), h / hauteur)));

export function planBoutique(ecranL: number, ecranH: number): PlanBoutique {
  const debout = ecranH > ecranL;
  const rangees = debout ? 2 : 1;
  const colonnes = PAR_PAGE / rangees;
  const m = debout ? MARGES.debout : MARGES.couche;
  const taille = tailleDuPixel(ecranL, ecranH, colonnes, m.haut + m.bas + rangees * (HAUT_PLACE + 4));
  const largeur = Math.ceil(ecranL / taille);
  const hauteur = Math.ceil(ecranH / taille);
  // la place en trop va pour moitié entre les rangées, le reste au-dessus et au-dessous
  const libre = Math.max(0, hauteur - m.haut - m.bas - rangees * HAUT_PLACE);
  const ecart = Math.min(40, libre / (rangees + 1));
  const haut = m.haut + (libre - ecart * (rangees - 1)) * 0.4;
  const marge = Math.max(largeur * COTE, (largeur - colonnes * PAS * 1.5) / 2);
  const pas = (largeur - 2 * marge) / colonnes;
  const places = Array.from({ length: PAR_PAGE }, (_, i) => ({
    x: Math.round(marge + (i % colonnes) * pas),
    y: Math.round(haut + Math.floor(i / colonnes) * (HAUT_PLACE + ecart)),
    l: Math.floor(pas),
    h: HAUT_PLACE,
  }));
  const bas = haut + rangees * HAUT_PLACE + (rangees - 1) * ecart;
  const parquet = Math.round(hauteur - (debout ? 88 : 30));
  return {
    taille,
    largeur,
    hauteur,
    debout,
    enseigne: Math.round(debout ? haut * 0.72 : haut / 2 - 1),
    places,
    etagere: Math.round(Math.min(parquet - 34, bas + (parquet - bas) * 0.25)),
    parquet,
    vitrine: debout
      ? { x: largeur / 2, y: hauteur * 0.35, echelle: (hauteur * 0.46) / LONGUEUR_PLANCHE }
      : { x: largeur * 0.33, y: hauteur / 2, echelle: (hauteur * 0.84) / LONGUEUR_PLANCHE },
  };
}

/** La place de la i-ème planche ; `defile` : de combien le mur a glissé vers la gauche. */
export function placeDe(p: PlanBoutique, i: number, defile = 0): Rect {
  const place = p.places[i % PAR_PAGE]!;
  return { ...place, x: place.x + Math.floor(i / PAR_PAGE) * p.largeur - defile };
}
