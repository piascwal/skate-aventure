/* L'autre rider à l'écran : il suit le joueur en le filmant (règles dans jeu/suiveur.ts). La banque n'a pas encore
   ses images avec la caméra (planche `p8_skate_filme`) : en attendant, il prend celles de son skate habituel.
   Dès que la planche arrive, elle sert toute seule. */
import { type Pose } from '../jeu/animation';
import { type Partie } from '../jeu/partie';
import { MAT } from '../jeu/persos';
import { type Perso } from '../jeu/persos/types';
import { type GesteSuiveur, type Suiveur, creeSuiveur, majSuiveur } from '../jeu/suiveur';
import { numeroMouvement } from '../jeu/planches';
import { type EtatRalenti } from '../jeu/ralenti';
import { TRICKS } from '../jeu/reglages';
import { type Anim, type Ressources } from '../moteur/banque';
import { VueDuo } from './duo';
import { Lecteur } from './lecteur';
import { dessinePlancheCode } from './planche-code';
import { dessineImageAnim } from './sprite';

/** au contest, il filme depuis le plateau, à cette distance du départ */
const POSTE = -100;

type Geste = Pick<Pose, 'anim' | 'images' | 'fps' | 'boucle'>;

const FILME: Record<GesteSuiveur, Geste> = {
  roule: { anim: 'p8_sk_filme_roule', boucle: true },
  pousse: { anim: 'p8_sk_filme_pousse', boucle: true },
  bas: { anim: 'p8_sk_filme_bas', boucle: true },
  saut: { anim: 'p8_sk_filme_saut', boucle: false, images: [1, 2, 3] },
  flip: { anim: 'p8_sk_filme_flip', boucle: false },
  attend: { anim: 'p8_sk_filme_attend', boucle: true },
};

const SANS_CAMERA: Record<Exclude<GesteSuiveur, 'flip'>, Geste> = {
  roule: { anim: 'p8_sk_roule', boucle: true },
  pousse: { anim: 'p8_sk_pousse', boucle: true },
  bas: { anim: 'p8_sk_ollie', boucle: false, images: [0] },
  saut: { anim: 'p8_sk_ollie', boucle: false, images: [1, 2, 3] },
  attend: { anim: 'p8_sk_roule', boucle: true },
};

/** Le geste avec la caméra si la banque l'a pour lui, sinon le même sans caméra. */
export function gesteDe(s: Pick<Suiveur, 'geste' | 'flip'>, a: (anim: string) => boolean): Geste {
  const filme = FILME[s.geste];
  if (a(filme.anim)) return filme;
  if (s.geste !== 'flip') return SANS_CAMERA[s.geste];
  const images = [1, 2, 3];
  return { anim: `p8_sk_${s.flip}`, boucle: false, images, fps: images.length / TRICKS.dureeFlip };
}

export class Filmeur {
  readonly suiveur: Suiveur;
  private readonly lecteur = new Lecteur();
  private readonly duo: VueDuo | null;
  private temps = 0;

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
    majSuiveur(this.suiveur, partie.skateur, partie.terrain, dt);
    this.duo?.maj(partie, this.suiveur, dt);
  }

  /** Pendant l'intro, il est déjà en place et regarde l'autre arriver à pied. */
  regarde(x: number, dt: number): void {
    this.temps += dt;
    this.suiveur.sens = x < this.suiveur.x ? -1 : 1;
    this.duo?.maj(this.partie, this.suiveur, 0);
  }

  /** Ses images, ou rien tant qu'elles ne sont pas chargées (on ne montre pas deux fois le même rider). */
  private anims(res: Ressources): Map<string, Anim> | undefined {
    return this.perso.id === MAT.id ? res.anims : res.amis.get(this.perso.id);
  }

  private pose(anims: Map<string, Anim>): Pose {
    const s = this.suiveur;
    const enDuo = this.duo?.pose(this.partie);
    if (enDuo) return enDuo;
    // en duo, il a les mains libres : jamais la caméra
    const a = (n: string) => !this.duo && anims.has(n);
    return { ...gesteDe(s, a), cle: `${s.numero}`, horsPlanche: false };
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
    const place = this.duo?.place ?? this.suiveur;
    const image = this.lecteur.image(pose, a);
    const m = pose.planche;
    if (m) dessinePlancheCode(ctx, a, image, place, m.mouvement, m.progres, this.perso.planche);
    dessineImageAnim(ctx, a, image, place);
  }
}
