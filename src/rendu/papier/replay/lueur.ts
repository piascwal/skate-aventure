/* Lueur de projecteur derrière le skateur : dans les lieux sombres, elle détache ses vêtements noirs du décor, sans
   contour. Un rond très doux, ajouté à la lumière du fond. */
import { AdditiveBlending, CanvasTexture, Mesh, MeshBasicMaterial, PlaneGeometry } from 'three';
import { type Ambiance } from '../../../jeu/niveaux/types';

/** force de la lueur, dans les lieux qui en ont besoin */
const FORCES: Partial<Record<Ambiance, number>> = { hangar: 0.34, 'big-one': 0.5, contest: 0.55 };
const COULEUR = '#ffe2b0';
const TAILLE = 170;
const DERRIERE = -4;
const PIXELS = 128;

function rond(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = c.height = PIXELS;
  const ctx = c.getContext('2d')!;
  const r = PIXELS / 2;
  const d = ctx.createRadialGradient(r, r, 0, r, r, r);
  for (const [u, a] of [
    [0, 1],
    [0.3, 0.75],
    [0.65, 0.25],
    [1, 0],
  ] as const)
    d.addColorStop(u, `rgba(255,255,255,${a})`);
  ctx.fillStyle = d;
  ctx.fillRect(0, 0, PIXELS, PIXELS);
  return c;
}

export class Lueur {
  readonly mesh: Mesh<PlaneGeometry, MeshBasicMaterial>;

  constructor(ambiance: Ambiance) {
    const force = FORCES[ambiance] ?? 0;
    const matiere = new MeshBasicMaterial({
      map: new CanvasTexture(rond()),
      color: COULEUR,
      opacity: force,
      transparent: true,
      blending: AdditiveBlending,
      depthWrite: false,
    });
    this.mesh = new Mesh(new PlaneGeometry(TAILLE, TAILLE), matiere);
    this.mesh.visible = force > 0;
  }

  /** (x, y, z) : milieu du corps ; `tour` : angle de la caméra (radians). */
  maj(x: number, y: number, z: number, tour: number): void {
    this.mesh.position.set(x + Math.sin(tour) * DERRIERE, y, z + Math.cos(tour) * DERRIERE);
    this.mesh.rotation.y = tour;
  }

  libere(): void {
    this.mesh.geometry.dispose();
    this.mesh.material.map?.dispose();
    this.mesh.material.dispose();
  }
}
