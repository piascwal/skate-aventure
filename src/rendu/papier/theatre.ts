/* Le théâtre de papier : une vraie scène 3D (Three.js) où les découpages du jeu sont éclairés, projettent leur
   ombre et sont filmés par une caméra qui tourne et zoome. Ce fichier n'est téléchargé qu'au premier film
   (import à part) ; tout ce qu'il occupe sur la carte graphique est rendu à la fin du film. */
import { type Group, Mesh, MeshLambertMaterial, type Object3D, PlaneGeometry } from 'three';
import { type ImagePapier } from '../../jeu/histoire/papier/etat';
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
import { type QuiLegende } from '../../jeu/histoire/papier/legendes';
import { FigurantPapier } from './figurants';
import { objetPapier } from './objets';
import { ruban } from './piste';
import { PlanchePapier } from './planche';
import { Studio } from './studio';
import { Textures } from './textures';

/** hauteur de l'image 3D, en pixels : assez fine pour les découpages, légère pour un téléphone */
const HAUTEUR_IMAGE = 720;
const FOND = '#2a1c33';
const DEGRE = Math.PI / 180;
const CHUTE_AFFICHE = 0.5;

export class Theatre {
  private readonly studio = new Studio(FOND);
  private readonly textures = new Textures();
  private readonly acteurs = new Map<QuiPapier, ActeurPapier>();
  private readonly figurants = new Map<QuiLegende, FigurantPapier>();
  private readonly objets = new Map<PlanPapier, Group[]>();
  private readonly decors = new Map<string, DecorDeLieu>();
  private readonly rubans = new Map<PlanPapier, Group>();
  private readonly planches = new Map<PlanPapier, PlanchePapier>();
  private piste: Group | null = null;
  private affiche: Mesh<PlaneGeometry, MeshLambertMaterial> | null = null;
  private plan: PlanPapier | null = null;
  private avant = 0;

  constructor(
    private readonly res: Ressources,
    private readonly film: FilmPapier,
  ) {
    for (const qui of ['mat', 'mar-1'] as const) {
      const a = new ActeurPapier(qui, res, this.textures);
      this.acteurs.set(qui, a);
      this.studio.scene.add(a.groupe);
    }
  }

  /** Construit d'avance tous les décors et découpages du film : aucun à-coup pendant qu'il joue.
      `souffle` est appelé entre deux morceaux, pour que l'écran de chargement et ses boutons restent vivants. */
  async prepare(souffle: () => Promise<void>): Promise<void> {
    for (const plan of this.film.plans) {
      for (const d of plan.decors) {
        this.decor(d);
        await souffle();
      }
      if (plan.parcours)
        this.rubans.set(plan, ruban(plan.parcours, plan.decors[0]!.lieu, this.textures, plan.plein));
      this.accessoires(plan);
      if (plan.planche) {
        const p = new PlanchePapier(plan.planche, this.textures);
        this.planches.set(plan, p);
        this.studio.scene.add(p.groupe);
      }
      for (const p of plan.pistes) {
        const a = animsDe(this.res, p.qui).get(p.anim);
        if (!a) continue;
        for (let i = 0; i < a.frames; i++) if (!p.images || p.images.includes(i)) this.textures.case(a, i);
        await souffle();
      }
    }
    for (const t of this.textures.toutes) {
      this.studio.rendu.initTexture(t);
      await souffle();
    }
    this.chauffe();
  }

  /** Les légendes et les modules d'un plan. */
  private accessoires(plan: PlanPapier): void {
    for (const { qui } of plan.figurants ?? []) {
      if (this.figurants.has(qui)) continue;
      const f = new FigurantPapier(qui, this.res, this.textures);
      this.figurants.set(qui, f);
      this.studio.scene.add(f.groupe);
    }
    if (!plan.objets) return;
    const objets = plan.objets.map((o) => objetPapier(o, this.res, this.textures));
    this.objets.set(plan, objets);
    this.studio.scene.add(...objets);
  }

  /** Une image à blanc avec tout en scène : la carte graphique compile et reçoit tout avant le premier plan. */
  private chauffe(): void {
    const pistes = [...this.rubans.values()];
    if (pistes.length) this.studio.scene.add(...pistes);
    const caches: Object3D[] = [];
    this.studio.scene.traverse((o) => {
      if (!o.visible) caches.push(o);
      o.visible = true;
    });
    this.studio.image();
    for (const o of caches) o.visible = false;
    if (pistes.length) this.studio.scene.remove(...pistes);
  }

  /** Chiffres pour mesurer ce que coûte une image. */
  get mesures(): { appels: number; triangles: number; textures: number; megaoctets: number } {
    const { render, memory } = this.studio.rendu.info;
    const megaoctets = Math.round(this.textures.octets / 1e5) / 10;
    return { appels: render.calls, triangles: render.triangles, textures: memory.textures, megaoctets };
  }

  private decor(d: DecorPapier): DecorDeLieu {
    const cle = `${d.lieu}-${d.x0}-${d.x1}`;
    const deja = this.decors.get(cle);
    if (deja) return deja;
    const neuf = new DecorDeLieu(d, this.res, this.textures, this.decors.size);
    this.decors.set(cle, neuf);
    this.studio.scene.add(neuf.groupe);
    return neuf;
  }

  private installe(plan: PlanPapier): void {
    this.plan = plan;
    if (!plan.raccord) for (const a of this.acteurs.values()) a.coupe();
    if (this.piste) this.studio.scene.remove(this.piste);
    this.piste = this.rubans.get(plan) ?? null;
    if (this.piste) this.studio.scene.add(this.piste);
    if (this.affiche) this.studio.scene.remove(this.affiche);
    this.affiche = plan.affiche ? this.creeAffiche(plan.affiche) : null;
    if (this.affiche) this.studio.scene.add(this.affiche);
  }

  private creeAffiche(a: Affiche): Mesh<PlaneGeometry, MeshLambertMaterial> {
    const d = this.textures.dessin(`affiche-${a.lignes.join()}`, () => dessineAffiche(a.lignes));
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
    for (const f of this.figurants.values()) f.groupe.visible = false;
    for (const e of img.figurants) this.figurants.get(e.qui)?.maj(e, img.camera.tour * DEGRE);
    for (const [plan, liste] of this.objets) for (const o of liste) o.visible = plan === img.plan;
    for (const [plan, p] of this.planches) p.maj(plan === img.plan ? img.t : null);
    if (img.plan.affiche) this.majAffiche(img.plan.affiche, img.t);
    this.studio.cadre(img.camera, 0, img.secousse, img.t);
    return this.studio.image();
  }

  private taille(proportion: number): void {
    const petit = HAUTEUR_IMAGE;
    const l = Math.round(proportion >= 1 ? petit * proportion : petit);
    const h = Math.round(proportion >= 1 ? petit : petit / proportion);
    this.studio.taille(l, h);
  }

  libere(): void {
    for (const d of this.decors.values()) d.libere();
    for (const a of this.acteurs.values()) a.libere();
    for (const f of this.figurants.values()) f.libere();
    for (const o of [...this.objets.values()].flat()) jette(o);
    for (const p of this.planches.values()) p.libere();
    for (const r of this.rubans.values()) jette(r);
    this.textures.libere();
    this.studio.libere();
  }
}

const jette = (g: Group): void =>
  g.traverse((o) => {
    if (o instanceof Mesh) (o as Mesh<PlaneGeometry, MeshLambertMaterial>).geometry.dispose();
  });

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
