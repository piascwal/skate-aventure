/* L'autre rider à l'écran : il suit le joueur en le filmant (règles dans jeu/suiveur.ts) et réagit à ce qu'il voit
   (jeu/reaction.ts). La banque n'a pas encore ses images avec la caméra (planches `p8_skate_filme` et
   `p8_skate_filme_vie`) : en attendant, ses gestes sont composés et la caméra dessinée dans sa main. Dès qu'une planche
   arrive, elle sert toute seule. */
import { type Pose } from '../jeu/animation';
import { type Partie } from '../jeu/partie';
import { MAT } from '../jeu/persos';
import { type Perso } from '../jeu/persos/types';
import { type EtatReaction, type GenreReaction, creeReaction, majReaction } from '../jeu/reaction';
import { DUREE_FLIP_SUIVEUR, type GesteSuiveur, type Suiveur, creeSuiveur, majSuiveur } from '../jeu/suiveur';
import { type Mouvement, numeroMouvement } from '../jeu/planches';
import { type EtatRalenti } from '../jeu/ralenti';
import { type Anim, type Ressources, animsDe } from '../moteur/banque';
import { dessineBulle } from './bulle';
import {
  GESTES_CAMERA,
  GESTES_REACTION,
  PLANCHES_FILMEUR,
  dessineCamera,
  dessineCameraEnMain,
} from './camera-main';
import { VueDuo, poseGeste } from './duo';
import { Lecteur } from './lecteur';
import { dessinePlancheCode } from './planche-code';
import { type Placement, dessineImageAnim } from './sprite';

/** au contest, il filme depuis le plateau, à cette distance du départ */
const POSTE = -100;

/** la caméra lancée : durée, hauteur des mains et de la cloche (u) */
const LANCER = { duree: 0.42, main: 26, haut: 46 };
/** où pointe sa bulle, au-dessus de sa tête (u) */
const TETE = 56;
/** il saute de joie, il tremble ou il se tord de rire : le corps bouge (u, et fois par seconde) */
const SAUTILLE = { haut: 9, rythme: 3 };
const TREMBLE = { large: 1.5, rythme: 14 };

const FILME: Record<GesteSuiveur, Pick<Pose, 'anim' | 'images' | 'boucle'>> = {
  roule: { anim: 'p8_sk_filme_roule', boucle: true },
  pousse: { anim: 'p8_sk_filme_pousse', boucle: true },
  bas: { anim: 'p8_sk_filme_bas', boucle: true },
  saut: { anim: 'p8_sk_filme_saut', boucle: false },
  flip: { anim: 'p8_sk_filme_flip', boucle: false },
  attend: { anim: 'p8_sk_filme_attend', boucle: true },
};

/** Le geste avec l'image de la banque si elle l'a pour lui, sinon un geste composé, la caméra dessinée dans sa main. */
export function gesteDe(
  s: Pick<Suiveur, 'geste' | 'flip' | 'tempsFlip'>,
  a: (anim: string) => boolean,
  perso: string,
  cle = '',
): Pose {
  const filme = FILME[s.geste];
  if (a(filme.anim)) return { ...filme, cle, horsPlanche: false };
  const pose = poseGeste((GESTES_CAMERA[perso] ?? GESTES_CAMERA.mat!)[s.geste], cle);
  if (s.geste === 'saut') pose.boucle = false;
  if (s.geste !== 'flip' || !pose.planche) return pose;
  const progres = Math.min(1, s.tempsFlip / DUREE_FLIP_SUIVEUR);
  return { ...pose, planche: { mouvement: (s.flip ?? 'kickflip') as Mouvement, progres } };
}

/** Sa réaction : l'image de la banque si elle l'a, sinon un geste composé. */
export function gesteReaction(genre: GenreReaction, a: (anim: string) => boolean, perso: string): Pose {
  const banque = `p8_sk_filme_${genre}`;
  if (a(banque)) return { anim: banque, cle: genre, boucle: true, horsPlanche: false };
  return poseGeste((GESTES_REACTION[perso] ?? GESTES_REACTION.mat!)[genre], genre);
}

export class Filmeur {
  readonly suiveur: Suiveur;
  private readonly lecteur = new Lecteur();
  private readonly duo: VueDuo | null;
  private temps = 0;
  /** temps total (voyant de la caméra, sautillements) */
  private horloge = 0;
  readonly reaction: EtatReaction = creeReaction();

  constructor(
    private readonly partie: Partie,
    private readonly depart: Perso,
  ) {
    // sur la mini-rampe, pas la place d'être deux
    const surScene = partie.niveau.scene !== undefined;
    this.suiveur = creeSuiveur(partie.skateur, partie.terrain, surScene);
    if (surScene) this.suiveur.x += POSTE;
    this.duo = partie.duo ? new VueDuo(partie.duo) : null;
    this.suiveur.duo = this.duo !== null;
  }

  /** Celui qu'on n'incarne pas en ce moment (il change à chaque relais du duo). */
  get perso(): Perso {
    return this.partie.duo?.autre ?? this.depart;
  }

  /** Décalage du rider que l'on joue, quand il arrive pour prendre le relais. */
  get decalage(): { x: number; y: number } | null {
    return this.duo?.decalage ?? null;
  }

  maj(partie: Partie, dt: number): void {
    this.temps += dt;
    this.horloge += dt;
    majReaction(this.reaction, partie, dt);
    majSuiveur(this.suiveur, partie.skateur, partie.terrain, dt);
    this.duo?.maj(partie, this.suiveur, dt);
  }

  /** Pendant l'intro, il est déjà en place et regarde l'autre arriver à pied. */
  regarde(x: number, dt: number): void {
    this.temps += dt;
    this.horloge += dt;
    this.suiveur.sens = x < this.suiveur.x ? -1 : 1;
    this.duo?.maj(this.partie, this.suiveur, 0);
  }

  /** Ses images, ou rien tant qu'elles ne sont pas chargées (on ne montre pas deux fois le même rider). */
  private anims(res: Ressources): Map<string, Anim> | undefined {
    return this.perso.id === MAT.id ? res.anims : res.amis.get(this.perso.id);
  }

  /** Le rider que l'on joue, pendant un move à deux ; null : il fait ses figures. */
  poseActif(res: Ressources | null): Pose | null {
    const { duo } = this.partie;
    if (!duo || !this.duo) return null;
    return this.duo.poseActif((n) => res !== null && animsDe(res, duo.actif.id).has(n));
  }

  private pose(anims: Map<string, Anim>): Pose {
    const a = (n: string) => anims.has(n);
    const { courante } = this.reaction;
    return (
      this.duo?.pose(this.partie, a) ??
      (courante
        ? gesteReaction(courante.genre, a, this.perso.id)
        : gesteDe(this.suiveur, a, this.perso.id, `${this.suiveur.numero}`))
    );
  }

  /** Il ne filme plus dès qu'il rejoint le joueur : un move à deux se fait les mains libres. */
  private get filme(): boolean {
    return !this.partie.duo?.ensemble;
  }

  /** Il s'anime en réagissant : sautille de joie, tremble de peur. */
  private anime(p: Placement, dessine: boolean): Placement {
    // les images de la banque bougent déjà toutes seules
    const genre = this.filme && !dessine ? this.reaction.courante?.genre : undefined;
    const t = this.horloge;
    if (genre === 'fou' || genre === 'content') {
      const haut = SAUTILLE.haut * (genre === 'fou' ? 1 : 0.4);
      return { ...p, y: p.y - Math.abs(Math.sin(t * SAUTILLE.rythme * Math.PI)) * haut };
    }
    if (genre === 'peur' || genre === 'moque')
      return { ...p, x: p.x + Math.sign(Math.sin(t * TREMBLE.rythme * Math.PI)) * (TREMBLE.large / 2) };
    return p;
  }

  /** En duo, quand il vole à côté du joueur : son état, pour le replay. */
  etatEnDuo(res: Ressources): EtatRalenti | null {
    const anims = this.anims(res);
    if (!this.duo?.visible || !anims) return null;
    const pose = this.pose(anims);
    const a = anims.get(pose.anim);
    const { x, y, angle, sens } = this.duo.place;
    return {
      ...{ perso: this.perso.id, x, y, angle, sens, anim: pose.anim, horsPlanche: false },
      image: a ? this.lecteur.image(pose, a) : 0,
      planche: numeroMouvement(pose.planche?.mouvement),
      progres: pose.planche?.progres ?? 0,
    };
  }

  dessine(ctx: CanvasRenderingContext2D, res: Ressources): void {
    const anims = this.anims(res);
    if (!anims) return;
    const pose = this.pose(anims);
    const a = anims.get(pose.anim) ?? anims.get('p8_sk_roule');
    if (!a) return;
    this.lecteur.avance(pose, this.temps);
    this.temps = 0;
    const place = this.anime(this.duo?.place ?? this.suiveur, pose.anim.startsWith('p8_sk_filme'));
    const image = this.lecteur.image(pose, a);
    const m = pose.planche;
    const planche = (this.filme && PLANCHES_FILMEUR[this.perso.id]) || this.perso.planche;
    if (m) dessinePlancheCode(ctx, a, image, place, m.mouvement, m.progres, planche);
    dessineImageAnim(ctx, a, image, place);
    if (!this.filme) return this.passeLaCamera(ctx);
    dessineCameraEnMain(ctx, a, image, this.perso.id, place, this.horloge);
    const r = this.reaction.courante;
    if (r) dessineBulle(ctx, r.texte, place.x, place.y - TETE, place.sens > 0 ? -1 : 1, r.temps);
  }

  /** Au relais, celui qui arrive lance la caméra en l'air à l'autre, qui la range dans son dos. */
  private passeLaCamera(ctx: CanvasRenderingContext2D): void {
    const t = (this.duo?.depuis ?? 1) / LANCER.duree;
    if (!this.duo || t >= 1) return;
    const { corps } = this.partie.skateur;
    const { x, y, sens } = this.duo.place;
    const d = this.duo.decalage;
    const de = { x: corps.x + d.x, y: corps.y + d.y - LANCER.main };
    const a = { x, y: y - LANCER.main };
    const p = { x: de.x + (a.x - de.x) * t, y: de.y + (a.y - de.y) * t - LANCER.haut * 4 * t * (1 - t) };
    dessineCamera(ctx, { ...p, angle: t * Math.PI * 4, sens }, { x: 0, y: 0 }, this.horloge);
  }
}
