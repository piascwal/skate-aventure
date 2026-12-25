/* Un module de la banque posé sur le plateau (un banc à slider…) : ses morceaux de profil, mis bout à bout. */
import { DoubleSide, Group, Mesh, MeshLambertMaterial, PlaneGeometry } from 'three';
import { type ObjetPapier } from '../../jeu/histoire/papier/types';
import { type Ressources } from '../../moteur/banque';
import { type Textures } from './textures';

export function objetPapier(o: ObjetPapier, res: Ressources, textures: Textures): Group {
  const groupe = new Group();
  const images = o.morceaux.flatMap((i) => res.props.get(o.prop)?.images[i] ?? []);
  const k = o.h / Math.max(1, ...images.map((i) => i.hauteur));
  let x = (-k * images.reduce((l, i) => l + i.largeur, 0)) / 2;
  for (const img of images) {
    const [l, h] = [img.largeur * k, img.hauteur * k];
    const map = textures.image(img).texture;
    const mesh = new Mesh(
      new PlaneGeometry(l, h),
      new MeshLambertMaterial({ map, alphaTest: 0.5, side: DoubleSide }),
    );
    mesh.position.set(x + l / 2, h / 2, 0);
    mesh.castShadow = true;
    groupe.add(mesh);
    x += l;
  }
  groupe.position.set(o.x, 0, o.z);
  return groupe;
}
