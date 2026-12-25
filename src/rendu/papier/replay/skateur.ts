/* Le skateur du replay : la feuille découpée des films, sa planche dessinée en code sur une feuille à part, et
   l'empreinte de sa pose laissée dans le décor à chaque figure, qui raconte tout le combo à la fin. */
import { Group, Mesh, MeshBasicMaterial, PlaneGeometry } from 'three';
import { type Perso } from '../../../jeu/persos/types';
import { type QuiPapier } from '../../../jeu/histoire/papier/types';
import { mouvementDe } from '../../../jeu/planches';
import { type EtatRalenti } from '../../../jeu/ralenti';
import { HAUTEUR_SKATEUR } from '../../../jeu/reglages';
import { type Anim, type Ressources, animsDe } from '../../../moteur/banque';
import { planchePour } from '../../planche-code';
import { COTE } from '../../planche-pixels';
import { echelleDe } from '../../sprite';
import { ActeurPapier } from '../acteurs';
import { type Decoupage, type Textures } from '../textures';

const DECOUPE = 0.5;
/** empreintes : derrière le skateur, pâles, les plus anciennes disparaissent */
const EMPREINTES = { nombre: 10, z: -16, opacite: 0.42 };

type Feuille = Mesh<PlaneGeometry, MeshBasicMaterial>;

export class SkateurReplay {
  readonly groupe = new Group();
  private readonly acteur: ActeurPapier;
  private readonly planche: Feuille;
  private readonly empreintes: Feuille[] = [];
  private readonly forme = new PlaneGeometry(1, 1);
  private pas = 0;

  constructor(
    private readonly res: Ressources,
    private readonly textures: Textures,
    private readonly perso: Perso,
  ) {
    this.acteur = new ActeurPapier(perso.id as QuiPapier, res, textures, 1);
    this.planche = new Mesh(this.forme, new MeshBasicMaterial({ alphaTest: DECOUPE }));
    this.planche.material.side = 2;
    this.planche.castShadow = true;
    this.acteur.groupe.add(this.planche);
    this.groupe.add(this.acteur.groupe);
    for (let i = 0; i < EMPREINTES.nombre; i++) {
      const { opacite } = EMPREINTES;
      const m = new MeshBasicMaterial({ transparent: true, opacity: opacite, alphaTest: 0.2, side: 2 });
      m.depthWrite = false;
      const f = new Mesh(this.forme, m);
      f.visible = false;
      this.empreintes.push(f);
      this.groupe.add(f);
    }
  }

  private anim(i: EtatRalenti): { a: Anim; image: number } | null {
    const anims = animsDe(this.res, this.perso.id);
    const a = anims.get(i.anim) ?? anims.get('p8_sk_roule');
    return a ? { a, image: Math.min(i.image, a.frames - 1) } : null;
  }

  montre(visible: boolean): void {
    this.acteur.groupe.visible = visible;
  }

  /** Découpe d'avance la pose de cette image (et sa planche). */
  prepare(i: EtatRalenti): void {
    const x = this.anim(i);
    if (!x) return;
    this.textures.case(x.a, x.image);
    const m = mouvementDe(i.planche);
    if (m) this.decoupePlanche(x.a, x.image, m, i);
  }

  private decoupePlanche(
    a: Anim,
    image: number,
    m: NonNullable<ReturnType<typeof mouvementDe>>,
    i: EtatRalenti,
  ) {
    const { grille, cle, x, y } = planchePour(a, image, m, i.progres, this.perso.planche, i.ecart);
    return { d: this.textures.dessin(`planche-${cle}`, () => grille), x, y };
  }

  private pose(f: Feuille, d: Decoupage, l: number, h: number): void {
    const neuf = !f.material.map;
    f.material.map = d.texture;
    if (neuf) f.material.needsUpdate = true;
    f.scale.set(l, h, 1);
  }

  /** Place le skateur ; `tour` : angle de la caméra (radians). */
  maj(i: EtatRalenti, z: number, tour: number, dt: number): void {
    const x = this.anim(i);
    if (!x) return;
    // une animation à l'envers tourne autour du milieu du corps
    const envers = x.a.renverse ? HAUTEUR_SKATEUR : 0;
    this.acteur.maj(
      {
        qui: this.acteur.qui,
        anim: x.a === this.acteurAnim(i) ? i.anim : 'p8_sk_roule',
        temps: 0,
        images: [x.image],
        boucle: false,
        x: i.x + Math.sin(i.angle) * envers,
        y: -i.y + Math.cos(i.angle) * envers,
        z,
        angle: (-i.angle * 180) / Math.PI + (envers ? 180 : 0),
        sens: i.sens,
      },
      tour,
      dt,
    );
    const m = mouvementDe(i.planche);
    this.planche.visible = m !== null;
    if (!m) return;
    const p = this.decoupePlanche(x.a, x.image, m, i);
    this.pose(this.planche, p.d, COTE, COTE);
    this.planche.position.set(p.x, -p.y, i.sens === 1 ? -0.4 : 0.4);
  }

  private acteurAnim(i: EtatRalenti): Anim | undefined {
    return animsDe(this.res, this.perso.id).get(i.anim);
  }

  /** Laisse l'empreinte de cette pose dans le décor. */
  empreinte(i: EtatRalenti, z: number): void {
    const x = this.anim(i);
    if (!x) return;
    const f = this.empreintes[this.pas++ % this.empreintes.length]!;
    const d = this.textures.case(x.a, x.image);
    const k = echelleDe(x.a);
    this.pose(f, d, d.largeur * k * i.sens, d.hauteur * k);
    const haut = (x.a.sol - d.hauteur / 2) * k;
    f.position.set(i.x + Math.sin(i.angle) * haut, -i.y + Math.cos(i.angle) * haut, z + EMPREINTES.z);
    f.rotation.z = -i.angle;
    f.visible = true;
  }

  /** Montre tout ce qui sert plus tard (planche, empreintes), pour que la carte graphique le connaisse d'avance. */
  chauffe(i: EtatRalenti): void {
    this.maj({ ...i, planche: 1 }, 0, 0, 0);
    for (let n = 0; n < EMPREINTES.nombre; n++) this.empreinte(i, 0);
  }

  recommence(): void {
    this.acteur.coupe();
    for (const f of this.empreintes) f.visible = false;
    this.pas = 0;
  }

  libere(): void {
    this.acteur.libere();
    this.forme.dispose();
    for (const f of [this.planche, ...this.empreintes]) f.material.dispose();
  }
}
