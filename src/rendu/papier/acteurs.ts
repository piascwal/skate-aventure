/* Les personnages du théâtre de papier : une feuille découpée, debout, qui se tourne un peu vers la caméra et
   se retourne sur sa tranche quand le personnage change de sens. Une seconde feuille, sombre, juste derrière,
   lui donne une épaisseur. */
import { DoubleSide, Group, Mesh, MeshBasicMaterial, MeshLambertMaterial, PlaneGeometry } from 'three';
import { type EtatActeurPapier } from '../../jeu/histoire/papier/etat';
import { type QuiPapier } from '../../jeu/histoire/papier/types';
import { type Anim, type Ressources, animsDe } from '../../moteur/banque';
import { echelleDe } from '../sprite';
import { type Textures } from './textures';

/** MAR-1 est un enfant : plus petit que son père */
const TAILLES: Record<QuiPapier, number> = { mat: 1, 'mar-1': 0.8 };
const EPAISSEUR = 0.9;
/** part de l'angle de la caméra que la feuille suit (0 : toujours de face à la scène, 1 : à la caméra) */
const VERS_CAMERA = 0.62;
/** vitesse du retournement (radians par seconde) */
const RETOURNEMENT = 11;
const DECOUPE = 0.5;

export function imageDe(a: Anim, e: Pick<EtatActeurPapier, 'temps' | 'images' | 'boucle'>): number {
  const suite = e.images ?? Array.from({ length: a.frames }, (_, i) => i);
  const n = Math.floor(e.temps * a.fps);
  const i = e.boucle || a.loop ? n % suite.length : Math.min(suite.length - 1, n);
  return Math.min(a.frames - 1, suite[i] ?? 0);
}

export class ActeurPapier {
  readonly groupe = new Group();
  private readonly feuille: Mesh<PlaneGeometry, MeshLambertMaterial>;
  private readonly dos: Mesh<PlaneGeometry, MeshBasicMaterial>;
  private lacet: number | null = null;

  constructor(
    readonly qui: QuiPapier,
    private readonly res: Ressources,
    private readonly textures: Textures,
    private readonly taille = TAILLES[qui],
  ) {
    const forme = new PlaneGeometry(1, 1);
    this.feuille = new Mesh(forme, new MeshLambertMaterial({ alphaTest: DECOUPE, side: DoubleSide }));
    this.dos = new Mesh(
      forme,
      new MeshBasicMaterial({ alphaTest: DECOUPE, side: DoubleSide, color: '#241a2c' }),
    );
    this.dos.position.z = -EPAISSEUR;
    this.feuille.castShadow = true;
    this.groupe.add(this.feuille, this.dos);
  }

  private pose(a: Anim, image: number): void {
    const d = this.textures.case(a, image);
    const k = echelleDe(a) * this.taille;
    for (const m of [this.feuille, this.dos]) {
      if (m.material.map !== d.texture) {
        const neuf = !m.material.map;
        m.material.map = d.texture;
        if (neuf) m.material.needsUpdate = true;
      }
      m.scale.set(d.largeur * k, d.hauteur * k, 1);
      m.position.y = (a.sol - d.hauteur / 2) * k;
    }
  }

  /** Place l'acteur ; `tour` : angle de la caméra (radians) ; `dt` : temps écoulé depuis l'image d'avant. */
  maj(e: EtatActeurPapier, tour: number, dt: number): void {
    const anims = animsDe(this.res, this.qui);
    const a = anims.get(e.anim) ?? anims.get('p8_repos');
    if (!a) return;
    this.pose(a, imageDe(a, e));
    const cible = e.sens === 1 ? 0 : Math.PI;
    const pas = RETOURNEMENT * dt;
    this.lacet ??= cible;
    this.lacet += Math.max(-pas, Math.min(pas, cible - this.lacet));
    this.groupe.position.set(e.x, e.y, e.z);
    this.groupe.rotation.set(0, 0, 0);
    this.groupe.rotateZ((e.angle * Math.PI) / 180);
    this.groupe.rotateY(tour * VERS_CAMERA + this.lacet);
    // la feuille sombre reste derrière, quel que soit le côté montré
    this.dos.position.z = Math.cos(this.lacet) >= 0 ? -EPAISSEUR : EPAISSEUR;
  }

  /** Au changement de plan, il est déjà tourné du bon côté. */
  coupe(): void {
    this.lacet = null;
  }

  libere(): void {
    this.feuille.geometry.dispose();
    this.feuille.material.dispose();
    this.dos.material.dispose();
  }
}
