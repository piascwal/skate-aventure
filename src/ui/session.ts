/* Une partie en cours à l'écran : intro, jeu, arrivée ; caméra, animation, sons et effets. */
import { type Pose, poseDe } from '../jeu/animation';
import { type Camera, creeCamera, majCamera, vuePour } from '../jeu/camera';
import { creeDuo, duoPossible, relaisPossible } from '../jeu/duo';
import { type EcartPlanche } from '../jeu/duo-planches';
import { ralentiDuMove } from '../jeu/duo-moves';
import { type EntreeJeu, entreeVide } from '../jeu/entree';
import { creeSuivi } from '../jeu/missions/suivi';
import { type Acquis } from '../jeu/missions/types';
import { type Niveau } from '../jeu/niveaux/types';
import { type Resultat } from '../jeu/modes';
import { MAT } from '../jeu/persos';
import { type Perso } from '../jeu/persos/types';
import { type Partie, bilan, creePartie, majPartie } from '../jeu/partie';
import { type Talents } from '../jeu/progression';
import { type Planche, numeroMouvement } from '../jeu/planches';
import { Enregistreur } from '../jeu/ralenti';
import { PHYSIQUE } from '../jeu/reglages';
import { type Rang, dureeIntro, poseArrivee, poseIntro, rangDe } from '../jeu/sequences';
import { type Audio } from '../moteur/audio';
import { animsDe } from '../moteur/banque';
import { solSous } from '../jeu/geometrie/support';
import { EcranMove } from '../rendu/ecran-move';
import { Filmeur } from '../rendu/filmeur';
import { Effets } from '../rendu/effets';
import { xDessin } from '../rendu/skateur';
import { type Fantome } from '../rendu/fantomes';
import { type Concurrent } from '../rendu/hud-course';
import { Lecteur } from '../rendu/lecteur';
import { type Visuels, dessineJeu } from '../rendu/scene';
import { type Cadre } from '../rendu/vue';
import { Replay } from './replay';
import { effetDe } from './effets-jeu';
import { joueSon } from './sons';

/** Le résultat est affiché un peu après l'arrivée. */
export const DELAI_RESULTAT = 2;
/** vitesse à laquelle le fond rattrape la hauteur du sol (par seconde) */
const SUIVI_SOL = 3;
/** ce qu'on voit au-delà du mur qui ferme un niveau à gauche */
const VUE_DU_MUR = 90;

/** le jeu presque figé par un move à deux : ce que le replay garde de ce temps */
const PART_FIGEE = 0.5;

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
  ecart?: EcartPlanche;
}

export interface OptionsSession {
  /** sur l'écran titre, le skateur attend, on ne joue pas */
  vitrine?: boolean;
  talents?: Talents;
  perso?: Perso;
  /** en solo : l'autre rider, qui suit et filme */
  filmeur?: Perso;
  /** en arcade : missions déjà réussies sur ce niveau (sans elles, la partie n'a pas de missions) */
  acquis?: Acquis;
  /** à plusieurs : temps réel (s) depuis le départ ; le chrono le suit même si le téléphone rame ou se met en
      pause, pour que tout le monde joue la même durée */
  horloge?: () => number;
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
  /** meilleur combo de la partie, enregistré pour le ralenti, et sa lecture en cours (en 3D si possible) */
  private readonly enregistreur = new Enregistreur();
  private recordCombo = 0;
  private replay: Replay | null = null;
  /** figures du combo en cours déjà enregistrées (pour marquer l'image où chacune commence) */
  private figuresVues = 0;

  readonly vitrine: boolean;
  private depart: Perso;
  readonly filmeur: Filmeur | null;
  /** en duo : les moves à deux à l'écran (peinture, nom, coup de zoom, ralenti) */
  private readonly move: EcranMove | null;
  private readonly horloge: (() => number) | null;
  /** tours vus (niveau en boucle : la caméra saute au départ au lieu de traverser le niveau) */
  private tours = 0;

  constructor(
    niveau: Niveau,
    private readonly audio: Audio,
    { vitrine = false, talents, perso = MAT, filmeur, acquis, horloge }: OptionsSession = {},
  ) {
    this.vitrine = vitrine;
    this.depart = perso;
    this.horloge = horloge ?? null;
    this.partie = creePartie(niveau, talents, perso.style);
    if (filmeur && duoPossible(niveau)) this.partie.duo = creeDuo(perso, filmeur);
    this.move = this.partie.duo ? new EcranMove() : null;
    this.filmeur = filmeur ? new Filmeur(this.partie, filmeur) : null;
    if (acquis) this.partie.missions = creeSuivi(niveau, acquis);
    const c = this.partie.skateur.corps;
    this.cam = creeCamera(c.x + 60, c.y - 40);
    this.sol = niveau.scene?.plancher ?? c.y;
    this.pose = poseDe(this.partie.skateur, niveau.ambiance);
    if (vitrine) this.temps = dureeIntro;
  }

  /** Le rider que l'on joue (en duo, il change à chaque relais). */
  get perso(): Perso {
    return this.partie.duo?.actif ?? this.depart;
  }

  /** Une autre planche sous les pieds du rider choisi (boutique ouverte pendant la pause). */
  changePlanche(planche: Planche): void {
    const { duo } = this.partie;
    const { id } = this.depart;
    this.depart = { ...this.depart, planche };
    if (duo?.actif.id === id) duo.actif = { ...duo.actif, planche };
    else if (duo?.autre.id === id) duo.autre = { ...duo.autre, planche };
  }

  /** En duo : celui qui peut prendre le relais maintenant. */
  get relais(): Perso | null {
    return !this.enIntro && relaisPossible(this.partie) ? this.partie.duo!.autre : null;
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

  /** `troisD` : filmé en 3D si l'appareil le peut ; sinon, avec le dessin du jeu. */
  lanceRalenti(troisD = true): void {
    const images = this.enregistreur.meilleur;
    const riders = this.filmeur && ([this.perso, this.filmeur.perso] as const);
    this.replay = images ? new Replay(images, this.partie, this.perso, riders, troisD) : null;
  }

  arreteRalenti(): void {
    this.replay?.libere();
    this.replay = null;
  }

  /** Vitesse suivante du ralenti (0,25, 0,5 ou 1), rendue pour l'afficher sur le bouton. */
  vitesseRalentiSuivante(): number {
    return this.replay?.lecture.vitesseSuivante() ?? 1;
  }

  /** Une image pour le ralenti (seulement pendant la course : ni intro, ni arrivée, ni vitrine). */
  private enregistre(dt: number): void {
    const p = this.partie;
    if (this.vitrine || this.enIntro || p.arrivee !== null) return;
    const v = this.etatVisible();
    const ami = this.visuels && this.filmeur?.etatEnDuo(this.visuels.res);
    const record = p.meilleurCombo > this.recordCombo;
    this.recordCombo = p.meilleurCombo;
    const { sol } = p.skateur.corps;
    const elements = p.skateur.tricks.combo.elements;
    const nouvelle = elements.length > this.figuresVues ? elements.at(-1) : undefined;
    this.figuresVues = elements.length;
    this.enregistreur.enregistre(
      {
        ...v,
        perso: this.perso.id,
        modele: this.perso.planche,
        ...(ami ? { ami } : {}),
        camX: this.cam.x,
        camY: this.cam.y,
        sol: this.sol,
        dt,
        ...(sol ? { piste: { trace: sol.trace, s: sol.s } } : {}),
        ...(nouvelle ? { figure: nouvelle.nom, poids: nouvelle.poids ?? 1 } : {}),
      },
      elements.length > 0,
      record,
    );
  }

  maj(entree: EntreeJeu, reel: number, vue: { largeur: number; hauteur: number }): void {
    if (this.replay) return this.replay.maj(reel);
    const dt = this.dureeDeJeu(reel);
    this.temps += dt;
    const p = this.partie;
    this.suitHorloge(dt);
    const intro = poseIntro(this.temps);
    if (!intro) majPartie(p, this.vitrine ? entreeVide() : entree, dt);
    if (intro) this.filmeur?.regarde(p.skateur.corps.x - intro.recul, dt);
    else this.filmeur?.maj(p, dt);
    if (p.tours !== this.tours) this.reprendAuDepart();
    const sol = p.skateur.corps.sol;
    this.pose =
      intro?.pose ??
      (p.arrivee !== null ? poseArrivee(p.arrivee, this.rang) : null) ??
      this.filmeur?.poseActif() ??
      poseDe(p.skateur, p.niveau.ambiance);
    this.lecteur.avance(this.pose, dt);
    this.effetsContinus(dt);
    this.sons(sol?.vitesse ?? 0);
    this.effets.maj(reel);
    const c = p.skateur.corps;
    // le fond suit le quai (pas une passerelle, un module ou un rail au-dessus)
    const piste = sol && p.niveau.traces[sol.trace];
    const genre = piste?.genre;
    const enLAir = genre === 'voute' || piste?.haute || c.salto;
    // en voltige ou sur une ligne haute, il suit le sol qui passe dessous (sinon il décroche quand la piste descend)
    const ySol = genre === 'sol' ? c.y : enLAir ? solSous(p.niveau.traces, c.x, c.y) : undefined;
    if (ySol !== undefined) this.sol += (ySol - this.sol) * Math.min(1, SUIVI_SOL * dt);
    // au sol, la vitesse le long de la piste : elle ne s'inverse pas en haut d'une boucle
    // (une voûte se parcourt vers l'avant, à l'envers de son tracé)
    const avance = sol ? Math.abs(sol.vitesse) * (genre === 'voute' ? 1 : c.sens) : c.vx;
    // un mur ferme le niveau à gauche : on en montre un bout, sinon le wall ride se ferait au ras de l'écran
    const mur = p.niveau.traces[p.niveau.depart.trace]?.mur ? VUE_DU_MUR : 0;
    const limites = { xMin: p.niveau.xMin - mur, xMax: p.niveau.xMax, public: p.niveau.scene !== undefined };
    const decalage = this.vitrine ? vue.largeur * 0.22 : 0;
    majCamera(
      this.cam,
      { x: c.x + decalage, y: c.y, avance: this.vitrine ? 0 : avance, chute: sol ? 0 : c.vy },
      vue,
      limites,
      dt,
    );
    // le geste d'un move à deux se voit aussi dans le replay
    this.enregistre(Math.max(dt, reel * PART_FIGEE));
  }

  /** Un move à deux fige le jeu un instant (les effets, eux, continuent). */
  private dureeDeJeu(reel: number): number {
    const { duo } = this.partie;
    if (!duo || !this.move) return reel;
    this.move.maj(duo, reel);
    if (this.filmeur) this.filmeur.contact = this.move.depuis;
    return reel * ralentiDuMove(this.move.depuis);
  }

  /** Rattrape le temps réel, pendant l'intro puis pendant la partie. */
  private suitHorloge(dt: number): void {
    if (!this.horloge) return;
    const reel = this.horloge();
    const p = this.partie;
    this.temps = Math.max(this.temps, reel);
    if (p.arrivee === null) p.temps = Math.max(p.temps, reel - dureeIntro - dt);
  }

  private reprendAuDepart(): void {
    this.tours = this.partie.tours;
    const c = this.partie.skateur.corps;
    Object.assign(this.cam, creeCamera(c.x + 60, c.y - 40));
    this.sol = this.partie.niveau.scene?.plancher ?? c.y;
    this.effets.eclair = 0.35;
  }

  /** Résultat pour le classement à plusieurs. */
  get resultat(): Resultat {
    const { score, combos, meilleurCombo, temps, arrivee } = this.partie;
    return { fini: arrivee !== null, score, combos, meilleurCombo, temps };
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
      this.effets.emet('poussiere', c.x, c.y, 3, c.sens);
    }
  }

  private sons(vitesse: number): void {
    for (const s of this.partie.sons) {
      joueSon(this.audio, s);
      effetDe(s, this.partie, this.effets, this.cam);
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
    const d = this.filmeur?.decalage;
    const a = this.visuels && animsDe(this.visuels.res, this.perso.id).get(this.pose.anim);
    return {
      x: xDessin(c, this.pose) - (poseIntro(this.temps)?.recul ?? 0) + (d?.x ?? 0),
      y: c.y + (d?.y ?? 0),
      angle: this.pose.droite ? 0 : c.angle,
      sens: c.sens,
      anim: this.pose.anim,
      image: a ? this.lecteur.image(this.pose, a) : 0,
      horsPlanche: this.pose.horsPlanche,
      planche: numeroMouvement(this.pose.planche?.mouvement),
      progres: this.pose.planche?.progres ?? 0,
      ...(this.pose.planche?.ecart ? { ecart: this.pose.planche.ecart } : {}),
    };
  }

  dessine(
    cadre: Omit<Cadre, 'cam' | 'vue' | 'zoom'>,
    v: Visuels,
    fantomes: readonly Fantome[] = [],
    course?: readonly Concurrent[],
  ): void {
    this.visuels = v;
    const { vue, zoom } = vuePour(cadre.largeur, cadre.hauteur);
    if (this.replay) {
      const { cam, pose, lecteur } = this;
      return this.replay.dessine({ ...cadre, vue, zoom, cam }, v, pose, lecteur);
    }
    const c = this.partie.skateur.corps;
    const intro = poseIntro(this.temps);
    const x = c.x;
    if (intro) c.x -= intro.recul;
    const vise = this.move?.cadre(zoom, this.cam, this.partie) ?? { zoom, cam: this.cam };
    dessineJeu({ ...cadre, ...vise, vue, sol: this.sol }, this.partie, this.pose, this.lecteur, v, {
      fantomes,
      perso: this.perso,
      filmeur: this.filmeur,
      move: this.move,
      ...(course ? { course } : {}),
      hud: !this.vitrine,
      effets: this.effets,
      ferveur: this.vitrine ? 0.3 : this.partie.ferveur,
    });
    c.x = x;
  }
}
