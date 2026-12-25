/* Ce qui change d'une partie à l'autre : l'histoire (stats complètes, sans missions), l'arcade (planche, stats et missions du
   personnage) ; à plusieurs, le personnage et le temps réel. */
import { planchesDe, surSaPlanche } from '../jeu/missions/planches-trouvees';
import { acquisVide } from '../jeu/missions/types';
import { NIVEAUX } from '../jeu/niveaux';
import { autrePerso, persoDe } from '../jeu/persos';
import { type Perso } from '../jeu/persos/types';
import { STATS_PLEINES, talentsDe } from '../jeu/progression';
import { type Preferences } from './preferences';
import { type Progression } from './sauvegarde';
import { type OptionsSession } from './session';

/** Dans l'histoire : le rider choisi, l'autre qui le filme, et toutes les stats dès le début. */
export const optionsHistoire = (prefs: Preferences): OptionsSession => ({
  perso: persoDe(prefs.rider),
  filmeur: autrePerso(prefs.rider),
  talents: talentsDe(STATS_PLEINES),
});

/** Le personnage choisi en arcade, sur la planche choisie. */
export function persoArcade(p: Progression, prefs: Preferences): Perso {
  const perso = persoDe(prefs.arcade);
  const niveaux = NIVEAUX.map((creer) => creer());
  return surSaPlanche(perso, p.planche, planchesDe(perso, p.acquis, niveaux));
}

/** En arcade : la planche, les stats et les missions du personnage choisi. */
export const optionsArcade = (p: Progression, n: number, prefs: Preferences): OptionsSession => ({
  perso: persoArcade(p, prefs),
  filmeur: autrePerso(prefs.arcade),
  talents: talentsDe(p.stats),
  acquis: p.acquis[n] ?? acquisVide(),
});

/** À plusieurs : mêmes talents pour tous, et un chrono qui suit le temps réel à partir de maintenant. */
export function optionsCourse(prefs: Preferences): OptionsSession {
  const debut = performance.now();
  return { perso: persoDe(prefs.perso), horloge: () => (performance.now() - debut) / 1000 };
}
