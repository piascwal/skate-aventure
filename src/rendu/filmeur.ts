/* L'autre rider à l'écran : il suit le joueur en le filmant (règles dans jeu/suiveur.ts). La banque n'a pas encore
   ses images avec la caméra (planche `p8_skate_filme`) : en attendant, il prend celles de son skate habituel.
   Dès que la planche arrive, elle sert toute seule. */
import { type Pose } from '../jeu/animation';
import { type Partie } from '../jeu/partie';
import { type Perso } from '../jeu/persos/types';
import { type GesteSuiveur, type Suiveur, creeSuiveur, majSuiveur } from '../jeu/suiveur';
import { TRICKS } from '../jeu/reglages';
import { type Anim, type Ressources } from '../moteur/banque';
import { Lecteur } from './lecteur';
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
  private temps = 0;

  constructor(
    partie: Partie,
    readonly perso: Perso,
  ) {
    // sur la mini-rampe, pas la place d'être deux
    const surScene = partie.niveau.scene !== undefined;
    this.suiveur = creeSuiveur(partie.skateur, partie.terrain, surScene);
    if (surScene) this.suiveur.x += POSTE;
  }

  maj(partie: Partie, dt: number): void {
    this.temps += dt;
    majSuiveur(this.suiveur, partie.skateur, partie.terrain, dt);
  }

  /** Pendant l'intro, il est déjà en place et regarde l'autre arriver à pied. */
  regarde(x: number, dt: number): void {
    this.temps += dt;
    this.suiveur.sens = x < this.suiveur.x ? -1 : 1;
  }

  /** Rien tant que ses images ne sont pas chargées (on ne montre pas deux fois le même rider). */
  dessine(ctx: CanvasRenderingContext2D, res: Ressources, principal: string): void {
    const anims = this.perso.id === principal ? res.anims : res.amis.get(this.perso.id);
    if (!anims) return;
    const s = this.suiveur;
    const pose = { ...gesteDe(s, (n) => anims.has(n)), cle: `${s.numero}`, horsPlanche: false };
    const a: Anim | undefined = anims.get(pose.anim) ?? anims.get('p8_sk_roule');
    if (!a) return;
    this.lecteur.avance(pose, this.temps);
    this.temps = 0;
    dessineImageAnim(ctx, a, this.lecteur.image(pose, a), s);
  }
}
