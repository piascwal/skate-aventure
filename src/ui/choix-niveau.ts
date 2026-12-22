/* « Jouer » : l'histoire, niveau par niveau. En colonne, les lieux (vignette et nom) ; à côté, celui qui est choisi,
   avec ses défis réussis et à faire, et un seul gros bouton. */
import { ficheDe, milliers, missionsDe } from '../jeu/missions/liste';
import { type Acquis, type IdMission, type Mission, acquisVide } from '../jeu/missions/types';
import { NIVEAUX } from '../jeu/niveaux';
import { type Niveau } from '../jeu/niveaux/types';
import { bouton, el } from './dom';
import { type Progression } from './preferences';

export interface ActionsChoix {
  /** un autre niveau est choisi : le montrer derrière le menu */
  montre: (niveau: Niveau) => void;
  /** la vidéo du niveau, puis le niveau */
  jouer: (n: number) => void;
  vignette: (niveau: Niveau) => HTMLElement;
  stats: () => void;
  retour: () => void;
}

/** Défis affichés côte à côte, pour que la liste entière tienne à côté de la colonne des lieux. */
const LIGNES: readonly (readonly IdMission[])[] = [
  ['score1', 'score2', 'score3'],
  ['combo', 'chrono'],
  ['lettres', 'planche'],
  ['grab'],
  ['passage'],
];

/** Les défis, cochés ou non (« Score : 26 000 », puis les paliers suivants seuls), et les points de stats trouvés. */
export function listeMissions(
  missions: readonly Mission[],
  faites: ReadonlySet<IdMission>,
  stats: [number, number],
): HTMLElement {
  const defi = (texte: string, fait: boolean) =>
    el('div', { class: `mission${fait ? ' faite' : ''}` }, el('i', {}), el('span', {}, texte));
  const court = (m: Mission) =>
    m.id === 'score2' || m.id === 'score3' ? m.texte.replace(/^.*: /, '') : m.texte;
  const lignes = LIGNES.map((ids) =>
    missions.filter((m) => ids.includes(m.id)).map((m) => defi(court(m), faites.has(m.id))),
  );
  if (stats[1] > 0) lignes.at(-1)?.push(defi(`Stats ${stats[0]}/${stats[1]}`, stats[0] >= stats[1]));
  return el('div', { class: 'missions' }, ...lignes.map((l) => el('div', { class: 'ligne-defis' }, ...l)));
}

const acquisDe = (p: Progression, n: number): Acquis => p.acquis[n] ?? acquisVide();

/** Une ligne de la colonne : le lieu en image, son nom, le rang obtenu et les défis réussis. */
function tuile(p: Progression, n: Niveau, image: HTMLElement, choisi: boolean, choisit: () => void) {
  const b = el('button', { class: `tuile${choisi ? ' choisi' : ''}`, type: 'button' });
  const faites = acquisDe(p, n.numero).missions.length;
  const total = missionsDe(n).length;
  const complet = faites >= total ? ' complet' : '';
  b.append(
    image,
    el('span', { class: 'nom' }, n.nom),
    el('span', { class: `compte${complet}` }, `${faites}/${total}`),
  );
  b.setAttribute('aria-label', `${n.nom}, ${faites} défis sur ${total}`);
  if (choisi) b.setAttribute('aria-current', 'true');
  b.addEventListener('click', choisit);
  return b;
}

/** Le niveau choisi : son nom, le record, les défis réussis et à faire, et Jouer. */
function detail(p: Progression, n: Niveau, a: ActionsChoix): HTMLElement {
  const record = p.records[n.numero];
  const rang = p.rangs[n.numero];
  const acquis = acquisDe(p, n.numero);
  const faites = new Set(acquis.missions);
  return el(
    'div',
    { class: 'panneau detail' },
    el('h2', { class: 'sous-titre' }, n.nom),
    record !== undefined &&
      el('div', { class: 'discret' }, `Record ${milliers(record)}${rang ? ` · Rang ${rang}` : ''}`),
    listeMissions(missionsDe(n, faites), faites, [acquis.stats.length, ficheDe(n)?.stats.length ?? 0]),
    el(
      'div',
      { class: 'rangee' },
      bouton('Retour', a.retour),
      bouton(p.libres ? `Stats +${p.libres}` : 'Stats', a.stats),
      bouton('Jouer', () => a.jouer(n.numero), 'bouton principal'),
    ),
  );
}

export function menuChoixNiveau(p: Progression, depart: number, a: ActionsChoix): HTMLElement {
  const niveaux = NIVEAUX.map((creer) => creer());
  const choix = el('div', { class: 'choix' });
  const choisit = (n: Niveau) => {
    const tuiles = niveaux.map((x) => tuile(p, x, a.vignette(x), x === n, () => choisit(x)));
    choix.replaceChildren(el('div', { class: 'lieux' }, ...tuiles), detail(p, n, a));
    a.montre(n);
  };
  choisit(niveaux[depart - 1] ?? niveaux[0]!);
  return el('div', { class: 'ecran-menu voile leger' }, choix);
}
