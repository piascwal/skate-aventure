/* L'application : écrans (titre, histoire, jeu, pause, fin, progression), boucle, entrées, son, mise à jour. */
import { niveauAJouer } from '../jeu/suite';
import { type Action } from '../jeu/commandes';
import { type Clip } from '../jeu/histoire/clip';
import { clipAvant, clipFinal } from '../jeu/histoire/clips';
import { chapitreAvant, chapitreFinal } from '../jeu/histoire/scenario';
import { NIVEAUX } from '../jeu/niveaux';
import { type Ambiance } from '../jeu/niveaux/types';
import { bilan } from '../jeu/partie';
import { talentsDe } from '../jeu/progression';
import { type Rang } from '../jeu/sequences';
import { Audio } from '../moteur/audio';
import { type Ressources } from '../moteur/banque';
import { lanceBoucle } from '../moteur/boucle';
import { type Ecran } from '../moteur/ecran';
import { teinte } from '../moteur/images';
import { vuePour } from '../jeu/camera';
import { TamponPixels } from '../rendu/pixels';
import { type Visuels } from '../rendu/scene';
import { Hote } from '../reseau/hote';
import { type Multi } from '../reseau/multi';
import { urlIcone } from './dom';
import { Histoire } from './histoire';
import { Commandes } from './manettes';
import { menuFin, menuNiveaux, menuPause, menuRalenti, menuTitre, resultatDe } from './menus';
import { menuPlusieurs, menuSalon, tableauClassement } from './plusieurs';
import { chargePreferences, chargeProgression, noteResultat } from './preferences';
import { menuProgres } from './progres';
import { menuReglages, pleinEcranPaysage } from './reglages';
import { Musique } from './sons';
import { Session } from './session';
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
  private multi: Multi | null = null;
  private readonly tampon = new TamponPixels();

  constructor(
    private readonly ecran: Ecran,
    res: Ressources,
  ) {
    const icones = new Map<string, CanvasImageSource>(
      [...res.icones].map(([k, img]) => [k, k === 'etoile' ? teinte(img, '#ffd84a') : img]),
    );
    this.visuels = { res, icones };
    this.audio.regle(this.prefs.volume, !this.prefs.son);
    this.commandes.ollieJoystick = this.prefs.ollieJoystick;
    this.commandes.entrees.surAppui = (a) => this.surAppui(a);
    this.tactile = brancheTactile(this.commandes.entrees);
    this.boutonPause.style.setProperty('--icone', `url("${urlIcone('pause')}")`);
    this.boutonPause.addEventListener('click', () => this.pause());
    window.addEventListener('pointerdown', () => this.audio.reveille());
    this.session = this.vitrine();
    this.afficheTitre();
    this.surveilleArrierePlan();
    lanceBoucle(
      (dt) => this.maj(dt),
      () => this.dessine(),
    );
  }

  private vitrine(): Session {
    return new Session(NIVEAUX[0]!(), this.audio, true);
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
    if (this.multi) return this.quitteMulti();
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
        plusieurs: () => this.plusieurs(),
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
    this.joueChapitre(chapitreAvant(n, rang), niveau.ambiance, () => this.lance(n), film);
  }

  private joueChapitre(
    chapitre: ReturnType<typeof chapitreAvant>,
    ambiance: Ambiance,
    fin: () => void,
    film: Clip,
  ): void {
    this.interface('histoire', false, false);
    this.musique.lance(ambiance);
    this.histoire = new Histoire(
      chapitre,
      ambiance,
      () => {
        this.histoire = null;
        fin();
      },
      film,
    );
    this.montre(this.histoire.ecran);
  }

  private plusieurs(): void {
    this.montre(
      menuPlusieurs(this.prefs, { retour: () => this.afficheTitre(), salon: (m) => this.entreSalon(m) }),
    );
  }

  private entreSalon(m: Multi): void {
    this.multi = m;
    m.surSalon = () => {
      if (this.etat === 'salon') this.afficheSalon();
    };
    m.surDepart = (n) => this.lance(n);
    m.surClassement = () => {
      if (this.etat === 'fin') this.fin();
    };
    m.surCoupure = () => this.quitteMulti();
    this.afficheSalon();
  }

  private afficheSalon(): void {
    const m = this.multi;
    if (!m) return this.afficheTitre();
    if (this.etat !== 'salon' && m.role instanceof Hote) m.role.rouvre();
    this.interface('salon', false, false);
    this.musique.arrete();
    this.montre(menuSalon(m, NIVEAUX.length, () => this.quitteMulti()));
  }

  private quitteMulti(): void {
    this.multi?.ferme();
    this.multi = null;
    this.afficheTitre();
  }

  lance(numero: number): void {
    pleinEcranPaysage(this.prefs);
    this.numero = numero;
    this.resultat = null;
    const niveau = NIVEAUX[numero - 1]!();
    // en multijoueur, tout le monde a les mêmes talents
    const talents = this.multi ? undefined : talentsDe(this.progres.stats);
    this.session = new Session(niveau, this.audio, false, talents);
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
    const p = this.session.partie;
    const b = bilan(p);
    const rang = this.session.rang;
    if (premiere && !this.multi)
      this.resultat = { ...noteResultat(this.progres, this.numero, b.total, rang, NIVEAUX.length), rang };
    if (premiere) this.multi?.arrive(b.total, p.temps);
    const resultat = resultatDe(p, b, rang, this.resultat?.record ?? false);
    if (this.multi) {
      const m = this.multi;
      return this.montre(
        menuFin(resultat, null, null, () => this.afficheSalon(), tableauClassement(m.classement)),
      );
    }
    this.montre(
      menuFin(
        resultat,
        () => this.suite(),
        () => this.lance(this.numero),
        () => this.afficheTitre(),
        null,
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
    if (this.etat === 'pause') return;
    const entree = this.commandes.lis();
    if (this.etat === 'histoire') return this.histoire?.maj(dt);
    this.session.maj(entree, dt, vuePour(this.ecran.largeur, this.ecran.hauteur).vue);
    if (this.multi && (this.etat === 'jeu' || this.etat === 'fin'))
      this.multi.tick(dt, this.session.etatVisible());
    if (this.etat === 'jeu' && this.session.resultatPret) this.fin();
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
    this.session.dessine({ ...t, temps: this.horloge }, this.visuels, this.multi?.visibles() ?? []);
    this.tampon.affiche(ctx, largeur, hauteur);
  }

  private surveilleArrierePlan(): void {
    const coupe = () => {
      this.audio.suspend();
      this.pause();
      this.commandes.vide();
      this.tactile.relache();
    };
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') coupe();
    });
    window.addEventListener('blur', coupe);
    window.addEventListener('pagehide', coupe);
  }
}
