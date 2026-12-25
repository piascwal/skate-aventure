/* Arcade : le personnage choisi, avant de jouer. Sa planche (celles qu'il a, celles qui restent à trouver et où), ses stats,
   et Jouer, qui mène au choix du niveau. */
import { type PlancheAuChoix, planchesDe, surSaPlanche } from '../jeu/missions/planches-trouvees';
import { NIVEAUX } from '../jeu/niveaux';
import { type Perso } from '../jeu/persos/types';
import { type Ressources } from '../moteur/banque';
import { plancheDeFace } from '../rendu/planche-code';
import { bouton, el } from './dom';
import { type Progression } from './sauvegarde';
import { vignettePerso } from './vignette-perso';

export interface ActionsFiche {
  montre: (ecran: HTMLElement) => void;
  enregistre: () => void;
  stats: () => void;
  jouer: () => void;
  retour: () => void;
}

function casePlanche(c: PlancheAuChoix, choisie: boolean, touche: () => void): HTMLElement {
  const b = el('button', { class: `planche${choisie ? ' choisi' : ''}`, type: 'button' });
  b.append(plancheDeFace(c.planche, c.cachee !== null));
  b.setAttribute('aria-label', c.cachee === null ? `Planche ${c.planche.nom}` : `Cachée : ${c.cachee}`);
  b.setAttribute('aria-pressed', String(choisie));
  b.addEventListener('click', touche);
  return b;
}

/** Les planches en grille, et dessous le nom de la sienne, ou le lieu où se cache celle qu'on touche. */
function choixPlanche(perso: Perso, p: Progression, enregistre: () => void): HTMLElement {
  const niveaux = NIVEAUX.map((creer) => creer());
  const planches = planchesDe(perso, p.acquis, niveaux);
  const zone = el('div', { class: 'choix-planche' });
  const dessine = (cachee: string | null) => {
    const { planche } = surSaPlanche(perso, p.planche, planches);
    const touche = (c: PlancheAuChoix) => {
      if (c.cachee === null) {
        p.planche = c.planche.id;
        enregistre();
      }
      dessine(c.cachee);
    };
    zone.replaceChildren(
      el(
        'div',
        { class: 'planches' },
        ...planches.map((c) => casePlanche(c, c.planche.id === planche.id, () => touche(c))),
      ),
      el('div', { class: 'nom-planche' }, cachee ? `Cachée : ${cachee}` : `Planche ${planche.nom}`),
    );
  };
  dessine(null);
  return zone;
}

export function ouvreFichePerso(perso: Perso, p: Progression, res: Ressources, a: ActionsFiche): void {
  a.montre(
    el(
      'div',
      { class: 'ecran-menu voile' },
      el(
        'div',
        { class: 'panneau large fiche-perso' },
        el(
          'div',
          { class: 'colonne' },
          el('h2', { class: 'sous-titre' }, perso.nom),
          vignettePerso(res, perso),
        ),
        el(
          'div',
          { class: 'colonne' },
          choixPlanche(perso, p, a.enregistre),
          el(
            'div',
            { class: 'rangee' },
            bouton('Retour', a.retour),
            bouton(p.libres ? `Stats +${p.libres}` : 'Stats', a.stats),
          ),
          bouton('Jouer', a.jouer, 'bouton principal'),
        ),
      ),
    ),
  );
}
