/* Sauts spéciaux (gaps) : un passage nommé du niveau, franchi d'un seul saut (par-dessus un escalier, une
   funbox, un trou, ou d'un quarter vers le quai d'en face). Il compte comme une figure du combo. */
import { type Gap } from './niveaux/types';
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
    ) ?? null
  );
}

/** Compte le gap dans le combo (qui s'encaisse ensuite comme après une figure). */
export function compteGap(sk: Skateur, g: Gap): void {
  const t = sk.tricks;
  ajoute(t.combo, `gap-${g.nom}`, g.nom, g.points * sk.talents.points);
  t.evenements.push({ type: 'trick', nom: g.nom });
  if (t.phase === 'sol' && t.attenteBanque === null) t.attenteBanque = TRICKS.fenetreManual;
}
