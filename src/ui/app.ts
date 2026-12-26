/* L'application : écrans (titre, histoire, jeu, pause, fin, progression), boucle, entrées, son, mise à jour. */
import { type Action } from '../jeu/commandes';
import { NIVEAUX } from '../jeu/niveaux';
import { type Niveau } from '../jeu/niveaux/types';
import { bilan } from '../jeu/partie';
import { persoDe } from '../jeu/persos';
import { regleNiveau } from '../jeu/modes';
import { Audio } from '../moteur/audio';
import { type Ressources } from '../moteur/banque';
import { regleVibration } from '../moteur/vibration';
import { surveilleArrierePlan, surveilleSon } from '../moteur/arriere-plan';
import { lanceBoucle } from '../moteur/boucle';
import { type Ecran } from '../moteur/ecran';
import { vuePour } from '../jeu/camera';
import { TamponPixels } from '../rendu/pixels';
import { type Visuels, creeVisuels } from '../rendu/scene';
import { type Multi } from '../reseau/multi';
import { type Depart } from '../reseau/protocole';
import { Histoire } from './histoire';
import { entreeVide } from '../jeu/entree';
import { type ChapitreAJouer } from './chapitres';
import { Commandes } from './manettes';
import { type AccesBoutique, menuFin, menuPause, menuRalenti, menuTitre, resultatDe } from './menus';
import { JeuPlusieurs } from './jeu-plusieurs';
import { chargePreferences } from './preferences';
import { type Sauvegarde, chargeSauvegarde } from './sauvegarde';
import { JeuSolo } from './solo';
import { menuReglages, pleinEcranPaysage } from './reglages';
import { Musique, joueSon } from './sons';
import { type OptionsSession, Session } from './session';
import { optionsCourse } from './options-partie';
import { type Tactile, brancheBoutonPause, brancheTactile } from './tactile';

type Etat = 'titre' | 'histoire' | 'jeu' | 'pause' | 'fin' | 'salon';

const BOUTONS_SUITE: readonly Action[] = ['saut', 'trick', 'manual'];

export class App {
  private etat: Etat = 'titre';
  private session: Session;
  private histoire: Histoire | null = null;
  private readonly audio = new Audio();
  private readonly musique = new Musique(this.audio);
  private readonly commandes = new Commandes();
  private readonly prefs = chargePreferences();
  private readonly sauvegarde = chargeSauvegarde();
  private readonly visuels: Visuels;
  private readonly couche = document.getElementById('couche')!;
  private readonly boutonPause = document.getElementById('bouton-pause') as HTMLButtonElement;
  private readonly tactile: Tactile;
  private horloge = 0;
  private readonly solo: JeuSolo;
  private readonly plusieurs: JeuPlusieurs;
  /** à plusieurs : résultat de la partie déjà envoyé */
  private resultatEnvoye = false;
  private readonly tampon = new TamponPixels();

  constructor(
    private readonly ecran: Ecran,
    res: Ressources,
  ) {
    this.visuels = creeVisuels(res);
    this.plusieurs = this.creePlusieurs(res);
    this.solo = this.creeSolo();
    this.audio.regle(this.prefs.volume, !this.prefs.son);
    regleVibration(this.prefs.vibration);
    this.commandes.entrees.surAppui = (a) => this.surAppui(a);
    this.tactile = brancheTactile(this.commandes.entrees);
    brancheBoutonPause(this.boutonPause, () => this.pause());
    surveilleSon(this.audio, () => this.etat === 'pause');
    this.session = this.vitrine();
    this.afficheTitre();
    surveilleArrierePlan(() => this.coupe());
    lanceBoucle(
      (dt) => this.maj(dt),
      () => this.dessine(),
    );
  }

  private vitrine(niveau = NIVEAUX[0]!(), options: OptionsSession = {}): Session {
    return new Session(niveau, this.audio, { perso: persoDe(this.prefs.rider), ...options, vitrine: true });
  }

  private creePlusieurs(res: Ressources): JeuPlusieurs {
    return new JeuPlusieurs({
      prefs: this.prefs,
      res,
      montre: (e) => this.montre(e),
      auSalon: () => {
        this.interface('salon', false, false);
        this.musique.arrete();
      },
      estAuSalon: () => this.etat === 'salon',
      estALaFin: () => this.etat === 'fin',
      joue: (d) => this.lanceCourse(d),
      titre: () => this.afficheTitre(),
    });
  }

  private creeSolo(): JeuSolo {
    return new JeuSolo({
      prefs: this.prefs,
      sauvegarde: this.sauvegarde,
      visuels: this.visuels,
      montre: (e) => this.montre(e),
      son: (s) => {
        this.audio.reveille();
        joueSon(this.audio, s);
      },
      auMenu: () => {
        this.interface('titre', false, false);
        this.musique.arrete();
      },
      vitrine: (niveau, options) => (this.session = this.vitrine(niveau, options)),
      film: (c, fin) => this.joueChapitre(c, fin),
      joue: (niveau, options) => {
        pleinEcranPaysage(this.prefs);
        this.demarre(niveau, options);
      },
      titre: () => this.afficheTitre(),
    });
  }

  private surAppui(a: Action): void {
    this.audio.reveille();
    if (a === 'pause' && this.etat === 'jeu') this.pause();
    else if (a === 'pause' && this.etat === 'pause') this.reprendre();
    else if (this.etat === 'histoire' && BOUTONS_SUITE.includes(a)) this.histoire?.suivante();
  }

  private montre(...ecrans: HTMLElement[]): void {
    this.couche.replaceChildren(...ecrans);
  }

  private interface(etat: Etat, tactile: boolean, pause: boolean): void {
    this.etat = etat;
    this.tactile.montre(tactile);
    this.boutonPause.hidden = !pause;
  }

  afficheTitre(): void {
    if (this.multi) return this.plusieurs.quitte();
    this.interface('titre', false, false);
    this.histoire = null;
    this.musique.arrete();
    this.session = this.vitrine();
    const titre = () => this.afficheTitre();
    this.montre(
      menuTitre({
        histoire: () => {
          pleinEcranPaysage(this.prefs);
          this.solo.histoire();
        },
        arcade: () => {
          pleinEcranPaysage(this.prefs);
          this.solo.arcade();
        },
        plusieurs: () => this.plusieurs.ouvre(),
        reglages: () => this.montre(this.reglages(titre, this.sauvegarde)),
      }),
    );
  }

  private reglages(retour: () => void, sauvegarde: Sauvegarde | null = null): HTMLElement {
    return menuReglages(this.prefs, this.audio, retour, sauvegarde);
  }

  private joueChapitre({ chapitre, ambiance, film, papier }: ChapitreAJouer, fin: () => void): void {
    this.interface('histoire', false, false);
    this.musique.arrete();
    this.histoire = new Histoire(
      chapitre,
      ambiance,
      () => {
        this.histoire = null;
        fin();
      },
      film,
      papier,
      { audio: this.audio, enPlat: () => this.musique.lance(ambiance) },
    );
    this.montre(this.histoire.ecran);
  }

  private get multi(): Multi | null {
    return this.plusieurs.multi;
  }

  /** Partie à plusieurs : tout le monde a les mêmes talents, et le chrono suit le temps réel. */
  private lanceCourse(d: Depart): void {
    const creer = NIVEAUX[d.niveau - 1];
    if (!creer) return this.plusieurs.quitte();
    this.demarre(regleNiveau(creer(), d.mode), optionsCourse(this.prefs));
  }

  private demarre(niveau: Niveau, options: OptionsSession): void {
    this.session = new Session(niveau, this.audio, options);
    this.resultatEnvoye = false;
    this.interface('jeu', true, true);
    this.montre();
    this.audio.reveille();
    this.musique.lance(niveau.ambiance);
    this.commandes.vide();
  }

  pause(depuisReglages = false): void {
    if (this.etat !== 'jeu' && !depuisReglages) return;
    this.interface('pause', false, false);
    this.audio.suspend();
    if (!this.multi) this.solo.encaisse(this.session);
    this.montre(
      menuPause(
        () => this.reprendre(),
        () => this.montre(this.reglages(() => this.pause(true))),
        () => this.quitte(),
        this.session.partie.missions,
        this.multi ? null : this.boutiqueEnPause(),
      ),
    );
  }

  /** Pendant la pause : la planche choisie, la partie reprend là où elle en était. */
  private boutiqueEnPause(): AccesBoutique {
    const roule = { texte: 'Reprendre avec', action: () => this.reprendre() };
    return {
      nouveautes: this.solo.nouveautes,
      ouvre: () => this.solo.boutique(() => this.pause(true), { session: this.session, roule }),
    };
  }

  /** Seul, on revient au choix du niveau ; à plusieurs, on quitte la partie. */
  private quitte(): void {
    return this.multi ? this.afficheTitre() : this.solo.niveaux();
  }

  reprendre(): void {
    this.interface('jeu', true, true);
    this.montre();
    this.commandes.vide();
    this.audio.reprend();
  }

  private fin(): void {
    const premiere = this.etat !== 'fin';
    this.interface('fin', false, false);
    if (this.multi) return this.plusieurs.classement();
    const p = this.session.partie;
    if (premiere) this.solo.termine(this.session);
    this.montre(
      menuFin(
        {
          ...resultatDe(p, bilan(p), this.session.rang, this.solo.record),
          lieuOuvert: this.solo.lieuOuvert,
        },
        () => this.solo.suite(),
        () => this.solo.rejoue(),
        () => this.quitte(),
        this.session.ralentiDisponible ? () => this.ralenti() : null,
        { nouveautes: this.solo.nouveautes, ouvre: () => this.solo.boutique(() => this.fin()) },
      ),
    );
  }

  /** Le plus gros combo au ralenti, en boucle, jusqu'au retour au bilan. */
  private ralenti(): void {
    this.session.lanceRalenti(this.prefs.troisD);
    this.montre(
      menuRalenti(
        () => this.session.vitesseRalentiSuivante(),
        () => {
          this.session.arreteRalenti();
          this.fin();
        },
      ),
    );
  }

  private maj(dt: number): void {
    this.horloge += dt;
    this.commandes.sonde();
    // à plusieurs, la partie continue pendant la pause (sans toucher aux commandes)
    const enPause = this.etat === 'pause';
    if (enPause && !this.multi) return;
    const lues = this.commandes.lis();
    const entree = enPause ? entreeVide() : lues;
    if (this.etat === 'histoire') return this.histoire?.maj(dt);
    this.session.maj(entree, dt, vuePour(this.ecran.largeur, this.ecran.hauteur).vue);
    this.tactile.relais(this.session.relais, this.visuels.res);
    this.solo.suit(this.session);
    if (this.multi && this.etat !== 'salon') this.majCourse(this.multi, dt);
    if ((this.etat === 'jeu' || enPause) && this.session.resultatPret) this.fin();
  }

  /** À plusieurs : notre position part aux autres, et notre résultat dès l'arrivée. */
  private majCourse(m: Multi, dt: number): void {
    const { resultat } = this.session;
    m.tick(dt, { ...this.session.etatVisible(), score: resultat.score });
    if (!resultat.fini || this.resultatEnvoye) return;
    this.resultatEnvoye = true;
    m.arrive(resultat);
  }

  private dessine(): void {
    const maj = document.getElementById('maj');
    if (maj) maj.hidden = !maj.dataset.disponible || this.etat === 'jeu' || this.etat === 'histoire';
    const { ctx, largeur, hauteur } = this.ecran;
    ctx.imageSmoothingEnabled = false;
    if (this.histoire && !this.histoire.enFilm)
      return this.histoire.dessine({ ctx, largeur, hauteur, temps: this.horloge }, this.visuels);
    const t = this.tampon.prepare(largeur, hauteur);
    if (this.histoire) {
      this.histoire.dessine({ ...t, temps: this.horloge }, this.visuels);
      return this.tampon.affiche(ctx, largeur, hauteur);
    }
    const m = this.etat === 'salon' ? null : this.multi;
    const { skateur, score } = this.session.partie;
    const course = this.etat === 'fin' ? undefined : m?.enDirect(skateur.corps.x, score);
    this.session.dessine({ ...t, temps: this.horloge }, this.visuels, m?.visibles() ?? [], course);
    this.tampon.affiche(ctx, largeur, hauteur);
  }

  private coupe(): void {
    this.audio.suspend();
    this.pause();
    this.commandes.vide();
    this.tactile.relache();
  }
}
