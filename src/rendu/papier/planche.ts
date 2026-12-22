/* La planche de l'équipe en très gros, dessous face à la caméra : les stickers du voyage y sont déjà, et le dernier
   arrive de l'avant et claque dessus. */
import { DoubleSide, Group, Mesh, MeshLambertMaterial, PlaneGeometry } from 'three';
import { type PlancheStickers } from '../../jeu/histoire/papier/types';
import { PLANCHE_DE_BASE } from '../../jeu/planches';
import { TAILLE_STICKER, toileSticker } from '../stickers';
import { type Textures } from './textures';

const TOILE = { l: 124, h: 32 };
const UNITE = 0.62;
/** la planche se présente un peu de travers, posée en l'air */
const PENCHEE = 0.07;
const ARRIVEE = 0.22;
/** places des stickers, du bout gauche au bout droit, entre les trucks : [x, y, angle] */
const PLACES = [
  [47, 15, -0.2],
  [78, 17, 0.15],
  [62, 16, 0.05],
  [14, 16, 0.3],
  [109, 16, -0.25],
  [93, 14, 0.1],
  [31, 17, -0.1],
  [70, 15, 0.2],
] as const;

function toilePlanche(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = TOILE.l;
  c.height = TOILE.h;
  const ctx = c.getContext('2d')!;
  const p = PLANCHE_DE_BASE;
  const r = TOILE.h / 2 - 2;
  const forme = (marge: number, couleur: string) => {
    ctx.fillStyle = couleur;
    for (let y = -r + marge; y < r - marge; y++) {
      const demi = Math.round(Math.sqrt((r - marge) ** 2 - (y + 0.5) ** 2));
      ctx.fillRect(2 + r - demi, TOILE.h / 2 + y, TOILE.l - 4 - 2 * r + 2 * demi, 1);
    }
  };
  forme(0, p.motif);
  forme(1, p.dominante);
  ctx.fillStyle = p.bouts;
  for (const x of [22, 24, 98, 100]) ctx.fillRect(x, 4, 1, TOILE.h - 8);
  for (const x of [28, 92]) {
    ctx.fillStyle = p.trucks;
    ctx.fillRect(x, 5, 4, TOILE.h - 10);
    ctx.fillStyle = p.roues;
    ctx.fillRect(x - 2, 0, 8, 6);
    ctx.fillRect(x - 2, TOILE.h - 6, 8, 6);
  }
  return c;
}

export class PlanchePapier {
  readonly groupe = new Group();
  private readonly dernier: Mesh<PlaneGeometry, MeshLambertMaterial>;
  private readonly place: { x: number; y: number; angle: number };

  constructor(
    private readonly fiche: PlancheStickers,
    private readonly textures: Textures,
  ) {
    const deck = this.feuille('planche', toilePlanche, TOILE.l, TOILE.h);
    this.groupe.add(deck);
    const stickers = fiche.stickers.map((s, i) => {
      const m = this.feuille(`sticker-${s}`, () => toileSticker(s), TAILLE_STICKER, TAILLE_STICKER);
      const [x, y, angle] = PLACES[i % PLACES.length]!;
      m.position.set((x - TOILE.l / 2) * UNITE, (TOILE.h / 2 - y) * UNITE, 0.4 + i * 0.12);
      m.rotation.z = angle;
      this.groupe.add(m);
      return m;
    });
    this.dernier = stickers.at(-1)!;
    this.place = {
      x: this.dernier.position.x,
      y: this.dernier.position.y,
      angle: this.dernier.rotation.z,
    };
    this.groupe.position.set(fiche.x, fiche.y, fiche.z);
  }

  private feuille(cle: string, dessine: () => HTMLCanvasElement, l: number, h: number) {
    const map = this.textures.dessin(cle, dessine).texture;
    const m = new Mesh(
      new PlaneGeometry(l * UNITE, h * UNITE),
      new MeshLambertMaterial({ map, alphaTest: 0.5, side: DoubleSide }),
    );
    m.castShadow = true;
    return m;
  }

  /** `t` : temps dans le plan ; null : la planche n'est pas dans ce plan. */
  maj(t: number | null): void {
    this.groupe.visible = t !== null;
    if (t === null) return;
    const u = Math.min(1, Math.max(0, (t - this.fiche.colle + ARRIVEE) / ARRIVEE));
    const loin = 1 - u * u;
    const m = this.dernier;
    m.visible = u > 0;
    m.position.set(this.place.x + loin * 14, this.place.y + loin * 10, 1 + loin * 34);
    m.rotation.z = this.place.angle + loin * 1.4;
    m.scale.setScalar(1 + loin * 0.8);
    // la planche encaisse le choc, puis oscille
    const depuis = t - this.fiche.colle;
    const choc = depuis > 0 ? Math.exp(-depuis * 6) * Math.sin(depuis * 24) : 0;
    this.groupe.rotation.set(choc * 0.25, Math.sin(t * 1.3) * 0.12, PENCHEE + choc * 0.06);
  }

  libere(): void {
    this.groupe.traverse((o) => {
      if (!(o instanceof Mesh)) return;
      (o.geometry as PlaneGeometry).dispose();
      (o.material as MeshLambertMaterial).dispose();
    });
  }
}
