/* Mobilier de rue de profil (kit « ville-kit-rue » de la banque) : banc, jardinière, barrière et main
   courante, faits d'un bout gauche, de milieux répétés et d'un bout droit. Leur dessus est une arête
   droite qu'on slide sur toute la longueur : on choisit la longueur, l'image suit. */
import { type Trace } from '../geometrie/trace';
import { type Constructeur } from './constructeur';

export type ObjetRue = 'banc' | 'bac' | 'barriere' | 'main';

interface Piece {
  /** taille de l'image (pixels de la banque) */
  l: number;
  h: number;
}

interface FicheObjet {
  bout: Piece;
  milieu: Piece;
  /** ligne de l'arête slidable, en pixels depuis le haut de l'image */
  arete: number;
  /** l'arête commence et finit un peu en retrait des bouts (pixels) */
  retrait: number;
}

const PROP = 'ville-kit-rue';
/** unités du monde par pixel de la banque */
const ECHELLE = 0.7;
/** chevauchement des morceaux, pour qu'aucune fente n'apparaisse entre eux */
const RECOUVREMENT = 0.6;
/** le pied des objets descend un peu sous la piste (posé sur le trottoir, pas au bord) */
const PIED = 2;
const ORDRE: readonly ObjetRue[] = ['banc', 'bac', 'barriere', 'main'];

const FICHES: Record<ObjetRue, FicheObjet> = {
  banc: { bout: { l: 119, h: 58 }, milieu: { l: 193, h: 58 }, arete: 0, retrait: 4 },
  bac: { bout: { l: 119, h: 67 }, milieu: { l: 193, h: 67 }, arete: 18, retrait: 4 },
  barriere: { bout: { l: 121, h: 81 }, milieu: { l: 193, h: 81 }, arete: 1, retrait: 14 },
  main: { bout: { l: 119, h: 63 }, milieu: { l: 193, h: 63 }, arete: 1, retrait: 14 },
};

/** Variante (rang de l'image dans la fiche) : 3 morceaux par objet, gauche, milieu, droite. */
const variante = (o: ObjetRue, morceau: 0 | 1 | 2) => ORDRE.indexOf(o) * 3 + morceau;

/** Longueur dans le monde d'un objet à n milieux. */
export function longueurRue(o: ObjetRue, milieux: number): number {
  const f = FICHES[o];
  return (2 * f.bout.l + milieux * f.milieu.l) * ECHELLE;
}

function morceau(k: Constructeur, o: ObjetRue, m: 0 | 1 | 2, x: number, y: number, l: number): void {
  k.decors.push({
    prop: PROP,
    variante: variante(o, m),
    echelle: 1,
    profondeur: 1,
    largeur: l,
    x: x + l / 2,
    y: y + PIED,
  });
}

/** Pose l'objet sur le sol à partir de x (bord gauche), avec n milieux ; renvoie son arête (un rail). */
export function objetRue(k: Constructeur, sol: Trace, o: ObjetRue, x: number, milieux: number): Trace {
  const f = FICHES[o];
  const y = k.yA(sol, x);
  const lb = f.bout.l * ECHELLE;
  const lm = f.milieu.l * ECHELLE;
  morceau(k, o, 0, x, y, lb + RECOUVREMENT);
  for (let i = 0; i < milieux; i++) morceau(k, o, 1, x + lb + i * lm, y, lm + RECOUVREMENT);
  morceau(k, o, 2, x + lb + milieux * lm, y, lb);
  const haut = y - (f.bout.h - f.arete) * ECHELLE;
  const debut = x + f.retrait * ECHELLE;
  const fin = x + longueurRue(o, milieux) - f.retrait * ECHELLE;
  const arete = k.ajoutePoints(
    [
      { x: debut, y: haut },
      { x: fin, y: haut },
    ],
    'rail',
  );
  k.illustres.push(arete.id);
  return arete;
}
