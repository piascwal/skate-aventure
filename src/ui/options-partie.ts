/* Ce qui change d'une partie à l'autre : l'histoire (stats complètes, sans missions), l'arcade (planche, stats et missions du
   personnage) ; à plusieurs, le personnage et le temps réel. */
import { surSaPlanche } from '../jeu/boutique';
import { acquisVide } from '../jeu/missions/types';
import { autrePerso, persoDe } from '../jeu/persos';
import { type Perso } from '../jeu/persos/types';
import { STATS_PLEINES, talentsDe } from '../jeu/progression';
import { type Preferences } from './preferences';
import { type Sauvegarde, articlesDe, progressionDe } from './sauvegarde';
import { type OptionsSession } from './session';

/** Le personnage sur la planche qu'il s'est choisie à la boutique. */
export const persoEquipe = (s: Sauvegarde, id: string): Perso =>
  surSaPlanche(persoDe(id), progressionDe(s, id).planche, articlesDe(s, id));

/** Dans l'histoire : le rider choisi, l'autre qui le filme, et toutes les stats dès le début. */
export const optionsHistoire = (s: Sauvegarde, prefs: Preferences): OptionsSession => ({
  perso: persoEquipe(s, prefs.rider),
  filmeur: persoEquipe(s, autrePerso(prefs.rider).id),
  talents: talentsDe(STATS_PLEINES),
});

/** En arcade : la planche, les stats et les missions du personnage choisi. */
export function optionsArcade(s: Sauvegarde, n: number, prefs: Preferences): OptionsSession {
  const p = progressionDe(s, prefs.arcade);
  return {
    perso: persoEquipe(s, prefs.arcade),
    filmeur: persoEquipe(s, autrePerso(prefs.arcade).id),
    talents: talentsDe(p.stats),
    acquis: p.acquis[n] ?? acquisVide(),
  };
}

/** À plusieurs : mêmes talents pour tous, et un chrono qui suit le temps réel à partir de maintenant. */
export function optionsCourse(prefs: Preferences): OptionsSession {
  const debut = performance.now();
  return { perso: persoDe(prefs.perso), horloge: () => (performance.now() - debut) / 1000 };
}
