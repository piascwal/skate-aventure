/* Ce qui change d'une partie à l'autre : en solo, le rider choisi, les talents et les missions ; à plusieurs, le personnage et
   le temps réel. */
import { acquisVide } from '../jeu/missions/types';
import { autrePerso, persoDe } from '../jeu/persos';
import { talentsDe } from '../jeu/progression';
import { type Preferences, type Progression } from './preferences';
import { type OptionsSession } from './session';

/** En solo : le rider choisi, l'autre qui le filme, les talents du joueur, et les missions qu'il a déjà réussies sur ce niveau. */
export const optionsSolo = (p: Progression, n: number, prefs: Preferences): OptionsSession => ({
  perso: persoDe(prefs.rider),
  filmeur: autrePerso(prefs.rider),
  talents: talentsDe(p.stats),
  acquis: p.acquis[n] ?? acquisVide(),
});

/** À plusieurs : mêmes talents pour tous, et un chrono qui suit le temps réel à partir de maintenant. */
export function optionsCourse(prefs: Preferences): OptionsSession {
  const debut = performance.now();
  return { perso: persoDe(prefs.perso), horloge: () => (performance.now() - debut) / 1000 };
}
