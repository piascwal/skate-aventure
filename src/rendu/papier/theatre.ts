/* Le théâtre de papier : une vraie scène 3D (Three.js) où les découpages du jeu sont éclairés, projettent leur
   ombre et sont filmés par une caméra qui tourne et zoome. Ce fichier n'est téléchargé qu'au premier film
   (import à part) ; tout ce qu'il occupe sur la carte graphique est rendu à la fin du film. */
import {
  AmbientLight,
  Color,
  DirectionalLight,
  type Group,
  Mesh,
  MeshLambertMaterial,
  type Object3D,
  PCFShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  Vector3,
  WebGLRenderer,
} from 'three';
import { type EtatCamera, type ImagePapier } from '../../jeu/histoire/papier/etat';
import {
  type Affiche,
  type DecorPapier,
  type FilmPapier,
  type PlanPapier,
  type QuiPapier,
} from '../../jeu/histoire/papier/types';
import { type Ressources, animsDe } from '../../moteur/banque';
import { ecrisTexte, largeurTexte } from '../police';
import { ActeurPapier } from './acteurs';
import { DecorDeLieu } from './decors';
import { ruban } from './piste';
import { Textures } from './textures';

const CHAMP = 30;
/** hauteur de l'image 3D, en pixels : assez fine pour les découpages, légère pour un téléphone */
const HAUTEUR_IMAGE = 720;
const FOND = '#2a1c33';
const DEGRE = Math.PI / 180;
const OMBRES = { taille: 1024, demi: 330 };
const SOLEIL = new Vector3(-170, 330, 260);
const CHUTE_AFFICHE = 0.5;

export class Theatre {
  private readonly rendu: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(CHAMP, 1, 10, 4000);
  private readonly soleil = new DirectionalLight('#fff1dc', Math.PI * 0.62);
  private readonly textures = new Textures();
  private readonly acteurs = new Map<QuiPapier, ActeurPapier>();
  private readonly decors = new Map<string, DecorDeLieu>();
  private readonly rubans = new Map<PlanPapier, Group>();
  private piste: Group | null = null;
  private affiche: Mesh<PlaneGeometry, MeshLambertMaterial> | null = null;
  private plan: PlanPapier | null = null;
  private avant = 0;

  constructor(
    private readonly res: Ressources,
    film: FilmPapier,
  ) {
    this.rendu = new WebGLRenderer({ antialias: true, powerPreference: 'low-power' });
    this.rendu.shadowMap.enabled = true;
    this.rendu.shadowMap.type = PCFShadowMap;
    this.scene.background = new Color(FOND);
    this.scene.add(new AmbientLight('#e8dcff', Math.PI * 0.52), this.soleil, this.soleil.target);
    this.soleil.castShadow = true;
    this.soleil.shadow.mapSize.set(OMBRES.taille, OMBRES.taille);
    this.soleil.shadow.bias = -0.002;
    const vue = this.soleil.shadow.camera;
    Object.assign(vue, { left: -OMBRES.demi, right: OMBRES.demi, top: OMBRES.demi, bottom: -OMBRES.demi });
    Object.assign(vue, { near: 10, far: 1200 });
    for (const qui of ['mat', 'mar-1'] as const) {
      const a = new ActeurPapier(qui, res, this.textures);
      this.acteurs.set(qui, a);
      this.scene.add(a.groupe);
    }
    this.prepare(film);
  }

  /** Construit d'avance tous les décors et découpages du film : aucun à-coup pendant qu'il joue. */
  private prepare(film: FilmPapier): void {
    for (const plan of film.plans) {
      for (const d of plan.decors) this.decor(d);
      if (plan.parcours) this.rubans.set(plan, ruban(plan.parcours, plan.decors[0]!.lieu, this.textures));
      for (const p of plan.pistes) {
        const a = animsDe(this.res, p.qui).get(p.anim);
        if (!a) continue;
        for (let i = 0; i < a.frames; i++) if (!p.images || p.images.includes(i)) this.textures.case(a, i);
      }
    }
    for (const t of this.textures.toutes) this.rendu.initTexture(t);
    this.chauffe();
  }

  /** Une image à blanc avec tout en scène : la carte graphique compile et reçoit tout avant le premier plan. */
  private chauffe(): void {
    const pistes = [...this.rubans.values()];
    if (pistes.length) this.scene.add(...pistes);
    const caches: Object3D[] = [];
    this.scene.traverse((o) => {
      if (!o.visible) caches.push(o);
      o.visible = true;
    });
    this.rendu.render(this.scene, this.camera);
    for (const o of caches) o.visible = false;
    if (pistes.length) this.scene.remove(...pistes);
  }

  /** Chiffres pour mesurer ce que coûte une image. */
  get mesures(): { appels: number; triangles: number; textures: number; megaoctets: number } {
    const { render, memory } = this.rendu.info;
    const megaoctets = Math.round(this.textures.octets / 1e5) / 10;
    return { appels: render.calls, triangles: render.triangles, textures: memory.textures, megaoctets };
  }

  private decor(d: DecorPapier): DecorDeLieu {
    const cle = `${d.lieu}-${d.x0}-${d.x1}`;
    const deja = this.decors.get(cle);
    if (deja) return deja;
    const neuf = new DecorDeLieu(d, this.res, this.textures, this.decors.size);
    this.decors.set(cle, neuf);
    this.scene.add(neuf.groupe);
    return neuf;
  }

  private installe(plan: PlanPapier): void {
    this.plan = plan;
    if (!plan.raccord) for (const a of this.acteurs.values()) a.coupe();
    if (this.piste) this.scene.remove(this.piste);
    this.piste = this.rubans.get(plan) ?? null;
    if (this.piste) this.scene.add(this.piste);
    if (this.affiche) this.scene.remove(this.affiche);
    this.affiche = plan.affiche ? this.creeAffiche(plan.affiche) : null;
    if (this.affiche) this.scene.add(this.affiche);
  }

  private creeAffiche(a: Affiche): Mesh<PlaneGeometry, MeshLambertMaterial> {
    const d = this.textures.dessin(`affiche-${a.lignes.join()}`, () => dessineAffiche(a.lignes), 3);
    const mesh = new Mesh(
      new PlaneGeometry(d.largeur * 0.5, d.hauteur * 0.5),
      new MeshLambertMaterial({ map: d.texture, alphaTest: 0.5 }),
    );
    mesh.castShadow = true;
    return mesh;
  }

  private majAffiche(a: Affiche, t: number): void {
    const m = this.affiche;
    if (!m) return;
    const u = Math.min(1, (t - a.debut) / CHUTE_AFFICHE);
    m.visible = u > 0;
    const pose = m.geometry.parameters.height / 2;
    m.position.set(a.x, pose + (1 - u * u) * 260, a.z);
    m.rotation.z =
      -0.05 + (1 - u) * 0.6 + (u >= 1 ? Math.exp(-(t - a.debut) * 5) * Math.sin(t * 26) * 0.12 : 0);
  }

  private cadre(c: EtatCamera, secousse: number, t: number): void {
    const tour = c.tour * DEGRE;
    const haut = c.haut * DEGRE;
    // écran étroit (portrait) : on recule pour garder la même largeur de scène
    const recul = Math.max(1, 1.35 / this.camera.aspect);
    const d = c.dist * recul;
    const vise = new Vector3(c.x, c.y, c.z);
    this.camera.position.set(
      vise.x + Math.sin(tour) * Math.cos(haut) * d,
      vise.y + Math.sin(haut) * d,
      vise.z + Math.cos(tour) * Math.cos(haut) * d,
    );
    this.camera.position.x += Math.sin(t * 91) * secousse;
    this.camera.position.y += Math.cos(t * 77) * secousse;
    this.camera.lookAt(vise);
    this.camera.rotateZ(c.roulis * DEGRE);
    this.soleil.target.position.set(c.x, 0, -40);
    this.soleil.position.copy(this.soleil.target.position).add(SOLEIL);
  }

  /** Une image du film ; rend la toile où elle est dessinée. */
  dessine(img: ImagePapier, temps: number, proportion: number): HTMLCanvasElement {
    const dt = Math.max(0, Math.min(0.1, temps - this.avant));
    this.avant = temps;
    if (img.plan !== this.plan) this.installe(img.plan);
    this.taille(proportion);
    for (const d of this.decors.values()) d.groupe.visible = false;
    for (const d of img.plan.decors) {
      const decor = this.decor(d);
      decor.groupe.visible = true;
      decor.maj(d, img.t, temps, img.plan.ferveur ?? 0.2);
    }
    for (const a of this.acteurs.values()) a.groupe.visible = false;
    for (const e of img.acteurs) {
      const a = this.acteurs.get(e.qui)!;
      a.groupe.visible = true;
      a.maj(e, img.camera.tour * DEGRE, dt);
    }
    if (img.plan.affiche) this.majAffiche(img.plan.affiche, img.t);
    this.cadre(img.camera, img.secousse, img.t);
    this.rendu.render(this.scene, this.camera);
    return this.rendu.domElement;
  }

  private taille(proportion: number): void {
    const petit = HAUTEUR_IMAGE;
    const l = Math.round(proportion >= 1 ? petit * proportion : petit);
    const h = Math.round(proportion >= 1 ? petit : petit / proportion);
    const c = this.rendu.domElement;
    if (c.width === l && c.height === h) return;
    this.rendu.setSize(l, h, false);
    this.camera.aspect = l / h;
    this.camera.updateProjectionMatrix();
  }

  libere(): void {
    for (const d of this.decors.values()) d.libere();
    for (const a of this.acteurs.values()) a.libere();
    for (const r of this.rubans.values())
      r.traverse((o) => {
        if (o instanceof Mesh) (o as Mesh<PlaneGeometry, MeshLambertMaterial>).geometry.dispose();
      });
    this.textures.libere();
    this.rendu.dispose();
    this.rendu.forceContextLoss();
  }
}

/** Affiche de papier : titre et date, en pixels. */
function dessineAffiche(lignes: readonly string[]): HTMLCanvasElement {
  const c = document.createElement('canvas');
  const l = Math.max(...lignes.map((x) => largeurTexte(x, 1))) + 16;
  c.width = l;
  c.height = lignes.length * 11 + 34;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#ffd84a';
  ctx.fillRect(0, 0, l, c.height);
  ctx.fillStyle = '#ff5a4a';
  ctx.fillRect(0, 0, l, 5);
  ctx.fillRect(0, c.height - 5, l, 5);
  lignes.forEach((x, i) => ecrisTexte(ctx, x, l / 2, 11 + i * 11, 1, '#3b2a5e', 'centre', null));
  // une planche, en bas
  const y = c.height - 16;
  ctx.fillStyle = '#3b2a5e';
  ctx.fillRect(l / 2 - 16, y, 32, 3);
  ctx.fillRect(l / 2 - 19, y - 2, 4, 2);
  ctx.fillRect(l / 2 + 15, y - 2, 4, 2);
  ctx.fillRect(l / 2 - 11, y + 3, 4, 4);
  ctx.fillRect(l / 2 + 7, y + 3, 4, 4);
  return c;
}
