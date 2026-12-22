/* Écrans du jeu à plusieurs sur le même Wi-Fi : trouver ou créer une partie, choisir le mode, salon (choix du
   personnage et, pour l'hôte, du niveau), classement. */
import { type Annonce, texteLatence } from '@piascwal/lan-kit';
import { type Mode, NOMS_MODES, niveauxDuMode } from '../jeu/modes';
import { PERSOS } from '../jeu/persos';
import { type Ressources } from '../moteur/banque';
import { type Hote } from '../reseau/hote';
import { type Invite } from '../reseau/invite';
import { type Multi } from '../reseau/multi';
import { type AnnoncePartie, JOUEURS_MAX, type Ligne } from '../reseau/protocole';
import { chronoPrecis } from '../rendu/hud';
import { bouton, el } from './dom';
import { type Preferences, enregistrePreferences } from './preferences';
import { vignettePerso } from './vignette-perso';

const BUTS: Readonly<Record<Mode, string>> = {
  chrono: 'Le plus rapide gagne',
  tricks: '2 minutes de combos',
};

/** au-delà, les personnages s'affichent sans image, pour que le salon tienne sans défiler */
const SERRE = 3;

const ecran = (large: boolean, ...contenu: (Node | false)[]) =>
  el(
    'div',
    { class: 'ecran-menu voile' },
    el('div', { class: `panneau${large ? ' large' : ''}` }, ...contenu),
  );

const colonne = (...contenu: (Node | false)[]) => el('div', { class: 'colonne' }, ...contenu);

/** Écran « À plusieurs » : pseudo, créer une partie, ou rejoindre une partie trouvée sur le Wi-Fi. */
export function menuPlusieurs(
  prefs: Preferences,
  a: { creer: () => void; retour: () => void },
  liste: HTMLElement,
  etat: HTMLElement,
): HTMLElement {
  const pseudo = el('input', {
    type: 'text',
    maxlength: '14',
    placeholder: 'Pseudo',
    'aria-label': 'Pseudo',
  });
  pseudo.value = prefs.pseudo;
  pseudo.className = 'bouton';
  pseudo.addEventListener('input', () => {
    prefs.pseudo = pseudo.value;
    enregistrePreferences(prefs);
  });
  return ecran(
    false,
    el('h2', { class: 'sous-titre' }, 'À plusieurs'),
    pseudo,
    bouton('Créer', a.creer, 'bouton principal'),
    liste,
    etat,
    bouton('Retour', a.retour),
  );
}

/** Les parties trouvées sur le Wi-Fi, avec leur mode. */
export function listeParties(invite: Invite, rejoindre: (p: Annonce<AnnoncePartie>) => void): HTMLElement[] {
  return [...invite.parties.values()].map((p) =>
    el(
      'div',
      { class: 'salon' },
      `${p.nom} · ${NOMS_MODES[p.mode]} · ${p.joueurs}/${JOUEURS_MAX}`,
      bouton('Rejoindre', () => rejoindre(p)),
    ),
  );
}

/** En créant une partie : course ou tricks. */
export function menuMode(choisir: (m: Mode) => void, retour: () => void, etat: HTMLElement): HTMLElement {
  const carte = (m: Mode) =>
    el(
      'div',
      { class: 'carte-mode' },
      bouton(NOMS_MODES[m], () => choisir(m), 'bouton principal'),
      el('div', { class: 'discret' }, BUTS[m]),
    );
  return ecran(
    false,
    el('h2', { class: 'sous-titre' }, 'Quel mode ?'),
    el('div', { class: 'rangee' }, carte('chrono'), carte('tricks')),
    etat,
    bouton('Retour', retour),
  );
}

/** Salon : à gauche les joueurs et le choix du personnage, à droite le mode et le niveau. */
export function menuSalon(
  multi: Multi,
  res: Ressources,
  choisitPerso: (id: string) => void,
  quitter: () => void,
) {
  return ecran(
    true,
    colonne(
      el('h2', { class: 'sous-titre' }, 'Salon'),
      el('div', { class: 'liste-salons' }, ...joueurs(multi)),
      choixPerso(multi, res, choisitPerso),
    ),
    colonne(
      ...(multi.estHote ? reglagesHote(multi.role as Hote) : reglagesInvite(multi)),
      bouton('Quitter', quitter),
    ),
  );
}

function joueurs(multi: Multi): HTMLElement[] {
  const latences = multi.estHote ? (multi.role as Hote).latence() : [];
  return multi.joueurs.map((j, i) => {
    const ping = multi.estHote && i > 0 ? texteLatence(latences[i - 1] ?? null) : '';
    const autreVersion = j.version !== __VERSION__ ? `v${j.version} !` : '';
    const perso = PERSOS.find((p) => p.id === j.perso)?.nom ?? '';
    return el(
      'div',
      { class: `salon${i === multi.moi ? ' moi' : ''}` },
      j.nom,
      el('span', { class: 'discret' }, [perso, autreVersion, ping].filter(Boolean).join(' · ')),
    );
  });
}

function choixPerso(multi: Multi, res: Ressources, choisit: (id: string) => void): HTMLElement {
  const mien = multi.joueurs[multi.moi]?.perso;
  return el(
    'div',
    { class: `rangee persos${multi.joueurs.length > SERRE ? ' serre' : ''}` },
    ...PERSOS.map((p) => {
      const b = bouton(p.nom, () => choisit(p.id), `bouton perso${p.id === mien ? ' choisi' : ''}`);
      b.setAttribute('aria-pressed', String(p.id === mien));
      b.prepend(vignettePerso(res, p));
      return b;
    }),
  );
}

/** Mode, niveau (un à la fois, avec deux flèches) et départ. */
function reglagesHote(hote: Hote): HTMLElement[] {
  const { mode, niveau } = hote.reglages;
  const niveaux = niveauxDuMode(mode);
  const i = Math.max(
    0,
    niveaux.findIndex((n) => n.numero === niveau),
  );
  const change = (pas: number) =>
    hote.regle({ mode, niveau: niveaux[(i + pas + niveaux.length) % niveaux.length]!.numero });
  const onglet = (m: Mode) => {
    const b = bouton(NOMS_MODES[m], () => hote.changeMode(m), `bouton${m === mode ? ' choisi' : ''}`);
    b.setAttribute('aria-pressed', String(m === mode));
    return b;
  };
  const fleche = (signe: string, libelle: string, pas: number) => {
    const b = bouton(signe, () => change(pas));
    b.setAttribute('aria-label', libelle);
    return b;
  };
  const seul = hote.joueurs.length < 2;
  const partir = bouton('Partir', () => hote.lance(), 'bouton principal');
  partir.disabled = seul;
  return [
    el('div', { class: 'rangee' }, onglet('chrono'), onglet('tricks')),
    el('div', { class: 'discret' }, BUTS[mode]),
    el(
      'div',
      { class: 'choix-niveau' },
      fleche('←', 'Niveau précédent', -1),
      el('div', { class: 'nom-niveau' }, niveaux[i]!.nom),
      fleche('→', 'Niveau suivant', 1),
    ),
    seul ? el('div', { class: 'discret' }, 'En attente d’un joueur…') : partir,
  ];
}

function reglagesInvite(multi: Multi): HTMLElement[] {
  const { mode, niveau } = multi.reglages;
  const nom = niveauxDuMode(mode).find((n) => n.numero === niveau)?.nom ?? '';
  return [
    el('h2', { class: 'sous-titre' }, NOMS_MODES[mode]),
    el('div', { class: 'discret' }, BUTS[mode]),
    el('div', { class: 'nom-niveau' }, nom),
    el('div', { class: 'discret' }, 'L’hôte lance la partie'),
  ];
}

/** Fin de partie : le classement, mis à jour à chaque arrivée ; l'hôte peut relancer quand tous ont fini. */
export function menuClassement(multi: Multi, mode: Mode, salon: () => void): HTMLElement {
  const lignes = multi.classement;
  const premier = lignes[0];
  const revanche = multi.estHote && multi.termine && lignes.length > 1;
  const titre = multi.termine && premier ? `${premier.nom} gagne !` : 'Classement';
  return ecran(
    false,
    el('h2', { class: 'sous-titre' }, titre),
    tableau(lignes, mode),
    !multi.termine && el('div', { class: 'discret' }, 'Les autres jouent encore…'),
    revanche && bouton('Revanche', () => (multi.role as Hote).lance(), 'bouton principal'),
    bouton('Salon', salon, revanche ? 'bouton' : 'bouton principal'),
  );
}

function tableau(lignes: readonly Ligne[], mode: Mode): HTMLElement {
  const entete = mode === 'chrono' ? ['', 'Temps', 'Combos'] : ['', 'Points', 'Combos', 'Meilleur'];
  const cellules = lignes.flatMap((l, i) => {
    const nom = `${i + 1}. ${l.nom}`;
    if (!l.fini) return [nom, 'En jeu…', ...entete.slice(2).map(() => '')];
    if (mode === 'chrono') return [nom, chronoPrecis(l.temps), String(l.combos)];
    return [nom, String(l.score), String(l.combos), String(l.meilleurCombo)];
  });
  const t = el(
    'div',
    { class: 'tableau course' },
    ...[...entete, ...cellules].map((c, i) =>
      el('span', { class: i % entete.length === 0 ? 'nom' : 'valeur' }, c),
    ),
  );
  t.style.setProperty('--colonnes', String(entete.length));
  return t;
}
