/* Découpages de papier : textures Three.js tirées des images du jeu. Un personnage ou un spectateur reçoit un
   liseré blanc, comme découpé aux ciseaux ; les fonds gardent leurs pixels nets. Tout est créé une fois par
   film, puis rendu à la carte graphique d'un coup (`libere`). */
import {
  CanvasTexture,
  LinearMipmapLinearFilter,
  MirroredRepeatWrapping,
  NearestFilter,
  SRGBColorSpace,
  type Texture,
} from 'three';
import { type Anim } from '../../moteur/banque';
import { type ImageRognee } from '../../moteur/images';
import { caseDe } from '../sprite';

const PAPIER = '#fff8ea';
/** épaisseur du liseré, en parts de la hauteur d'un personnage debout */
const LISERE = 1 / 41;
const DIRECTIONS = Array.from({ length: 12 }, (_, i) => (i * Math.PI) / 6);

function toile(l: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(l));
  c.height = Math.max(1, Math.round(h));
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  return [c, ctx];
}

/** Le dessin entouré d'un liseré de papier d'épaisseur `e` (pixels), sur une toile agrandie d'autant. */
function avecLisere(dessin: HTMLCanvasElement, e: number): HTMLCanvasElement {
  const [blanc, cb] = toile(dessin.width, dessin.height);
  cb.drawImage(dessin, 0, 0);
  cb.globalCompositeOperation = 'source-in';
  cb.fillStyle = PAPIER;
  cb.fillRect(0, 0, blanc.width, blanc.height);
  const [c, ctx] = toile(dessin.width + 2 * e, dessin.height + 2 * e);
  for (const a of DIRECTIONS) ctx.drawImage(blanc, e + Math.cos(a) * e, e + Math.sin(a) * e);
  ctx.drawImage(dessin, e, e);
  return c;
}

/** Une image prête à poser : sa texture, et la marge ajoutée tout autour (pixels). */
export interface Decoupage {
  texture: Texture;
  largeur: number;
  hauteur: number;
  marge: number;
}

export class Textures {
  private readonly faites = new Map<unknown, Map<string, Decoupage>>();

  private une(cle: unknown, detail: string, cree: () => [HTMLCanvasElement, number]): Decoupage {
    let parCle = this.faites.get(cle);
    if (!parCle) this.faites.set(cle, (parCle = new Map()));
    const deja = parCle.get(detail);
    if (deja) return deja;
    const [c, marge] = cree();
    const texture = new CanvasTexture(c);
    texture.colorSpace = SRGBColorSpace;
    texture.magFilter = NearestFilter;
    texture.minFilter = LinearMipmapLinearFilter;
    texture.wrapS = MirroredRepeatWrapping;
    texture.wrapT = MirroredRepeatWrapping;
    const d = { texture, largeur: c.width, hauteur: c.height, marge };
    parCle.set(detail, d);
    return d;
  }

  /** Une image de la banque ; `lisere` : épaisseur du bord de papier, en pixels de l'image. */
  image(img: ImageRognee, lisere = 0): Decoupage {
    return this.une(img, `${lisere}`, () => {
      const [c, ctx] = toile(img.largeur, img.hauteur);
      ctx.drawImage(img.source, img.sx, img.sy, img.largeur, img.hauteur, 0, 0, img.largeur, img.hauteur);
      return [lisere ? avecLisere(c, lisere) : c, lisere];
    });
  }

  /** Une toile dessinée en code. */
  dessin(cle: string, cree: () => HTMLCanvasElement, lisere = 0): Decoupage {
    return this.une('dessin', cle, () => [lisere ? avecLisere(cree(), lisere) : cree(), lisere]);
  }

  /** Une case d'une planche d'animation, avec son liseré. */
  case(a: Anim, image: number): Decoupage {
    const n = caseDe(a, image);
    return this.une(a.image, `${a.row}-${n}-${a.renverse ?? false}`, () => {
      const [c, ctx] = toile(a.largeur, a.hauteur);
      ctx.drawImage(
        a.image,
        n * a.largeur,
        a.row * a.hauteur,
        a.largeur,
        a.hauteur,
        0,
        0,
        a.largeur,
        a.hauteur,
      );
      const marge = Math.round(a.hauteurDebout * LISERE);
      return [avecLisere(c, marge), marge];
    });
  }

  /** Toutes les textures déjà créées (pour les envoyer d'avance à la carte graphique). */
  get toutes(): Texture[] {
    return [...this.faites.values()].flatMap((m) => [...m.values()].map((d) => d.texture));
  }

  /** Mémoire occupée par les textures sur la carte graphique (octets, avec leurs réductions). */
  get octets(): number {
    let n = 0;
    for (const m of this.faites.values())
      for (const d of m.values()) n += d.largeur * d.hauteur * 4 * (4 / 3);
    return n;
  }

  libere(): void {
    for (const m of this.faites.values()) for (const d of m.values()) d.texture.dispose();
    this.faites.clear();
  }
}
