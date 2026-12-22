/* Le skateur : corps physique + figures + saut chargé + chute + attente. Relie les entrées du joueur
   à la physique et au système de tricks. */
import { type Trace, pointA } from './geometrie/trace';
import { direction, normaleDe } from './geometrie/vecteur';
import { bordVise, sauteDuBord, vitesseAuBord } from './coping';
import { majAttente } from './attente';
import { majElan } from './elan';
import { type EntreeJeu } from './entree';
import { type EtatBoutonTrick, type IntentionTrick, boutonTrickLibre, decodeTrick } from './bouton-trick';
import { type AuMur, poseLaMain, repousse, suitMur } from './mur';
import { tenteHandplant, tientHandplant } from './handplant';
import { avanceAir } from './physique/air';
import { type Commande, type Corps, type Terrain, corpsAuRepos, traceDe } from './physique/corps';
import { tempsEnLAir } from './physique/prevision';
import { avanceSol, versUnEnvol } from './physique/sol';
import { JEU, PHYSIQUE as P, TRICKS } from './reglages';
import { type Style } from './persos/types';
import { TALENTS_NEUTRES, type Talents } from './progression';
import { capDe } from './tricks/catalogue';
import {
  type EntreeTricks,
  type EtatTricks,
  chute,
  decolle,
  etatTricks,
  majAir,
  majSol,
  reception,
  releve,
  suitRail,
} from './tricks/figures';

export type Signal = 'voltige' | 'ollie' | 'reception' | 'chute' | 'decolle' | 'ressort' | 'elan';

export interface Skateur {
  corps: Corps;
  tricks: EtatTricks;
  /** temps de charge du saut (bouton Saut tenu au sol), ou null */
  charge: number | null;
  chute: number;
  chuteSurRail: boolean;
  invincible: number;
  /** temps depuis la dernière réception (animation) */
  depuisReception: number;
  depuisDecollage: number;
  /** temps restant pour sauter juste après le bout d'une barre (le saut n'est jamais automatique) */
  sortieBarre: number;
  /** ressort ou tremplin spécial : animation de saut acrobatique */
  propulse: boolean;
  /** en l'air après un saut voulu (ollie, pop de barre), jusqu'à la réception */
  sautVoulu: boolean;
  /** en l'air après un saut depuis une barre (hauteur fixée d'avance) */
  sautSlide: boolean;
  /** temps passé immobile sans rien toucher */
  arret: number;
  /** temps passé vite (pour souffler à l'arrêt) */
  tempsRapide: number;
  essouffle: boolean;
  /** remonte sur la planche après l'attente */
  reprise: number;
  fete: number;
  /** pousse sur le sol (animation) */
  pousse: boolean;
  /** roulé en boule (accroupi, lancé) : il prend la pente mieux et renverse ce qu'il touche */
  boule: boolean;
  /** élan préparé sur place (accroupi + Saut martelé), ou null */
  elan: number | null;
  /** temps depuis le début de l'élan, puis temps restant de l'animation de départ */
  depuisElan: number;
  depart: number;
  /** temps tenu en handplant sur le coping (0 : aucun) */
  handplant: number;
  /** handplant déjà fait pendant ce saut (un seul par saut) */
  handplantFait: boolean;
  /** sur un mur (ou juste au-dessus de son bout) : wall ride en cours */
  mur: AuMur | null;
  /** bouton Trick : appui en cours, et ce qu'il veut dire à cette image */
  boutonTrick: EtatBoutonTrick;
  intention: IntentionTrick;
  talents: Talents;
  signaux: Signal[];
}

function corpsPose(terrain: Terrain, trace: number, s: number): Corps {
  const p = pointA(traceDe(terrain, trace), s);
  const corps = corpsAuRepos(p.x, p.y);
  corps.sol = { trace, s, vitesse: 0 };
  return corps;
}

export function creeSkateur(
  terrain: Terrain,
  trace: number,
  s: number,
  talents: Talents = TALENTS_NEUTRES,
  style?: Style,
): Skateur {
  return {
    corps: corpsPose(terrain, trace, s),
    tricks: etatTricks(talents, style),
    charge: null,
    chute: 0,
    chuteSurRail: false,
    invincible: 0,
    depuisReception: 99,
    depuisDecollage: 99,
    sortieBarre: 0,
    propulse: false,
    sautVoulu: false,
    sautSlide: false,
    arret: 0,
    tempsRapide: 0,
    essouffle: false,
    reprise: 0,
    fete: 0,
    pousse: false,
    boule: false,
    elan: null,
    depuisElan: 0,
    depart: 0,
    handplant: 0,
    handplantFait: false,
    mur: null,
    boutonTrick: boutonTrickLibre(),
    intention: { tape: false, long: false, tenuLong: false, appui: false },
    talents,
    signaux: [],
  };
}

const entreeTricks = (sk: Skateur, e: EntreeJeu): EntreeTricks => ({
  flip: sk.intention.tape,
  grabAppui: sk.intention.long,
  grabTenu: sk.intention.tenuLong,
  manualAppui: e.manual.appui,
  manualTenu: e.manual.tenu,
  cap: capDe(e.dirX, e.dirY, sk.corps.sens),
});

/** Saut en plein slide : droit vers le haut, d'une hauteur fixée (la pente de la barre et l'aimant n'y
    changent rien), en gardant la vitesse horizontale. */
function sautDeBarre(sk: Skateur, vx: number, charge: number): void {
  const sol = sk.corps.sol!;
  sk.corps.vx = vx;
  sk.corps.vy = -(P.sautSlideMin + (P.sautSlideMax - P.sautSlideMin) * charge) * sk.talents.ollie;
  sk.corps.ignore = { trace: sol.trace, s: sol.s, temps: 0.08 };
  sk.sautSlide = true;
  decolleVolontairement(sk);
}

/** Ce qui suit tout saut voulu : en l'air, combo qui continue, son. */
function decolleVolontairement(sk: Skateur): void {
  sk.corps.sol = null;
  sk.corps.rentree = null;
  sk.charge = null;
  sk.propulse = false;
  sk.sautVoulu = true;
  sk.depuisDecollage = 0;
  decolle(sk.tricks);
  sk.signaux.push('ollie');
}

/** Coup de pouce du saut au bord d'une rampe verticale. */
const sautAuBord = (sk: Skateur, charge: number): number =>
  (P.sautCopingMin + (P.sautCopingMax - P.sautCopingMin) * charge) * sk.talents.ollie;

/** Bord d'une rampe verticale atteint en roulant : le saut s'ajoute s'il est tenu (mini-rampe : hauteur plafonnée). */
function passeLeBord(sk: Skateur, rampe: Trace, charge: number | null): void {
  const saut = charge === null ? 0 : sautAuBord(sk, Math.min(1, charge / P.chargeMax));
  sk.corps.vy = -vitesseAuBord(rampe, -sk.corps.vy, saut);
  if (saut === 0) return;
  sk.sautVoulu = true;
  sk.signaux.push('ollie');
}

function sauteDuMur(sk: Skateur): void {
  repousse(sk);
  decolleVolontairement(sk);
}

/** Saut : le long de la normale du sol, plus haut si on a chargé longtemps. */
export function ollie(sk: Skateur, terrain: Terrain): void {
  const sol = sk.corps.sol;
  if (!sol) return;
  const pouce = Math.min(1, (sk.charge ?? 0) / P.chargeMax);
  const bord = sk.mur?.ride ? null : bordVise(sk.corps, terrain);
  if (bord && sauteDuBord(sk.corps, bord, sautAuBord(sk, pouce))) {
    const rentree = sk.corps.rentree;
    decolleVolontairement(sk);
    sk.corps.rentree = rentree;
    return;
  }
  if (sk.mur) return sauteDuMur(sk);
  const p = pointA(traceDe(terrain, sol.trace), sol.s);
  const tan = direction(p.angle);
  const n = normaleDe(tan);
  const slide = traceDe(terrain, sol.trace).genre === 'rail';
  if (slide) return sautDeBarre(sk, tan.x * sol.vitesse, pouce);
  const force = (P.ollieMin + (P.ollieMax - P.ollieMin) * pouce) * sk.talents.ollie;
  if (n.y < -P.cosinusSolDoux) {
    // sol presque plat (bosses, montées, descentes) : toujours le même saut, seul le bouton décide de sa
    // hauteur ; la vitesse ne fait qu'aller plus loin
    sk.corps.vx = tan.x * sol.vitesse;
    sk.corps.vy = -force;
  } else {
    // rampe ou tremplin (lancé voulu) : l'élan de la pente s'ajoute, le pop part droit vers le haut et la
    // pente ne le rabote jamais ; sur une paroi, il part le long de la normale (on se décolle du mur)
    const pop = n.y < -P.cosinusPopVertical ? { x: 0, y: -1 } : n;
    sk.corps.vx = tan.x * sol.vitesse + pop.x * force;
    sk.corps.vy = Math.min(tan.y * sol.vitesse + pop.y * force, pop === n ? Infinity : -force);
  }
  sk.corps.ignore = { trace: sol.trace, s: sol.s, temps: 0.08 };
  decolleVolontairement(sk);
}

/** Bout de barre : on ne saute que si le joueur le décide (Saut tenu en arrivant, ou appuyé juste après). */
function sortDeBarre(sk: Skateur, sautTenu: boolean): void {
  sk.sortieBarre = sautTenu ? 0 : JEU.delaiSautBoutDeBarre;
  if (sautTenu && sk.chute <= 0) popDeBarre(sk);
  else sk.signaux.push('decolle');
}

function popDeBarre(sk: Skateur): void {
  sk.corps.vy = Math.min(sk.corps.vy, 0) - JEU.popBoutDeBarre * sk.talents.ollie;
  sk.sortieBarre = 0;
  sk.sautVoulu = true;
  sk.signaux.push('ollie');
}

/** Coup reçu ou réception ratée : le combo est perdu, on tombe un instant. */
export function faitChuter(sk: Skateur, surRail = false): void {
  if (sk.tricks.phase !== 'chute') chute(sk.tricks);
  sk.chute = JEU.dureeChute;
  sk.chuteSurRail = surRail;
  sk.charge = null;
  sk.signaux.push('chute');
}

/** On quitte le sol en roulant (bout de tracé, décroché) : en l'air, sans saut sauf en bout de barre. */
function quitteLeSol(sk: Skateur, depuis?: Trace): void {
  sk.boule = false;
  sk.depuisDecollage = 0;
  const charge = sk.charge;
  sk.charge = null;
  // d'une piste de voltige à l'autre, le combo en attente continue
  // (et par-dessus le bout d'un mur aussi)
  if (sk.corps.salto || sk.mur?.ride) sk.tricks.attenteBanque = null;
  if (sk.chute <= 0) decolle(sk.tricks);
  if (sk.corps.salto) {
    sk.propulse = sk.corps.guide === true;
    sk.signaux.push('voltige');
    return;
  }
  if (depuis?.genre === 'rail') sortDeBarre(sk, charge !== null);
  if (depuis && !depuis.ferme && sk.corps.rentree) passeLeBord(sk, depuis, sk.chute > 0 ? null : charge);
}

function majSurSol(sk: Skateur, terrain: Terrain, e: EntreeJeu, dt: number): void {
  const libre = sk.chute <= 0 && sk.reprise <= 0;
  // dans une mini-rampe, bas sert à pomper : pas d'élan sur place au milieu d'une courbe
  const pompe = sk.corps.sol !== null && traceDe(terrain, sk.corps.sol.trace).coping;
  if (libre && !pompe && majElan(sk, e, dt)) return;
  if (libre && e.saut.appui) sk.charge = 0;
  if (sk.charge !== null) sk.charge += dt;
  // sur le tremplin d'une voltige, on part toujours du bord, jamais en plein milieu de la courbe
  if (sk.charge !== null && !e.saut.tenu && versUnEnvol(sk.corps, terrain)) sk.charge = null;
  if (libre && sk.charge !== null && !e.saut.tenu) return ollie(sk, terrain);
  const phase = sk.tricks.phase;
  const cmd: Commande = {
    dir: libre ? e.dirX : 0,
    accroupi: sk.charge !== null || (libre && e.dirY === 1),
    pousseAutorisee: phase !== 'manual' && phase !== 'grind',
    resteEnBas: e.dirY === 1,
    monte: e.dirY === -1,
    pousse: sk.talents.pousse,
  };
  const avant = sk.corps.sol?.trace;
  const issue = avanceSol(sk.corps, terrain, cmd, dt);
  const sol = sk.corps.sol;
  if (sol && sk.chute > 0) sol.vitesse *= 1 - Math.min(1, 3 * dt);
  sk.pousse =
    sol !== null &&
    cmd.pousseAutorisee &&
    cmd.dir !== 0 &&
    cmd.dir === Math.sign(sol.vitesse || cmd.dir) &&
    Math.abs(sol.vitesse) < P.vitessePousseeMax * sk.talents.pousse &&
    !cmd.accroupi;
  sk.boule =
    sol !== null && libre && sk.charge === null && e.dirY === 1 && Math.abs(sol.vitesse) >= JEU.vitesseBoule;
  if (issue !== 'roule') return quitteLeSol(sk, avant === undefined ? undefined : traceDe(terrain, avant));
  if (sol && sk.chute <= 0)
    suitRail(sk.tricks, traceDe(terrain, sol.trace).genre === 'rail', entreeTricks(sk, e));
  suitMur(sk, terrain);
  if (libre && poseLaMain(sk, e.dirY === -1)) return;
  // en manual contre un mur, l'équilibre attend qu'on soit redescendu
  if (libre && !(sk.mur && phase === 'manual')) majSol(sk.tricks, entreeTricks(sk, e), dt);
  // la tête en bas, le combo n'est pas encaissé : il continue au vol suivant
  if (sol && sk.tricks.attenteBanque !== null && traceDe(terrain, sol.trace).envol)
    sk.tricks.attenteBanque = TRICKS.fenetreManual;
  if (sk.tricks.phase === 'chute' && sk.chute <= 0) faitChuter(sk);
}

function majEnLAir(sk: Skateur, terrain: Terrain, e: EntreeJeu, dt: number): void {
  const hp = tientHandplant(sk, e, dt);
  if (hp === 'chute') faitChuter(sk);
  if (hp === 'tient') return;
  if (tenteHandplant(sk, e.dirY === -1)) return;
  if (!sk.corps.rentree?.ferme) sk.mur = null;
  if (sk.mur && sk.chute <= 0 && (e.saut.appui || e.saut.relache)) sauteDuMur(sk);
  if (sk.sortieBarre > 0) {
    sk.sortieBarre -= dt;
    if (e.saut.appui && sk.chute <= 0) popDeBarre(sk);
  }
  const cmd: Commande = {
    dir: sk.propulse ? 0 : e.dirX,
    accroupi: false,
    pousseAutorisee: true,
    rails: sk.tricks.arme && e.dirY !== 1,
    // un ressort lance toujours aussi haut, même au-dessus d'une barre
    aimantMontee: sk.sautSlide || sk.propulse ? 0 : sk.sautVoulu ? P.aimantSautVoulu : 1,
  };
  const et = { ...entreeTricks(sk, e), resteEnLAir: () => tempsEnLAir(sk.corps, terrain, cmd) };
  if (sk.chute <= 0) majAir(sk.tricks, et, dt);
  sk.depuisDecollage += dt;
  const venuDeLAir = sk.corps.rentree === null;
  const impact = avanceAir(sk.corps, terrain, cmd, dt);
  if (!impact) return;
  sk.depuisReception = 0;
  sk.propulse = false;
  sk.sautVoulu = false;
  sk.sautSlide = false;
  if (sk.chute > 0) return;
  const surRail = traceDe(terrain, impact.trace).genre === 'rail';
  const r = reception(sk.tricks, et, surRail);
  if (r === 'chute') return faitChuter(sk, surRail);
  sk.signaux.push('reception');
  suitMur(sk, terrain, venuDeLAir);
  if (e.saut.tenu) sk.charge = 0;
}

export function majSkateur(sk: Skateur, terrain: Terrain, e: EntreeJeu, dt: number): void {
  sk.signaux.length = 0;
  sk.intention = decodeTrick(sk.boutonTrick, e.trick, dt);
  sk.invincible = Math.max(0, sk.invincible - dt);
  sk.fete = Math.max(0, sk.fete - dt);
  sk.reprise = Math.max(0, sk.reprise - dt);
  sk.depart = Math.max(0, sk.depart - dt);
  sk.depuisReception += dt;
  if (sk.chute > 0) {
    sk.chute -= dt;
    if (sk.chute <= 0) releve(sk.tricks);
  }
  majAttente(sk, e, dt);
  // un handplant par saut : on peut en refaire un après avoir roulé
  if (sk.corps.sol) sk.handplantFait = false;
  if (sk.corps.sol) majSurSol(sk, terrain, e, dt);
  else majEnLAir(sk, terrain, e, dt);
}
