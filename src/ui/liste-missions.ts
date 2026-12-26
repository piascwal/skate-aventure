/* Les missions en quelques lignes cochées, à côté du menu de pause. (Au choix du niveau : `defis.ts`.) */
import { type IdMission, type Mission } from '../jeu/missions/types';
import { el } from './dom';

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
