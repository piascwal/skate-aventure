/* Le parcours d'un plan (tremplin, looping…) en ruban : la même ligne brisée que les pistes du jeu, à laquelle on
   donne une largeur et une épaisseur. Le looping est décalé en profondeur : son entrée et sa sortie se croisent. */
import { BufferAttribute, BufferGeometry, DoubleSide, Group, Mesh, MeshLambertMaterial } from 'three';
import { type Trace } from '../../jeu/geometrie/trace';
import { profondeurA } from '../../jeu/histoire/papier/etat';
import { type LieuPapier } from '../../jeu/histoire/papier/types';
import { choisitMateriau, materiau } from '../materiaux';
import { nuance, tuileBeton } from '../textures';
import { type Textures } from './textures';

const DEMI_LARGEUR = 21;
const EPAISSEUR = 5;
const TUILE = 48;

/** Bande entre deux profils (décalage le long de la normale, et en profondeur) qui suivent la piste. */
function bande(p: Trace, de: [number, number], vers: [number, number]): BufferGeometry {
  const pos: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  p.points.forEach((q, i) => {
    const a = p.points[Math.max(0, i - 1)]!;
    const b = p.points[Math.min(p.points.length - 1, i + 1)]!;
    const l = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    // normale vers le dessus de la piste, en repère y vers le haut
    const nx = (b.y - a.y) / l;
    const ny = (b.x - a.x) / l;
    const s = p.cumul[i]!;
    const z = profondeurA(p, s);
    for (const [n, dz] of [de, vers]) {
      pos.push(q.x + nx * n, -q.y + ny * n, z + dz);
      uv.push(s / TUILE, (dz + n) / TUILE);
    }
    if (i > 0) index.push(2 * i - 2, 2 * i - 1, 2 * i, 2 * i - 1, 2 * i + 1, 2 * i);
  });
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/** Flanc plein, du bord de la piste jusqu'au sol, à la profondeur `z`. */
function flanc(p: Trace, z: number): BufferGeometry {
  const pos: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  p.points.forEach((q, i) => {
    for (const y of [-q.y, 0]) {
      pos.push(q.x, y, z);
      uv.push(q.x / TUILE, y / TUILE);
    }
    if (i > 0) index.push(2 * i - 2, 2 * i - 1, 2 * i, 2 * i - 1, 2 * i + 1, 2 * i);
  });
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

export function ruban(p: Trace, lieu: LieuPapier, textures: Textures, plein = false): Group {
  choisitMateriau(lieu);
  const m = materiau();
  const groupe = new Group();
  const L = DEMI_LARGEUR;
  const dessus = textures.dessin(`piste-${lieu}`, () => tuileBeton(nuance(m.dessus, 0.12), 5));
  const pieces: [[number, number], [number, number], MeshLambertMaterial][] = [
    [[0, L], [0, -L], new MeshLambertMaterial({ map: dessus.texture, side: DoubleSide })],
    [[-EPAISSEUR, L], [-EPAISSEUR, -L], new MeshLambertMaterial({ color: m.poutre, side: DoubleSide })],
    [[0.4, L + 0.4], [-EPAISSEUR, L + 0.4], new MeshLambertMaterial({ color: m.tiret, side: DoubleSide })],
    [[0.4, -L - 0.4], [-EPAISSEUR, -L - 0.4], new MeshLambertMaterial({ color: m.tiret, side: DoubleSide })],
  ];
  for (const [de, vers, matiere] of pieces) {
    const mesh = new Mesh(bande(p, de, vers), matiere);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    groupe.add(mesh);
  }
  if (plein) {
    const paroi = textures.dessin(`flanc-${lieu}`, () => tuileBeton(m.tranche, 9));
    const mesh = new Mesh(flanc(p, L), new MeshLambertMaterial({ map: paroi.texture, side: DoubleSide }));
    mesh.receiveShadow = true;
    groupe.add(mesh);
  }
  return groupe;
}
