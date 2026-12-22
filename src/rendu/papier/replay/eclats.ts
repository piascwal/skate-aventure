/* Confettis de papier du replay : une gerbe à chaque figure, une pluie quand le combo est posé. */
import {
  Color,
  DoubleSide,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  PlaneGeometry,
  Quaternion,
  Vector3,
} from 'three';

const NOMBRE = 150;
const COULEURS = ['#ff4a6a', '#ffd84a', '#3ae0ff', '#8aff5a', '#ff8a2a', '#fff8ea'];
const PESANTEUR = 330;
const FREIN = 1.4;
const TAILLE = 3.4;

interface Eclat {
  place: Vector3;
  vitesse: Vector3;
  axe: Vector3;
  tourne: number;
  vie: number;
}

export class Eclats {
  readonly mesh: InstancedMesh<PlaneGeometry, MeshBasicMaterial>;
  private readonly liste: Eclat[];
  private suivant = 0;
  private temps = 0;

  constructor() {
    const matiere = new MeshBasicMaterial({ side: DoubleSide });
    this.mesh = new InstancedMesh(new PlaneGeometry(TAILLE, TAILLE * 0.7), matiere, NOMBRE);
    this.mesh.frustumCulled = false;
    this.liste = Array.from({ length: NOMBRE }, (_, i) => {
      this.mesh.setColorAt(i, new Color(COULEURS[i % COULEURS.length]!));
      const axe = new Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize();
      return { place: new Vector3(), vitesse: new Vector3(), axe, tourne: 4 + Math.random() * 8, vie: 0 };
    });
  }

  /** `n` confettis lancés depuis ce point, derrière le skateur (jamais devant lui). */
  lance(n: number, x: number, y: number, z: number, force = 1): void {
    for (let i = 0; i < n; i++) {
      const e = this.liste[this.suivant++ % NOMBRE]!;
      const a = Math.random() * Math.PI * 2;
      const v = (60 + Math.random() * 130) * force;
      e.place.set(x, y, z - 10);
      e.vitesse.set(Math.cos(a) * v, 70 + Math.random() * 170 * force, -20 - Math.random() * 70);
      e.vie = 1.6 + Math.random();
    }
  }

  maj(dt: number): void {
    this.temps += dt;
    const m = new Matrix4();
    const q = new Quaternion();
    const taille = new Vector3();
    this.liste.forEach((e, i) => {
      e.vie -= dt;
      e.vitesse.y -= PESANTEUR * dt;
      e.vitesse.multiplyScalar(1 - Math.min(1, FREIN * dt));
      e.place.addScaledVector(e.vitesse, dt);
      q.setFromAxisAngle(e.axe, this.temps * e.tourne);
      this.mesh.setMatrixAt(i, m.compose(e.place, q, taille.setScalar(e.vie > 0 ? 1 : 0)));
    });
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  vide(): void {
    for (const e of this.liste) e.vie = 0;
  }

  libere(): void {
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
    this.mesh.dispose();
  }
}
