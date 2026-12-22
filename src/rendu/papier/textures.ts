/* Découpages de papier : textures Three.js tirées des images du jeu. Tout garde
   ses pixels nets, sans contour ajouté. Tout est créé une fois par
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

function toile(l: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(l));
  c.height = Math.max(1, Math.round(h));
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  return [c, ctx];
}

/** Une image prête à poser : sa texture et sa taille (pixels). */
export interface Decoupage {
  texture: Texture;
  largeur: number;
  hauteur: number;
}

export class Textures {
  private readonly faites = new Map<unknown, Map<string, Decoupage>>();

  private une(cle: unknown, detail: string, cree: () => HTMLCanvasElement): Decoupage {
    let parCle = this.faites.get(cle);
    if (!parCle) this.faites.set(cle, (parCle = new Map()));
    const deja = parCle.get(detail);
    if (deja) return deja;
    const c = cree();
    const texture = new CanvasTexture(c);
    texture.colorSpace = SRGBColorSpace;
    texture.magFilter = NearestFilter;
    texture.minFilter = LinearMipmapLinearFilter;
    texture.wrapS = MirroredRepeatWrapping;
    texture.wrapT = MirroredRepeatWrapping;
    const d = { texture, largeur: c.width, hauteur: c.height };
    parCle.set(detail, d);
    return d;
  }

  /** Une image de la banque. */
  image(img: ImageRognee): Decoupage {
    return this.une(img, '', () => {
      const [c, ctx] = toile(img.largeur, img.hauteur);
      ctx.drawImage(img.source, img.sx, img.sy, img.largeur, img.hauteur, 0, 0, img.largeur, img.hauteur);
      return c;
    });
  }

  /** Une toile dessinée en code. */
  dessin(cle: string, cree: () => HTMLCanvasElement): Decoupage {
    return this.une('dessin', cle, cree);
  }

  /** Une case d'une planche d'animation. */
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
      return c;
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
