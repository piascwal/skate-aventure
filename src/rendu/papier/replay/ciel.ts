/* Le ciel du replay : une toile tendue derrière tout le reste, qui tourne avec la caméra. Elle remplit toujours le
   cadre, quels que soient l'angle, le recul et la hauteur du saut ; l'image y glisse comme un vrai lointain. */
import {
  ClampToEdgeWrapping,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  type Texture,
  type Vector3,
} from 'three';

/** distance à la caméra ; rien ne passe derrière, il est dessiné avant tout le monde */
const LOIN = 1000;
const LARGEUR = LOIN * 5;
const HAUTEUR = LOIN * 5;
/** hauteurs du bas et du haut de l'image, au-dessus de la caméra : elle dépasse le bord haut du cadre */
const IMAGE = { bas: -210, haut: 480 };
/** quand le skateur monte, la caméra voit plus bas : l'image descend et grandit (part de la hauteur, limite) */
const DESCENTE = { part: 0.45, max: 330, enHaut: 0.33 };
/** part du chemin de la caméra que suit l'image, et part de son tour : peu, pour ne pas voir deux lunes */
const DERIVE = 0.03;
const TOUR = 0.4;

export class CielReplay {
  readonly mesh: Mesh<PlaneGeometry, MeshBasicMaterial>;
  private readonly map: Texture;

  constructor(
    map: Texture,
    private readonly proportion: number,
  ) {
    this.map = map;
    map.wrapT = ClampToEdgeWrapping;
    const matiere = new MeshBasicMaterial({ map, depthTest: false, depthWrite: false });
    this.mesh = new Mesh(new PlaneGeometry(LARGEUR, HAUTEUR), matiere);
    this.mesh.renderOrder = -1;
    this.mesh.frustumCulled = false;
  }

  /** `tour` : angle de la caméra (radians) ; `sol` : hauteur du sol sous le skateur. */
  maj(camera: Vector3, tour: number, sol: number): void {
    const { x, y, z } = camera;
    this.mesh.position.set(x - Math.sin(tour) * LOIN, y, z - Math.cos(tour) * LOIN);
    this.mesh.rotation.y = tour;
    const descente = Math.max(0, Math.min(DESCENTE.max, (y - sol) * DESCENTE.part));
    const bas = IMAGE.bas - descente;
    const h = IMAGE.haut - descente * DESCENTE.enHaut - bas;
    const l = h * this.proportion;
    const { repeat, offset } = this.map;
    repeat.set(LARGEUR / l, HAUTEUR / h);
    offset.set(0.5 + (x * DERIVE - tour * TOUR * LOIN) / l - repeat.x / 2, -bas / h - repeat.y / 2);
  }

  libere(): void {
    this.mesh.geometry.dispose();
    this.map.dispose();
    this.mesh.material.dispose();
  }
}
