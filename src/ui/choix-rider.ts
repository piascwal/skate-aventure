/* Qui incarner. Dans l'histoire : le père ou le fils, et l'autre suit et filme. En arcade : un personnage, avec ses propres
   défis. Personne n'est choisi d'avance : toucher un personnage le met en avant (il fait un trick, l'autre sort
   la caméra), et c'est le bouton « C'est parti » qui lance. */
import { TOTAL_MISSIONS } from '../jeu/missions/liste';
import { ATTENTE, CHOISI, FILMEUR } from '../jeu/numeros';
import { type Son } from '../jeu/partie';
import { PERSOS } from '../jeu/persos';
import { type Perso } from '../jeu/persos/types';
import { type Ressources, preparePerso } from '../moteur/banque';
import { vibre } from '../moteur/vibration';
import { Plateau } from '../rendu/plateau';
import { bouton, boutonIcone, el, urlIcone } from './dom';
import { type Preferences, enregistrePreferences } from './preferences';
import { type Sauvegarde, missionsReussies, progressionDe } from './sauvegarde';
import { ToilePlateaux } from './toile-plateaux';

export interface ActionsRider {
  montre: (ecran: HTMLElement) => void;
  son: (s: Son) => void;
  suite: () => void;
  retour: () => void;
}

interface Question {
  titre: string;
  /** ligne sous un personnage tant que personne n'est choisi */
  ligne: (p: Perso) => string;
  choisit: (p: Perso) => void;
}

/** part de l'écran du personnage choisi */
const EN_AVANT = 0.66;

/** Le choix en cours, et la toile qui le montre. */
function scene(res: Ressources, son: (s: Son) => void) {
  const plateaux = PERSOS.slice(0, 2).map((p) => new Plateau(res, p, ATTENTE));
  const [gauche, droite] = plateaux as [Plateau, Plateau];
  droite.present = res.amis.has(droite.perso.id);
  let choisi: Perso | null = null;
  const ombre = (p: Plateau) => (choisi && p.perso !== choisi ? 1 : 0);
  const part = () => (choisi ? (choisi === gauche.perso ? EN_AVANT : 1 - EN_AVANT) : 0.5);
  const toile = new ToilePlateaux(gauche, {
    second: droite,
    part,
    ombres: () => [ombre(gauche), ombre(droite)],
    pose: () => son('reception'),
  });
  const choisit = (p: Perso) => {
    choisi = p;
    for (const q of plateaux) q.joue(q.perso === p ? CHOISI : FILMEUR, q.perso === p);
    // celui de droite se retourne pour filmer l'autre
    droite.sens = p === droite.perso ? 1 : -1;
    son('ollie');
    vibre([25]);
  };
  void chargeRiders(res).then(() => plateaux.forEach((p) => (p.present = true)));
  return { canvas: toile.canvas, choisit, part };
}

/** Les personnages chacun dans leur moitié d'écran ; l'image de MAR-1 arrive dès qu'elle est chargée. */
function ouvre(res: Ressources, q: Question, a: ActionsRider): void {
  const s = scene(res, a.son);
  const cotes = PERSOS.slice(0, 2).map((p) => ({ p, b: el('button', { class: 'cote', type: 'button' }) }));
  const ecran = el('div', { class: 'ecran-menu ecran-perso' }, s.canvas);
  const place = (choisi: Perso | null) => {
    ecran.style.setProperty('--part', String(s.part()));
    for (const { p, b } of cotes) {
      const moi = p === choisi;
      b.setAttribute('aria-label', p.nom);
      b.setAttribute('aria-pressed', String(moi));
      const filme = el('span', { class: 'ligne-perso filme' }, el('i'), 'Te filme');
      b.replaceChildren(moi ? '' : choisi ? filme : el('span', { class: 'ligne-perso' }, q.ligne(p)));
    }
  };
  const go = el('div', { class: 'go-perso', hidden: '' });
  const touche = (p: Perso) => {
    s.choisit(p);
    place(p);
    go.classList.toggle('second', p === cotes[1]!.p);
    const lance = () => {
      a.son('parfait');
      q.choisit(p);
      a.suite();
    };
    go.hidden = false;
    go.replaceChildren(bouton('C’est parti', lance, 'bouton principal'));
  };
  for (const { p, b } of cotes) b.addEventListener('click', () => touche(p));
  place(null);
  ecran.append(
    el('div', { class: 'cotes' }, ...cotes.map((c) => c.b)),
    go,
    el('h2', { class: 'titre-perso' }, q.titre),
    boutonIcone(urlIcone('retour'), 'Retour', a.retour),
  );
  a.montre(ecran);
}

/** Histoire : le rider que l'on joue. */
export function ouvreChoixRider(prefs: Preferences, res: Ressources, a: ActionsRider): void {
  const choisit = (p: Perso) => {
    prefs.rider = p.id;
    enregistrePreferences(prefs);
  };
  ouvre(res, { titre: 'Tu incarnes qui ?', ligne: (p) => p.role, choisit }, a);
}

/** Arcade : le personnage, et les défis qu'il a déjà réussis. */
export function ouvreChoixPerso(prefs: Preferences, s: Sauvegarde, res: Ressources, a: ActionsRider): void {
  const choisit = (p: Perso) => {
    prefs.arcade = p.id;
    enregistrePreferences(prefs);
  };
  const ligne = (p: Perso) => `Défis ${missionsReussies(progressionDe(s, p.id))}/${TOTAL_MISSIONS}`;
  ouvre(res, { titre: 'Choisis ton perso', ligne, choisit }, a);
}

/** Les deux riders sont à l'écran en solo : leurs images à tous les deux. */
const chargeRiders = (res: Ressources): Promise<unknown> =>
  Promise.all(PERSOS.map((p) => preparePerso(res, p, PERSOS[0]!.id)));
