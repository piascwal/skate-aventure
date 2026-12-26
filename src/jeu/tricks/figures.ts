/* Les figures et le combo, sans dessin ni physique. En l'air : Flip (figure courte) ou Grab (tenu),
   choisis par la direction ; tomber sur une barre fait toujours un slide, que la direction change. Bouton
   Manual : un appui au sol pose le manual ; seul un saut le termine (le combo continue en l'air). Appuyé
   pendant le saut, on retombe en manual et le combo continue ; sinon il est encaissé. Appuyé juste avant
   de toucher le sol : manual parfait (bonus).
   La réception est jugée au bon moment, manual et grind prolongent le combo. */
import { MAT } from '../persos';
import { type Style } from '../persos/types';
import { TALENTS_NEUTRES, type Talents } from '../progression';
import { TRICKS as R } from '../reglages';
import { type Cap, type DefTrick, GROS_AIR, MANUAL, choisitGrind } from './catalogue';
import { type Hasard, hasardDuJeu, varie } from './hasard';
import { etapeA } from './composees';
import { dureeCourte, estCourte, figureCourte, figureTenue } from './speciaux';
import { type Combo, ajoute, comboVide, libelle, multiplicateur, nomComplet, prolonge, total } from './combo';

/** au-dessous, Manual a été appuyé pendant ce saut (le temps depuis l'appui repart de 99 au décollage) */
const MANUAL_DEMANDE = 50;

export type Phase = 'sol' | 'air' | 'manual' | 'grind' | 'chute';

export interface EntreeTricks {
  flip: boolean;
  grabAppui: boolean;
  grabTenu: boolean;
  manualAppui: boolean;
  /** Manual tenu : à la réception, on enchaîne en manual (pas de timing à viser) */
  manualTenu: boolean;
  cap: Cap;
  /** temps qui reste en l'air (calculé seulement quand une figure commence) ; absent : on n'en sait rien */
  resteEnLAir?: () => number;
}

export const ENTREE_TRICKS_VIDE: EntreeTricks = {
  flip: false,
  grabAppui: false,
  grabTenu: false,
  manualAppui: false,
  manualTenu: false,
  cap: 'neutre',
};

export type Evenement =
  | { type: 'trick'; nom: string }
  | { type: 'parfait'; manual?: boolean }
  | { type: 'banque'; points: number; libelle: string; nom: string; multiplicateur: number; ids: string[] }
  | { type: 'chute' };

export interface Figure {
  def: DefTrick;
  temps: number;
  /** grab ou figure spéciale encore tenus */
  tenu: boolean;
  /** temps écoulé depuis qu'on a lâché le grab */
  lache: number;
}

export interface EtatTricks {
  phase: Phase;
  combo: Combo;
  figure: Figure | null;
  /** en l'air : on accrochera un rail (toujours, depuis le bouton unique) */
  arme: boolean;
  /** figure demandée pendant la précédente : elle s'enchaîne dès que celle-ci finit */
  suivante: { grab: boolean; cap: Cap } | null;
  /** les deux riders se rejoignent (duo) : une figure demandée attend son tour */
  bloque: boolean;
  depuisFin: number;
  tempsAir: number;
  /** points des figures de ce saut (pour le bonus de réception parfaite) */
  pointsSaut: number;
  attenteBanque: number | null;
  equilibre: number;
  tempsManual: number;
  /** temps depuis l'appui sur Manual en l'air (on le pose à la réception s'il est récent) */
  depuisDemandeManual: number;
  grind: DefTrick | null;
  /** public en feu : temps restant pendant lequel Trick tenu en l'air fait une figure spéciale */
  enFeu: number;
  talents: Talents;
  /** figures propres au personnage */
  style: Style;
  hasard: Hasard;
  evenements: Evenement[];
}

export const etatTricks = (talents: Talents = TALENTS_NEUTRES, style: Style = MAT.style): EtatTricks => ({
  phase: 'sol',
  combo: comboVide(),
  figure: null,
  arme: false,
  suivante: null,
  bloque: false,
  depuisFin: 99,
  tempsAir: 0,
  pointsSaut: 0,
  attenteBanque: null,
  equilibre: 0,
  tempsManual: 0,
  depuisDemandeManual: 99,
  grind: null,
  enFeu: 0,
  talents,
  style,
  hasard: hasardDuJeu(),
  evenements: [],
});

export const dureeFlip = (e: EtatTricks): number => R.dureeFlip * e.talents.dureeFlip;

/** Ce que montre la dernière figure du combo : ses poses l'une après l'autre, puis la dernière et le flip. */
export function nomEnCours(e: EtatTricks, combo: Combo): string {
  const f = e.figure;
  if (f?.def.etapes) return etapeA(f.def.etapes, f.temps / dureeFlip(e)).etape.nom;
  const dernier = combo.elements.at(-1);
  return dernier?.fin ?? dernier?.nom ?? '';
}

export function banque(e: EtatTricks): void {
  e.attenteBanque = null;
  if (!e.combo.elements.length) return;
  e.evenements.push({
    type: 'banque',
    points: Math.round(total(e.combo)),
    libelle: libelle(e.combo),
    nom: nomComplet(e.combo),
    multiplicateur: multiplicateur(e.combo),
    ids: e.combo.elements.map((x) => x.id),
  });
  e.combo = comboVide();
}

export function chute(e: EtatTricks): void {
  e.combo = comboVide();
  e.figure = null;
  e.suivante = null;
  e.arme = false;
  e.grind = null;
  e.attenteBanque = null;
  e.phase = 'chute';
  e.evenements.push({ type: 'chute' });
}

/** Quitte le sol (ollie, bout de tremplin, fin de rail) : le combo continue depuis un manual ou un grind. */
export function decolle(e: EtatTricks): void {
  if (e.phase === 'sol' && e.attenteBanque !== null) banque(e);
  // un manual trop court ne compte pas (sinon Manual puis Saut aussitôt rapporterait des points)
  if (e.phase === 'manual' && e.tempsManual < R.manualMin) e.combo.elements.pop();
  e.phase = 'air';
  e.grind = null;
  e.arme = true;
  e.suivante = null;
  e.tempsAir = 0;
  e.pointsSaut = 0;
  e.depuisFin = 99;
  e.depuisDemandeManual = 99;
}

function commence(e: EtatTricks, def: DefTrick, tenu: boolean): void {
  const plus = def.etapes ? { poids: def.etapes.length, fin: def.etapes.at(-1)!.nom } : {};
  const el = ajoute(e.combo, def.id, def.nom, def.points * e.talents.points, plus);
  e.pointsSaut += el.points;
  e.figure = { def, temps: 0, tenu, lache: 0 };
  e.evenements.push({ type: 'trick', nom: def.nom });
}

function avanceFigure(e: EtatTricks, f: Figure, entree: EntreeTricks, dt: number): void {
  f.temps += dt;
  if (f.tenu && !entree.grabTenu) f.tenu = false;
  // une spéciale va au moins au bout de sa durée, puis dure tant que le bouton reste appuyé
  const pasFinie = estCourte(f.def) && f.temps < dureeCourte(f.def, dureeFlip(e));
  if (pasFinie) return;
  if (f.tenu) {
    const pts = R.pointsGrabParSeconde * e.talents.points * dt;
    prolonge(e.combo, pts);
    e.pointsSaut += pts;
    return;
  }
  if (estCourte(f.def)) return termineFigure(e);
  f.lache += dt;
  if (f.lache >= R.recuperationGrab) termineFigure(e);
}

function termineFigure(e: EtatTricks): void {
  e.figure = null;
  e.depuisFin = 0;
}

/** Une figure demandée pendant une autre est gardée ; un flip pendant un grab le coupe aussitôt. */
function retiens(e: EtatTricks, f: Figure, entree: EntreeTricks): void {
  if (entree.flip && f.def.famille === 'grab') termineFigure(e);
  if (entree.flip) e.suivante = { grab: false, cap: entree.cap };
  else if (entree.grabAppui && estCourte(f.def)) e.suivante = { grab: true, cap: entree.cap };
}

export function majAir(e: EtatTricks, entree: EntreeTricks, dt: number): void {
  e.tempsAir += dt;
  e.depuisDemandeManual = entree.manualAppui ? 0 : e.depuisDemandeManual + dt;
  if (e.figure) retiens(e, e.figure, entree);
  if (e.figure) avanceFigure(e, e.figure, entree, dt);
  else e.depuisFin += dt;
  if (e.bloque && (entree.flip || entree.grabAppui)) e.suivante = { grab: !entree.flip, cap: entree.cap };
  if (e.figure || e.bloque) return;
  const s = e.suivante;
  e.suivante = null;
  if (s) commenceSelon(e, s.grab ? tenue(e, s.cap) : null, s.cap, entree);
  else if (entree.flip) commenceSelon(e, null, entree.cap, entree);
  else if (entree.grabAppui || entree.grabTenu) commenceSelon(e, tenue(e, entree.cap), entree.cap, entree);
}

const tenue = (e: EtatTricks, cap: Cap): DefTrick =>
  figureTenue(e.hasard, e.enFeu, cap, e.combo, e.style.speciaux);

/** Commence la figure tenue donnée (grab, ou spéciale en feu), sinon un flip. */
function commenceSelon(e: EtatTricks, def: DefTrick | null, cap: Cap, entree: EntreeTricks): void {
  if (def) return commence(e, def, true);
  const saut = {
    dejaFigure: e.pointsSaut > 0,
    reste: entree.resteEnLAir?.() ?? 0,
    dureeFlip: dureeFlip(e),
    poses: e.style.poses,
  };
  commence(e, figureCourte(e.hasard, cap, e.combo, saut), false);
}

/** La figure en cours empêche-t-elle de se réceptionner ? */
function figureInachevee(e: EtatTricks): boolean {
  const f = e.figure;
  if (!f) return false;
  if (f.tenu) return true;
  return estCourte(f.def) && f.temps < dureeCourte(f.def, dureeFlip(e)) - R.grace;
}

export type Reception = 'chute' | 'ok' | 'parfait';

export function reception(e: EtatTricks, entree: EntreeTricks, surRail: boolean): Reception {
  if (figureInachevee(e)) {
    chute(e);
    return 'chute';
  }
  e.figure = null;
  e.suivante = null;
  let resultat: Reception = 'ok';
  if (e.pointsSaut > 0 && e.depuisFin <= R.fenetreParfaite) {
    e.combo.bonus += e.pointsSaut * R.bonusParfait;
    e.evenements.push({ type: 'parfait' });
    resultat = 'parfait';
  } else if (e.pointsSaut === 0 && e.tempsAir >= R.airMinPoints) {
    ajoute(e.combo, GROS_AIR.id, GROS_AIR.nom, e.tempsAir * R.pointsAirParSeconde);
  }
  e.arme = false;
  if (surRail) commenceGrind(e, entree);
  else if (entree.manualTenu || e.depuisDemandeManual < MANUAL_DEMANDE) {
    commenceManual(e);
    // Manual pressé juste avant de toucher le sol : bonus « manual parfait »
    if (e.depuisDemandeManual <= R.fenetreManualParfait) {
      e.combo.bonus += MANUAL.points * e.talents.points * R.bonusParfait;
      e.evenements.push({ type: 'parfait', manual: true });
    }
  } else {
    e.phase = 'sol';
    e.attenteBanque = e.combo.elements.length ? R.fenetreManual : null;
  }
  return resultat;
}

function poseGrind(e: EtatTricks, def: DefTrick): void {
  e.grind = def;
  ajoute(e.combo, def.id, def.nom, def.points * e.talents.points);
  e.evenements.push({ type: 'trick', nom: def.nom });
}

function commenceGrind(e: EtatTricks, entree: EntreeTricks): void {
  e.phase = 'grind';
  poseGrind(e, choisitGrind(varie(e.hasard, entree.cap, true)));
}

/** En roulant, on est passé sur une barre par un embranchement (ou on l'a quittée par son début). */
export function suitRail(e: EtatTricks, surRail: boolean, entree: EntreeTricks): void {
  if (surRail && (e.phase === 'sol' || e.phase === 'manual')) {
    e.attenteBanque = null;
    commenceGrind(e, entree);
  } else if (!surRail && e.phase === 'grind') {
    e.phase = 'sol';
    e.grind = null;
    banque(e);
  }
}

/** Sur la barre : le slide ne change pas (pour en changer, on saute et on retombe dessus). */
function majGrind(e: EtatTricks, dt: number): void {
  prolonge(e.combo, R.pointsGrindParSeconde * e.talents.points * dt);
}

function commenceManual(e: EtatTricks): void {
  e.phase = 'manual';
  e.attenteBanque = null;
  e.tempsManual = 0;
  e.equilibre = e.combo.elements.length % 2 ? 0.08 : -0.08;
  ajoute(e.combo, MANUAL.id, MANUAL.nom, MANUAL.points * e.talents.points);
  e.evenements.push({ type: 'trick', nom: MANUAL.nom });
}

function majManual(e: EtatTricks, entree: EntreeTricks, dt: number): void {
  e.tempsManual += dt;
  prolonge(e.combo, R.pointsManualParSeconde * e.talents.points * dt);
  const derive = (R.deriveManual + R.deriveManualCroissance * e.tempsManual) * e.talents.derive;
  e.equilibre += Math.sign(e.equilibre || 1) * derive * dt * (0.5 + Math.abs(e.equilibre));
  if (entree.cap === 'avant') e.equilibre -= R.correctionManual * dt;
  if (entree.cap === 'arriere') e.equilibre += R.correctionManual * dt;
  // seul un saut termine le manual (le combo continue en l'air) ; sinon c'est l'équilibre qui lâche
  if (Math.abs(e.equilibre) >= 1) chute(e);
}

export function majSol(e: EtatTricks, entree: EntreeTricks, dt: number): void {
  if (e.phase === 'manual') return majManual(e, entree, dt);
  if (e.phase === 'grind') return majGrind(e, dt);
  if (e.phase !== 'sol') return;
  if (entree.manualAppui) return commenceManual(e);
  if (e.attenteBanque === null) return;
  e.attenteBanque -= dt;
  if (e.attenteBanque <= 0) banque(e);
}

/** Fin de chute : on peut rejouer. */
export function releve(e: EtatTricks): void {
  e.phase = 'sol';
  e.equilibre = 0;
}
