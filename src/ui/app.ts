/* L'application : écrans (titre, histoire, jeu, pause, fin, progression), boucle, entrées, son, mise à jour. */
import { type Action } from '../jeu/commandes';
import { NIVEAUX } from '../jeu/niveaux';
import { type Niveau } from '../jeu/niveaux/types';
import { bilan } from '../jeu/partie';
import { persoDe } from '../jeu/persos';
import { regleNiveau } from '../jeu/modes';
import { type Rang } from '../jeu/sequences';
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
import { ouvreChoixRider } from './choix-rider';
import { Histoire } from './histoire';
import { entreeVide } from '../jeu/entree';
import { type ChapitreAJouer, chapitreDeFin, chapitreDuNiveau } from './chapitres';
import { Commandes } from './manettes';
import { menuFin, menuPause, menuRalenti, menuTitre, resultatDe } from './menus';
import { JeuPlusieurs } from './jeu-plusieurs';
import { type Progression, chargePreferences, chargeProgression } from './preferences';
import * as solo from './solo';
import { menuProgres } from './progres';
import { menuReglages, pleinEcranPaysage } from './reglages';
import { Musique } from './sons';
import { type OptionsSession, Session } from './session';
import { optionsCourse, optionsSolo } from './options-partie';
import { vignetteNiveau } from './vignette-niveau';
import { type Tactile, brancheBoutonPause, brancheTactile } from './tactile';

type Etat = 'titre' | 'histoire' | 'jeu' | 'pause' | 'fin' | 'salon';

const BOUTONS_SUITE: readonly Action[] = ['saut', 'trick', 'manual'];

export class App {
  private etat: Etat = 'titre';
  private session: Session;
  private histoire: Histoire | null = null;
  private numero = 1;
  private readonly audio = new Audio();
  private readonly musique = new Musique(this.audio);
  private readonly commandes = new Commandes();
  private readonly prefs = chargePreferences();
  private readonly progres = chargeProgression();
  private readonly visuels: Visuels;
  private readonly couche = document.getElementById('couche')!;
  private readonly boutonPause = document.getElementById('bouton-pause') as HTMLButtonElement;
  private readonly tactile: Tactile;
  private horloge = 0;
  private resultat: solo.ResultatSolo | null = null;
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

  private vitrine(niveau = NIVEAUX[0]!()): Session {
    return new Session(niveau, this.audio, { vitrine: true, perso: persoDe(this.prefs.rider) });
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
    if (!this.session.vitrine || this.session.partie.niveau.numero > 1) this.session = this.vitrine();
    const titre = () => this.afficheTitre();
    this.montre(
      menuTitre({
        jouer: () => {
          pleinEcranPaysage(this.prefs);
          this.choixRider();
        },
        plusieurs: () => this.plusieurs.ouvre(),
        progression: () => this.montre(menuProgres(this.progres, 0, titre)),
        reglages: () => this.montre(this.reglages(titre, this.progres)),
      }),
    );
  }

  /** Début de l'histoire : MAT ou MAR-1, puis le niveau. */
  private choixRider(): void {
    ouvreChoixRider(this.prefs, this.visuels.res, {
      montre: (e) => this.montre(e),
      suite: () => this.choixNiveau(null),
      retour: () => this.afficheTitre(),
    });
  }

  /** Choix du niveau et de ses missions (sans départ : le premier niveau pas encore fini). */
  private choixNiveau(depart: number | null): void {
    this.interface('titre', false, false);
    this.musique.arrete();
    solo.ouvreChoix(this.progres, depart, {
      montre: (e) => this.montre(e),
      vitrine: (niveau) => (this.session = this.vitrine(niveau)),
      vignette: (niveau) => vignetteNiveau(this.visuels, niveau),
      raconte: (n) => this.raconte(n),
      retour: () => this.choixRider(),
    });
  }

  private reglages(retour: () => void, progres: Progression | null = null): HTMLElement {
    return menuReglages(this.prefs, this.audio, retour, progres);
  }

  /** Chapitre de l'histoire avant le niveau `n`, puis le niveau. */
  private raconte(n: number): void {
    if (!this.prefs.histoire) return this.lance(n);
    const rang = (this.progres.rangs[n - 1] as Rang | undefined) ?? null;
    const c = chapitreDuNiveau(NIVEAUX[n - 1]!(), rang, this.prefs.troisD);
    this.joueChapitre(c, () => this.lance(n));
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

  lance(numero: number): void {
    pleinEcranPaysage(this.prefs);
    this.numero = numero;
    this.resultat = null;
    this.demarre(NIVEAUX[numero - 1]!(), optionsSolo(this.progres, numero, this.prefs));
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
    this.montre(
      menuPause(
        () => this.reprendre(),
        () => this.montre(this.reglages(() => this.pause(true))),
        () => this.quitte(),
        this.session.partie.missions,
      ),
    );
  }

  /** Seul, on revient au choix du niveau ; à plusieurs, on quitte la partie. */
  private quitte(): void {
    return this.multi ? this.afficheTitre() : this.choixNiveau(this.numero);
  }

  reprendre(): void {
    this.interface('jeu', true, true);
    this.montre();
    this.commandes.vide();
    this.audio.reprend();
  }

  /** Après un niveau : progression s'il y a des points, puis le niveau suivant et ses défis (ou le film final). */
  private suite(): void {
    const apres = () => {
      if (this.numero < NIVEAUX.length) return this.choixNiveau(this.numero + 1);
      if (!this.prefs.histoire) return this.afficheTitre();
      const rang = this.resultat?.rang ?? null;
      this.joueChapitre(chapitreDeFin(rang, this.prefs.troisD), () => this.afficheTitre());
    };
    const points = this.resultat?.points ?? 0;
    if (!points && !this.progres.libres) return apres();
    this.montre(menuProgres(this.progres, points, apres));
  }

  private fin(): void {
    const premiere = this.etat !== 'fin';
    this.interface('fin', false, false);
    if (this.multi) return this.plusieurs.classement();
    const p = this.session.partie;
    if (premiere) this.resultat = solo.enregistreFin(this.progres, this.session);
    this.montre(
      menuFin(
        resultatDe(p, bilan(p), this.session.rang, this.resultat?.record ?? false),
        () => this.suite(),
        () => this.lance(this.numero),
        () => this.quitte(),
        this.session.ralentiDisponible ? () => this.ralenti() : null,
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
    solo.enregistreMissions(this.progres, this.session);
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
