/* La planche de l'équipe en très gros, dessous face à la caméra : les stickers du voyage y sont déjà, et le dernier
   arrive de l'avant et claque dessus. */
import { DoubleSide, Group, Mesh, MeshLambertMaterial, PlaneGeometry } from 'three';
import { type PlancheStickers } from '../../jeu/histoire/papier/types';
import { PLANCHE_DE_BASE } from '../../jeu/planches';
import { TAILLE_STICKER, toileSticker } from '../stickers';
import { type Textures } from './textures';

const TOILE = { l: 260, h: 46 };
const UNITE = 0.45;
/** la planche se présente à peine de travers */
const PENCHEE = 0.03;
const ARRIVEE = 0.22;
/** une place par lieu, en ligne entre les deux trucks : la première, et l'écart entre deux */
const PLACES = { n: 8, x: 46, pas: 24, y: TOILE.h / 2 };
/** collés à la main : chacun un rien de travers */
const DE_TRAVERS = [-0.08, 0.05, -0.04, 0.09, -0.06, 0.04, -0.09, 0.06] as const;
const TRUCKS = [26, TOILE.l - 32] as const;

/** Place vide : un rond en creux, un peu plus sombre. */
function creux(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  const r = TAILLE_STICKER / 2 - 2;
  ctx.fillStyle = 'rgba(40,20,20,0.22)';
  for (let j = -r; j < r; j++) {
    const demi = Math.round(Math.sqrt(r * r - (j + 0.5) ** 2));
    ctx.fillRect(x - demi, y + j, 2 * demi, 1);
  }
}

function toilePlanche(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = TOILE.l;
  c.height = TOILE.h;
  const ctx = c.getContext('2d')!;
  const p = PLANCHE_DE_BASE;
  const r = TOILE.h / 2 - 4;
  const forme = (marge: number, couleur: string) => {
    ctx.fillStyle = couleur;
    for (let y = -r + marge; y < r - marge; y++) {
      const demi = Math.round(Math.sqrt((r - marge) ** 2 - (y + 0.5) ** 2));
      ctx.fillRect(2 + r - demi, TOILE.h / 2 + y, TOILE.l - 4 - 2 * r + 2 * demi, 1);
    }
  };
  forme(0, p.motif);
  forme(2, p.dominante);
  for (const x of TRUCKS) {
    ctx.fillStyle = p.trucks;
    ctx.fillRect(x, 6, 6, TOILE.h - 12);
    ctx.fillStyle = p.roues;
    ctx.fillRect(x - 3, 0, 12, 9);
    ctx.fillRect(x - 3, TOILE.h - 9, 12, 9);
  }
  for (let i = 0; i < PLACES.n; i++) creux(ctx, PLACES.x + i * PLACES.pas, PLACES.y);
  return c;
}

export class PlanchePapier {
  readonly groupe = new Group();
  /** celui qui vient se coller (aucun : la planche est neuve) */
  private readonly dernier: Mesh<PlaneGeometry, MeshLambertMaterial> | undefined;
  private readonly place: { x: number; y: number; angle: number };

  constructor(
    private readonly fiche: PlancheStickers,
    private readonly textures: Textures,
  ) {
    const deck = this.feuille('planche', toilePlanche, TOILE.l, TOILE.h);
    this.groupe.add(deck);
    const stickers = fiche.stickers.map((s, i) => {
      const m = this.feuille(`sticker-${s}`, () => toileSticker(s), TAILLE_STICKER, TAILLE_STICKER);
      const x = PLACES.x + i * PLACES.pas;
      m.position.set((x - TOILE.l / 2) * UNITE, (TOILE.h / 2 - PLACES.y) * UNITE, 0.5);
      m.rotation.z = DE_TRAVERS[i % DE_TRAVERS.length]!;
      this.groupe.add(m);
      return m;
    });
    this.dernier = stickers.at(-1);
    this.place = {
      x: this.dernier?.position.x ?? 0,
      y: this.dernier?.position.y ?? 0,
      angle: this.dernier?.rotation.z ?? 0,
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
    this.groupe.rotation.set(0, Math.sin(t * 1.3) * 0.08, PENCHEE);
    if (!this.dernier) return;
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
    this.groupe.rotation.set(choc * 0.25, Math.sin(t * 1.3) * 0.08, PENCHEE + choc * 0.06);
  }

  libere(): void {
    this.groupe.traverse((o) => {
      if (!(o instanceof Mesh)) return;
      (o.geometry as PlaneGeometry).dispose();
      (o.material as MeshLambertMaterial).dispose();
    });
  }
}
