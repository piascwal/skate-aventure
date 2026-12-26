/* Une partie sur un niveau : le skateur, les objets, le score, le chrono, les messages à l'écran. */
import {
  type Contest,
  creeContest,
  finDeRun,
  meilleureNote,
  noteCombo,
  runSuivant,
  suitHauteur,
} from './contest';
import { type Duo, demandeRelais, suitDuo } from './duo';
import { majFeu } from './feu';
import { Grille } from './geometrie/grille';
import { type EntreeJeu, entreeVide } from './entree';
import { type SuiviLooping, compteGap, compteLooping, gapFranchi, suitLooping } from './gaps';
import { centre, interagit } from './interactions';
import { comboPourMissions, majMissions, type Suivi } from './missions/suivi';
import { encaisseMise, perdMise } from './mise';
import { type Niveau } from './niveaux/types';
import { type Jeton, type Objets, creeObjets, majPerdu, majPigeon, majPnj } from './objets';
import { type Terrain } from './physique/corps';
import { type Style } from './persos/types';
import { TALENTS_NEUTRES, type Talents } from './progression';
import { JEU, TRICKS } from './reglages';
import { type Skateur, creeSkateur, majSkateur } from './skateur';
import { type Combo } from './tricks/combo';
import { banque } from './tricks/figures';

export type Son =
  | 'ollie'
  | 'reception'
  | 'parfait'
  | 'trick'
  | 'banque'
  | 'chute'
  | 'jeton'
  | 'encaisse'
  | 'ressort'
  | 'boost'
  | 'balise'
  | 'paf'
  | 'perte'
  | 'arrivee'
  | 'acclamation'
  | 'objet'
  | 'tag'
  | 'mission';

export interface Message {
  texte: string;
  x: number;
  y: number;
  vie: number;
  genre: 'trick' | 'points' | 'parfait' | 'info';
}

export interface Partie {
  niveau: Niveau;
  terrain: Terrain;
  skateur: Skateur;
  objets: Objets;
  temps: number;
  score: number;
  /** skate coins encaissés : ce nombre ne baisse jamais */
  jetons: number;
  /** skate coins ramassés pendant le combo en cours : gagnés s'il est posé, perdus à la chute (`mise.ts`) */
  mise: Jeton[];
  /** combos encaissés d'au moins deux figures */
  combos: number;
  meilleurCombo: number;
  nomMeilleurCombo: string;
  respawn: { trace: number; s: number };
  /** temps depuis l'arrivée, ou null tant qu'on n'y est pas */
  arrivee: number | null;
  messages: Message[];
  sons: Son[];
  /** dernier combo en cours (pour l'affichage) */
  comboAffiche: Combo | null;
  /** excitation du public, de 0 à 1 : monte avec les beaux combos, retombe peu à peu */
  ferveur: number;
  /** abscisse du dernier décollage (pour les sauts spéciaux), null au sol */
  decollage: number | null;
  looping: SuiviLooping | null;
  /** contest de tricks : runs et notes du jury */
  contest: Contest | null;
  /** missions du niveau (arcade seulement : rien dans l'histoire ni à plusieurs) */
  missions: Suivi | null;
  /** les deux riders ensemble, relais compris (histoire, niveaux en duo) */
  duo: Duo | null;
  /** l'arrivée vient d'être passée dans un niveau en boucle : on repart du début */
  tourFini: boolean;
  /** tours complets d'un niveau en boucle */
  tours: number;
}

export function creePartie(niveau: Niveau, talents: Talents = TALENTS_NEUTRES, style?: Style): Partie {
  const terrain = { traces: niveau.traces, grille: new Grille(niveau.traces) };
  return {
    niveau,
    terrain,
    skateur: creeSkateur(terrain, niveau.depart.trace, niveau.depart.s, talents, style),
    objets: creeObjets(niveau),
    temps: 0,
    score: 0,
    jetons: 0,
    mise: [],
    combos: 0,
    meilleurCombo: 0,
    nomMeilleurCombo: '',
    respawn: { ...niveau.depart },
    arrivee: null,
    messages: [],
    sons: [],
    comboAffiche: null,
    ferveur: 0,
    decollage: null,
    looping: null,
    contest: niveau.contest ? creeContest(niveau.contest) : null,
    missions: null,
    duo: null,
    tourFini: false,
    tours: 0,
  };
}

export function message(p: Partie, texte: string, genre: Message['genre']): void {
  const c = p.skateur.corps;
  p.messages.push({ texte, x: c.x, y: c.y - 70, vie: genre === 'points' ? 1.6 : 1, genre });
}

function traiteTricks(p: Partie): void {
  const sk = p.skateur;
  for (const ev of sk.tricks.evenements) {
    if (ev.type === 'trick') p.sons.push('trick');
    // une chute calme le public : la jauge et le feu retombent à zéro
    if (ev.type === 'chute') {
      p.ferveur = 0;
      sk.tricks.enFeu = 0;
      const m = centre(p);
      perdMise(p, m.x, m.y);
      if (p.contest) p.contest.chutes++;
    }
    if (ev.type === 'parfait') {
      p.ferveur = Math.min(1, p.ferveur + 0.2);
      p.sons.push('parfait');
      message(p, ev.manual ? 'MANUAL PARFAIT !' : 'PARFAIT !', 'parfait');
    }
    if (ev.type === 'banque') {
      p.score += ev.points;
      encaisseMise(p);
      if (ev.multiplicateur > 1) p.combos++;
      if (p.contest) noteCombo(p.contest, ev.ids, ev.points);
      comboPourMissions(p, ev.points, ev.ids);
      if (ev.points > p.meilleurCombo) {
        p.meilleurCombo = ev.points;
        p.nomMeilleurCombo = ev.nom;
      }
      p.sons.push('banque');
      p.ferveur = Math.min(1, p.ferveur + ev.points / JEU.pointsFerveur);
      if (ev.points >= JEU.pointsAcclamation) p.sons.push('acclamation');
      message(p, `+${ev.points}`, 'points');
      if (ev.points >= TRICKS.grosCombo && sk.corps.sol) sk.fete = 1.2;
    }
  }
  sk.tricks.evenements.length = 0;
  p.comboAffiche = sk.tricks.combo.elements.length ? sk.tricks.combo : null;
}

const SONS_SKATEUR = { ollie: 'ollie', reception: 'reception', chute: 'chute', elan: 'boost' } as const;

function traiteSignaux(p: Partie): void {
  const sk = p.skateur;
  for (const s of sk.signaux) {
    if (s in SONS_SKATEUR) p.sons.push(SONS_SKATEUR[s as keyof typeof SONS_SKATEUR]);
    if (s === 'reception') sautSpecial(p);
  }
}

/** Posé après un saut : un saut spécial du niveau a-t-il été franchi ? */
function sautSpecial(p: Partie): void {
  const sk = p.skateur;
  const sol = sk.corps.sol;
  const depart = p.decollage;
  p.decollage = null;
  if (!sol || depart === null || sk.tricks.phase === 'chute') return;
  const g = gapFranchi(p.niveau.gaps, depart, sk.corps.x, sol.trace);
  if (!g) return;
  compteGap(sk, g);
  message(p, g.nom, 'parfait');
}

/** Un looping bouclé sans quitter la piste compte comme une figure (en manual, il multiplie le combo). */
function boucle(p: Partie): void {
  const [suivi, fait] = suitLooping(p.skateur, p.terrain, p.looping);
  p.looping = suivi;
  if (!fait) return;
  compteLooping(p.skateur);
  message(p, 'LOOPING', 'parfait');
}

/** Piste de voltige quittée par son bord : elle compte comme une figure du combo. */
function voltige(p: Partie, trace: number): void {
  p.sons.push('ollie');
  const f = p.niveau.traces[trace]?.figure;
  if (!f || p.skateur.chute > 0) return;
  compteGap(p.skateur, { ...f, x0: 0, x1: 0 });
  message(p, f.nom, 'parfait');
}

function majObjets(p: Partie, dt: number): void {
  const c = p.skateur.corps;
  for (const pnj of p.objets.pnjs) majPnj(pnj, p.niveau.traces, dt);
  for (const pg of p.objets.pigeons) majPigeon(pg, c.x, c.y, dt);
  for (const e of p.objets.perdus) majPerdu(e, dt);
  p.objets.perdus = p.objets.perdus.filter((e) => e.vie > 0);
  for (const r of p.objets.ressorts) r.depuis += dt;
  for (const m of p.messages) {
    m.vie -= dt;
    m.y -= 30 * dt;
  }
  p.messages = p.messages.filter((m) => m.vie > 0);
}

/** Le même skateur, tout neuf, à la dernière balise. */
const nouveauSkateur = (p: Partie): Skateur =>
  creeSkateur(p.terrain, p.respawn.trace, p.respawn.s, p.skateur.talents, p.skateur.tricks.style);

/** Niveau en boucle : l'arrivée ramène au départ, objets remis en place ; score, chrono et jauge continuent. */
function tourSuivant(p: Partie): void {
  const enFeu = p.skateur.tricks.enFeu;
  p.tourFini = false;
  p.tours++;
  p.respawn = { ...p.niveau.depart };
  p.skateur = nouveauSkateur(p);
  p.skateur.tricks.enFeu = enFeu;
  p.objets = creeObjets(p.niveau);
  p.decollage = null;
  p.looping = null;
  message(p, 'ENCORE UN TOUR !', 'parfait');
}

/** Tombé dans un trou : on repart de la dernière balise. */
function repart(p: Partie): void {
  const sk = nouveauSkateur(p);
  sk.invincible = JEU.invincibilite;
  p.skateur = sk;
  p.sons.push('perte');
  const m = centre(p);
  perdMise(p, m.x, m.y);
}

/** Après la ligne d'arrivée, il se laisse rouler jusqu'à l'arrêt (le décor continue loin derrière). */
function freine(p: Partie, dt: number): void {
  const sol = p.skateur.corps.sol;
  if (sol) sol.vitesse *= 1 - Math.min(1, JEU.freinArrivee * dt);
}

/** Temps affiché : ce qui reste d'un run chronométré, sinon le temps écoulé. */
export const tempsAffiche = (p: Partie): number =>
  p.niveau.chrono === undefined ? p.temps : Math.max(0, p.niveau.chrono - p.temps);

/** marge gardée entre le skateur en l'air et les murs du bout du monde */
const MARGE_MONDE = 30;

/** En l'air, on ne passe jamais au-delà des bouts du monde, ni à travers les murs d'une arène : on y retombe. */
function borneAuMonde(p: Partie): void {
  const c = p.skateur.corps;
  // au-dessus d'une rampe verticale, on monte et on retombe pile sur son bord
  if (c.sol || (c.rentree && !c.rentree.ferme)) return;
  // des murs où l'on s'accroche ferment le niveau : on va jusqu'à eux
  const marge = p.niveau.traces.some((t) => t.mur) ? 0 : MARGE_MONDE;
  const a = p.niveau.arene;
  const dedans = a && c.y > a.y + MARGE_MONDE;
  const xMin = dedans ? a.x0 : p.niveau.xMin;
  const xMax = dedans ? a.x1 : p.niveau.xMax;
  const x = Math.min(xMax - marge, Math.max(xMin + marge, c.x));
  if (x === c.x) return;
  c.x = x;
  c.vx = 0;
}

/** Run chronométré : au bout du temps, le combo en cours est encaissé et la partie se termine. */
function finDuChrono(p: Partie): void {
  const chrono = p.niveau.chrono;
  if (chrono === undefined || p.arrivee !== null || p.temps < chrono) return;
  p.temps = chrono;
  banque(p.skateur.tricks);
  p.sons.push('arrivee');
  if (!p.contest) {
    p.arrivee = 0;
    return;
  }
  // la note tient compte du combo qu'on vient d'encaisser
  traiteTricks(p);
  if (!finDeRun(p.contest, p.score)) p.arrivee = 0;
}

/** Entre deux runs, le skateur freine et la note s'affiche ; puis il repart du plateau, compteurs à zéro. */
function entreDeuxRuns(p: Partie, c: Contest, dt: number): void {
  c.pause = (c.pause ?? 0) - dt;
  if (c.pause > 0 || p.arrivee !== null) return;
  runSuivant(c);
  p.skateur = nouveauSkateur(p);
  p.temps = 0;
  p.score = 0;
  p.ferveur = 0;
  p.decollage = null;
  p.looping = null;
}

/** En l'air par son propre saut : un envol sur ressort n'impressionne pas le jury. */
const enSaut = (sk: Skateur): boolean => !sk.corps.sol && !sk.propulse;

export function majPartie(p: Partie, entree: EntreeJeu, dt: number): void {
  const pause = p.contest !== null && p.contest.pause !== null;
  const finie = p.arrivee !== null || pause;
  if (pause) entreDeuxRuns(p, p.contest!, dt);
  if (p.arrivee !== null) p.arrivee += dt;
  else if (!finie) p.temps += dt;
  if (!finie) finDuChrono(p);
  const avant = p.skateur.corps.sol?.trace;
  const e = finie ? entreeVide() : entree;
  demandeRelais(p, e, dt);
  majSkateur(p.skateur, p.terrain, e, dt);
  suitDuo(p, dt);
  if (avant !== undefined && !p.skateur.corps.sol) p.decollage = p.skateur.corps.x;
  if (avant !== undefined && p.skateur.signaux.includes('voltige')) voltige(p, avant);
  borneAuMonde(p);
  boucle(p);
  if (finie) freine(p, dt);
  traiteSignaux(p);
  interagit(p);
  traiteTricks(p);
  if (p.tourFini) tourSuivant(p);
  if (p.contest && !finie) suitHauteur(p.contest, p.skateur.corps.y, enSaut(p.skateur), p.skateur.chute > 0);
  majObjets(p, dt);
  majFeu(p, dt);
  majMissions(p, dt);
  if (p.skateur.corps.y > p.niveau.yChute) repart(p);
}

/** Total de fin de niveau : score, skate coins et bonus de temps. */
export function bilan(p: Partie): { score: number; jetons: number; temps: number; total: number } {
  if (p.contest) {
    const score = Math.max(0, ...p.contest.scores);
    return { score, jetons: 0, temps: 0, total: meilleureNote(p.contest) };
  }
  const jetons = p.jetons * JEU.pointsJeton;
  const avance = p.niveau.chrono === undefined ? p.niveau.tempsReference - p.temps : 0;
  const temps = Math.max(0, Math.round(avance * JEU.bonusTempsParSeconde));
  return { score: p.score, jetons, temps, total: p.score + jetons + temps };
}
