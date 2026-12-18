/* Les figures et le combo, sans dessin ni physique : un bouton Trick (appui court = flip,
   appui long = grab tenu), réception jugée au bon moment, manual et grind qui prolongent le combo. */
import { TRICKS as R } from '../reglages';
import {
  type Cap,
  type DefTrick,
  GROS_AIR,
  MANUAL,
  choisitFlip,
  choisitGrab,
  choisitGrind,
} from './catalogue';
import { type Combo, ajoute, comboVide, libelle, multiplicateur, prolonge, total } from './combo';

export type Phase = 'sol' | 'air' | 'manual' | 'grind' | 'chute';

export interface EntreeTricks {
  appui: boolean;
  tenu: boolean;
  relache: boolean;
  /** bouton Saut tenu : variante du trick */
  variante: boolean;
  cap: Cap;
}

export type Evenement =
  | { type: 'trick'; nom: string }
  | { type: 'parfait' }
  | { type: 'banque'; points: number; libelle: string; multiplicateur: number }
  | { type: 'chute' };

export interface Figure {
  def: DefTrick;
  temps: number;
  /** grab encore tenu */
  tenu: boolean;
  /** temps écoulé depuis qu'on a lâché le grab */
  lache: number;
}

export interface EtatTricks {
  phase: Phase;
  combo: Combo;
  figure: Figure | null;
  /** appui sur Trick en l'air, pas encore décidé (flip ou grab) */
  appui: { temps: number; cap: Cap; variante: boolean } | null;
  depuisFin: number;
  tempsAir: number;
  /** points des figures de ce saut (pour le bonus de réception parfaite) */
  pointsSaut: number;
  attenteBanque: number | null;
  equilibre: number;
  tempsManual: number;
  grind: DefTrick | null;
  evenements: Evenement[];
}

export const etatTricks = (): EtatTricks => ({
  phase: 'sol',
  combo: comboVide(),
  figure: null,
  appui: null,
  depuisFin: 99,
  tempsAir: 0,
  pointsSaut: 0,
  attenteBanque: null,
  equilibre: 0,
  tempsManual: 0,
  grind: null,
  evenements: [],
});

export function banque(e: EtatTricks): void {
  e.attenteBanque = null;
  if (!e.combo.elements.length) return;
  e.evenements.push({
    type: 'banque',
    points: total(e.combo),
    libelle: libelle(e.combo),
    multiplicateur: multiplicateur(e.combo),
  });
  e.combo = comboVide();
}

export function chute(e: EtatTricks): void {
  e.combo = comboVide();
  e.figure = null;
  e.appui = null;
  e.grind = null;
  e.attenteBanque = null;
  e.phase = 'chute';
  e.evenements.push({ type: 'chute' });
}

/** Quitte le sol (ollie, bout de tremplin, fin de rail) : le combo continue depuis un manual ou un grind. */
export function decolle(e: EtatTricks): void {
  if (e.phase === 'sol' && e.attenteBanque !== null) banque(e);
  e.phase = 'air';
  e.grind = null;
  e.tempsAir = 0;
  e.pointsSaut = 0;
  e.depuisFin = 99;
}

function commence(e: EtatTricks, def: DefTrick, tenu: boolean): void {
  const el = ajoute(e.combo, def.id, def.nom, def.points);
  e.pointsSaut += el.points;
  e.figure = { def, temps: 0, tenu, lache: 0 };
  e.evenements.push({ type: 'trick', nom: def.nom });
}

function avanceFigure(e: EtatTricks, f: Figure, entree: EntreeTricks, dt: number): void {
  f.temps += dt;
  if (f.def.famille === 'flip') {
    if (f.temps >= R.dureeFlip) termineFigure(e);
    return;
  }
  if (f.tenu && !entree.tenu) f.tenu = false;
  if (f.tenu) {
    prolonge(e.combo, R.pointsGrabParSeconde * dt);
    e.pointsSaut += R.pointsGrabParSeconde * dt;
    return;
  }
  f.lache += dt;
  if (f.lache >= R.recuperationGrab) termineFigure(e);
}

function termineFigure(e: EtatTricks): void {
  e.figure = null;
  e.depuisFin = 0;
}

export function majAir(e: EtatTricks, entree: EntreeTricks, dt: number): void {
  e.tempsAir += dt;
  if (e.figure) avanceFigure(e, e.figure, entree, dt);
  else e.depuisFin += dt;
  if (entree.appui && !e.figure && !e.appui)
    e.appui = { temps: 0, cap: entree.cap, variante: entree.variante };
  const a = e.appui;
  if (!a) return;
  a.temps += dt;
  if (!entree.tenu) {
    e.appui = null;
    commence(e, choisitFlip(a.cap, a.variante), false);
  } else if (a.temps >= R.seuilGrab) {
    e.appui = null;
    commence(e, choisitGrab(a.cap, a.variante), true);
  }
}

/** La figure en cours empêche-t-elle de se réceptionner ? */
function figureInachevee(f: Figure | null): boolean {
  if (!f) return false;
  if (f.def.famille === 'flip') return f.temps < R.dureeFlip - R.grace;
  return f.tenu;
}

export type Reception = 'chute' | 'ok' | 'parfait';

export function reception(e: EtatTricks, entree: EntreeTricks, surRail: boolean): Reception {
  e.appui = null;
  if (figureInachevee(e.figure)) {
    chute(e);
    return 'chute';
  }
  e.figure = null;
  let resultat: Reception = 'ok';
  if (e.pointsSaut > 0 && e.depuisFin <= R.fenetreParfaite) {
    e.combo.bonus += e.pointsSaut * R.bonusParfait;
    e.evenements.push({ type: 'parfait' });
    resultat = 'parfait';
  } else if (e.pointsSaut === 0 && e.tempsAir >= R.airMinPoints) {
    ajoute(e.combo, GROS_AIR.id, GROS_AIR.nom, e.tempsAir * R.pointsAirParSeconde);
  }
  if (surRail) commenceGrind(e, entree);
  else if (entree.tenu) commenceManual(e);
  else {
    e.phase = 'sol';
    e.attenteBanque = e.combo.elements.length ? R.fenetreManual : null;
  }
  return resultat;
}

function commenceGrind(e: EtatTricks, entree: EntreeTricks): void {
  const def = choisitGrind(entree.cap, entree.variante);
  e.phase = 'grind';
  e.grind = def;
  ajoute(e.combo, def.id, def.nom, def.points);
  e.evenements.push({ type: 'trick', nom: def.nom });
}

function commenceManual(e: EtatTricks): void {
  e.phase = 'manual';
  e.attenteBanque = null;
  e.tempsManual = 0;
  e.equilibre = e.combo.elements.length % 2 ? 0.08 : -0.08;
  ajoute(e.combo, MANUAL.id, MANUAL.nom, MANUAL.points);
  e.evenements.push({ type: 'trick', nom: MANUAL.nom });
}

function majManual(e: EtatTricks, entree: EntreeTricks, dt: number): void {
  e.tempsManual += dt;
  prolonge(e.combo, R.pointsManualParSeconde * dt);
  const derive = R.deriveManual + R.deriveManualCroissance * e.tempsManual;
  e.equilibre += Math.sign(e.equilibre || 1) * derive * dt * (0.5 + Math.abs(e.equilibre));
  if (entree.cap === 'avant') e.equilibre -= R.correctionManual * dt;
  if (entree.cap === 'arriere') e.equilibre += R.correctionManual * dt;
  if (Math.abs(e.equilibre) >= 1) chute(e);
  else if (!entree.tenu) {
    e.phase = 'sol';
    // un manual trop court ne compte pas (sinon taper sur Trick au sol rapporterait des points)
    if (e.tempsManual < R.manualMin) e.combo.elements.pop();
    banque(e);
  }
}

export function majSol(e: EtatTricks, entree: EntreeTricks, dt: number): void {
  if (e.phase === 'manual') return majManual(e, entree, dt);
  if (e.phase === 'grind') {
    prolonge(e.combo, R.pointsGrindParSeconde * dt);
    return;
  }
  if (e.phase !== 'sol') return;
  if (entree.appui) return commenceManual(e);
  if (e.attenteBanque === null) return;
  e.attenteBanque -= dt;
  if (e.attenteBanque <= 0) banque(e);
}

/** Fin de chute : on peut rejouer. */
export function releve(e: EtatTricks): void {
  e.phase = 'sol';
  e.equilibre = 0;
}
