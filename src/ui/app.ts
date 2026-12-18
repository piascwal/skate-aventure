/* L'application : écrans (titre, intro, jeu, pause, fin), boucle, entrées, son, mise à jour. */
import { type Action, actionDeTouche } from '../jeu/commandes';
import { type EntreeJeu } from '../jeu/entree';
import { NIVEAUX } from '../jeu/niveaux';
import { bilan } from '../jeu/partie';
import { Audio } from '../moteur/audio';
import { type Ressources } from '../moteur/banque';
import { lanceBoucle } from '../moteur/boucle';
import { type Ecran } from '../moteur/ecran';
import { Entrees } from '../moteur/entrees';
import { teinte } from '../moteur/images';
import { vuePour } from '../jeu/camera';
import { type Visuels } from '../rendu/scene';
import { Hote } from '../reseau/hote';
import { type Multi } from '../reseau/multi';
import { menuFin, menuPause, menuTitre } from './menus';
import { menuPlusieurs, menuSalon, tableauClassement } from './plusieurs';
import { chargePreferences, chargeProgression, noteResultat } from './preferences';
import { menuReglages } from './reglages';
import { Musique } from './sons';
import { Session } from './session';
import { brancheTactile } from './tactile';

type Etat = 'titre' | 'jeu' | 'pause' | 'fin' | 'salon';

export class App {
  private etat: Etat = 'titre';
  private session: Session;
  private numero = 1;
  private readonly audio = new Audio();
  private readonly musique = new Musique(this.audio);
  private readonly entrees = new Entrees<Action>(actionDeTouche);
  private readonly prefs = chargePreferences();
  private readonly progres = chargeProgression();
  private readonly visuels: Visuels;
  private readonly couche = document.getElementById('couche')!;
  private readonly boutonPause = document.getElementById('bouton-pause') as HTMLButtonElement;
  private readonly tactile: (visible: boolean) => void;
  private horloge = 0;
  private record = false;
  private multi: Multi | null = null;

  constructor(
    private readonly ecran: Ecran,
    res: Ressources,
  ) {
    const icones = new Map<string, CanvasImageSource>(
      [...res.icones].map(([k, img]) => [k, k === 'etoile' ? teinte(img, '#ffd84a') : img]),
    );
    this.visuels = { res, icones };
    this.audio.regle(this.prefs.volume, !this.prefs.son);
    this.entrees.surAppui = (a) => this.surAppui(a);
    this.tactile = brancheTactile(this.entrees);
    this.boutonPause.style.backgroundImage = `url("${import.meta.env.BASE_URL}sprites/icones/pause.png")`;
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
  }

  private montre(...ecrans: HTMLElement[]): void {
    this.couche.replaceChildren(...ecrans);
  }

  afficheTitre(): void {
    if (this.multi) return this.quitteMulti();
    this.etat = 'titre';
    this.tactile(false);
    this.boutonPause.hidden = true;
    this.musique.arrete();
    if (!this.session.vitrine) this.session = this.vitrine();
    this.montre(
      menuTitre(this.progres.debloque, NIVEAUX.length, this.progres.records, {
        jouer: (n) => this.lance(n),
        plusieurs: () => this.plusieurs(),
        reglages: () => this.montre(menuReglages(this.prefs, this.audio, () => this.afficheTitre())),
      }),
    );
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
    this.etat = 'salon';
    this.tactile(false);
    this.boutonPause.hidden = true;
    this.musique.arrete();
    this.montre(menuSalon(m, NIVEAUX.length, () => this.quitteMulti()));
  }

  private quitteMulti(): void {
    this.multi?.ferme();
    this.multi = null;
    this.afficheTitre();
  }

  lance(numero: number): void {
    this.numero = numero;
    const niveau = NIVEAUX[numero - 1]!();
    this.session = new Session(niveau, this.audio);
    this.etat = 'jeu';
    this.montre();
    this.tactile(true);
    this.boutonPause.hidden = false;
    this.audio.reveille();
    this.musique.lance(niveau.ambiance);
    this.entrees.toutLacher();
    this.entrees.lisFronts();
  }

  pause(): void {
    if (this.etat !== 'jeu') return;
    this.etat = 'pause';
    this.tactile(false);
    this.audio.suspend();
    this.montre(
      menuPause(
        () => this.reprendre(),
        () => this.montre(menuReglages(this.prefs, this.audio, () => this.pause2())),
        () => this.afficheTitre(),
      ),
    );
  }

  private pause2(): void {
    this.etat = 'jeu';
    this.pause();
  }

  reprendre(): void {
    this.etat = 'jeu';
    this.montre();
    this.tactile(true);
    this.entrees.toutLacher();
    this.audio.reprend();
  }

  private fin(): void {
    const premiere = this.etat !== 'fin';
    this.etat = 'fin';
    this.tactile(false);
    this.boutonPause.hidden = true;
    const p = this.session.partie;
    const b = bilan(p);
    if (premiere) this.record = noteResultat(this.progres, this.numero, b.total, NIVEAUX.length);
    if (premiere) this.multi?.arrive(b.total, p.temps);
    const suivant = this.numero < NIVEAUX.length ? () => this.lance(this.numero + 1) : null;
    const resultat = {
      niveau: `${p.niveau.numero}. ${p.niveau.nom}`,
      rang: this.session.rang,
      score: b.score,
      etoiles: b.etoiles,
      bonusTemps: b.temps,
      temps: p.temps,
      meilleurCombo: p.meilleurCombo,
      total: b.total,
      record: this.record,
    };
    if (this.multi) {
      const m = this.multi;
      return this.montre(
        menuFin(resultat, null, null, () => this.afficheSalon(), tableauClassement(m.classement)),
      );
    }
    this.montre(
      menuFin(
        resultat,
        suivant,
        () => this.lance(this.numero),
        () => this.afficheTitre(),
      ),
    );
  }

  private lisEntree(): EntreeJeu {
    const e = this.entrees;
    const { appuis, relaches } = e.lisFronts();
    const g = e.tenue('gauche');
    const d = e.tenue('droite');
    return {
      dir: g === d ? 0 : g ? -1 : 1,
      sautTenu: e.tenue('saut'),
      sautAppui: appuis.has('saut'),
      sautRelache: relaches.has('saut'),
      trickTenu: e.tenue('trick'),
      trickAppui: appuis.has('trick'),
      trickRelache: relaches.has('trick'),
    };
  }

  private maj(dt: number): void {
    this.horloge += dt;
    if (this.etat === 'pause') return;
    const entree = this.lisEntree();
    this.session.maj(entree, dt, vuePour(this.ecran.largeur, this.ecran.hauteur).vue);
    if (this.multi && (this.etat === 'jeu' || this.etat === 'fin'))
      this.multi.tick(dt, this.session.etatVisible());
    if (this.etat === 'jeu' && this.session.resultatPret) this.fin();
  }

  private dessine(): void {
    const maj = document.getElementById('maj');
    if (maj) maj.hidden = !maj.dataset.disponible || this.etat === 'jeu';
    const { ctx, largeur, hauteur } = this.ecran;
    ctx.imageSmoothingEnabled = false;
    const fantomes = this.multi?.visibles() ?? [];
    this.session.dessine({ ctx, largeur, hauteur, temps: this.horloge }, this.visuels, fantomes);
  }

  private surveilleArrierePlan(): void {
    const coupe = () => {
      this.audio.suspend();
      this.pause();
      this.entrees.toutLacher();
    };
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') coupe();
    });
    window.addEventListener('blur', coupe);
    window.addEventListener('pagehide', coupe);
  }
}
