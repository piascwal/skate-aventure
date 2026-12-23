/* Le duo : les deux riders roulent ensemble, et l'on passe de l'un à l'autre en plein combo. Saut appuyé EN L'AIR :
   l'autre prend le relais (« TAG »), une fois par saut, avec un petit rebond qui laisse le temps d'une figure. Jusqu'à
   la réception, les deux volent côte à côte : la figure suivante se fait à deux (« MELON X KICKFLIP » : la sienne, et la
   dernière de l'autre ; « TWIN KICKFLIP » si c'est la même). Le combo n'est jamais coupé. Règles pures, sans dessin. */
import { type EntreeJeu } from './entree';
import { type Partie, message } from './partie';
import { type Perso } from './persos/types';
import { type Commande } from './physique/corps';
import { tempsEnLAir } from './physique/prevision';
import { type Skateur } from './skateur';
import { type DefTrick, FLIPS } from './tricks/catalogue';
import { ajoute } from './tricks/combo';
import { type EtatTricks, type Figure, dureeFlip } from './tricks/figures';
import { dureeCourte, estCourte } from './tricks/speciaux';

export const DUO = {
  /** petit rebond du relais (u/s) : le temps d'un flip, sans s'envoler */
  rebond: 300,
  /** plus près du sol que ça (s), Saut prépare le saut suivant, il ne passe pas le relais */
  tropTard: 0.2,
  /** attente maximale quand une longue figure est en cours (s) : un flip simple a le temps de finir */
  patience: 0.32,
  points: 100,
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
  /** relais demandé pendant un flip : temps d'attente (s), jusqu'à la fin du flip ou `DUO.patience` */
  demande: number | null;
  /** figure demandée pendant cette attente : elle est pour celui qui arrive */
  retenue: EtatTricks['suivante'];
  /** dernière figure de l'actif dans ce combo, puis celle que l'autre refera à deux */
  derniere: DefTrick | null;
  aRefaire: DefTrick | null;
  /** ce que fait l'autre à côté */
  figure: Figure | null;
  /** figure de l'actif déjà prise en compte */
  vue: Figure | null;
}

export const creeDuo = (actif: Perso, autre: Perso): Duo => ({
  actif,
  autre,
  numero: 0,
  ensemble: false,
  demande: null,
  retenue: null,
  derniere: null,
  aRefaire: null,
  figure: null,
  vue: null,
});

/** En l'air, libre de ses mouvements : l'autre peut prendre le relais. */
export const relaisPossible = (p: Partie): boolean => {
  const sk = p.skateur;
  const libre = !sk.corps.sol && !sk.mur && sk.chute <= 0 && sk.handplant <= 0 && sk.sortieBarre <= 0;
  return p.duo !== null && p.arrivee === null && libre && !p.duo.ensemble;
};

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
  ajoute(t.combo, 'tag', 'TAG', DUO.points * t.talents.points);
  rebondit(p.skateur);
  p.sons.push('tag');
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
  if (!relaisPossible(p)) {
    d.demande = null;
    return;
  }
  if (e.saut.appui && tempsEnLAir(p.skateur.corps, p.terrain, CHUTE_LIBRE) > DUO.tropTard) {
    d.demande = 0;
    d.retenue = null;
    t.suivante = null;
  }
  if (d.demande === null) return;
  d.demande += dt;
  if (!t.figure || !estCourte(t.figure.def) || d.demande > DUO.patience) return passeLeRelais(p, d);
  d.retenue = t.suivante ?? d.retenue;
  t.suivante = null;
}

const nomCourt = (f: DefTrick): string => f.etapes?.at(-1)?.nom ?? f.nom;

/** Figure que l'autre sait faire aussi (ses poses et ses spéciales ne sont qu'à lui). */
const commune = (f: DefTrick): boolean => !f.etapes && f.famille !== 'special';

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
  const plus = el.points * (DUO.bonus - 1);
  el.points += plus;
  t.pointsSaut += plus;
  el.poids = (el.poids ?? 1) + DUO.poids;
  message(p, 'DUO !', 'parfait');
  // au-dessus des deux têtes
  p.messages.at(-1)!.y -= DUO.hauteurMessage;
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

/** Après le skateur : la figure à deux commence, avance, et s'arrête à la réception. */
export function suitDuo(p: Partie, dt: number): void {
  const d = p.duo;
  if (!d) return;
  const { corps, chute, tricks: t } = p.skateur;
  if (corps.sol || chute > 0) {
    d.ensemble = false;
    d.figure = null;
    d.retenue = null;
    d.aRefaire = null;
  }
  avanceFigureDeLAutre(d, t, dt);
  if (!t.combo.elements.length) d.derniere = null;
  if (!t.figure || t.figure === d.vue) return;
  d.vue = t.figure;
  d.derniere = t.figure.def;
  if (d.ensemble) aDeux(p, d, t.figure);
}
