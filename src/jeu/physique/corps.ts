/* État physique du skateur : au sol (sur un tracé) ou en l'air. */
import { type Grille } from '../geometrie/grille';
import { type Trace, pointA } from '../geometrie/trace';

export interface AuSol {
  trace: number;
  s: number;
  /** vitesse le long du tracé (positive dans le sens du tracé) */
  vitesse: number;
}

/** Bord de rampe d'où l'on est sorti à la verticale : on y retombe. */
export interface Rentree {
  trace: number;
  x: number;
  y: number;
  /** bout du tracé d'où l'on est sorti (0 : son début, une rampe prise à reculons) */
  s: number;
  /** côté du plateau, au-dessus du coping : la flèche de ce côté fait sortir de la rampe */
  cote: 1 | -1;
  /** pas de plateau derrière ce bout (mur du bout du monde) : on ne peut pas sortir */
  ferme?: boolean;
  /** saut parti de plus bas dans la rampe : on monte encore vers le bord */
  approche?: boolean;
}

export interface Corps {
  x: number;
  y: number;
  vx: number;
  vy: number;
  sol: AuSol | null;
  /** angle d'affichage (radians) : celui du tracé au sol, redressé peu à peu en l'air */
  angle: number;
  sens: 1 | -1;
  /** on ne se repose pas tout de suite sur le tracé quitté, près de l'endroit quitté (abscisse s) */
  ignore: { trace: number; s: number; temps: number } | null;
  rentree: Rentree | null;
  /** saut guidé (transfert de spine) : la trajectoire est fixée, la flèche n'y change rien */
  guide?: boolean;
  /** passage de mini-rampe : le corps pivote jusqu'à cet angle, dans le temps qui reste avant de se poser */
  pivot?: { vers: number; temps: number } | null;
  /** rotation voulue en l'air (voltige) : radians par seconde, et temps restant */
  salto?: { vitesse: number; temps: number } | null;
}

export interface Terrain {
  traces: readonly Trace[];
  grille: Grille;
}

export interface Commande {
  /** -1 gauche, 0 rien, 1 droite */
  dir: -1 | 0 | 1;
  accroupi: boolean;
  /** false pendant un manual ou un grind : les flèches servent à l'équilibre */
  pousseAutorisee: boolean;
  /** en l'air : Slide appuyé, on peut se poser sur un rail (sinon on passe à travers) */
  rails?: boolean;
  /** joystick vers le bas : on ne prend pas les embranchements qui montent (on reste en bas) */
  resteEnBas?: boolean;
  /** joystick vers le haut : on prend la montée vers la ligne du dessus */
  monte?: boolean;
  /** multiplicateur de la poussée (stat Vitesse) */
  pousse?: number;
  /** part de l'aimant à rail pendant la montée (1 si absent) : moins après un saut voulu, rien après un saut
      depuis une barre (sa hauteur est fixée d'avance) */
  aimantMontee?: number;
}

export const corpsAuRepos = (x: number, y: number): Corps => ({
  x,
  y,
  vx: 0,
  vy: 0,
  sol: null,
  angle: 0,
  sens: 1,
  ignore: null,
  rentree: null,
});

export const traceDe = (terrain: Terrain, id: number): Trace => {
  const t = terrain.traces[id];
  if (!t) throw new Error(`Tracé inconnu : ${id}`);
  return t;
};

/** Vitesse scalaire actuelle (au sol : le long du tracé). */
export const vitesseDe = (c: Corps): number => (c.sol ? Math.abs(c.sol.vitesse) : Math.hypot(c.vx, c.vy));

/** Un corps immobile, posé sur ce tracé. */
export function corpsPose(terrain: Terrain, trace: number, s: number): Corps {
  const p = pointA(traceDe(terrain, trace), s);
  const corps = corpsAuRepos(p.x, p.y);
  corps.sol = { trace, s, vitesse: 0 };
  return corps;
}
