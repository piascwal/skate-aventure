/* Les légendes sur scène : une feuille de papier, une image par pose, un peu tournée vers la
   caméra comme les acteurs. */
import { DoubleSide, Group, Mesh, MeshBasicMaterial, MeshLambertMaterial, PlaneGeometry } from 'three';
import { type EtatFigurant } from '../../jeu/histoire/papier/etat';
import { LEGENDES, type PoseLegende, type QuiLegende } from '../../jeu/histoire/papier/legendes';
import { type Ressources } from '../../moteur/banque';
import { UNITE_PAR_PIXEL } from '../pixels';
import { type Decoupage, type Textures } from './textures';

const VERS_CAMERA = 0.62;
const EPAISSEUR = 0.9;
const DECOUPE = 0.5;
/** du bord du dos au milieu du corps (pixels), sur les images où elle tend le bras */
const DEMI_CORPS = 19;

export class FigurantPapier {
  readonly groupe = new Group();
  private readonly feuille: Mesh<PlaneGeometry, MeshLambertMaterial>;
  private readonly dos: Mesh<PlaneGeometry, MeshBasicMaterial>;
  private readonly images: Record<PoseLegende, Decoupage | undefined>;

  constructor(qui: QuiLegende, res: Ressources, textures: Textures) {
    const { pnj, gestes } = LEGENDES[qui];
    const lis = (id = '') => (res.pnjs.get(id)?.images ?? []).map((i) => textures.image(i));
    const [regarde, crie] = lis(pnj);
    const [parle, montre, roule] = lis(gestes);
    this.images = { regarde, crie, parle, montre, roule };
    const forme = new PlaneGeometry(1, 1);
    const reglages = { map: this.images.regarde?.texture ?? null, alphaTest: DECOUPE, side: DoubleSide };
    this.feuille = new Mesh(forme, new MeshLambertMaterial(reglages));
    this.dos = new Mesh(forme, new MeshBasicMaterial({ ...reglages, color: '#241a2c' }));
    this.dos.position.z = -EPAISSEUR;
    this.feuille.castShadow = true;
    this.groupe.add(this.feuille, this.dos);
  }

  /** `tour` : angle de la caméra (radians). */
  maj(e: EtatFigurant, tour: number): void {
    const d = this.images[e.pose] ?? this.images.regarde;
    this.groupe.visible = d !== undefined;
    if (!d) return;
    const [l, h] = [d.largeur * UNITE_PAR_PIXEL, d.hauteur * UNITE_PAR_PIXEL];
    // le bras tendu élargit l'image d'un côté : le corps, lui, ne bouge pas
    const tendu = d === this.images.parle || d === this.images.montre;
    const x = tendu ? (l / 2 - DEMI_CORPS * UNITE_PAR_PIXEL) * e.sens : 0;
    for (const m of [this.feuille, this.dos]) {
      m.position.x = x;
      m.material.map = d.texture;
      m.scale.set(l * e.sens, h, 1);
      m.position.y = h / 2;
    }
    this.groupe.position.set(e.x, e.y, e.z);
    this.groupe.rotation.set(0, 0, 0);
    this.groupe.rotateZ((e.angle * Math.PI) / 180);
    this.groupe.rotateY(tour * VERS_CAMERA);
  }

  libere(): void {
    this.feuille.geometry.dispose();
    this.feuille.material.dispose();
    this.dos.material.dispose();
  }
}
