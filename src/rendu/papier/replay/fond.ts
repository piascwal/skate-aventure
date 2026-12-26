/* Le fond du replay : les couches illustrées du lieu (ciel, lointain, milieu, charpente), chacune sur sa feuille, ou
   pour un niveau sans illustrations, son fond dessiné en code sur une seule grande feuille. */
import {
  type CanvasTexture,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  MirroredRepeatWrapping,
  PlaneGeometry,
} from 'three';
import { type Niveau } from '../../../jeu/niveaux/types';
import { type Ressources } from '../../../moteur/banque';
import { type ImageRognee } from '../../../moteur/images';
import { dessineFond } from '../../fond';
import { couchesIllustrees } from '../../fond-images';
import { PALETTES } from '../../palette';
import { UNITE_PAR_PIXEL } from '../../pixels';
import { nuance } from '../../textures';
import { type Cadre } from '../../vue';
import { type Textures } from '../textures';

/** profondeur, échelle (plus loin, plus grand), hauteur du bas, et part du chemin de la caméra que suit la feuille */
const COUCHES = [
  { nom: 'milieu', z: -215, k: 1.5, y: -4, suit: 0 },
  { nom: 'charpente', z: -170, k: 1.3, y: 190, suit: 0 },
  { nom: 'lointain', z: -460, k: 2.5, y: -6, suit: 0.45 },
  { nom: 'ciel', z: -800, k: 3.6, y: -190, suit: 0.96 },
] as const;
const LARGEUR = 5200;
/** au contest, le public descend plus bas que la scène */
const SOUS_LA_FOULE = -330;
/** sous la couche du milieu, quand la piste plonge */
const DESSOUS: Record<string, string> = {
  port: '#2a1a36',
  ville: '#56585f',
  plage: '#f2e1c0',
  fise: '#cdb27a',
};
/** lieux dont le lointain finit sur de l'eau : elle continue jusque sous le milieu */
const EAU: Record<string, string> = { fise: '#1f8797' };
const PENOMBRE = '#0c131b';
/** fond dessiné en code : assez large pour ne jamais voir sa répétition (les mots y seraient à l'envers) */
const CODE = { z: -620, largeur: 2048, hauteur: 640, k: 3.1, suit: 0.97, sol: -40, camera: 60 };

interface Feuille {
  mesh: Mesh<PlaneGeometry, MeshBasicMaterial>;
  suit: number;
  y: number;
  /** largeur d'une répétition : la feuille avance par bonds de cette taille, le dessin ne bouge pas */
  motif: number;
}

export class FondReplay {
  readonly groupe = new Group();
  private readonly feuilles: Feuille[] = [];

  constructor(
    private readonly niveau: Niveau,
    private readonly res: Ressources,
    private readonly textures: Textures,
    /** milieu du combo, pour choisir ce que montre un fond dessiné en code */
    centre: { x: number; sol: number },
  ) {
    const { lieu } = niveau;
    if (lieu && this.image(`${lieu}-ciel`)) this.illustre(lieu);
    else this.enCode(centre);
  }

  private illustre(lieu: string): void {
    for (const c of COUCHES) {
      const img = this.image(`${lieu}-${c.nom}`);
      if (!img) continue;
      const u = UNITE_PAR_PIXEL * c.k;
      const map = this.textures.image(img).texture.clone() as CanvasTexture;
      this.feuille(map, img.largeur * u, img.hauteur * u, c);
    }
    this.dessous(DESSOUS[lieu] ?? PENOMBRE, -216, -4);
    const eau = EAU[lieu];
    if (eau) this.dessous(eau, -461, -4);
  }

  private image(nom: string): ImageRognee | undefined {
    return this.res.props.get(nom)?.images[0];
  }

  private feuille(
    map: CanvasTexture,
    l: number,
    h: number,
    c: { z: number; y: number; suit: number; nom?: string },
  ): void {
    map.wrapS = MirroredRepeatWrapping;
    map.repeat.x = LARGEUR / l;
    const alphaTest = c.nom === 'ciel' ? 0 : 0.5;
    const matiere = new MeshBasicMaterial({ map, alphaTest, side: DoubleSide });
    const mesh = new Mesh(new PlaneGeometry(LARGEUR, h), matiere);
    mesh.position.z = c.z;
    this.groupe.add(mesh);
    this.feuilles.push({ mesh, suit: c.suit, y: c.y + h / 2, motif: 2 * l });
  }

  /** Un aplat sombre sous la couche du milieu : jamais de vide quand la piste plonge. */
  private dessous(couleur: string, z: number, haut: number): void {
    const mesh = new Mesh(new PlaneGeometry(LARGEUR, 900), new MeshBasicMaterial({ color: couleur }));
    mesh.position.z = z;
    this.groupe.add(mesh);
    this.feuilles.push({ mesh, suit: 1, y: haut - 450, motif: 0 });
  }

  private enCode({ x, sol }: { x: number; sol: number }): void {
    const { ambiance } = this.niveau;
    const l = CODE.largeur;
    const h = CODE.hauteur;
    const dessine = () => {
      const toile = document.createElement('canvas');
      toile.width = l;
      toile.height = h;
      const ctx = toile.getContext('2d')!;
      ctx.imageSmoothingEnabled = false;
      const zoom = 1 / UNITE_PAR_PIXEL;
      const cam = { x, y: sol - CODE.camera, regard: 0, secousse: 0 };
      const vue = { largeur: l / zoom, hauteur: h / zoom };
      const c: Cadre = { ctx, largeur: l, hauteur: h, zoom, cam, vue, temps: 0, sol };
      dessineFond(c, PALETTES[ambiance], ambiance, couchesIllustrees(c, this.res, ambiance));
      return toile;
    };
    const map = this.textures.dessin('replay-fond', dessine).texture.clone() as CanvasTexture;
    const u = UNITE_PAR_PIXEL * CODE.k;
    const y = CODE.sol + CODE.camera * CODE.k - (h / 2) * u;
    this.feuille(map, l * u, h * u, { z: CODE.z, y, suit: CODE.suit });
    this.dessous(
      nuance(PALETTES[ambiance].sol, -0.45),
      CODE.z + 1,
      ambiance === 'contest' ? SOUS_LA_FOULE : CODE.sol,
    );
  }

  /** `x` : caméra ; `sol` : hauteur du sol sous le skateur (vers le haut). */
  maj(x: number, sol: number): void {
    for (const f of this.feuilles) {
      const glisse = x * f.suit;
      const bond = f.motif ? Math.round((x - glisse) / f.motif) * f.motif : 0;
      f.mesh.position.x = glisse + bond;
      f.mesh.position.y = sol + f.y;
    }
  }

  libere(): void {
    for (const { mesh } of this.feuilles) {
      mesh.geometry.dispose();
      mesh.material.map?.dispose();
      mesh.material.dispose();
    }
  }
}
