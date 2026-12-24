/* L'autre rider à l'écran : il suit le joueur en le filmant (règles dans jeu/suiveur.ts) et réagit à ce qu'il voit
   (jeu/reaction.ts), avec ses images caméra à la main (planches `p8_skate_filme` et `p8_skate_filme_vie`). */
import { type Pose } from '../jeu/animation';
import { type Partie } from '../jeu/partie';
import { MAT } from '../jeu/persos';
import { type Perso } from '../jeu/persos/types';
import { type EtatReaction, type GenreReaction, creeReaction, majReaction } from '../jeu/reaction';
import { type GesteSuiveur, type Suiveur, creeSuiveur, majSuiveur } from '../jeu/suiveur';
import { numeroMouvement } from '../jeu/planches';
import { type EtatRalenti } from '../jeu/ralenti';
import { type Anim, type Ressources } from '../moteur/banque';
import { dessineBulle } from './bulle';
import { dessineCamera } from './camera-volante';
import { VueDuo } from './duo';
import { Lecteur } from './lecteur';
import { dessinePlancheCode } from './planche-code';
import { dessineImageAnim } from './sprite';

/** au contest, il filme depuis le plateau, à cette distance du départ (sans cacher le jury) */
const POSTE = -45;

/** la caméra lancée : durée, hauteur des mains et de la cloche (u) */
const LANCER = { duree: 0.42, main: 26, haut: 46 };
/** où pointe sa bulle, au-dessus de sa tête (u) */
const TETE = 56;

const FILME: Record<GesteSuiveur, Pick<Pose, 'anim' | 'images' | 'boucle'>> = {
  roule: { anim: 'p8_sk_filme_roule', boucle: true },
  pousse: { anim: 'p8_sk_filme_pousse', boucle: true },
  bas: { anim: 'p8_sk_filme_bas', boucle: true },
  saut: { anim: 'p8_sk_filme_saut', boucle: false },
  flip: { anim: 'p8_sk_filme_flip', boucle: false },
  attend: { anim: 'p8_sk_filme_attend', boucle: true },
};

/** Le geste de celui qui suit, la caméra dans la main. */
export const gesteDe = (s: Pick<Suiveur, 'geste' | 'numero'>): Pose => ({
  ...FILME[s.geste],
  cle: `${s.numero}`,
  horsPlanche: false,
});

const gesteReaction = (genre: GenreReaction): Pose => ({
  anim: `p8_sk_filme_${genre}`,
  cle: genre,
  boucle: true,
  horsPlanche: false,
});

export class Filmeur {
  readonly suiveur: Suiveur;
  private readonly lecteur = new Lecteur();
  private readonly duo: VueDuo | null;
  private temps = 0;
  /** temps total (voyant de la caméra) */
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

  /** Temps réel depuis le contact du move à deux (s) : les planches le suivent. */
  set contact(depuis: number) {
    if (this.duo) this.duo.contact = depuis;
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
  poseActif(): Pose | null {
    return this.duo?.poseActif() ?? null;
  }

  private pose(): Pose {
    const { courante } = this.reaction;
    return this.duo?.pose(this.partie) ?? (courante ? gesteReaction(courante.genre) : gesteDe(this.suiveur));
  }

  /** Il ne filme plus dès qu'il rejoint le joueur : un move à deux se fait les mains libres. */
  private get filme(): boolean {
    return !this.partie.duo?.ensemble;
  }

  /** En duo, quand il vole à côté du joueur : son état, pour le replay. */
  etatEnDuo(res: Ressources): EtatRalenti | null {
    const anims = this.anims(res);
    if (!this.duo?.visible || !anims) return null;
    const pose = this.pose();
    const a = anims.get(pose.anim);
    const { x, y, angle, sens } = this.duo.place;
    return {
      ...{ perso: this.perso.id, x, y, angle, sens, anim: pose.anim, horsPlanche: false },
      image: a ? this.lecteur.image(pose, a) : 0,
      planche: numeroMouvement(pose.planche?.mouvement),
      progres: pose.planche?.progres ?? 0,
      ...(pose.planche?.ecart ? { ecart: pose.planche.ecart } : {}),
    };
  }

  dessine(ctx: CanvasRenderingContext2D, res: Ressources): void {
    // accroché au joueur : il est déjà sur son image
    if (this.partie.duo?.tandem) return;
    const anims = this.anims(res);
    if (!anims) return;
    const pose = this.pose();
    const a = anims.get(pose.anim) ?? anims.get('p8_sk_roule');
    if (!a) return;
    this.lecteur.avance(pose, this.temps);
    this.temps = 0;
    const place = this.duo?.place ?? this.suiveur;
    const image = this.lecteur.image(pose, a);
    const m = pose.planche;
    if (m) dessinePlancheCode(ctx, a, image, place, m.mouvement, m.progres, this.perso.planche, m.ecart);
    dessineImageAnim(ctx, a, image, place);
    if (!this.filme) return this.passeLaCamera(ctx);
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
    // elle passe au-dessus du plus haut des deux, jamais devant un visage
    const haut = Math.min(de.y, a.y) - LANCER.haut * 4 * t * (1 - t);
    const p = { x: de.x + (a.x - de.x) * t, y: haut };
    dessineCamera(ctx, { ...p, angle: t * Math.PI * 4, sens }, this.horloge);
  }
}
