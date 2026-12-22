/* L'application : écrans (titre, histoire, jeu, pause, fin, progression), boucle, entrées, son, mise à jour. */
import { niveauAJouer } from '../jeu/suite';
import { type Action } from '../jeu/commandes';
import { clipAvant, clipFinal } from '../jeu/histoire/clips';
import { filmPapierAvant } from '../jeu/histoire/papier/films';
import { type FilmPapier } from '../jeu/histoire/papier/types';
import { chapitreAvant, chapitreFinal } from '../jeu/histoire/scenario';
import { NIVEAUX } from '../jeu/niveaux';
import { type Ambiance, type Niveau } from '../jeu/niveaux/types';
import { bilan } from '../jeu/partie';
import { talentsDe } from '../jeu/progression';
import { regleNiveau } from '../jeu/modes';
import { persoDe } from '../jeu/persos';
import { type Rang } from '../jeu/sequences';
import { Audio } from '../moteur/audio';
import { type Ressources } from '../moteur/banque';
import { surveilleArrierePlan, surveilleSon } from '../moteur/arriere-plan';
import { lanceBoucle } from '../moteur/boucle';
import { type Ecran } from '../moteur/ecran';
import { vuePour } from '../jeu/camera';
import { TamponPixels } from '../rendu/pixels';
import { type Visuels, creeVisuels } from '../rendu/scene';
import { type Multi } from '../reseau/multi';
import { type Depart } from '../reseau/protocole';
import { urlIcone } from './dom';
import { Histoire } from './histoire';
import { entreeVide } from '../jeu/entree';
import { Commandes } from './manettes';
import { menuFin, menuNiveaux, menuPause, menuRalenti, menuTitre, resultatDe } from './menus';
import { JeuPlusieurs } from './jeu-plusieurs';
import { chargePreferences, chargeProgression, noteResultat } from './preferences';
import { menuProgres } from './progres';
import { menuReglages, pleinEcranPaysage } from './reglages';
import { Musique } from './sons';
import { type OptionsSession, Session } from './session';
import { type Tactile, brancheTactile } from './tactile';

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
  private resultat: { record: boolean; points: number; rang: Rang } | null = null;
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
    this.commandes.ollieJoystick = this.prefs.ollieJoystick;
    this.commandes.entrees.surAppui = (a) => this.surAppui(a);
    this.tactile = brancheTactile(this.commandes.entrees);
    this.boutonPause.style.setProperty('--icone', `url("${urlIcone('pause')}")`);
    this.boutonPause.addEventListener('click', () => this.pause());
    surveilleSon(this.audio, () => this.etat === 'pause');
    this.session = this.vitrine();
    this.afficheTitre();
    surveilleArrierePlan(() => this.coupe());
    lanceBoucle(
      (dt) => this.maj(dt),
      () => this.dessine(),
    );
  }

  private vitrine(): Session {
    return new Session(NIVEAUX[0]!(), this.audio, { vitrine: true });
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
    if (!this.session.vitrine) this.session = this.vitrine();
    const titre = () => this.afficheTitre();
    this.montre(
      menuTitre({
        jouer: () => {
          pleinEcranPaysage(this.prefs);
          this.raconte(niveauAJouer(this.progres.rangs, NIVEAUX.length));
        },
        niveaux: () => this.montre(menuNiveaux((n) => this.lance(n), titre)),
        plusieurs: () => this.plusieurs.ouvre(),
        progression: () => this.montre(menuProgres(this.progres, 0, titre)),
        reglages: () => this.montre(this.reglages(titre)),
      }),
    );
  }

  private reglages(retour: () => void): HTMLElement {
    return menuReglages(this.prefs, this.audio, () => {
      this.commandes.ollieJoystick = this.prefs.ollieJoystick;
      retour();
    });
  }

  /** Chapitre de l'histoire avant le niveau `n`, puis le niveau. */
  private raconte(n: number): void {
    if (!this.prefs.histoire) return this.lance(n);
    const rang = (this.progres.rangs[n - 1] as Rang | undefined) ?? null;
    const niveau = NIVEAUX[n - 1]!();
    const film = clipAvant(n, niveau.nom, rang);
    this.joueChapitre(chapitreAvant(n, rang), niveau.ambiance, () => this.lance(n), film, filmPapierAvant(n));
  }

  private joueChapitre(
    chapitre: ReturnType<typeof chapitreAvant>,
    ambiance: Ambiance,
    fin: () => void,
    film: ReturnType<typeof clipFinal>,
    papier: FilmPapier | null = null,
  ): void {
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
    this.demarre(NIVEAUX[numero - 1]!(), { talents: talentsDe(this.progres.stats) });
  }

  /** Partie à plusieurs : tout le monde a les mêmes talents, et le chrono suit le temps réel. */
  private lanceCourse(d: Depart): void {
    const creer = NIVEAUX[d.niveau - 1];
    if (!creer) return this.plusieurs.quitte();
    const debut = performance.now();
    this.demarre(regleNiveau(creer(), d.mode), {
      perso: persoDe(this.prefs.perso),
      horloge: () => (performance.now() - debut) / 1000,
    });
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

  pause(): void {
    if (this.etat !== 'jeu') return;
    this.interface('pause', false, false);
    this.audio.suspend();
    this.montre(
      menuPause(
        () => this.reprendre(),
        () => this.montre(this.reglages(() => this.pause2())),
        () => this.afficheTitre(),
      ),
    );
  }

  private pause2(): void {
    this.etat = 'jeu';
    this.pause();
  }

  reprendre(): void {
    this.interface('jeu', true, true);
    this.montre();
    this.commandes.vide();
    this.audio.reprend();
  }

  /** Après un niveau : progression s'il y a des points, puis chapitre suivant (ou final). */
  private suite(): void {
    const apres = () => {
      if (this.numero < NIVEAUX.length) return this.raconte(this.numero + 1);
      if (!this.prefs.histoire) return this.afficheTitre();
      const rang = this.resultat?.rang ?? null;
      this.joueChapitre(chapitreFinal(rang), 'neige', () => this.afficheTitre(), clipFinal(rang));
    };
    const points = this.resultat?.points ?? 0;
    if (points > 0 || this.progres.libres > 0) this.montre(menuProgres(this.progres, points, apres));
    else apres();
  }

  private fin(): void {
    const premiere = this.etat !== 'fin';
    this.interface('fin', false, false);
    if (this.multi) return this.plusieurs.classement();
    const p = this.session.partie;
    const b = bilan(p);
    const rang = this.session.rang;
    if (premiere)
      this.resultat = { ...noteResultat(this.progres, this.numero, b.total, rang, NIVEAUX.length), rang };
    const resultat = resultatDe(p, b, rang, this.resultat?.record ?? false);
    this.montre(
      menuFin(
        resultat,
        () => this.suite(),
        () => this.lance(this.numero),
        () => this.afficheTitre(),
        this.session.ralentiDisponible ? () => this.ralenti() : null,
      ),
    );
  }

  /** Le plus gros combo au ralenti, en boucle, jusqu'au retour au bilan. */
  private ralenti(): void {
    this.session.lanceRalenti();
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
