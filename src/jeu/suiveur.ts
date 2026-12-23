/* L'autre rider : celui qu'on n'incarne pas suit le joueur et le filme. Il ne joue pas pour de vrai (ni score, ni
   chute, ni choc) : il repasse là où le joueur vient de passer, à sa propre vitesse, tantôt collé, tantôt à la
   traîne. Il ne monte pas sur les barres : il roule à côté. Avec sa caméra dans les mains, il ne fait que des flips. */
import { pointA } from './geometrie/trace';
import { angleNormalise, borne, rapprocheAngle } from './geometrie/vecteur';
import { solSous } from './geometrie/support';
import { type Corps, type Terrain, traceDe, vitesseDe } from './physique/corps';
import { TRICKS } from './reglages';
import { type Skateur } from './skateur';
import { FLIPS } from './tricks/catalogue';

export const SUIVEUR = {
  /** écart voulu le long du chemin (u) : collé le plus souvent, parfois à la traîne, et combien de temps (s) */
  pres: [60, 125],
  loin: [150, 260],
  chanceLoin: 0.28,
  dureePres: [2.5, 5.5],
  dureeLoin: [1.2, 2.4],
  /** en duo, il ne traîne jamais */
  duo: [48, 85],
  /** jamais plus près que ça du joueur */
  mini: 34,
  /** accélération et freinage au sol ; loin derrière, il met le paquet */
  acceleration: 800,
  frein: 1000,
  rappel: 2.2,
  retardMax: 420,
  /** hors de l'écran à coup sûr : il reprend le chemin plus près */
  perdu: 650,
  /** pente au-delà de laquelle on ne s'arrête pas (radians) */
  penteArret: 0.45,
  vitesseMini: 120,
  /** il repasse sur une boucle du chemin seulement si le joueur ne revient pas à côté de lui */
  croisement: 40,
  detourMini: 90,
  /** barre plus haute que ça : pas de sol à côté, il la prend lui aussi */
  hauteurBarre: 150,
  descente: 3.5,
  chanceFlip: 0.45,
  sautPourFlip: 0.5,
  pousseMini: 0.45,
} as const;

/** saut du joueur d'une image à l'autre qui n'est pas un déplacement (balise, tour suivant) */
const TELEPORT = 300;
const PAS_MINI = 3;
const DERRIERE = 70;
const DUREE_FLIP = TRICKS.dureeFlip * 1.25;
const REDRESSEMENT = 14;
const VITESSE_RECUL = 110;
const CHUTE = 900;
/** plus haut que ça au-dessus du sol, il saute (u) */
const DECOLLE = 10;
const IDS_FLIPS = [...new Set(Object.values(FLIPS).map((f) => f.id))];

/** Un point du chemin du joueur. */
interface Pas {
  x: number;
  y: number;
  angle: number;
  sens: 1 | -1;
  /** distance parcourue depuis le début du chemin */
  d: number;
  vitesse: number;
  air: boolean;
  /** barre, ou saut pour y monter ou en descendre : il roule dessous si un sol est assez près */
  barre: boolean;
}

export type GesteSuiveur = 'roule' | 'pousse' | 'bas' | 'saut' | 'flip' | 'attend';

export interface Suiveur {
  x: number;
  y: number;
  angle: number;
  sens: 1 | -1;
  geste: GesteSuiveur;
  /** flip en cours (identifiant du catalogue), et numéro du geste pour relancer l'animation */
  flip: string | null;
  numero: number;
  vitesse: number;
  /** posté à cet endroit (contest) : il filme sans bouger */
  poste: boolean;
  /** en duo : toujours sur les talons du joueur, prêt à prendre le relais */
  duo: boolean;
  chemin: Pas[];
  d: number;
  ecart: number;
  resteEcart: number;
  /** temps depuis le début du saut, de la poussée et du flip */
  enLAir: number;
  pousse: number;
  tempsFlip: number;
  /** 0 : sur le chemin, 1 : sur le sol sous la barre ; et de combien plus bas */
  colle: number;
  dessous: number;
  /** posé sur les talons du joueur : décalé d'autant derrière lui */
  recul: number;
  tire: () => number;
}

const entre = ([a, b]: readonly [number, number], t: number): number => a + (b - a) * t;

function pasDe(c: Corps, d: number, barre: boolean): Pas {
  const libre = c.sol || c.rentree || c.salto || c.guide;
  const angle = libre ? c.angle : c.angle * 0.5;
  return { x: c.x, y: c.y, angle, sens: c.sens, d, vitesse: vitesseDe(c), air: !c.sol, barre };
}

/** Le chemin repart de zéro, avec un bout derrière le joueur pour que l'autre soit déjà là. */
function place(s: Suiveur, c: Corps, terrain: Terrain): void {
  s.chemin = [];
  if (c.sol) {
    const t = traceDe(terrain, c.sol.trace);
    for (let recul = DERRIERE; recul > 0; recul -= 10) {
      const sx = c.sol.s - recul * c.sens;
      if (sx < 0 || sx > t.longueur) continue;
      const p = pointA(t, sx);
      const vu = { x: p.x, y: p.y, angle: p.angle, sens: c.sens };
      s.chemin.push({ ...vu, d: DERRIERE - recul, vitesse: SUIVEUR.vitesseMini, air: false, barre: false });
    }
  }
  s.chemin.push(pasDe(c, DERRIERE, false));
  Object.assign(s, {
    d: s.chemin[0]!.d,
    vitesse: 0,
    flip: null,
    colle: 0,
    recul: 0,
    enLAir: 0,
    geste: 'attend',
  });
  montre(s, 1);
}

export function creeSuiveur(
  sk: Skateur,
  terrain: Terrain,
  poste: boolean,
  tire: () => number = Math.random,
): Suiveur {
  const s: Suiveur = {
    x: 0,
    y: 0,
    angle: 0,
    sens: 1,
    geste: 'attend',
    flip: null,
    numero: 0,
    vitesse: 0,
    poste,
    duo: false,
    chemin: [],
    d: 0,
    ecart: SUIVEUR.pres[0],
    resteEcart: SUIVEUR.dureePres[0],
    enLAir: 0,
    pousse: 0,
    tempsFlip: 0,
    colle: 0,
    dessous: 0,
    recul: 0,
    tire,
  };
  place(s, sk.corps, terrain);
  return s;
}

const dernier = (s: Suiveur): Pas => s.chemin[s.chemin.length - 1]!;

/** Note où vient de passer le joueur ; faux s'il a été déplacé d'un coup. */
function note(s: Suiveur, c: Corps, terrain: Terrain): boolean {
  const avant = dernier(s);
  const pas = Math.hypot(c.x - avant.x, c.y - avant.y);
  if (pas > TELEPORT) return false;
  const surBarre = c.sol !== null && traceDe(terrain, c.sol.trace).genre === 'rail';
  const change = avant.air !== !c.sol;
  if (pas < PAS_MINI && !change) return true;
  // le saut qui mène à une barre, puis celui qui en descend
  if (surBarre && avant.air)
    for (let i = s.chemin.length - 1; i >= 0 && s.chemin[i]!.air; i--) s.chemin[i]!.barre = true;
  s.chemin.push(pasDe(c, avant.d + pas, surBarre || (!c.sol && avant.barre)));
  return true;
}

/** Le joueur revient à côté de lui (demi-tour, rampe redescendue) : il ne refait pas tout le détour. */
function raccourcit(s: Suiveur, ici: Pas): void {
  const j = dernier(s);
  if (j.air || ici.air || s.colle > 0 || j.d - s.d < SUIVEUR.detourMini) return;
  if (Math.hypot(j.x - s.x, j.y - s.y) > SUIVEUR.croisement) return;
  s.chemin = [{ ...ici, x: s.x, y: s.y, angle: s.angle, d: 0, sens: j.sens }];
  s.chemin.push({ ...j, d: Math.hypot(j.x - s.x, j.y - s.y) });
  s.d = 0;
  s.vitesse = 0;
  s.recul = 0;
}

const posable = (p: Pas): boolean => !p.air && Math.abs(angleNormalise(p.angle)) < SUIVEUR.penteArret;

/** Il peut freiner et s'arrêter ici : sol presque plat, ou sol sous une barre. */
const estStable = (s: Suiveur, ici: Pas): boolean => posable(ici) || s.colle > 0.9;

/** Point du chemin où il se trouve ; oublie ce qui est derrière, sauf le dernier endroit où attendre. */
function iciEtOubli(s: Suiveur): Pas {
  let i = 0;
  while (i + 1 < s.chemin.length && s.chemin[i + 1]!.d <= s.d) i++;
  let garde = i;
  while (garde > 0 && !posable(s.chemin[garde]!)) garde--;
  if (garde > 0) s.chemin.splice(0, garde);
  return s.chemin[i - garde]!;
}

/** Tantôt collé, tantôt à la traîne : l'écart voulu change de temps en temps. */
function changeDEcart(s: Suiveur, dt: number): void {
  s.resteEcart -= dt;
  if (s.resteEcart > 0) return;
  const pres = s.duo ? SUIVEUR.duo : SUIVEUR.pres;
  const loin = !s.duo && s.ecart < SUIVEUR.loin[0] && s.tire() < SUIVEUR.chanceLoin;
  s.ecart = entre(loin ? SUIVEUR.loin : pres, s.tire());
  s.resteEcart = entre(loin ? SUIVEUR.dureeLoin : SUIVEUR.dureePres, s.tire());
}

/** Sa vitesse : celle du joueur, corrigée par l'écart. */
function regleVitesse(s: Suiveur, ici: Pas, sk: Skateur, dt: number): void {
  const retard = dernier(s).d - s.d;
  const erreur = retard - s.ecart;
  const stable = estStable(s, ici);
  // le joueur reste sur la main, en haut de la rampe : il redescend l'attendre
  if (!stable && sk.handplant > 0) {
    s.vitesse = Math.max(-SUIVEUR.acceleration / 2, s.vitesse - SUIVEUR.frein * dt);
    return;
  }
  if (!stable) {
    // en l'air ou sur une forte pente, il garde l'élan du joueur
    const elan = ici.vitesse * borne(1 + erreur / 400, 0.85, 1.25);
    s.vitesse = Math.max(elan, SUIVEUR.vitesseMini);
    return;
  }
  const vj = vitesseDe(sk.corps);
  const voulue = borne(vj + erreur * SUIVEUR.rappel, 0, vj * 1.6 + 260);
  const force = SUIVEUR.acceleration * (retard > SUIVEUR.retardMax ? 4 : 1);
  s.vitesse = Math.max(0, s.vitesse + borne(voulue - s.vitesse, -SUIVEUR.frein * dt, force * dt));
}

function avance(s: Suiveur, stable: boolean, dt: number): void {
  const j = dernier(s);
  // un saut va toujours au bout, même si le joueur vient de se poser et de s'arrêter là
  const max = Math.max(s.d, j.d - (stable ? SUIVEUR.mini : 0));
  const d = borne(s.d + s.vitesse * dt, s.chemin[0]!.d, max);
  if (d >= max && s.vitesse > 0) s.vitesse = Math.min(s.vitesse, j.vitesse);
  if (d <= s.chemin[0]!.d && s.vitesse < 0) s.vitesse = 0;
  s.d = d;
  // si loin qu'on ne le voit plus : il reprend le chemin plus près, toujours hors de l'écran
  if (j.d - s.d < SUIVEUR.perdu || Math.abs(j.x - s.x) < SUIVEUR.perdu) return;
  const pres = s.chemin.find((p) => Math.abs(j.x - p.x) < SUIVEUR.perdu && p.d > s.d);
  if (pres) s.d = pres.d;
}

/** Le long d'une barre basse, il roule sur le sol à côté : il quitte le chemin en douceur, et y revient. */
function longeLaBarre(s: Suiveur, p: Pas, terrain: Terrain, dt: number): void {
  const sol = p.barre ? solSous(terrain.traces, p.x, p.y, true) : undefined;
  const longe = sol !== undefined && sol - p.y < SUIVEUR.hauteurBarre;
  // la hauteur change d'un coup au bord d'un trou ou d'une marche : il la rattrape
  if (longe) s.dessous += s.colle ? borne(sol - p.y - s.dessous, -CHUTE * dt, CHUTE * dt) : sol - p.y;
  // posé au même niveau que le chemin : plus rien à rattraper
  else if (!p.air && !p.barre) s.colle = 0;
  s.colle = borne(s.colle + (longe ? 1 : -1) * SUIVEUR.descente * dt, 0, 1);
}

/** Le place à son point du chemin (entre deux pas). */
function montre(s: Suiveur, dt: number): Pas {
  const suivant = s.chemin.findIndex((p) => p.d > s.d);
  const i = suivant < 0 ? s.chemin.length - 1 : suivant;
  const b = s.chemin[i]!;
  const a = s.chemin[i - 1] ?? b;
  const k = b.d > a.d ? borne((s.d - a.d) / (b.d - a.d), 0, 1) : 1;
  s.x = a.x + (b.x - a.x) * k;
  s.y = a.y + (b.y - a.y) * k + s.dessous * s.colle;
  s.angle = rapprocheAngle(s.angle, b.angle, REDRESSEMENT * dt);
  // demi-tour : il reste du même côté du joueur, puis se remet derrière en douceur
  if (s.sens !== b.sens) s.recul = -s.recul;
  s.sens = b.sens;
  const trop = posable(a) ? Math.max(0, SUIVEUR.mini - (dernier(s).d - s.d)) : 0;
  s.recul += borne(trop - s.recul, -VITESSE_RECUL * dt, VITESSE_RECUL * dt);
  s.x -= Math.cos(b.angle) * s.recul * s.sens;
  s.y -= Math.sin(b.angle) * s.recul * s.sens;
  return a;
}

function change(s: Suiveur, geste: GesteSuiveur): void {
  if (s.geste === geste) return;
  s.geste = geste;
  s.numero++;
}

/** Temps qu'il lui reste en l'air, d'après le chemin déjà connu. */
function resteEnLAir(s: Suiveur): number {
  let t = 0;
  for (let i = 1; i < s.chemin.length; i++) {
    const [a, b] = [s.chemin[i - 1]!, s.chemin[i]!];
    if (b.d <= s.d) continue;
    if (!b.air) break;
    t += (b.d - Math.max(a.d, s.d)) / Math.max(b.vitesse, SUIVEUR.vitesseMini);
  }
  return t;
}

/** En l'air : un ollie, et parfois un flip s'il a le temps de le finir. */
function gesteEnLAir(s: Suiveur, sk: Skateur, dt: number): void {
  const debut = s.enLAir === 0;
  s.enLAir += dt;
  if (s.flip) {
    s.tempsFlip += dt;
    if (s.tempsFlip < DUREE_FLIP) return;
    s.flip = null;
    return change(s, 'saut');
  }
  change(s, 'saut');
  // le joueur vole encore : son propre saut dit de quoi on dispose
  const temps = resteEnLAir(s) + (sk.corps.sol ? 0 : SUIVEUR.sautPourFlip - sk.depuisDecollage / 2);
  if (!debut || temps < SUIVEUR.sautPourFlip || s.tire() >= SUIVEUR.chanceFlip) return;
  s.flip = IDS_FLIPS[Math.min(IDS_FLIPS.length - 1, Math.floor(s.tire() * IDS_FLIPS.length))]!;
  s.tempsFlip = 0;
  change(s, 'flip');
}

function gesteAuSol(s: Suiveur, sk: Skateur, avant: number, dt: number): void {
  s.enLAir = 0;
  s.flip = null;
  s.pousse = Math.max(0, s.pousse - dt);
  if (s.vitesse < 12) return change(s, 'attend');
  const { phase } = sk.tricks;
  // le joueur fait durer sa figure tout près : il filme au ras du sol
  const pres = dernier(s).d - s.d < SUIVEUR.pres[1];
  if (pres && (phase === 'grind' || phase === 'manual')) return change(s, 'bas');
  if (s.vitesse > avant && s.vitesse < 420 && s.pousse <= 0) s.pousse = SUIVEUR.pousseMini;
  change(s, s.pousse > 0 ? 'pousse' : 'roule');
}

/** Posté sur le plateau, il se tourne vers le joueur. */
function filmeSurPlace(s: Suiveur, x: number): void {
  s.sens = x < s.x ? -1 : 1;
  change(s, 'attend');
}

export function majSuiveur(s: Suiveur, sk: Skateur, terrain: Terrain, dt: number): void {
  if (s.poste) return filmeSurPlace(s, sk.corps.x);
  if (!note(s, sk.corps, terrain)) return place(s, sk.corps, terrain);
  changeDEcart(s, dt);
  raccourcit(s, iciEtOubli(s));
  const ici = iciEtOubli(s);
  const avant = s.vitesse;
  regleVitesse(s, ici, sk, dt);
  avance(s, estStable(s, ici), dt);
  longeLaBarre(s, ici, terrain, dt);
  const p = montre(s, dt);
  const haut = p.barre && s.colle > 0 ? s.dessous * (1 - s.colle) > DECOLLE : p.air;
  if (haut) gesteEnLAir(s, sk, dt);
  else gesteAuSol(s, sk, avant, dt);
}
