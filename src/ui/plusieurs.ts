/* Écrans du jeu à plusieurs sur le même Wi-Fi : trouver ou créer une partie, salon, classement. */
import { type Annonce, texteLatence } from '@piascwal/lan-kit';
import { Hote } from '../reseau/hote';
import { Invite } from '../reseau/invite';
import { Multi } from '../reseau/multi';
import { type AnnoncePartie, type Ligne } from '../reseau/protocole';
import { chrono } from '../rendu/hud';
import { bouton, el } from './dom';
import { textePixel } from './texte-pixel';
import { type Preferences, enregistrePreferences } from './preferences';

export interface ActionsPlusieurs {
  retour: () => void;
  salon: (multi: Multi) => void;
}

const ecran = (...contenu: (Node | false)[]) =>
  el('div', { class: 'ecran-menu voile' }, el('div', { class: 'panneau' }, ...contenu));

/** Écran « À plusieurs » : pseudo, créer une partie, ou rejoindre une partie trouvée sur le Wi-Fi. */
export function menuPlusieurs(prefs: Preferences, a: ActionsPlusieurs): HTMLElement {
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
  const etat = el('div', { class: 'discret' }, 'Recherche…');
  const liste = el('div', { class: 'liste-salons' });
  const invite = new Invite(Multi.joueur(prefs.pseudo));
  const quitte = (suite: () => void) => () => {
    invite.ferme();
    suite();
  };
  const creer = bouton(
    'Créer',
    quitte(() => void heberge(prefs, a, etat)),
    'bouton principal',
  );
  invite.surParties = () => afficheParties(invite, liste, etat, a);
  invite.cherche().catch(() => etat.replaceChildren(textePixel('Pas de Wi-Fi')));
  return ecran(
    el('h2', { class: 'sous-titre' }, 'À plusieurs'),
    pseudo,
    creer,
    liste,
    etat,
    bouton('Retour', quitte(a.retour)),
  );
}

function afficheParties(invite: Invite, liste: HTMLElement, etat: HTMLElement, a: ActionsPlusieurs): void {
  const parties = [...invite.parties.values()];
  etat.replaceChildren(textePixel(parties.length ? '' : 'Recherche…'));
  liste.replaceChildren(
    ...parties.map((p: Annonce<AnnoncePartie>) =>
      el(
        'div',
        { class: 'salon' },
        `${p.nom} · ${p.joueurs}`,
        bouton('Rejoindre', () => {
          etat.replaceChildren(textePixel('Connexion…'));
          const multi = new Multi(invite);
          invite
            .rejoint(p)
            .then(() => a.salon(multi))
            .catch(() => etat.replaceChildren(textePixel('Connexion impossible')));
        }),
      ),
    ),
  );
}

async function heberge(prefs: Preferences, a: ActionsPlusieurs, etat: HTMLElement): Promise<void> {
  const hote = new Hote(Multi.joueur(prefs.pseudo));
  const multi = new Multi(hote);
  try {
    await hote.ouvre();
    multi.joueurs = hote.joueurs;
    a.salon(multi);
  } catch {
    etat.textContent = 'Pas de Wi-Fi';
  }
}

/** Salon : les joueurs connectés (avec leur version), et le départ choisi par l'hôte. */
export function menuSalon(multi: Multi, nbNiveaux: number, quitter: () => void): HTMLElement {
  const latences = multi.role instanceof Hote ? multi.role.latence() : [];
  const lignes = multi.joueurs.map((j, i) => {
    const ping = i === 0 ? '' : multi.estHote ? texteLatence(latences[i - 1] ?? null) : '';
    const diff = j.version !== __VERSION__ ? ' ⚠' : '';
    return el(
      'div',
      { class: 'salon' },
      `${i === multi.moi ? '▶ ' : ''}${j.nom}`,
      el('span', { class: 'discret' }, `v${j.version}${diff} ${ping}`),
    );
  });
  const depart = multi.estHote
    ? el(
        'div',
        { class: 'rangee' },
        ...Array.from({ length: nbNiveaux }, (_, i) =>
          bouton(
            `Niveau ${i + 1}`,
            () => (multi.role as Hote).lance(i + 1),
            i === 0 ? 'bouton principal' : 'bouton',
          ),
        ),
      )
    : el('div', { class: 'discret' }, 'En attente de l’hôte…');
  return ecran(
    el('h2', { class: 'sous-titre' }, 'Salon'),
    el('div', { class: 'liste-salons' }, ...lignes),
    depart,
    bouton('Quitter', quitter),
  );
}

/** Classement d'une course, mis à jour à chaque arrivée. */
export function tableauClassement(lignes: readonly Ligne[]): HTMLElement {
  return el(
    'div',
    { class: 'tableau' },
    ...lignes.flatMap((l, i) => [
      el('span', {}, `${i + 1}. ${l.nom}`),
      el('span', {}, `${l.total} · ${chrono(l.temps)}`),
    ]),
  );
}
