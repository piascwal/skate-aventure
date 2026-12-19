/* Écran Progression : MAT gagne des points en finissant les niveaux ; on les répartit entre ses quatre
   stats. Une rangée par stat, des crans pleins ou vides, un bouton + . */
import { STATS, STAT_MAX, depense } from '../jeu/progression';
import { bouton, el } from './dom';
import { type Progression, enregistreProgression } from './preferences';

function crans(n: number): HTMLElement {
  return el(
    'span',
    { class: 'crans' },
    ...Array.from({ length: STAT_MAX }, (_, i) => el('i', { class: i < n ? 'plein' : '' })),
  );
}

export function menuProgres(p: Progression, gagnes: number, continuer: () => void): HTMLElement {
  const panneau = el('div', { class: 'panneau large' });
  const dessine = () => {
    const titre = el('h2', { class: 'sous-titre' }, 'Progression');
    const points = el('div', { class: 'points-libres' }, p.libres ? `+${p.libres}` : '');
    const lignes = STATS.map((s) => {
      const plus = bouton('+', () => {
        if (depense(p.stats, p.libres, s.id)) p.libres--;
        enregistreProgression(p);
        dessine();
      });
      plus.disabled = !p.libres || p.stats[s.id] >= STAT_MAX;
      return el('div', { class: 'ligne-stat' }, el('span', {}, s.nom), crans(p.stats[s.id]), plus);
    });
    const suite = bouton('Continuer', continuer, 'bouton principal');
    panneau.replaceChildren(
      el(
        'div',
        { class: 'colonne' },
        titre,
        el('div', { class: 'gain' }, gagnes > 0 ? `+${gagnes} points` : ''),
        points,
        suite,
      ),
      el('div', { class: 'colonne' }, el('div', { class: 'stats' }, ...lignes)),
    );
  };
  dessine();
  return el('div', { class: 'ecran-menu voile' }, panneau);
}
