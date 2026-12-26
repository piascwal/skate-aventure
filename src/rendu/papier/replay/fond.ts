/* Le fond du replay : le ciel (`ciel.ts`), puis les couches illustrées du lieu (lointain, milieu, charpente), chacune
   sur sa feuille, ou pour un niveau composé en code, son fond sur une seule grande feuille. Dessous, le mur du lieu. */
import {
  type CanvasTexture,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  MirroredRepeatWrapping,
  PlaneGeometry,
  type Vector3,
} from 'three';
import { type Niveau } from '../../../jeu/niveaux/types';
import { type Ressources } from '../../../moteur/banque';
import { type ImageRognee } from '../../../moteur/images';
import { dessineFond } from '../../fond';
import { couchesIllustrees } from '../../fond-images';
import { PALETTES } from '../../palette';
import { UNITE_PAR_PIXEL } from '../../pixels';
import { type Cadre } from '../../vue';
import { type Textures } from '../textures';
import { CielReplay } from './ciel';
import { tuileFace } from './terrain';

/** profondeur, échelle (plus loin, plus grand), hauteur du bas, et part du chemin de la caméra que suit la feuille */
const COUCHES = [
  { nom: 'milieu', z: -215, k: 1.5, y: -4, suit: 0 },
  { nom: 'charpente', z: -170, k: 1.3, y: 190, suit: 0 },
  { nom: 'lointain', z: -460, k: 2.5, y: -6, suit: 0.45 },
] as const;
/** dans un lieu couvert, pas de ciel : le mur du fond, répété en hauteur (en miroir) */
const MUR_DU_FOND = { nom: 'mur', z: -800, k: 3.6, y: -190, suit: 0.96 };
const ETAGES = { sous: 1, total: 4 };
const REFLET = { sous: 1, total: 2 };
const UN_SEUL = { sous: 0, total: 1 };
const COUVERTS = new Set(['hangar']);
/** assez large pour que la caméra n'en voie pas le bout, même de côté */
const LARGEUR = 12000;
/** au contest, le public descend plus bas que la scène */
const SOUS_LA_FOULE = -330;
/** lieux dont le lointain finit sur de l'eau : il s'y reflète, jusque sous le milieu */
const REFLETS = new Set(['port', 'plage', 'fise']);
/** le mur sous le milieu : échelle de l'image, ou de la tuile dessinée en code ; dans l'ombre, le skateur ressort */
const MUR = { hauteur: 1800, k: 1.3, kCode: 2, ombre: '#b4acb8' };
/** San Francisco n'a pas encore son mur : celui de la ville */
const MUR_DE: Partial<Record<string, string>> = { 'san-francisco': 'ville' };
/** fond dessiné en code : assez large pour ne jamais voir sa répétition (les mots y seraient à l'envers) */
const CODE = { z: -620, largeur: 4096, hauteur: 640, k: 3.1, suit: 0.97, sol: -40, camera: 60 };

interface Couche {
  nom: string;
  z: number;
  k: number;
  y: number;
  suit: number;
}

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
  private ciel: CielReplay | null = null;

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
    const ciel = this.image(`${lieu}-ciel`)!;
    if (COUVERTS.has(lieu)) this.couche(ciel, MUR_DU_FOND, ETAGES);
    else this.tendsLeCiel(ciel);
    for (const c of COUCHES) {
      const img = this.image(`${lieu}-${c.nom}`);
      if (img) this.couche(img, c, c.nom === 'lointain' && REFLETS.has(lieu) ? REFLET : UN_SEUL);
    }
    this.dessous(lieu, -216, -4);
  }

  private image(nom: string): ImageRognee | undefined {
    return this.res.props.get(nom)?.images[0];
  }

  private couche(img: ImageRognee, c: Couche, etages = UN_SEUL): void {
    const u = UNITE_PAR_PIXEL * c.k;
    const map = this.textures.image(img).texture.clone() as CanvasTexture;
    this.feuille(map, img.largeur * u, img.hauteur * u, c, etages);
  }

  private feuille(
    map: CanvasTexture,
    l: number,
    h: number,
    c: Omit<Couche, 'nom' | 'k'>,
    { sous, total } = UN_SEUL,
  ): void {
    map.wrapS = MirroredRepeatWrapping;
    map.repeat.x = LARGEUR / l;
    map.repeat.y = total;
    map.offset.y = sous;
    const matiere = new MeshBasicMaterial({ map, alphaTest: 0.5, side: DoubleSide });
    const mesh = new Mesh(new PlaneGeometry(LARGEUR, h * total), matiere);
    this.pose(mesh, c.z, c.suit, c.y + h * (total / 2 - sous), 2 * l);
  }

  /** Le mur du lieu sous la couche du milieu : jamais d'aplat vide quand la piste plonge. */
  private dessous(lieu: string | undefined, z: number, haut: number): void {
    const img = lieu && this.res.props.get(`${lieu}-mur`)?.images[1];
    const p = PALETTES[this.niveau.ambiance];
    const d = img
      ? this.textures.image(img)
      : this.textures.dessin(`replay-face-${p.sol}`, () => tuileFace(p));
    const u = UNITE_PAR_PIXEL * (img ? MUR.k : MUR.kCode);
    const [l, h] = [d.largeur * u, d.hauteur * u];
    const map = d.texture.clone() as CanvasTexture;
    map.repeat.set(LARGEUR / l, MUR.hauteur / h);
    const matiere = new MeshBasicMaterial({ map, color: MUR.ombre });
    this.pose(
      new Mesh(new PlaneGeometry(LARGEUR, MUR.hauteur), matiere),
      z,
      0,
      haut - MUR.hauteur / 2,
      2 * l,
    );
  }

  private pose(mesh: Feuille['mesh'], z: number, suit: number, y: number, motif: number): void {
    mesh.position.z = z;
    this.groupe.add(mesh);
    this.feuilles.push({ mesh, suit, y, motif });
  }

  private tendsLeCiel(img: ImageRognee): void {
    this.ciel = new CielReplay(this.textures.image(img).texture.clone(), img.largeur / img.hauteur);
    this.groupe.add(this.ciel.mesh);
  }

  private enCode({ x, sol }: { x: number; sol: number }): void {
    const { ambiance } = this.niveau;
    const ciel = this.image(`${ambiance}-ciel`);
    if (ciel) this.tendsLeCiel(ciel);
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
      // le ciel est tendu à part : la feuille reste transparente au-dessus de l'horizon
      const banque = { ...couchesIllustrees(c, this.res, ambiance), ...(ciel ? { ciel: () => true } : {}) };
      dessineFond(c, PALETTES[ambiance], ambiance, banque);
      return toile;
    };
    const map = this.textures.dessin('replay-fond', dessine).texture.clone() as CanvasTexture;
    const u = UNITE_PAR_PIXEL * CODE.k;
    const y = CODE.sol + CODE.camera * CODE.k - (h / 2) * u;
    this.feuille(map, l * u, h * u, { z: CODE.z, y, suit: CODE.suit });
    this.dessous(MUR_DE[ambiance], CODE.z + 1, ambiance === 'contest' ? SOUS_LA_FOULE : CODE.sol);
  }

  /** `x` : skateur ; `sol` : hauteur du sol sous lui (vers le haut) ; `tour` : angle de la caméra (radians). */
  maj(x: number, sol: number, camera: Vector3, tour: number): void {
    this.ciel?.maj(camera, tour, sol);
    for (const f of this.feuilles) {
      const glisse = x * f.suit;
      const bond = f.motif ? Math.round((x - glisse) / f.motif) * f.motif : 0;
      f.mesh.position.x = glisse + bond;
      f.mesh.position.y = sol + f.y;
    }
  }

  libere(): void {
    this.ciel?.libere();
    for (const { mesh } of this.feuilles) {
      mesh.geometry.dispose();
      mesh.material.map?.dispose();
      mesh.material.dispose();
    }
  }
}
