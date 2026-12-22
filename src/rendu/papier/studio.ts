/* Le studio des scènes en papier (films et replay) : la carte graphique, la lumière et ses ombres, et une caméra
   qui tourne autour de ce qu'elle vise. */
import {
  AmbientLight,
  Color,
  DirectionalLight,
  PCFShadowMap,
  PerspectiveCamera,
  Scene,
  Vector3,
  WebGLRenderer,
} from 'three';

const CHAMP = 30;
/** la scène est cadrée pour un écran large ; plus étroit que cela, la caméra recule */
const PROPORTION = 1.35;
const DEGRE = Math.PI / 180;
const OMBRES = { taille: 1024, demi: 330 };
const SOLEIL = new Vector3(-170, 330, 260);

export interface Cadrage {
  x: number;
  y: number;
  z: number;
  dist: number;
  /** degrés */
  tour: number;
  haut: number;
  roulis: number;
}

export class Studio {
  readonly rendu: WebGLRenderer;
  readonly scene = new Scene();
  readonly camera = new PerspectiveCamera(CHAMP, 1, 10, 4000);
  private readonly soleil = new DirectionalLight('#fff1dc', Math.PI * 0.62);
  private readonly ambiance = new AmbientLight('#e8dcff', Math.PI * 0.52);

  constructor(fond: string) {
    this.rendu = new WebGLRenderer({ antialias: true, powerPreference: 'low-power' });
    this.rendu.shadowMap.enabled = true;
    this.rendu.shadowMap.type = PCFShadowMap;
    this.scene.background = new Color(fond);
    this.scene.add(this.ambiance, this.soleil, this.soleil.target);
    this.soleil.castShadow = true;
    this.soleil.shadow.mapSize.set(OMBRES.taille, OMBRES.taille);
    this.soleil.shadow.bias = -0.002;
    const vue = this.soleil.shadow.camera;
    Object.assign(vue, { left: -OMBRES.demi, right: OMBRES.demi, top: OMBRES.demi, bottom: -OMBRES.demi });
    Object.assign(vue, { near: 10, far: 1200 });
  }

  /** Place la caméra ; `sol` : hauteur du sol éclairé ; `secousse` : tremblement, à l'instant `t`. */
  cadre(c: Cadrage, sol = 0, secousse = 0, t = 0): void {
    const tour = c.tour * DEGRE;
    const haut = c.haut * DEGRE;
    const d = c.dist * Math.max(1, PROPORTION / this.camera.aspect);
    this.camera.position.set(
      c.x + Math.sin(tour) * Math.cos(haut) * d + Math.sin(t * 91) * secousse,
      c.y + Math.sin(haut) * d + Math.cos(t * 77) * secousse,
      c.z + Math.cos(tour) * Math.cos(haut) * d,
    );
    this.camera.lookAt(c.x, c.y, c.z);
    this.camera.rotateZ(c.roulis * DEGRE);
    this.soleil.target.position.set(c.x, sol, -40);
    this.soleil.position.copy(this.soleil.target.position).add(SOLEIL);
  }

  sansOmbres(): void {
    this.soleil.castShadow = false;
  }

  /** Taille de l'image 3D, en pixels. */
  taille(l: number, h: number): void {
    const c = this.rendu.domElement;
    if (c.width === l && c.height === h) return;
    this.rendu.setSize(l, h, false);
    this.camera.aspect = l / h;
    this.camera.updateProjectionMatrix();
  }

  image(): HTMLCanvasElement {
    this.rendu.render(this.scene, this.camera);
    return this.rendu.domElement;
  }

  /** Rend la carte graphique. */
  libere(): void {
    this.soleil.shadow.map?.dispose();
    this.rendu.dispose();
    this.rendu.forceContextLoss();
  }
}
