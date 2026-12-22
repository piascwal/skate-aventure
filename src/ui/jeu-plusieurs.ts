/* Déroulé du jeu à plusieurs : recherche des parties, création, salon, départ, classement. L'application lui
   prête l'écran et la partie ; ici, on décide seulement quoi montrer et quand. */
import { type Annonce } from '@piascwal/lan-kit';
import { type Mode, niveauxDuMode } from '../jeu/modes';
import { PERSOS } from '../jeu/persos';
import { type Ressources, preparePerso } from '../moteur/banque';
import { Hote } from '../reseau/hote';
import { Invite } from '../reseau/invite';
import { Multi } from '../reseau/multi';
import { type AnnoncePartie, type Depart } from '../reseau/protocole';
import { el } from './dom';
import { listeParties, menuClassement, menuMode, menuPlusieurs, menuSalon } from './plusieurs';
import { type Preferences, enregistrePreferences } from './preferences';
import { textePixel } from './texte-pixel';

export interface Scene {
  prefs: Preferences;
  res: Ressources;
  montre: (ecran: HTMLElement) => void;
  /** passe à l'écran du salon (coupe la musique et les boutons tactiles) */
  auSalon: () => void;
  estAuSalon: () => boolean;
  estALaFin: () => boolean;
  joue: (d: Depart) => void;
  titre: () => void;
}

/** les joueurs se trouvent par le Wi-Fi, mais avec l'aide d'Internet */
const SANS_RESEAU = 'Hors ligne : il faut un Wi-Fi avec Internet';

const message = (e: HTMLElement, texte: string) => e.replaceChildren(textePixel(texte));

export class JeuPlusieurs {
  multi: Multi | null = null;

  constructor(private readonly s: Scene) {}

  /** Écran d'entrée : créer une partie, ou en rejoindre une. */
  ouvre(): void {
    this.charge();
    const { prefs } = this.s;
    const invite = new Invite(Multi.joueur(prefs.pseudo, prefs.perso));
    const etat = el('div', { class: 'discret' }, 'Recherche…');
    const liste = el('div', { class: 'liste-salons' });
    const quitte = (suite: () => void) => () => {
      invite.ferme();
      suite();
    };
    invite.surParties = () => {
      liste.replaceChildren(...listeParties(invite, (p) => void this.rejoint(invite, p, etat)));
      message(etat, invite.parties.size ? '' : 'Recherche…');
    };
    if (navigator.onLine) invite.cherche().catch(() => message(etat, SANS_RESEAU));
    else message(etat, SANS_RESEAU);
    const actions = { creer: quitte(() => this.choisitMode()), retour: quitte(() => this.s.titre()) };
    this.s.montre(menuPlusieurs(prefs, actions, liste, etat));
  }

  /** Les autres personnages ne sont chargés qu'ici ; le salon se redessine quand leurs images arrivent. */
  private charge(): void {
    for (const p of PERSOS)
      void preparePerso(this.s.res, p, PERSOS[0]!.id).then(() => {
        if (this.multi && this.s.estAuSalon()) this.salon();
      });
  }

  private async rejoint(invite: Invite, p: Annonce<AnnoncePartie>, etat: HTMLElement): Promise<void> {
    message(etat, 'Connexion…');
    const { prefs } = this.s;
    invite.presente(Multi.joueur(prefs.pseudo, prefs.perso));
    const multi = new Multi(invite);
    // l'hôte peut envoyer le salon avant la fin de la connexion : on écoute tout de suite
    this.branche(multi);
    try {
      await invite.rejoint(p);
      this.multi = multi;
      this.salon();
    } catch {
      message(etat, 'Connexion impossible');
    }
  }

  private choisitMode(): void {
    const etat = el('div', { class: 'discret' });
    this.s.montre(
      menuMode(
        (m) => void this.heberge(m, etat),
        () => this.ouvre(),
        etat,
      ),
    );
  }

  private async heberge(mode: Mode, etat: HTMLElement): Promise<void> {
    if (etat.dataset.occupe) return;
    if (!navigator.onLine) return message(etat, SANS_RESEAU);
    etat.dataset.occupe = '1';
    message(etat, 'Création…');
    const { prefs } = this.s;
    const niveau = niveauxDuMode(mode)[0]!.numero;
    const hote = new Hote(Multi.joueur(prefs.pseudo, prefs.perso), { mode, niveau });
    const multi = new Multi(hote);
    try {
      await hote.ouvre();
    } catch {
      hote.ferme();
      delete etat.dataset.occupe;
      return message(etat, SANS_RESEAU);
    }
    if (!etat.isConnected) return hote.ferme(); // parti pendant la création
    multi.joueurs = hote.joueurs;
    this.branche(multi);
    this.multi = multi;
    this.salon();
  }

  private branche(m: Multi): void {
    m.surSalon = () => {
      if (this.multi && this.s.estAuSalon()) this.salon();
    };
    m.surDepart = (d) => this.s.joue(d);
    m.surClassement = () => {
      if (this.s.estALaFin()) this.classement();
    };
    m.surCoupure = () => {
      if (this.multi === m) this.quitte();
    };
  }

  salon(): void {
    const m = this.multi;
    if (!m) return this.s.titre();
    if (!this.s.estAuSalon() && m.role instanceof Hote) m.role.rouvre();
    this.s.auSalon();
    this.s.montre(
      menuSalon(
        m,
        this.s.res,
        (id) => this.choisitPerso(m, id),
        () => this.quitte(),
      ),
    );
  }

  private choisitPerso(m: Multi, id: string): void {
    this.s.prefs.perso = id;
    enregistrePreferences(this.s.prefs);
    m.choisitPerso(id);
  }

  classement(): void {
    const m = this.multi;
    if (m?.depart) this.s.montre(menuClassement(m, m.depart.mode, () => this.salon()));
  }

  quitte(): void {
    const m = this.multi;
    this.multi = null;
    m?.ferme();
    this.s.titre();
  }
}
