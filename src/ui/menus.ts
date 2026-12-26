/* Écrans de menu : titre, pause, résultat de fin de niveau. Une action principale par écran. */
import { textePixel } from './texte-pixel';
import { type Contest, classementDe } from '../jeu/contest';
import { type Suivi, pointsTrouves } from '../jeu/missions/suivi';
import { type Partie, type bilan } from '../jeu/partie';
import { appPleinEcran } from '../moteur/application';
import { chrono } from '../rendu/hud';
import { listeMissions } from './liste-missions';
import { bouton, boutonIcone, el, urlIcone } from './dom';
import { boutonInstaller, etatHorsLigne } from './installer';
import { basculePleinEcran } from './reglages';

export interface ActionsTitre {
  histoire: () => void;
  arcade: () => void;
  plusieurs: () => void;
  reglages: () => void;
}

/** Écran titre : les deux modes, bien séparés, puis le reste en petit. */
export function menuTitre(a: ActionsTitre) {
  return el(
    'div',
    { class: 'ecran-menu' },
    el(
      'div',
      { class: 'panneau' },
      el('h1', { class: 'titre' }, 'SKATE', el('br'), 'AND SON'),
      el(
        'div',
        { class: 'rangee modes' },
        bouton('Histoire', a.histoire, 'bouton principal'),
        bouton('Arcade', a.arcade, 'bouton principal'),
      ),
      boutonInstaller(),
      el(
        'div',
        { class: 'rangee' },
        boutonIcone(urlIcone('joueurs'), 'À plusieurs', a.plusieurs),
        boutonIcone(urlIcone('reglages'), 'Réglages', a.reglages),
        !appPleinEcran() && boutonIcone(urlIcone('plein-ecran'), 'Plein écran', basculePleinEcran),
      ),
    ),
    etatHorsLigne(),
    el('div', { class: 'version' }, `v${__VERSION__}`),
  );
}

export interface AccesBoutique {
  /** planches débloquées à y dévoiler */
  nouveautes: number;
  ouvre: () => void;
}

/** Il se remarque quand une planche attend d'être dévoilée. */
const boutonBoutique = ({ nouveautes, ouvre }: AccesBoutique): HTMLButtonElement =>
  bouton(
    nouveautes ? `Boutique +${nouveautes}` : 'Boutique',
    ouvre,
    nouveautes ? 'bouton nouveaute' : 'bouton',
  );

/** Pause ; en arcade, les missions du niveau sont à côté des boutons. */
export function menuPause(
  reprendre: () => void,
  reglages: () => void,
  quitter: () => void,
  suivi: Suivi | null = null,
  boutique: AccesBoutique | null = null,
): HTMLElement {
  return el(
    'div',
    { class: 'ecran-menu voile' },
    el(
      'div',
      { class: `panneau${suivi ? ' large' : ''}` },
      el(
        'div',
        { class: 'colonne' },
        el('h2', { class: 'sous-titre' }, 'Pause'),
        bouton('Reprendre', reprendre, 'bouton principal'),
        el(
          'div',
          { class: 'rangee' },
          boutique && boutonBoutique(boutique),
          bouton('Réglages', reglages),
          bouton('Quitter', quitter),
        ),
      ),
      suivi && listeMissions(suivi.missions, suivi.faites, pointsTrouves(suivi)),
    ),
    el('div', { class: 'version' }, `v${__VERSION__}`),
  );
}

export interface Resultat {
  niveau: string;
  rang: string;
  score: number;
  /** skate coins ramassés, et les points qu'ils donnent */
  jetons: number;
  pointsJetons: number;
  bonusTemps: number;
  temps: number;
  meilleurCombo: number;
  nomMeilleurCombo: string;
  total: number;
  record: boolean;
  /** lieu ouvert par cette partie */
  lieuOuvert?: string | null;
  /** contest : les notes du jury remplacent skate coins et temps */
  contest: Contest | null;
  /** missions réussies en tout, et pendant cette partie */
  missions: { faites: number; total: number; nouvelles: number } | null;
}

/** Le résultat d'une partie, tel que le bilan l'affiche. */
export function resultatDe(p: Partie, b: ReturnType<typeof bilan>, rang: string, record: boolean): Resultat {
  const m = p.missions;
  return {
    niveau: `${p.niveau.numero}. ${p.niveau.nom}`,
    rang,
    score: b.score,
    jetons: p.jetons,
    pointsJetons: b.jetons,
    bonusTemps: b.temps,
    temps: p.temps,
    meilleurCombo: p.meilleurCombo,
    nomMeilleurCombo: p.nomMeilleurCombo,
    total: b.total,
    record,
    contest: p.contest,
    missions: m && { faites: m.faites.size, total: m.missions.length, nouvelles: m.nouvelles.length },
  };
}

export function menuFin(
  r: Resultat,
  suivant: (() => void) | null,
  rejouer: (() => void) | null,
  quitter: () => void,
  revoir: (() => void) | null = null,
  boutique: AccesBoutique | null = null,
) {
  const lignes: [string, string][] = r.contest
    ? lignesContest(r, r.contest)
    : [
        ['Tricks', String(r.score)],
        [`${r.jetons} skate coins`, String(r.pointsJetons)],
        [`Temps ${chrono(r.temps)}`, String(r.bonusTemps)],
        ['Plus gros combo', String(r.meilleurCombo)],
        [r.record ? 'Total · record !' : 'Total', String(r.total)],
      ];
  if (r.missions) lignes.push(ligneMissions(r.missions));
  return el(
    'div',
    { class: 'ecran-menu voile' },
    el(
      'div',
      { class: `panneau large${r.contest ? ' contest' : ''}` },
      el(
        'div',
        { class: 'colonne' },
        el('h2', { class: 'sous-titre' }, r.niveau),
        el('div', { class: 'rang' }, r.rang),
        r.contest && tableauRivaux(r.contest, r.total),
        !!r.lieuOuvert && el('div', { class: 'lieu-ouvert' }, el('small', {}, 'Nouveau lieu'), r.lieuOuvert),
      ),
      actions(lignes, { suivant, rejouer, quitter, boutique }, comboDe(r.nomMeilleurCombo, revoir)),
    ),
    el('div', { class: 'version' }, `v${__VERSION__}`),
  );
}

const ligneMissions = (m: NonNullable<Resultat['missions']>): [string, string] => [
  m.nouvelles > 0 ? `Défis · +${m.nouvelles} !` : 'Défis',
  `${m.faites}/${m.total}`,
];

/** Bilan d'un contest : la note de chaque run (ou le détail d'un run unique), puis la meilleure. */
function lignesContest(r: Resultat, c: Contest): [string, string][] {
  const seul = c.notes.length === 1 ? c.notes[0] : undefined;
  const notes: [string, string][] = seul
    ? [
        ['Variété', String(seul.variete)],
        ['Combo', String(seul.combo)],
        ['Hauteur', String(seul.hauteur)],
        ['Propreté', String(seul.proprete)],
      ]
    : c.notes.map((n, i) => [`Run ${i + 1}`, `${n.total}/100`]);
  return [
    ...notes,
    [r.record ? 'Note · record !' : 'Note du jury', `${r.total}/100`],
    ['Plus gros combo', String(r.meilleurCombo)],
    ...(r.jetons ? [['Skate coins', `+${r.jetons}`] as [string, string]] : []),
  ];
}

/** Le classement du contest en solo : les rivaux et le joueur, à sa place. */
function tableauRivaux(c: Contest, note: number): HTMLElement {
  return el(
    'div',
    { class: 'tableau rivaux' },
    ...classementDe(note, c.regles.rivaux).flatMap((l, i) => {
      const classe = { class: l.joueur ? 'joueur' : '' };
      return [el('span', classe, `${i + 1}. ${l.nom}`), el('span', classe, String(l.note))];
    }),
  );
}

/** Sous la ligne du plus gros combo : le bouton qui le montre au ralenti avec son nom en entier, ou, sans
    ralenti, son nom en entier (jamais coupé). */
function comboDe(nom: string, revoir: (() => void) | null): HTMLElement | null {
  if (!nom) return null;
  if (revoir) return bouton('Revoir le combo', revoir, 'bouton revoir-combo');
  return el('span', { class: 'nom-combo' }, nom);
}

interface Boutons {
  suivant: (() => void) | null;
  rejouer: (() => void) | null;
  quitter: () => void;
  boutique: AccesBoutique | null;
}

/** Colonne de droite du bilan : tableau, puis les boutons. */
function actions(
  lignes: [string, string][],
  { suivant, rejouer, quitter, boutique }: Boutons,
  combo: HTMLElement | null,
): HTMLElement {
  // le combo s'affiche sous sa ligne, sur toute la largeur du tableau
  const cellules = lignes.flatMap(([a, b]) => [
    el('span', {}, a),
    el('span', { class: 'valeur' }, b),
    ...(a === 'Plus gros combo' && combo ? [combo] : []),
  ]);
  return el(
    'div',
    { class: 'colonne' },
    el('div', { class: 'tableau bilan' }, ...cellules),
    principal(suivant, rejouer, quitter),
    el(
      'div',
      { class: 'rangee' },
      suivant && rejouer && bouton('Rejouer', rejouer),
      boutique && boutonBoutique(boutique),
      (suivant || rejouer) && bouton('Menu', quitter),
    ),
  );
}

function principal(
  suivant: (() => void) | null,
  rejouer: (() => void) | null,
  quitter: () => void,
): HTMLElement {
  if (suivant) return bouton('Suivant', suivant, 'bouton principal');
  if (rejouer) return bouton('Rejouer', rejouer, 'bouton principal');
  return bouton('Salon', quitter, 'bouton principal');
}

/** Ralenti du plus gros combo : il passe en boucle derrière, son nom en entier en bas de l'écran. */
/** Ralenti du meilleur combo : seulement deux petits boutons dans un coin (les noms des figures sont
    dessinés en haut du jeu), pour ne jamais cacher le skateur. */
export function menuRalenti(vitesse: () => number, retour: () => void): HTMLElement {
  const libelle = (v: number) => `× ${String(v).replace('.', ',')}`;
  const b = bouton(libelle(0.5), () => b.replaceChildren(textePixel(libelle(vitesse()))));
  b.classList.add('vitesse-ralenti');
  return el(
    'div',
    { class: 'ecran-menu ralenti' },
    el('div', { class: 'coin-ralenti' }, b, bouton('Retour', retour)),
  );
}
