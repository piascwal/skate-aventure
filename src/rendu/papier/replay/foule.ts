/* Le public du replay : les mêmes spectateurs que dans la partie, debout derrière la barrière, chacun sur sa feuille.
   Ils crient et sautent à chaque figure. */
import { DoubleSide, Group, Mesh, MeshLambertMaterial, PlaneGeometry } from 'three';
import { hasard } from '../../fond-outils';
import { type PlacePublic } from '../../public';
import { type Decoupage, type Textures } from '../textures';

const Z = -60;
const ECART_RANG = 20;
const LISERE = 2;
/** on ne montre que ceux qui peuvent être à l'image */
const VOIT = 620;

interface Spectateur {
  place: PlacePublic;
  mesh: Mesh<PlaneGeometry, MeshLambertMaterial>;
  regarde: Decoupage;
  crie: Decoupage;
}

export class FouleReplay {
  readonly groupe = new Group();
  private readonly gens: Spectateur[];
  private readonly forme = new PlaneGeometry(1, 1);
  private readonly matieres = new Map<Decoupage, MeshLambertMaterial>();

  constructor(places: readonly PlacePublic[], textures: Textures) {
    this.gens = places.map((place) => {
      const regarde = textures.image(place.regarde, LISERE);
      const crie = textures.image(place.crie, LISERE);
      const mesh = new Mesh(this.forme, this.matiere(regarde));
      mesh.castShadow = true;
      this.groupe.add(mesh);
      return { place, mesh, regarde, crie };
    });
  }

  private matiere(d: Decoupage): MeshLambertMaterial {
    let m = this.matieres.get(d);
    if (!m) {
      m = new MeshLambertMaterial({ map: d.texture, alphaTest: 0.5, side: DoubleSide });
      this.matieres.set(d, m);
    }
    return m;
  }

  /** `ferveur` : 0 à 1 ; `tour` : angle de la caméra (radians), que les feuilles suivent un peu. */
  maj(x: number, temps: number, ferveur: number, tour: number): void {
    for (const { place, mesh, regarde, crie } of this.gens) {
      mesh.visible = Math.abs(place.x - x) < VOIT;
      if (!mesh.visible) continue;
      const envie = ferveur * (0.6 + hasard(place.graine + 3) * 0.7);
      const debout = envie > 0.4;
      const d = debout ? crie : regarde;
      const pas = temps * (8 + hasard(place.graine) * 3) + place.graine;
      const saut = debout ? Math.max(0, Math.sin(pas)) * 11 * envie : 0;
      mesh.material = this.matiere(d);
      mesh.scale.set(d.largeur * place.unite, d.hauteur * place.unite, 1);
      mesh.position.set(
        place.x,
        -place.y + (d.hauteur / 2 - d.marge) * place.unite + saut,
        Z - place.rang * ECART_RANG,
      );
      mesh.rotation.y = tour * 0.5;
    }
  }

  libere(): void {
    this.forme.dispose();
    for (const m of this.matieres.values()) m.dispose();
  }
}
