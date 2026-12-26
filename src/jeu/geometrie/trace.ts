/* Un tracé : ligne brisée sur laquelle le skateur roule (sol, module, plateforme, rail).
   On y repère une position par son abscisse curviligne `s` (distance depuis le début). */
import { direction, normaleDe, type Vec } from './vecteur';

/** caisse : conteneur suspendu à une grue (un ressort est posé dessus) ; voute : piste suspendue où l'on
    roule la tête en bas (niveaux/voltige.ts) */
export type GenreTrace = 'sol' | 'module' | 'plateforme' | 'rail' | 'caisse' | 'voute';

/** Bord d'une piste de voltige : assez lancé, on s'envole toujours pareil, pour retomber pile sur la suite. */
export interface Envol {
  /** bout du tracé concerné : 1 = sa fin, -1 = son début */
  cote: 1 | -1;
  /** vitesse donnée au départ, et vitesse minimale pour y avoir droit (sinon, on sort comme d'une rampe) */
  vitesse: number;
  mini: number;
  /** trajectoire fixée jusqu'à la réception (la flèche n'y change rien) */
  guide: boolean;
  /** vol à tricks entre deux modules : même départ pour tous, puis le joueur est libre (tricks, relais) */
  libre?: boolean;
  /** rotation du corps pendant le vol (radians), et sa durée */
  tour: number;
  duree: number;
}

/** Passage d'un tracé à un autre quand on franchit l'abscisse `s` dans le sens `sens`. */
export interface Lien {
  s: number;
  sens: 1 | -1;
  vers: number;
  sVers: number;
  /** embranchement : on le prend sauf si le joueur tient le joystick vers le bas */
  aiguillage?: boolean;
  /** montée ou descente au choix : on ne la prend que si le joueur tient le joystick de ce côté */
  choix?: 'haut' | 'bas';
}

export interface Trace {
  id: number;
  genre: GenreTrace;
  points: Vec[];
  /** cumul[i] : abscisse curviligne du point i */
  cumul: number[];
  longueur: number;
  liens: Lien[];
  /** plages de points dessinées en anneau (boucles), exclues du remplissage du sol */
  boucles: [number, number][];
  /** rail : hauteur au-dessus de son support à son début (les poteaux descendent jusque-là) */
  appui?: number;
  /** rail dessiné par une pièce du lieu (garde-corps de la jetée, banc du kit béton) ou par une image de décor
      (main courante de la tour du sauveteur) plutôt que par le kit de barres */
  habillage?: 'garde-corps' | 'banc' | 'image' | 'muret';
  /** piste en bois sur échafaudage (méga-rampe) : hauteur du point le plus bas de toute la structure */
  ossature?: number;
  /** fond de piscine vide : on voit la paroi d'en face entre les deux lèvres (kit béton du lieu) */
  piscine?: boolean;
  /** mur du bout du monde : on y monte et on retombe dedans, la flèche ne fait jamais sortir par le haut */
  ferme?: boolean;
  /** ligne haute (niveaux/lignes.ts) : portée par des mâts espacés, plantés dans le sol tout en bas */
  haute?: boolean;
  /** mur où l'on fait des wall rides : on s'y accroche en l'air, et l'on en repart dans l'autre sens */
  mur?: boolean;
  /** portée par un massif (niveaux/massifs.ts) : ni mâts ni tablier */
  massif?: boolean;
  /** passerelle qui part du dessus d'un mur : son dessus s'élargit depuis l'épaisseur du couronnement */
  depuisMur?: boolean;
  /** courbe de mini-rampe : au bord, le saut part toujours tout droit, d'une hauteur plafonnée */
  coping?: boolean;
  /** mini-rampe : au-dessus de chaque bout, la flèche vers l'avant fait se poser en ce point (la courbe d'en
      face par-dessus le spine, ou le plat du plateau) */
  sorties?: { debut: PointTrace; fin: PointTrace };
  /** plateau de repos : en roulant sans combo vers le mur, on s'arrête tout seul au pied (cette abscisse) */
  repos?: number;
  /** piste de voltige : départ réglé d'avance à l'un de ses bouts */
  envol?: Envol;
  /** figure comptée dans le combo quand on quitte la piste par son envol */
  figure?: { nom: string; points: number };
}

export interface PointTrace {
  x: number;
  y: number;
  angle: number;
}

export function creeTrace(
  id: number,
  genre: GenreTrace,
  points: Vec[],
  boucles: [number, number][] = [],
): Trace {
  const cumul = [0];
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1]!;
    const b = points[i]!;
    cumul.push(cumul[i - 1]! + Math.hypot(b.x - a.x, b.y - a.y));
  }
  return { id, genre, points, cumul, longueur: cumul[cumul.length - 1] ?? 0, liens: [], boucles };
}

/** Indice du segment qui contient l'abscisse s (recherche dichotomique). */
export function segmentDe(t: Trace, s: number): number {
  let bas = 0;
  let haut = t.points.length - 2;
  while (bas < haut) {
    const milieu = (bas + haut + 1) >> 1;
    if (t.cumul[milieu]! <= s) bas = milieu;
    else haut = milieu - 1;
  }
  return Math.max(0, bas);
}

export function angleSegment(t: Trace, i: number): number {
  const a = t.points[i]!;
  const b = t.points[i + 1] ?? a;
  return Math.atan2(b.y - a.y, b.x - a.x);
}

/** Position et angle à l'abscisse s (bornée au tracé). */
export function pointA(t: Trace, s: number): PointTrace {
  const sb = Math.min(t.longueur, Math.max(0, s));
  const i = segmentDe(t, sb);
  const a = t.points[i]!;
  const b = t.points[i + 1] ?? a;
  const l = t.cumul[i + 1]! - t.cumul[i]! || 1;
  const k = (sb - t.cumul[i]!) / l;
  return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, angle: angleSegment(t, i) };
}

export const tangenteA = (t: Trace, s: number): Vec => direction(pointA(t, s).angle);
export const normaleA = (t: Trace, s: number): Vec => normaleDe(tangenteA(t, s));
