/* Murs où l'on roule (tracés `mur` : bouts fermés d'une arène) : ils relancent le run dans l'autre sens sans
   casser le combo. On y arrive en l'air, ou en roulant contre le mur du bout : c'est un wall ride, et le combo
   attend. Saut pousse alors du mur vers l'autre côté ; haut y pose la main (handplant), et lâcher le haut
   repousse aussi. Sans rien faire, on redescend, avec le temps de repartir en manual. */
import { normaleA, tangenteA } from './geometrie/trace';
import { HANDPLANT } from './handplant';
import { type Terrain, traceDe } from './physique/corps';
import { PHYSIQUE as P, TRICKS as R } from './reglages';
import { type Skateur } from './skateur';
import { ajoute } from './tricks/combo';
import { decolle } from './tricks/figures';

export interface AuMur {
  /** côté opposé au mur : celui où il renvoie */
  loin: 1 | -1;
  /** vitesse en arrivant : on la retrouve en repartant */
  elan: number;
  /** la figure est comptée : on est en wall ride (et pas seulement en train de monter une rampe) */
  ride: boolean;
}

export const WALLRIDE = { id: 'wallride', nom: 'WALL RIDE', anim: 'p8_sk_wallride' } as const;

function compteWallride(sk: Skateur, m: AuMur): void {
  if (m.ride) return;
  m.ride = true;
  ajoute(sk.tricks.combo, WALLRIDE.id, WALLRIDE.nom, R.pointsWallride * sk.talents.points);
  sk.tricks.evenements.push({ type: 'trick', nom: WALLRIDE.nom });
}

/** Après chaque pas au sol : est-on sur un mur ? Le combo en attente y est gardé. */
export function suitMur(sk: Skateur, terrain: Terrain, venuDeLAir = false): void {
  const sol = sk.corps.sol;
  if (!sol) return;
  if (sk.chute > 0) {
    sk.mur = null;
    return;
  }
  const t = traceDe(terrain, sol.trace);
  const pente = tangenteA(t, sol.s).y;
  if (!t.mur || Math.abs(pente) < P.sinusMur) {
    sk.mur = null;
    return;
  }
  const m = (sk.mur ??= {
    loin: normaleA(t, sol.s).x > 0 ? 1 : -1,
    elan: Math.abs(sol.vitesse),
    ride: false,
  });
  const monte = -pente * sol.vitesse >= P.vitesseWallride;
  if (monte && (venuDeLAir || t.ferme)) compteWallride(sk, m);
  const tricks = sk.tricks;
  if (tricks.phase === 'sol' && tricks.combo.elements.length) tricks.attenteBanque = R.fenetreManual;
}

/** Repoussé du mur : on repart de l'autre côté avec l'élan qu'on avait, et le combo continue. */
export function repousse(sk: Skateur): void {
  const m = sk.mur;
  if (!m) return;
  compteWallride(sk, m);
  const c = sk.corps;
  const trace = c.sol?.trace ?? c.rentree?.trace;
  const s = c.sol?.s ?? c.rentree?.s ?? 0;
  c.ignore = trace === undefined ? null : { trace, s, temps: P.delaiRecollage };
  c.sol = null;
  c.rentree = null;
  c.x += m.loin * 2;
  c.vx = m.loin * Math.min(P.renvoiMax, Math.max(P.renvoiMin, m.elan));
  c.vy = -P.sautDuMur * sk.talents.ollie;
  c.sens = m.loin;
  sk.tricks.attenteBanque = null;
  sk.mur = null;
}

/** En wall ride, joystick vers le haut : la main sur le mur, la tête en bas. Vrai s'il commence. */
export function poseLaMain(sk: Skateur, demande: boolean): boolean {
  if (!demande || !sk.mur?.ride || !sk.corps.sol || sk.chute > 0) return false;
  const { trace, s } = sk.corps.sol;
  sk.corps.ignore = { trace, s, temps: P.delaiRecollage };
  sk.corps.sol = null;
  sk.charge = null;
  const t = sk.tricks;
  t.attenteBanque = null;
  decolle(t);
  sk.handplant = Number.EPSILON;
  sk.handplantFait = true;
  t.equilibre = t.combo.elements.length % 2 ? 0.08 : -0.08;
  ajoute(t.combo, HANDPLANT.id, HANDPLANT.nom, R.pointsHandplant * sk.talents.points);
  t.evenements.push({ type: 'trick', nom: HANDPLANT.nom });
  return true;
}
