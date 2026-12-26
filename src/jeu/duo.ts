/* Le duo : les deux riders roulent ensemble, et l'on passe de l'un à l'autre en plein combo. Saut appuyé EN L'AIR,
   pendant la montée : l'autre prend le relais, une fois par saut, avec un petit rebond qui laisse le temps d'une figure. Le relais est un
   move à deux (high five, accolade… voir duo-moves.ts), qui compte dans le combo. Jusqu'à la réception, les deux volent
   côte à côte : un grab les accroche l'un à l'autre (tandem.ts), un flip se fait à deux (« MELON X KICKFLIP » : la sienne, et la
   dernière de l'autre ; « TWIN KICKFLIP » si c'est la même). Le combo n'est jamais coupé. Règles pures, sans dessin. */
import { type Move, type MoveEnCours, TEMPS_MOVE, tireMove } from './duo-moves';
import { type JeuDePlanches, tireJeu } from './duo-planches';
import { type EntreeJeu } from './entree';
import { type Niveau } from './niveaux/types';
import { type Partie, message } from './partie';
import { type Perso } from './persos/types';
import { type Commande } from './physique/corps';
import { tempsEnLAir } from './physique/prevision';
import { PHYSIQUE } from './reglages';
import { type Skateur } from './skateur';
import { TANDEM, type Tandem, tireTandem } from './tandem';
import { type DefTrick, FLIPS } from './tricks/catalogue';
import { type ElementCombo, ajoute } from './tricks/combo';
import { type EtatTricks, type Figure, dureeFlip } from './tricks/figures';
import { dureeCourte, estCourte } from './tricks/speciaux';

export const DUO = {
  /** petit rebond du relais (u/s) : le temps d'un flip, sans s'envoler */
  rebond: 325,
  /** le relais se demande pendant la montée ; petite marge après le sommet du saut (s), pour rester juste */
  apresSommet: 0.08,
  /** plus près du sol que ça (s), Saut prépare le saut suivant, il ne passe pas le relais */
  tropTard: 0.2,
  /** attente maximale quand une longue figure est en cours (s) : un flip simple a le temps de finir */
  patience: 0.32,
  /** le move à deux : ses points, sa part du multiplicateur, et ce qu'il donne au public */
  points: 250,
  poidsMove: 2,
  ferveur: 0.1,
  /** une figure à deux : ses points, et une figure de plus au multiplicateur */
  bonus: 1.5,
  poids: 1,
  /** le grab de l'autre se voit au moins ce temps-là */
  grabMini: 0.3,
  hauteurMessage: 28,
} as const;

export interface Duo {
  actif: Perso;
  autre: Perso;
  /** relais passés depuis le début de la partie */
  numero: number;
  /** du relais à la réception : ils volent côte à côte */
  ensemble: boolean;
  /** move à deux en cours, le dernier fait, et ceux qu'on n'a pas encore vus */
  move: MoveEnCours | null;
  dernierMove: Move | null;
  /** ce que faisaient les planches au dernier relais, et ce qui n'est pas encore sorti */
  jeu: JeuDePlanches | null;
  sacJeux: string[];
  sac: string[];
  /** ils viennent de se toucher (vrai jusqu'au relais suivant) */
  contact: boolean;
  /** relais demandé pendant un flip : temps d'attente (s), jusqu'à la fin du flip ou `DUO.patience` */
  demande: number | null;
  /** figure demandée pendant cette attente : elle est pour celui qui arrive */
  retenue: EtatTricks['suivante'];
  /** dernière figure de l'actif dans ce combo, puis celle que l'autre refera à deux */
  derniere: DefTrick | null;
  aRefaire: DefTrick | null;
  /** ce que fait l'autre à côté */
  figure: Figure | null;
  /** figure à deux corps en cours, et depuis quand (s) */
  tandem: { def: Tandem; temps: number } | null;
  dernierTandem: string | null;
  sacTandem: string[];
  /** figure de l'actif déjà prise en compte */
  vue: Figure | null;
}

export const creeDuo = (actif: Perso, autre: Perso): Duo => ({
  actif,
  autre,
  numero: 0,
  ensemble: false,
  move: null,
  dernierMove: null,
  sac: [],
  jeu: null,
  sacJeux: [],
  contact: false,
  demande: null,
  retenue: null,
  derniere: null,
  aRefaire: null,
  figure: null,
  tandem: null,
  dernierTandem: null,
  sacTandem: [],
  vue: null,
});

/** Partout sauf sur la scène du contest : pas la place d'être deux, et c'est un run en solo devant le jury. */
export const duoPossible = (n: Niveau): boolean => n.scene === undefined;

/** En l'air, libre de ses mouvements : l'autre peut venir. */
const enVolLibre = (p: Partie): boolean => {
  const sk = p.skateur;
  const libre = !sk.corps.sol && !sk.mur && sk.chute <= 0 && sk.handplant <= 0 && sk.sortieBarre <= 0;
  return p.duo !== null && p.arrivee === null && libre && !p.duo.ensemble;
};

/** L'autre peut prendre le relais : seulement tant que le saut monte. */
export const relaisPossible = (p: Partie): boolean =>
  enVolLibre(p) && p.skateur.corps.vy < PHYSIQUE.gravite * DUO.apresSommet;

const CHUTE_LIBRE: Commande = {
  dir: 0,
  accroupi: false,
  pousseAutorisee: true,
  rails: true,
  aimantMontee: 0,
};

/** Rebond, sauf quand la trajectoire est réglée d'avance (ressort, rampe verticale, voltige). */
function rebondit(sk: Skateur): void {
  const c = sk.corps;
  if (c.rentree || c.salto || c.guide || sk.propulse) return;
  c.vy = Math.min(c.vy, -DUO.rebond);
  sk.sautVoulu = true;
}

function passeLeRelais(p: Partie, d: Duo): void {
  const t = p.skateur.tricks;
  if (t.figure) t.depuisFin = 0;
  t.figure = null;
  d.demande = null;
  d.ensemble = true;
  d.numero++;
  [d.actif, d.autre] = [d.autre, d.actif];
  t.style = d.actif.style;
  d.aRefaire = d.derniere;
  d.derniere = null;
  d.vue = null;
  const move = tireMove(d.sac, d.dernierMove?.id ?? null, t.hasard.tire);
  d.jeu = tireJeu(d.sacJeux, d.jeu?.id ?? null, move, t.hasard.tire);
  d.move = { move, jeu: d.jeu, temps: 0 };
  d.dernierMove = move;
  d.contact = false;
  t.bloque = true;
  ajoute(t.combo, `duo-${move.id}`, move.nom, DUO.points * t.talents.points, { poids: DUO.poidsMove });
  rebondit(p.skateur);
}

/** Avant le skateur : Saut en l'air passe le relais (un grab est lâché, un flip se finit d'abord, une longue figure est coupée). */
export function demandeRelais(p: Partie, e: EntreeJeu, dt: number): void {
  const d = p.duo;
  if (!d) return;
  const t = p.skateur.tricks;
  if (d.retenue && d.demande === null) {
    t.suivante = d.retenue;
    d.retenue = null;
  }
  if (!enVolLibre(p)) {
    d.demande = null;
    return;
  }
  // demandé à temps pendant un flip, il attend la fin du flip, même si le saut redescend
  if (
    e.saut.appui &&
    relaisPossible(p) &&
    tempsEnLAir(p.skateur.corps, p.terrain, CHUTE_LIBRE) > DUO.tropTard
  ) {
    d.demande = 0;
    d.retenue = null;
    t.suivante = null;
  }
  if (d.demande === null) return;
  d.demande += dt;
  const f = t.figure;
  // un grab, ou une spéciale tenue au-delà de sa durée, se lâche tout de suite
  const finie = !f || !estCourte(f.def) || f.temps >= dureeCourte(f.def, dureeFlip(t));
  if (finie || d.demande > DUO.patience) return passeLeRelais(p, d);
  d.retenue = t.suivante ?? d.retenue;
  t.suivante = null;
}

const nomCourt = (f: DefTrick): string => f.etapes?.at(-1)?.nom ?? f.nom;

/** Figure que l'autre sait faire aussi (ses poses et ses spéciales ne sont qu'à lui). */
const commune = (f: DefTrick): boolean => !f.etapes && f.famille !== 'special';

/** ce qui sort avec le bouton Grab (en feu, une spéciale) */
const AU_GRAB: ReadonlySet<string> = new Set(['grab', 'special']);

/** Un grab : ils s'accrochent l'un à l'autre, et c'est une seule figure pour les deux corps. */
function enTandem(p: Partie, d: Duo, f: Figure): void {
  const t = p.skateur.tricks;
  const el = t.combo.elements.at(-1);
  if (!el) return;
  const def = tireTandem(d.sacTandem, d.dernierTandem, t.hasard.tire);
  d.dernierTandem = def.id;
  d.tandem = { def, temps: 0 };
  d.aRefaire = null;
  d.figure = null;
  el.id = `tandem-${def.id}`;
  el.nom = def.nom;
  delete el.fin;
  payeEnPlus(t, el, f.def.famille === 'special' ? TANDEM.bonusSpecial : TANDEM.bonus, TANDEM.poids);
}

function payeEnPlus(t: EtatTricks, el: ElementCombo, bonus: number, poids: number): void {
  const plus = el.points * (bonus - 1);
  el.points += plus;
  t.pointsSaut += plus;
  el.poids = (el.poids ?? 1) + poids;
}

/** Au-dessus des deux têtes. */
function annonce(p: Partie): void {
  message(p, 'DUO !', 'parfait');
  p.messages.at(-1)!.y -= DUO.hauteurMessage;
}

/** La figure qui commence se fait à deux : chacun la sienne, un seul nom, plus de points. */
function aDeux(p: Partie, d: Duo, f: Figure): void {
  const t = p.skateur.tricks;
  const el = t.combo.elements.at(-1);
  if (!el) return;
  const autre = d.aRefaire ?? (commune(f.def) ? f.def : FLIPS.neutre);
  d.aRefaire = null;
  d.figure = { def: autre, temps: 0, tenu: true, lache: 0 };
  const jumelle = autre.id === f.def.id;
  const nom = (n: string) => (jumelle ? `TWIN ${n}` : `${n} X ${nomCourt(autre)}`);
  el.nom = nom(f.def.nom);
  if (el.fin) el.fin = nom(el.fin);
  payeEnPlus(t, el, DUO.bonus, DUO.poids);
  annonce(p);
}

function avanceFigureDeLAutre(d: Duo, t: EtatTricks, dt: number): void {
  const f = d.figure;
  if (!f) return;
  f.temps += dt;
  const fini = estCourte(f.def)
    ? f.temps >= dureeCourte(f.def, dureeFlip(t))
    : f.temps >= DUO.grabMini && !t.figure;
  if (fini) d.figure = null;
}

/** Ils restent accrochés tant que le grab est tenu, et au moins le temps qu'on les voie. */
function avanceTandem(d: Duo, t: EtatTricks, dt: number): void {
  if (!d.tandem) return;
  d.tandem.temps += dt;
  if (!t.figure && d.tandem.temps >= TANDEM.duree) d.tandem = null;
}

/** Le move avance : ils se touchent, tiennent la pose, et la figure demandée peut partir. */
function avanceMove(p: Partie, d: Duo, dt: number): void {
  const m = d.move;
  if (!m) return;
  const t = p.skateur.tricks;
  m.temps += dt;
  if (!d.contact && m.temps >= TEMPS_MOVE.contact) {
    d.contact = true;
    p.ferveur = Math.min(1, p.ferveur + DUO.ferveur);
    p.sons.push('tag');
  }
  if (m.temps >= TEMPS_MOVE.vu) t.bloque = false;
  if (m.temps >= TEMPS_MOVE.fin || t.figure) d.move = null;
}

/** Après le skateur : la figure à deux commence, avance, et s'arrête à la réception. */
export function suitDuo(p: Partie, dt: number): void {
  const d = p.duo;
  if (!d) return;
  const { corps, chute, tricks: t } = p.skateur;
  if (corps.sol || chute > 0) {
    d.ensemble = false;
    d.move = null;
    t.bloque = false;
    d.figure = null;
    d.tandem = null;
    d.retenue = null;
    d.aRefaire = null;
  }
  avanceMove(p, d, dt);
  avanceFigureDeLAutre(d, t, dt);
  avanceTandem(d, t, dt);
  if (!t.combo.elements.length) d.derniere = null;
  if (!t.figure || t.figure === d.vue) return;
  d.vue = t.figure;
  d.derniere = t.figure.def;
  d.tandem = null;
  if (!d.ensemble) return;
  if (AU_GRAB.has(t.figure.def.famille)) enTandem(p, d, t.figure);
  else aDeux(p, d, t.figure);
}
