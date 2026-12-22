/* Sauts spéciaux (gaps) : un passage nommé du niveau, franchi d'un seul saut (par-dessus un escalier, une
   funbox, un trou, ou d'un quarter vers le quai d'en face). Il compte comme une figure du combo. */
import { type Gap } from './niveaux/types';
import { type Terrain, traceDe } from './physique/corps';
import { TRICKS } from './reglages';
import { type Skateur } from './skateur';
import { ajoute } from './tricks/combo';

/** on doit décoller au plus à cette distance avant le début du gap */
const ELAN_MAX = 900;

/** Le gap franchi par un saut, s'il y en a un : décollé avant x0, posé après x1, sur le bon tracé. */
export function gapFranchi(gaps: readonly Gap[], depart: number, arrivee: number, trace: number): Gap | null {
  return (
    gaps.find(
      (g) =>
        depart <= g.x0 &&
        depart >= g.x0 - ELAN_MAX &&
        arrivee >= g.x1 &&
        (g.vers === undefined || g.vers === trace),
    ) ??
    // un transfert se prend aussi dans l'autre sens
    gaps.find((g) => g.deuxSens && depart >= g.x1 && depart <= g.x1 + ELAN_MAX && arrivee <= g.x0) ??
    null
  );
}

/** Compte le gap dans le combo (qui s'encaisse ensuite comme après une figure). */
export function compteGap(sk: Skateur, g: Gap): void {
  const t = sk.tricks;
  ajoute(t.combo, `gap-${g.nom}`, g.nom, g.points * sk.talents.points);
  t.evenements.push({ type: 'trick', nom: g.nom });
  if (t.phase === 'sol' && t.attenteBanque === null) t.attenteBanque = TRICKS.fenetreManual;
}

/** Looping en cours : on l'a pris par le bas, il compte si l'on en ressort sans avoir quitté la piste. */
export interface SuiviLooping {
  trace: number;
  /** abscisse de sortie du looping sur le tracé */
  sortie: number;
}

export const LOOPING = { nom: 'LOOPING', points: 500 } as const;
/** marge d'entrée : on doit être au pied du looping, en avançant */
const ENTREE_LOOPING = 60;

/** Suit le looping : renvoie le nouvel état, et vrai s'il vient d'être bouclé. */
export function suitLooping(
  sk: Skateur,
  terrain: Terrain,
  suivi: SuiviLooping | null,
): [SuiviLooping | null, boolean] {
  const sol = sk.corps.sol;
  if (!sol || sk.chute > 0) return [null, false];
  if (suivi) {
    if (sol.trace !== suivi.trace) return [null, false];
    return sol.s >= suivi.sortie ? [null, true] : [suivi, false];
  }
  if (sol.vitesse <= 0) return [null, false];
  const t = traceDe(terrain, sol.trace);
  for (const [i0, i1] of t.boucles) {
    const s0 = t.cumul[i0] ?? 0;
    if (sol.s >= s0 && sol.s <= s0 + ENTREE_LOOPING)
      return [{ trace: t.id, sortie: t.cumul[i1] ?? 0 }, false];
  }
  return [null, false];
}

/** Compte le looping comme une figure du combo (en manual, il multiplie). */
export function compteLooping(sk: Skateur): void {
  compteGap(sk, { nom: LOOPING.nom, points: LOOPING.points, x0: 0, x1: 0 });
}
