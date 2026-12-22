/* Assemble des bandes (dessus d'une piste, façade, tranche…) en un seul objet par matière : tout le terrain d'un
   replay tient en quelques appels de dessin. */
import {
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  type Group,
  Mesh,
  MeshLambertMaterial,
  type MeshLambertMaterialParameters,
} from 'three';
import { type Percee } from './percee';

/** Un point du profil d'une bande : place (y vers le haut) et position dans la texture. */
export interface Bord {
  x: number;
  y: number;
  z: number;
  u: number;
  v: number;
}

interface Lot {
  reglages: MeshLambertMaterialParameters;
  pos: number[];
  uv: number[];
  index: number[];
}

export class Volumes {
  private readonly lots = new Map<string, Lot>();
  private readonly objets: Mesh<BufferGeometry, MeshLambertMaterial>[] = [];

  /** Bande tendue entre deux lignes de points de même longueur. */
  bande(
    cle: string,
    reglages: () => MeshLambertMaterialParameters,
    de: readonly Bord[],
    a: readonly Bord[],
  ): void {
    let lot = this.lots.get(cle);
    if (!lot) this.lots.set(cle, (lot = { reglages: reglages(), pos: [], uv: [], index: [] }));
    const n0 = lot.pos.length / 3;
    de.forEach((p, i) => {
      const q = a[i]!;
      lot.pos.push(p.x, p.y, p.z, q.x, q.y, q.z);
      lot.uv.push(p.u, p.v, q.u, q.v);
      const k = n0 + 2 * i;
      if (i > 0) lot.index.push(k - 2, k - 1, k, k - 1, k + 1, k);
    });
  }

  pose(groupe: Group, percee: Percee): void {
    for (const lot of this.lots.values()) {
      const g = new BufferGeometry();
      g.setAttribute('position', new BufferAttribute(new Float32Array(lot.pos), 3));
      g.setAttribute('uv', new BufferAttribute(new Float32Array(lot.uv), 2));
      g.setIndex(lot.index);
      g.computeVertexNormals();
      const mesh = new Mesh(g, new MeshLambertMaterial({ side: DoubleSide, ...lot.reglages }));
      percee.applique(mesh.material);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.objets.push(mesh);
      groupe.add(mesh);
    }
    this.lots.clear();
  }

  libere(): void {
    for (const m of this.objets) {
      m.geometry.dispose();
      m.material.map?.dispose();
      m.material.dispose();
    }
  }
}
