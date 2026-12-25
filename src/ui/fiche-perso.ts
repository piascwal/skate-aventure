/* Arcade : le personnage choisi, avant de jouer. Sa planche (celles qu'il a, celles qui restent à trouver et où), ses stats,
   et Jouer, qui mène au choix du niveau. */
import { type PlancheAuChoix, planchesDe, surSaPlanche } from '../jeu/missions/planches-trouvees';
import { NIVEAUX } from '../jeu/niveaux';
import { type Perso } from '../jeu/persos/types';
import { type Ressources } from '../moteur/banque';
import { plancheAuMur } from '../rendu/planche-code';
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
  b.append(plancheAuMur(c.planche, 'couchee', c.cachee !== null));
  b.setAttribute('aria-label', c.cachee === null ? `Planche ${c.planche.nom}` : `Cachée : ${c.cachee}`);
  b.setAttribute('aria-pressed', String(choisie));
  b.addEventListener('click', touche);
  return b;
}

/** Celle qu'on touche en grand, au mur ; à côté, toutes les planches en grille, et le nom de la sienne ou le lieu où se
    cache celle qu'on touche. */
function choixPlanche(perso: Perso, p: Progression, enregistre: () => void) {
  const niveaux = NIVEAUX.map((creer) => creer());
  const planches = planchesDe(perso, p.acquis, niveaux);
  const mur = el('div', { class: 'mur-planche' });
  const zone = el('div', { class: 'choix-planche' });
  const dessine = (cachee: PlancheAuChoix | null) => {
    const { planche } = surSaPlanche(perso, p.planche, planches);
    const touche = (c: PlancheAuChoix) => {
      if (c.cachee === null) {
        p.planche = c.planche.id;
        enregistre();
      }
      dessine(c.cachee === null ? null : c);
    };
    const enGrand = plancheAuMur(cachee?.planche ?? planche, 'debout', cachee !== null);
    mur.replaceChildren(enGrand);
    zone.replaceChildren(
      el(
        'div',
        { class: 'planches' },
        ...planches.map((c) => casePlanche(c, c.planche.id === planche.id, () => touche(c))),
      ),
      el('div', { class: 'nom-planche' }, cachee ? `Cachée : ${cachee.cachee}` : `Planche ${planche.nom}`),
    );
  };
  dessine(null);
  return { mur, zone };
}

export function ouvreFichePerso(perso: Perso, p: Progression, res: Ressources, a: ActionsFiche): void {
  const choix = choixPlanche(perso, p, a.enregistre);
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
        choix.mur,
        el(
          'div',
          { class: 'colonne' },
          choix.zone,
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
