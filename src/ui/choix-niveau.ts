/* « Jouer » : le choix du niveau, avec ses missions. Une rangée de numéros (missions réussies dessous), et, pour
   le niveau choisi, son nom, le record et la liste de ce qu'il reste à faire. Derrière, le niveau lui-même. */
import { ficheDe, milliers, missionsDe } from '../jeu/missions/liste';
import { type Acquis, type IdMission, type Mission, acquisVide } from '../jeu/missions/types';
import { NIVEAUX } from '../jeu/niveaux';
import { type Niveau } from '../jeu/niveaux/types';
import { bouton, el } from './dom';
import { type Progression } from './preferences';

export interface ActionsChoix {
  /** un autre niveau est choisi : le montrer derrière le menu */
  montre: (niveau: Niveau) => void;
  jouer: (n: number) => void;
  /** revoir la scène d'avant le niveau (absent si l'histoire est coupée) */
  scene: ((n: number) => void) | null;
  stats: () => void;
  retour: () => void;
}

/** Une ligne par mission, cochée ou non, puis les points de stats trouvés. */
export function listeMissions(
  missions: readonly Mission[],
  faites: ReadonlySet<IdMission>,
  stats: [number, number],
): HTMLElement {
  const ligne = (texte: string, fait: boolean) =>
    el('div', { class: `mission${fait ? ' faite' : ''}` }, el('i', {}), el('span', {}, texte));
  return el(
    'div',
    { class: 'missions' },
    ...missions.map((m) => ligne(m.texte, faites.has(m.id))),
    stats[1] > 0 && ligne(`Points de stats ${stats[0]}/${stats[1]}`, stats[0] >= stats[1]),
  );
}

const acquisDe = (p: Progression, n: number): Acquis => p.acquis[n] ?? acquisVide();

function entete(p: Progression, n: Niveau): HTMLElement {
  const record = p.records[n.numero];
  const rang = p.rangs[n.numero];
  const detail = record === undefined ? '' : `Record ${milliers(record)}${rang ? ` · Rang ${rang}` : ''}`;
  return el(
    'div',
    { class: 'entete-niveau' },
    el('h2', { class: 'sous-titre' }, `${n.numero}. ${n.nom}`),
    el('span', { class: 'discret' }, detail),
  );
}

export function menuChoixNiveau(p: Progression, depart: number, a: ActionsChoix): HTMLElement {
  const niveaux = NIVEAUX.map((creer) => creer());
  const panneau = el('div', { class: 'panneau choix-missions' });
  const numero = (n: Niveau, choisi: boolean) => {
    const total = missionsDe(n).length;
    const faites = acquisDe(p, n.numero).missions.length;
    const b = bouton(String(n.numero), () => choisit(n.numero), `bouton numero${choisi ? ' choisi' : ''}`);
    b.setAttribute('aria-label', `${n.nom}, ${faites} missions sur ${total}`);
    b.append(el('span', { class: 'compte' }, `${faites}/${total}`));
    return b;
  };
  const choisit = (choix: number) => {
    const n = niveaux[choix - 1] ?? niveaux[0]!;
    const acquis = acquisDe(p, n.numero);
    const faites = new Set(acquis.missions);
    const dejaFini = p.rangs[n.numero] !== undefined;
    panneau.replaceChildren(
      el('div', { class: 'numeros' }, ...niveaux.map((x) => numero(x, x === n))),
      entete(p, n),
      listeMissions(missionsDe(n, faites), faites, [acquis.stats.length, ficheDe(n)?.stats.length ?? 0]),
      el(
        'div',
        { class: 'rangee' },
        bouton('Retour', a.retour),
        bouton(p.libres ? `Stats +${p.libres}` : 'Stats', a.stats),
        dejaFini && a.scene && bouton('Histoire', () => a.scene?.(n.numero)),
        bouton('Jouer', () => a.jouer(n.numero), 'bouton principal'),
      ),
    );
    a.montre(n);
  };
  choisit(depart);
  return el('div', { class: 'ecran-menu voile leger' }, panneau);
}
