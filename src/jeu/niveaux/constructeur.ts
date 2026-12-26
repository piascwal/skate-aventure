/* Aide à l'écriture des niveaux : enchaîne les tracés du sol, pose les modules (tremplins, rampes),
   plateformes, rails et objets, en créant les liens entre tracés. */
import { type ReglesContest } from '../contest';
import { Tortue } from '../geometrie/tortue';
import { type GenreTrace, type Trace, creeTrace, normaleA, pointA } from '../geometrie/trace';
import { type Vec } from '../geometrie/vecteur';
import { departDu } from './depart';
import {
  type Ambiance,
  type Decor,
  type Gap,
  type Massif,
  type GenrePnj,
  type Niveau,
  type ObjetNiveau,
  type Public,
  type Scene,
} from './types';

const DEGRE = Math.PI / 180;
const HAUTEUR_JETONS = 26;
/** abscisse de départ sur le premier tracé (il faut de la place pour l'intro à pied) */
const DEPART = 150;
/** table du jury : sa largeur, et de combien elle est posée vers le fond du sol (unités) */
const JURY = { largeur: 124, recul: 15 };
const ECART_PUBLIC = 15;
/** hauteur habituelle d'un rail au-dessus de ce qui le porte */
const APPUI_RAIL = 46;
/** haut du tube du garde-corps de la jetée (image de 63 pixels posée un peu derrière le bord du plancher) */
const HAUTEUR_GARDE_CORPS = 40;

/** Les façades au fond d'abord, la plus haute en premier (un mur plus haut est derrière un plus bas). */
function ordreDesDecors(decors: readonly Decor[]): Decor[] {
  const devant = decors.filter((d) => d.fond === undefined);
  const fonds = decors.filter((d) => d.fond !== undefined);
  return [...fonds.sort((a, b) => (a.fond ?? 0) - (b.fond ?? 0)), ...devant];
}

/** Ce que chaque niveau donne en plus de ses tracés. */
export interface InfosNiveau {
  numero: number;
  nom: string;
  ambiance: Ambiance;
  depart: Trace;
  tempsReference: number;
  paliers: [number, number, number];
  lieu?: string;
  chrono?: number;
  arene?: { x0: number; x1: number; y: number };
  contest?: ReglesContest;
  scene?: Scene;
  /** abscisse de départ sur le premier tracé */
  departS?: number;
  /** on part du haut d'un deck fermé par un mur (niveaux/depart.ts) */
  deck?: boolean;
}

/** Comment on prend une branche : en tenant le haut, ou toujours (elle est sur le chemin). Sans rien : sauf vers le bas. */
export type Acces = 'haut' | 'toujours';

export class Constructeur {
  readonly traces: Trace[] = [];
  readonly objets: ObjetNiveau[] = [];
  readonly decors: Decor[] = [];
  readonly illustres: number[] = [];
  readonly massifs: Massif[] = [];
  readonly gaps: Gap[] = [];
  /** lieu illustré : choisit les images des murs (« <lieu>-mur ») */
  lieu = 'port';
  readonly publics: Public[] = [];

  ajoute(tortue: Tortue, genre: GenreTrace): Trace {
    const t = tortue.fin(this.traces.length, genre);
    this.traces.push(t);
    return t;
  }

  /** Tracé fait d'une suite de points (profil relevé sur une image, par exemple). */
  ajoutePoints(points: Vec[], genre: GenreTrace): Trace {
    const t = creeTrace(this.traces.length, genre, points, []);
    this.traces.push(t);
    return t;
  }

  /** Relie deux tracés dans les deux sens : fin de `a` ↔ début de `b` (par défaut). */
  relie(a: Trace, b: Trace, sA = a.longueur, sB = 0): void {
    a.liens.push({ s: sA, sens: 1, vers: b.id, sVers: sB });
    b.liens.push({ s: sB, sens: -1, vers: a.id, sVers: sA });
  }

  /** Demi-lune : une approche qui plonge, puis le creux dans son propre tracé, relié seulement en avançant.
      À reculons, la paroi de gauche finit donc à la verticale comme celle de droite : on saute, on retombe
      dedans (et la flèche du côté du plateau fait sortir). Renvoie l'approche et le coping de droite. */
  demiLune(
    avant: Trace,
    approche: number,
    profondeur: number,
    fond: number,
  ): { entree: Trace; lip: Vec; creux: Trace } {
    const p = avant.points[avant.points.length - 1]!;
    const entree = new Tortue(p.x, p.y).droit(approche).courbeVers(6, 90);
    const a = this.ajoute(entree, 'sol');
    this.relie(avant, a);
    const q = entree.position;
    const t = new Tortue(q.x, q.y, 90).cuvette(profondeur, fond);
    const creux = this.ajoute(t, 'sol');
    a.liens.push({ s: a.longueur, sens: 1, vers: creux.id, sVers: 0 });
    return { entree: a, lip: t.position, creux };
  }

  /** Embranchement : en roulant sur `sol` en x, on prend `branche` (une montée, une barre), sauf
      joystick vers le bas, ou seulement joystick vers le haut (ou le bas) avec `choix`, ou quoi qu'il tienne
      avec 'toujours'. La branche doit commencer au niveau du sol en x. */
  embranche(sol: Trace, branche: Trace, x: number, choix?: Acces | 'bas'): void {
    const s = this.sA(sol, x);
    const prise = choix === 'toujours' ? {} : choix ? { choix } : { aiguillage: true };
    sol.liens.push({ s, sens: 1, vers: branche.id, sVers: 0, ...prise });
    branche.liens.push({ s: 0, sens: -1, vers: sol.id, sVers: s });
  }

  /** Abscisse du premier point du tracé à l'abscisse horizontale x. */
  sA(t: Trace, x: number): number {
    for (let i = 0; i < t.points.length - 1; i++) {
      const a = t.points[i]!;
      const b = t.points[i + 1]!;
      if ((a.x - x) * (b.x - x) <= 0 && a.x !== b.x) {
        return t.cumul[i]! + ((x - a.x) / (b.x - a.x)) * (t.cumul[i + 1]! - t.cumul[i]!);
      }
    }
    throw new Error(`x = ${x} hors du tracé ${t.id}`);
  }

  /** Tortue posée sur le tracé à l'abscisse horizontale x, au cap du tracé. */
  tortueSur(t: Trace, x: number): { tortue: Tortue; s: number } {
    const s = this.sA(t, x);
    const p = pointA(t, s);
    return { tortue: new Tortue(p.x, p.y, p.angle / DEGRE), s };
  }

  /** Module qui part du sol à l'abscisse x (tremplin, quart de rampe…) : on y monte en roulant. */
  module(sol: Trace, x: number, dessine: (t: Tortue) => void): Trace {
    const { tortue, s } = this.tortueSur(sol, x);
    dessine(tortue);
    const m = this.ajoute(tortue, 'module');
    sol.liens.push({ s, sens: 1, vers: m.id, sVers: 0 });
    m.liens.push({ s: 0, sens: -1, vers: sol.id, sVers: s });
    return m;
  }

  /** Tremplin simple : monte en arc jusqu'à `degres` et s'arrête net (on décolle). */
  tremplin(sol: Trace, x: number, longueur: number, degres: number): Trace {
    return this.module(sol, x, (t) => t.courbe(longueur / (degres * DEGRE), degres));
  }

  plateforme(x: number, y: number, longueur: number, genre: GenreTrace = 'plateforme'): Trace {
    return this.ajoute(new Tortue(x, y).droit(longueur), genre);
  }

  /** Rail incliné : de (x, y) sur `longueur` en descendant de `chute`, `appui` au-dessus de son support. */
  rail(x: number, y: number, longueur: number, chute = 0, appui = APPUI_RAIL): Trace {
    const t = new Tortue(x, y, Math.atan2(chute, longueur) / DEGRE);
    const r = this.ajoute(t.droit(Math.hypot(longueur, chute)), 'rail');
    r.appui = appui;
    return r;
  }

  /** Garde-corps glissable posé sur une jetée dont le plancher est à la hauteur y. */
  gardeCorps(x: number, y: number, longueur: number): Trace {
    const r = this.rail(x, y - HAUTEUR_GARDE_CORPS, longueur, 0, HAUTEUR_GARDE_CORPS);
    r.habillage = 'garde-corps';
    return r;
  }

  /** Hauteur du sol à l'abscisse horizontale x. */
  yA(t: Trace, x: number): number {
    return pointA(t, this.sA(t, x)).y;
  }

  /** Rail à `hauteur` au-dessus du sol en x, sur `longueur`, en descendant de `chute`. */
  railSur(sol: Trace, x: number, hauteur: number, longueur: number, chute = 0): Trace {
    return this.rail(x, this.yA(sol, x) - hauteur, longueur, chute, hauteur);
  }

  plateformeSur(sol: Trace, x: number, hauteur: number, longueur: number): Trace {
    return this.plateforme(x, this.yA(sol, x) - hauteur, longueur);
  }

  /** Rangée de skate coins à `hauteur` au-dessus du sol pris en x. */
  jetonsAuDessus(sol: Trace, x: number, hauteur: number, n: number, ecart = 34): void {
    this.jetonsLigne(x, this.yA(sol, x) - hauteur, n, ecart);
  }

  /** Arc de skate coins au-dessus d'un saut qui part de x. */
  jetonsSaut(sol: Trace, x: number, n: number, largeur: number, hauteur: number): void {
    this.jetonsArc(x, this.yA(sol, x) - 40, n, largeur, hauteur);
  }

  jeton(x: number, y: number): void {
    this.objets.push({ genre: 'jeton', x, y });
  }

  jetonsLigne(x: number, y: number, n: number, ecart = 30, montee = 0): void {
    for (let i = 0; i < n; i++) this.jeton(x + i * ecart, y - i * montee);
  }

  /** Skate coins alignés juste au-dessus du sol, de x0 sur n skate coins. */
  jetonsSol(t: Trace, x0: number, n: number, ecart = 34): void {
    for (let i = 0; i < n; i++) {
      const p = pointA(t, this.sA(t, x0 + i * ecart));
      this.jeton(p.x, p.y - HAUTEUR_JETONS);
    }
  }

  /** Skate coins en arc de parabole (au-dessus d'un saut). */
  jetonsArc(x: number, y: number, n: number, largeur: number, hauteur: number): void {
    for (let i = 0; i < n; i++) {
      const k = n === 1 ? 0.5 : i / (n - 1);
      this.jeton(x + k * largeur, y - 4 * hauteur * k * (1 - k));
    }
  }

  /** Skate coins le long d'un tracé, juste au-dessus (dans une boucle, ils suivent l'anneau). */
  jetonsSur(t: Trace, s0: number, s1: number, n: number): void {
    for (let i = 0; i < n; i++) {
      const s = s0 + ((s1 - s0) * i) / Math.max(1, n - 1);
      const p = pointA(t, s);
      const nrm = normaleA(t, s);
      this.jeton(p.x + nrm.x * HAUTEUR_JETONS, p.y + nrm.y * HAUTEUR_JETONS);
    }
  }

  ressort(t: Trace, x: number, angleDegres = 0): void {
    const p = pointA(t, this.sA(t, x));
    this.objets.push({ genre: 'ressort', x: p.x, y: p.y, angle: angleDegres * DEGRE });
  }

  /** Ressort posé n'importe où (sur une corniche) ; `force` remplace la vitesse par défaut. */
  ressortEn(x: number, y: number, angleDegres: number, force?: number): void {
    this.objets.push({ genre: 'ressort', x, y, angle: angleDegres * DEGRE, ...(force ? { force } : {}) });
  }

  boost(t: Trace, x: number, sens: 1 | -1 = 1): void {
    this.objets.push({ genre: 'boost', trace: t.id, s: this.sA(t, x), sens });
  }

  balise(t: Trace, x: number): void {
    this.objets.push({ genre: 'balise', trace: t.id, s: this.sA(t, x) });
  }

  arrivee(t: Trace, x: number): void {
    this.objets.push({ genre: 'arrivee', trace: t.id, s: this.sA(t, x) });
  }

  pnj(pnj: GenrePnj, t: Trace, x0: number, x1: number): void {
    this.objets.push({ genre: 'pnj', pnj, trace: t.id, s0: this.sA(t, x0), s1: this.sA(t, x1) });
  }

  pigeon(t: Trace, x: number): void {
    this.objets.push({ genre: 'pigeon', x, y: this.yA(t, x) });
  }

  decor(prop: string, t: Trace, x: number, options: Partial<Omit<Decor, 'prop' | 'x' | 'y'>> = {}): void {
    const p = pointA(t, this.sA(t, x));
    this.decors.push({ prop, variante: 0, echelle: 1, profondeur: 1, ...options, x: p.x, y: p.y });
  }

  /** La table du jury, au fond du sol, devant le public : on roule devant elle. */
  jury(t: Trace, x: number): void {
    this.decor('contest-jury', t, x, { largeur: JURY.largeur });
    this.decors.at(-1)!.y -= JURY.recul;
  }

  /** Public derrière une barrière, de `debut` à `fin` (bornés au tracé), posé sur son sol. */
  public(t: Trace, debut: number, fin: number): void {
    const xs = t.points.map((p) => p.x);
    const x0 = Math.max(debut, Math.min(...xs));
    const n = Math.floor((Math.min(fin, Math.max(...xs)) - x0) / ECART_PUBLIC);
    const ys = Array.from({ length: n + 1 }, (_, i) => this.yA(t, x0 + i * ECART_PUBLIC));
    this.publics.push({ x0, pas: ECART_PUBLIC, ys });
  }

  niveau(infos: InfosNiveau): Niveau {
    const depart = departDu(this, infos, DEPART);
    const xs = this.traces.flatMap((t) => t.points.map((p) => p.x));
    const ys = this.traces.flatMap((t) => t.points.map((p) => p.y));
    return {
      numero: infos.numero,
      nom: infos.nom,
      ambiance: infos.ambiance,
      ...(infos.lieu ? { lieu: infos.lieu } : {}),
      ...(infos.chrono ? { chrono: infos.chrono } : {}),
      ...(infos.arene ? { arene: infos.arene } : {}),
      ...(infos.contest ? { contest: infos.contest } : {}),
      ...(infos.scene ? { scene: infos.scene } : {}),
      traces: this.traces,
      objets: this.objets,
      decors: ordreDesDecors(this.decors),
      illustres: this.illustres,
      massifs: this.massifs,
      gaps: this.gaps,
      publics: this.publics,
      depart,
      tempsReference: infos.tempsReference,
      paliers: infos.paliers,
      xMin: Math.min(...xs),
      xMax: Math.max(...xs),
      yChute: Math.max(...ys) + 400,
    };
  }
}
