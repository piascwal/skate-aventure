/* Le choix du niveau. En colonne, les lieux (vignette et nom) ; à côté, celui qui est choisi et un seul gros bouton.
   En arcade s'y ajoutent les défis du personnage, réussis et à faire ; dans l'histoire, seulement où l'on en est. */
import { ficheDe, milliers, missionsDe } from '../jeu/missions/liste';
import { type Acquis, type IdMission, type Mission, acquisVide } from '../jeu/missions/types';
import { NIVEAUX } from '../jeu/niveaux';
import { type Niveau } from '../jeu/niveaux/types';
import { bouton, el } from './dom';
import { type Progression, type Resultats } from './sauvegarde';

export interface ActionsChoix {
  /** un autre niveau est choisi : le montrer derrière le menu */
  montre: (niveau: Niveau) => void;
  jouer: (n: number) => void;
  vignette: (niveau: Niveau) => HTMLElement;
  /** dans l'histoire ; en arcade, on vient d'en sortir */
  boutique: (() => void) | null;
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

/** Acquis du personnage par niveau ; null dans l'histoire, qui n'a pas de missions. */
type Missions = Progression['acquis'] | null;

const acquisDe = (m: Progression['acquis'], n: Niveau): Acquis => m[n.numero] ?? acquisVide();

/** Au bout de la ligne : les défis réussis en arcade, le meilleur rang dans l'histoire. */
function compte(r: Resultats, m: Missions, n: Niveau): { texte: string; complet: boolean; dit: string } {
  if (!m) {
    const rang = r.rangs[n.numero];
    return { texte: rang ?? '', complet: rang === 'S', dit: rang ? `rang ${rang}` : 'à faire' };
  }
  const faites = acquisDe(m, n).missions.length;
  const total = missionsDe(n).length;
  return { texte: `${faites}/${total}`, complet: faites >= total, dit: `${faites} défis sur ${total}` };
}

/** Une ligne de la colonne : le lieu en image, son nom, et où l'on en est. */
function tuile(r: Resultats, m: Missions, n: Niveau, image: HTMLElement, choisi: boolean): HTMLButtonElement {
  const b = el('button', { class: `tuile${choisi ? ' choisi' : ''}`, type: 'button' });
  const { texte, complet, dit } = compte(r, m, n);
  b.append(
    image,
    el('span', { class: 'nom' }, n.nom),
    el('span', { class: `compte${complet ? ' complet' : ''}` }, texte),
  );
  b.setAttribute('aria-label', `${n.nom}, ${dit}`);
  if (choisi) b.setAttribute('aria-current', 'true');
  return b;
}

function defis(m: Progression['acquis'], n: Niveau): HTMLElement {
  const acquis = acquisDe(m, n);
  const faites = new Set(acquis.missions);
  return listeMissions(missionsDe(n, faites), faites, [acquis.stats.length, ficheDe(n)?.stats.length ?? 0]);
}

/** Le niveau choisi : son nom, le record, les défis en arcade, et Jouer. */
function detail(r: Resultats, m: Missions, n: Niveau, a: ActionsChoix): HTMLElement {
  const record = r.records[n.numero];
  const rang = r.rangs[n.numero];
  return el(
    'div',
    { class: 'panneau detail' },
    el('h2', { class: 'sous-titre' }, n.nom),
    record !== undefined &&
      el('div', { class: 'discret' }, `Record ${milliers(record)}${rang ? ` · Rang ${rang}` : ''}`),
    m && defis(m, n),
    el(
      'div',
      { class: 'rangee' },
      bouton('Retour', a.retour),
      a.boutique && bouton('Boutique', a.boutique),
      bouton('Jouer', () => a.jouer(n.numero), 'bouton principal'),
    ),
  );
}

export function menuChoixNiveau(r: Resultats, m: Missions, depart: number, a: ActionsChoix): HTMLElement {
  const niveaux = NIVEAUX.map((creer) => creer());
  const choix = el('div', { class: 'choix' });
  const choisit = (n: Niveau) => {
    const tuiles = niveaux.map((x) => {
      const t = tuile(r, m, x, a.vignette(x), x === n);
      t.addEventListener('click', () => choisit(x));
      return t;
    });
    choix.replaceChildren(el('div', { class: 'lieux' }, ...tuiles), detail(r, m, n, a));
    a.montre(n);
  };
  choisit(niveaux[depart - 1] ?? niveaux[0]!);
  return el('div', { class: 'ecran-menu voile leger' }, choix);
}
