/* Écrans de menu : titre, pause, résultat de fin de niveau. Une action principale par écran. */
import { textePixel } from './texte-pixel';
import { type Contest, RIVAUX, meilleureNote, placeDe } from '../jeu/contest';
import { NIVEAUX } from '../jeu/niveaux';
import { type Partie, type bilan } from '../jeu/partie';
import { chrono } from '../rendu/hud';
import { bouton, boutonIcone, el, urlIcone } from './dom';
import { basculePleinEcran } from './reglages';

export interface ActionsTitre {
  jouer: () => void;
  niveaux: () => void;
  plusieurs: () => void;
  progression: () => void;
  reglages: () => void;
}

/** Écran titre : Jouer reprend l'histoire ; Niveaux lance directement le niveau voulu (pour tester). */
export function menuTitre(a: ActionsTitre) {
  return el(
    'div',
    { class: 'ecran-menu' },
    el(
      'div',
      { class: 'panneau' },
      el('h1', { class: 'titre' }, 'SKATE', el('br'), 'AVENTURE'),
      bouton('Jouer', a.jouer, 'bouton principal'),
      bouton('Niveaux', a.niveaux),
      el(
        'div',
        { class: 'rangee' },
        boutonIcone(urlIcone('trophee'), 'Progression', a.progression),
        boutonIcone(urlIcone('joueurs'), 'À plusieurs', a.plusieurs),
        boutonIcone(urlIcone('reglages'), 'Réglages', a.reglages),
        boutonIcone(urlIcone('plein-ecran'), 'Plein écran', basculePleinEcran),
      ),
    ),
    el('div', { class: 'version' }, `v${__VERSION__}`),
  );
}

/** Choix du niveau : un bouton par niveau, numéro et nom. */
export function menuNiveaux(choisir: (n: number) => void, retour: () => void): HTMLElement {
  const noms = NIVEAUX.map((creer) => creer().nom);
  return el(
    'div',
    { class: 'ecran-menu voile' },
    el(
      'div',
      { class: 'panneau' },
      el('h2', { class: 'sous-titre' }, 'Niveaux'),
      el(
        'div',
        { class: 'grille-niveaux' },
        ...noms.map((nom, i) => bouton(nom, () => choisir(i + 1), 'bouton')),
      ),
      bouton('Retour', retour),
    ),
  );
}

export function menuPause(reprendre: () => void, reglages: () => void, quitter: () => void): HTMLElement {
  return el(
    'div',
    { class: 'ecran-menu voile' },
    el(
      'div',
      { class: 'panneau' },
      el('h2', { class: 'sous-titre' }, 'Pause'),
      bouton('Reprendre', reprendre, 'bouton principal'),
      el('div', { class: 'rangee' }, bouton('Réglages', reglages), bouton('Quitter', quitter)),
    ),
    el('div', { class: 'version' }, `v${__VERSION__}`),
  );
}

export interface Resultat {
  niveau: string;
  rang: string;
  score: number;
  etoiles: number;
  bonusTemps: number;
  temps: number;
  meilleurCombo: number;
  nomMeilleurCombo: string;
  total: number;
  record: boolean;
  /** contest : les notes du jury remplacent étoiles et temps */
  contest: Contest | null;
}

/** Le résultat d'une partie, tel que le bilan l'affiche. */
export function resultatDe(p: Partie, b: ReturnType<typeof bilan>, rang: string, record: boolean): Resultat {
  return {
    niveau: `${p.niveau.numero}. ${p.niveau.nom}`,
    rang,
    score: b.score,
    etoiles: b.etoiles,
    bonusTemps: b.temps,
    temps: p.temps,
    meilleurCombo: p.meilleurCombo,
    nomMeilleurCombo: p.nomMeilleurCombo,
    total: b.total,
    record,
    contest: p.contest,
  };
}

export function menuFin(
  r: Resultat,
  suivant: (() => void) | null,
  rejouer: (() => void) | null,
  quitter: () => void,
  classement: HTMLElement | null = null,
  revoir: (() => void) | null = null,
) {
  const lignes: [string, string][] = r.contest
    ? lignesContest(r, r.contest)
    : [
        ['Tricks', String(r.score)],
        ['* Étoiles', String(r.etoiles)],
        [`Temps ${chrono(r.temps)}`, String(r.bonusTemps)],
        ['Plus gros combo', String(r.meilleurCombo)],
        [r.record ? 'Total · record !' : 'Total', String(r.total)],
      ];
  return el(
    'div',
    { class: 'ecran-menu voile' },
    el(
      'div',
      { class: 'panneau large' },
      el(
        'div',
        { class: 'colonne' },
        el('h2', { class: 'sous-titre' }, r.niveau),
        el('div', { class: 'rang' }, r.rang),
      ),
      actions(lignes, classement, { suivant, rejouer, quitter }, comboDe(r.nomMeilleurCombo, revoir)),
    ),
    el('div', { class: 'version' }, `v${__VERSION__}`),
  );
}

/** Bilan d'un contest : la note de chaque run, la place obtenue avec la meilleure. */
function lignesContest(r: Resultat, c: Contest): [string, string][] {
  const place = placeDe(meilleureNote(c));
  return [
    ...c.notes.map((n, i): [string, string] => [`Run ${i + 1}`, `${n.total}/100`]),
    ['Plus gros combo', String(r.meilleurCombo)],
    [r.record ? 'Note · record !' : 'Meilleure note', `${r.total}/100`],
    ['Classement', `${place === 1 ? '1er' : `${place}e`} sur ${RIVAUX.length + 1}`],
  ];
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
}

/** Colonne de droite du bilan : tableau (ou classement), puis les boutons. */
function actions(
  lignes: [string, string][],
  classement: HTMLElement | null,
  { suivant, rejouer, quitter }: Boutons,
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
    classement ?? el('div', { class: 'tableau bilan' }, ...cellules),
    principal(suivant, rejouer, quitter),
    el(
      'div',
      { class: 'rangee' },
      suivant && rejouer && bouton('Rejouer', rejouer),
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
