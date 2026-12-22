/* Une partie sur un niveau : le skateur, les objets, le score, le chrono, les messages à l'écran. */
import { Grille } from './geometrie/grille';
import { type EntreeJeu, entreeVide } from './entree';
import { type SuiviLooping, compteGap, compteLooping, gapFranchi, suitLooping } from './gaps';
import { interagit } from './interactions';
import { type Niveau } from './niveaux/types';
import { type Objets, creeObjets, majPerdue, majPigeon, majPnj } from './objets';
import { type Terrain } from './physique/corps';
import { TALENTS_NEUTRES, type Talents } from './progression';
import { JEU, TRICKS } from './reglages';
import { type Skateur, creeSkateur, majSkateur } from './skateur';
import { type Combo } from './tricks/combo';

export type Son =
  | 'ollie'
  | 'reception'
  | 'parfait'
  | 'trick'
  | 'banque'
  | 'chute'
  | 'etoile'
  | 'ressort'
  | 'boost'
  | 'balise'
  | 'paf'
  | 'perte'
  | 'arrivee'
  | 'acclamation';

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
  etoiles: number;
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
}

export function creePartie(niveau: Niveau, talents: Talents = TALENTS_NEUTRES): Partie {
  const terrain = { traces: niveau.traces, grille: new Grille(niveau.traces) };
  return {
    niveau,
    terrain,
    skateur: creeSkateur(terrain, niveau.depart.trace, niveau.depart.s, talents),
    objets: creeObjets(niveau),
    temps: 0,
    score: 0,
    etoiles: 0,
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
    }
    if (ev.type === 'parfait') {
      p.ferveur = Math.min(1, p.ferveur + 0.2);
      p.sons.push('parfait');
      message(p, ev.manual ? 'MANUAL PARFAIT !' : 'PARFAIT !', 'parfait');
    }
    if (ev.type === 'banque') {
      p.score += ev.points;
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

function majObjets(p: Partie, dt: number): void {
  const c = p.skateur.corps;
  for (const pnj of p.objets.pnjs) majPnj(pnj, p.niveau.traces, dt);
  for (const pg of p.objets.pigeons) majPigeon(pg, c.x, c.y, dt);
  for (const e of p.objets.perdues) majPerdue(e, dt);
  p.objets.perdues = p.objets.perdues.filter((e) => e.vie > 0);
  for (const r of p.objets.ressorts) r.depuis += dt;
  for (const m of p.messages) {
    m.vie -= dt;
    m.y -= 30 * dt;
  }
  p.messages = p.messages.filter((m) => m.vie > 0);
}

/** Tombé dans un trou : on repart de la dernière balise. */
function repart(p: Partie): void {
  const sk = creeSkateur(p.terrain, p.respawn.trace, p.respawn.s, p.skateur.talents);
  sk.invincible = JEU.invincibilite;
  p.skateur = sk;
  p.sons.push('perte');
}

/** Après la ligne d'arrivée, il se laisse rouler jusqu'à l'arrêt (le décor continue loin derrière). */
function freine(p: Partie, dt: number): void {
  const sol = p.skateur.corps.sol;
  if (sol) sol.vitesse *= 1 - Math.min(1, JEU.freinArrivee * dt);
}

/** Jauge pleine : le public reste en feu un moment et débloque les figures spéciales, puis retombe. */
function majFeu(p: Partie, dt: number): void {
  const t = p.skateur.tricks;
  if (t.enFeu > 0) {
    t.enFeu -= dt;
    p.ferveur = t.enFeu > 0 ? 1 : JEU.ferveurApresFeu;
    return;
  }
  if (p.ferveur >= 1) {
    t.enFeu = JEU.dureeFeu;
    p.sons.push('acclamation');
    message(p, 'EN FEU !', 'parfait');
    return;
  }
  p.ferveur = Math.max(0, p.ferveur - JEU.baisseFerveur * dt);
}

export function majPartie(p: Partie, entree: EntreeJeu, dt: number): void {
  const finie = p.arrivee !== null;
  if (finie) p.arrivee! += dt;
  else p.temps += dt;
  const auSol = p.skateur.corps.sol !== null;
  majSkateur(p.skateur, p.terrain, finie ? entreeVide() : entree, dt);
  if (auSol && !p.skateur.corps.sol) p.decollage = p.skateur.corps.x;
  boucle(p);
  if (finie) freine(p, dt);
  traiteSignaux(p);
  interagit(p);
  traiteTricks(p);
  majObjets(p, dt);
  majFeu(p, dt);
  if (p.skateur.corps.y > p.niveau.yChute) repart(p);
}

/** Total de fin de niveau : score, étoiles et bonus de temps. */
export function bilan(p: Partie): { score: number; etoiles: number; temps: number; total: number } {
  const etoiles = p.etoiles * JEU.pointsEtoile;
  const temps = Math.max(0, Math.round((p.niveau.tempsReference - p.temps) * JEU.bonusTempsParSeconde));
  return { score: p.score, etoiles, temps, total: p.score + etoiles + temps };
}
