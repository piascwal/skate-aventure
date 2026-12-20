/* Une partie en cours à l'écran : intro, jeu, arrivée ; caméra, animation, sons et effets. */
import { type Pose, poseDe } from '../jeu/animation';
import { type Camera, creeCamera, majCamera, vuePour } from '../jeu/camera';
import { type EntreeJeu, entreeVide } from '../jeu/entree';
import { type Niveau } from '../jeu/niveaux/types';
import { type Partie, type Son, bilan, creePartie, majPartie } from '../jeu/partie';
import { type Talents } from '../jeu/progression';
import { numeroMouvement } from '../jeu/planches';
import { Enregistreur, type ImageRalenti } from '../jeu/ralenti';
import { PHYSIQUE } from '../jeu/reglages';
import { type Rang, dureeIntro, poseArrivee, poseIntro, rangDe } from '../jeu/sequences';
import { type Audio } from '../moteur/audio';
import { Effets } from '../rendu/effets';
import { type Fantome } from '../rendu/fantomes';
import { Lecteur } from '../rendu/lecteur';
import { type Visuels, dessineJeu } from '../rendu/scene';
import { type Cadre } from '../rendu/vue';
import { joueSon } from './sons';

/** Le résultat est affiché un peu après l'arrivée. */
export const DELAI_RESULTAT = 2;
/** vitesse à laquelle le fond rattrape la hauteur du sol (par seconde) */
const SUIVI_SOL = 3;
/** vitesse du ralenti du meilleur combo, et pause avant de le relancer (s) */
const VITESSE_RALENTI = 0.35;
const PAUSE_RALENTI = 0.8;

interface Lecture {
  images: readonly ImageRalenti[];
  i: number;
  t: number;
}

export interface EtatVisible {
  x: number;
  y: number;
  angle: number;
  sens: 1 | -1;
  anim: string;
  image: number;
  horsPlanche: boolean;
  /** planche dessinée en code (numéro du mouvement, 0 = aucune) et où en est son mouvement */
  planche: number;
  progres: number;
}

export class Session {
  readonly partie: Partie;
  readonly cam: Camera;
  readonly lecteur = new Lecteur();
  readonly effets = new Effets();
  temps = 0;
  pose: Pose;
  private visuels: Visuels | null = null;
  private poussiere = 0;
  /** hauteur du sol suivie lentement (le fond s'y accroche) */
  private sol: number;
  /** meilleur combo de la partie, enregistré pour le ralenti, et sa lecture en cours */
  private readonly enregistreur = new Enregistreur();
  private recordCombo = 0;
  private lecture: Lecture | null = null;

  /** `vitrine` : sur l'écran titre, le skateur attend, on ne joue pas */
  constructor(
    niveau: Niveau,
    private readonly audio: Audio,
    readonly vitrine = false,
    talents?: Talents,
  ) {
    this.partie = creePartie(niveau, talents);
    const c = this.partie.skateur.corps;
    this.cam = creeCamera(c.x + 60, c.y - 40);
    this.sol = c.y;
    this.pose = poseDe(this.partie.skateur, niveau.ambiance);
    if (vitrine) this.temps = dureeIntro;
  }

  get enIntro(): boolean {
    return this.temps < dureeIntro;
  }

  get rang(): Rang {
    return rangDe(bilan(this.partie).total, this.partie.niveau.paliers);
  }

  get resultatPret(): boolean {
    return (this.partie.arrivee ?? 0) >= DELAI_RESULTAT;
  }

  get ralentiDisponible(): boolean {
    return (this.enregistreur.meilleur?.length ?? 0) > 1;
  }

  lanceRalenti(): void {
    const images = this.enregistreur.meilleur;
    this.lecture = images ? { images, i: 0, t: 0 } : null;
  }

  arreteRalenti(): void {
    this.lecture = null;
  }

  /** Le ralenti avance plus lentement que le jeu ; à la fin, une courte pause, puis il recommence. */
  private avanceRalenti(l: Lecture, dt: number): void {
    l.t += dt * VITESSE_RALENTI;
    while (l.i < l.images.length - 1 && l.t >= l.images[l.i]!.dt) l.t -= l.images[l.i++]!.dt;
    if (l.i >= l.images.length - 1 && l.t > PAUSE_RALENTI * VITESSE_RALENTI) {
      l.i = 0;
      l.t = 0;
    }
  }

  /** Une image pour le ralenti (seulement pendant la course : ni intro, ni arrivée, ni vitrine). */
  private enregistre(dt: number): void {
    const p = this.partie;
    if (this.vitrine || this.enIntro || p.arrivee !== null) return;
    const v = this.etatVisible();
    const record = p.meilleurCombo > this.recordCombo;
    this.recordCombo = p.meilleurCombo;
    const combo = p.skateur.tricks.combo.elements.length > 0;
    this.enregistreur.enregistre(
      { ...v, camX: this.cam.x, camY: this.cam.y, sol: this.sol, dt },
      combo,
      record,
    );
  }

  maj(entree: EntreeJeu, dt: number, vue: { largeur: number; hauteur: number }): void {
    if (this.lecture) return this.avanceRalenti(this.lecture, dt);
    this.temps += dt;
    const p = this.partie;
    const intro = poseIntro(this.temps);
    if (!intro) majPartie(p, this.vitrine ? entreeVide() : entree, dt);
    const sol = p.skateur.corps.sol;
    this.pose =
      intro?.pose ??
      (p.arrivee !== null ? poseArrivee(p.arrivee, this.rang) : null) ??
      poseDe(p.skateur, p.niveau.ambiance);
    this.lecteur.avance(this.pose, dt);
    this.effetsContinus(dt);
    this.sons(sol?.vitesse ?? 0);
    this.effets.maj(dt);
    const c = p.skateur.corps;
    // le fond suit le quai (pas une passerelle, un module ou un rail au-dessus)
    if (sol && p.niveau.traces[sol.trace]?.genre === 'sol')
      this.sol += (c.y - this.sol) * Math.min(1, SUIVI_SOL * dt);
    // au sol, la vitesse le long de la piste : elle ne s'inverse pas en haut d'une boucle
    const avance = sol ? Math.abs(sol.vitesse) * c.sens : c.vx;
    const limites = { xMin: p.niveau.xMin, xMax: p.niveau.xMax };
    const decalage = this.vitrine ? vue.largeur * 0.22 : 0;
    majCamera(
      this.cam,
      { x: c.x + decalage, y: c.y, avance: this.vitrine ? 0 : avance, chute: sol ? 0 : c.vy },
      vue,
      limites,
      dt,
    );
    this.enregistre(dt);
  }

  /** Poussière quand on pousse, étincelles en grind. */
  private effetsContinus(dt: number): void {
    const sk = this.partie.skateur;
    const c = sk.corps;
    if (sk.tricks.phase === 'grind' && Math.random() < 0.7)
      this.effets.emet('etincelle', c.x, c.y, 2, c.sens);
    this.poussiere -= dt;
    if (sk.pousse && this.poussiere <= 0) {
      this.poussiere = 0.28;
      this.effets.emet(this.partie.niveau.ambiance === 'neige' ? 'neige' : 'poussiere', c.x, c.y, 3, c.sens);
    }
  }

  /** Effet visuel de chaque son du jeu (réception, chute, étoile…). */
  private effetDe(s: Son): void {
    const sk = this.partie.skateur;
    const c = sk.corps;
    const sol = this.partie.niveau.ambiance === 'neige' ? 'neige' : 'poussiere';
    const e = this.effets;
    if (s === 'reception' || s === 'ollie') e.emet(sol, c.x, c.y, s === 'ollie' ? 5 : 10, c.sens);
    if (s === 'chute') {
      e.emet(sol, c.x, c.y, 18, c.sens);
      this.cam.secousse = 6;
    }
    if (s === 'parfait') {
      e.emet('eclat', c.x, c.y - 24, 16);
      e.eclair = 0.35;
    }
    if (s === 'etoile' || s === 'ressort' || s === 'boost') e.emet('eclat', c.x, c.y - 24, 6);
    if (s === 'acclamation') {
      e.emet('confetti', c.x, c.y - 60, 40);
      this.cam.secousse = 2.5;
    }
    if (s === 'paf' || s === 'perte') this.cam.secousse = 4;
    if (s === 'trick') this.enchaine();
  }

  /** Figure ajoutée à un combo : plus il est long, plus ça secoue et ça brille. */
  private enchaine(): void {
    const n = this.partie.skateur.tricks.combo.elements.length;
    if (n < 2) return;
    const c = this.partie.skateur.corps;
    this.effets.emet('eclat', c.x, c.y - 24, Math.min(24, 4 + n * 3));
    this.cam.secousse = Math.max(this.cam.secousse, Math.min(5, 0.8 + n * 0.6));
    if (n >= 4) this.effets.eclair = Math.max(this.effets.eclair, Math.min(0.3, 0.06 * n));
  }

  private sons(vitesse: number): void {
    for (const s of this.partie.sons) {
      joueSon(this.audio, s);
      this.effetDe(s);
    }
    this.partie.sons.length = 0;
    const roule = this.partie.skateur.corps.sol !== null && !this.vitrine;
    const k = Math.min(1, Math.abs(vitesse) / PHYSIQUE.vitesseMax);
    const grind = this.partie.skateur.tricks.phase === 'grind';
    this.audio.regleRoulement(roule ? k * (grind ? 0.5 : 0.25) : 0, grind ? 2400 : 300 + k * 900);
  }

  /** Où en est le skateur, pour les autres joueurs (pendant l'intro, il arrive à pied). */
  etatVisible(): EtatVisible {
    const c = this.partie.skateur.corps;
    const a = this.visuels?.res.anims.get(this.pose.anim);
    return {
      x: c.x - (poseIntro(this.temps)?.recul ?? 0),
      y: c.y,
      angle: c.angle,
      sens: c.sens,
      anim: this.pose.anim,
      image: a ? this.lecteur.image(this.pose, a) : 0,
      horsPlanche: this.pose.horsPlanche,
      planche: numeroMouvement(this.pose.planche?.mouvement),
      progres: this.pose.planche?.progres ?? 0,
    };
  }

  dessine(cadre: Omit<Cadre, 'cam' | 'vue' | 'zoom'>, v: Visuels, fantomes: readonly Fantome[] = []): void {
    this.visuels = v;
    const { vue, zoom } = vuePour(cadre.largeur, cadre.hauteur);
    const l = this.lecture;
    if (l) return this.dessineRalenti(l.images[l.i]!, { ...cadre, vue, zoom }, v);
    const c = this.partie.skateur.corps;
    const intro = poseIntro(this.temps);
    const x = c.x;
    if (intro) c.x -= intro.recul;
    dessineJeu(
      { ...cadre, cam: this.cam, vue, zoom, sol: this.sol },
      this.partie,
      this.pose,
      this.lecteur,
      v,
      {
        fantomes,
        hud: !this.vitrine,
        effets: this.effets,
        ferveur: this.vitrine ? 0.3 : this.partie.ferveur,
      },
    );
    c.x = x;
  }

  private dessineRalenti(f: ImageRalenti, cadre: Omit<Cadre, 'cam' | 'sol'>, v: Visuels): void {
    const cam = { ...this.cam, x: f.camX, y: f.camY, secousse: 0 };
    dessineJeu({ ...cadre, cam, sol: f.sol }, this.partie, this.pose, this.lecteur, v, {
      fantomes: [],
      hud: false,
      effets: null,
      ferveur: 1,
      ralenti: { ...f, nom: '' },
    });
  }
}
