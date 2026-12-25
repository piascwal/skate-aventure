/* Le dessin du jeu découpé en dalles pour la 3D : modules, barres, loopings, décors et façades sont peints par le
   même code que pendant la partie, sur des feuilles transparentes posées à leur profondeur. Seules les dalles
   autour du skateur existent : elles se préparent juste avant qu'on les voie, et les plus anciennes sont rendues. */
import {
  DataTexture,
  DoubleSide,
  type Group,
  LinearMipmapLinearFilter,
  Mesh,
  MeshLambertMaterial,
  NearestFilter,
  PlaneGeometry,
  SRGBColorSpace,
  type WebGLRenderer,
} from 'three';
import { type Partie } from '../../../jeu/partie';
import { dessineAiguillages } from '../../aiguillages';
import { choisitMateriau } from '../../materiaux';
import { dessineMassifs } from '../../massifs';
import { dessineDecors, dessineObjets } from '../../objets';
import { PALETTES } from '../../palette';
import { UNITE_PAR_PIXEL } from '../../pixels';
import { poteauxDansLesMurs } from '../../rails';
import { type Visuels, piecesDuNiveau } from '../../scene';
import { dessineScene } from '../../scene-contest';
import { dessineTerrain } from '../../terrain';
import { type Cadre, repereMonde } from '../../vue';
import { type Percee } from './percee';
import { DEMI_PISTE, Z_FACADE } from './terrain';

const PIXELS = 512;
const COTE = PIXELS * UNITE_PAR_PIXEL;
/** ce qu'on voit autour du skateur, caméra tournée comprise (unités) */
const VOIT = { x: 560, haut: 330, bas: 230 };
/** au plus, dalles gardées sur la carte graphique (1,4 Mo chacune) */
const MAX_DALLES = 26;

interface Plan {
  z: number;
  peint: (c: Cadre) => void;
}

interface Dalle {
  /** null : rien n'est dessiné à cet endroit */
  mesh: Mesh<PlaneGeometry, MeshLambertMaterial> | null;
  vue: number;
}

/** Ce qui se peint sur chaque plan, du plus loin au plus proche. */
function plansDe(p: Partie, v: Visuels): Plan[] {
  const n = p.niveau;
  const palette = PALETTES[n.ambiance];
  const pieces = { ...piecesDuNiveau(p, v), sansSol: true };
  const img = n.lieu ? v.res.props.get(`${n.lieu}-sol`)?.images[0] : undefined;
  const roules = n.traces.filter((t) => !n.illustres.includes(t.id) && !(t.haute && t.massif));
  const devant = roules.filter((t) => t.genre === 'module' || t.genre === 'plateforme');
  const milieu = roules.filter((t) => !devant.includes(t));
  const terrain = (c: Cadre, traces: typeof roules) => dessineTerrain(c, traces, palette, img, pieces);
  return [
    {
      z: Z_FACADE,
      peint: (c) => {
        dessineMassifs(c, n, v.res);
        if (pieces.rail) poteauxDansLesMurs(c, n.traces, pieces.rail, pieces);
        dessineDecors(c, n.decors, v.res, 'facade');
      },
    },
    {
      z: -5,
      peint: (c) => {
        if (n.scene) dessineScene(c, n.traces, n.scene, v.res, { ferveur: 1, chute: false });
        terrain(c, milieu);
        repereMonde(c);
        dessineAiguillages(c, roules);
        dessineDecors(c, n.decors, v.res, 'devant');
        const arrivee = n.chrono === undefined || n.boucle === true;
        dessineObjets(c, p.objets, v.res, v.icones.get('etoile') ?? null, arrivee, n.lieu ?? n.ambiance);
      },
    },
    { z: DEMI_PISTE + 0.6, peint: (c) => (n.scene ? undefined : terrain(c, devant)) },
  ];
}

export class Dalles {
  private readonly toutes = new Map<string, Dalle>();
  private readonly plans: Plan[];
  private readonly ctx: CanvasRenderingContext2D;
  private readonly forme = new PlaneGeometry(COTE, COTE);
  private tour = 0;

  constructor(
    private readonly groupe: Group,
    private readonly rendu: WebGLRenderer,
    private readonly partie: Partie,
    visuels: Visuels,
    private readonly percee: Percee,
  ) {
    this.plans = plansDe(partie, visuels);
    const toile = document.createElement('canvas');
    toile.width = toile.height = PIXELS;
    // relue à chaque dalle : elle reste en mémoire ordinaire, sans aller-retour avec la carte graphique
    this.ctx = toile.getContext('2d', { willReadFrequently: true })!;
  }

  /** Dalles vues autour de (x, y), dans le repère du jeu ; les plus proches d'abord. */
  private autour(x: number, y: number): [number, number, number][] {
    const liste: [number, number, number][] = [];
    for (let i = Math.floor((x - VOIT.x) / COTE); i <= Math.floor((x + VOIT.x) / COTE); i++)
      for (let j = Math.floor((y - VOIT.haut) / COTE); j <= Math.floor((y + VOIT.bas) / COTE); j++)
        for (let k = 0; k < this.plans.length; k++) liste.push([k, i, j]);
    const loin = ([, i]: [number, number, number]) => Math.abs((i + 0.5) * COTE - x);
    return liste.sort((a, b) => loin(a) - loin(b));
  }

  /** Prépare au plus `nombre` dalles manquantes autour de ce point ; vrai s'il n'en manque plus. */
  prepare(x: number, y: number, nombre: number): boolean {
    let reste = nombre;
    for (const [k, i, j] of this.autour(x, y)) {
      const cle = `${k},${i},${j}`;
      const deja = this.toutes.get(cle);
      if (deja) {
        deja.vue = this.tour;
        continue;
      }
      if (reste-- <= 0) return false;
      this.toutes.set(cle, { mesh: this.peint(this.plans[k]!, i, j), vue: this.tour });
    }
    return true;
  }

  private peint(plan: Plan, i: number, j: number): Dalle['mesh'] {
    const x = (i + 0.5) * COTE;
    const y = (j + 0.5) * COTE;
    const { ctx } = this;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, PIXELS, PIXELS);
    const c: Cadre = {
      ctx,
      largeur: PIXELS,
      hauteur: PIXELS,
      zoom: 1 / UNITE_PAR_PIXEL,
      cam: { x, y, regard: 0, secousse: 0 },
      vue: { largeur: COTE, hauteur: COTE },
      temps: 0,
    };
    choisitMateriau(this.partie.niveau.lieu);
    repereMonde(c);
    plan.peint(c);
    const { data } = ctx.getImageData(0, 0, PIXELS, PIXELS);
    if (!new Uint32Array(data.buffer).some((v) => v !== 0)) return null;
    const mesh = new Mesh(this.forme, this.matiere(data));
    mesh.position.set(x, -y, plan.z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.groupe.add(mesh);
    return mesh;
  }

  private matiere(data: Uint8ClampedArray): MeshLambertMaterial {
    const map = new DataTexture(new Uint8Array(data.buffer), PIXELS, PIXELS);
    map.flipY = true;
    map.colorSpace = SRGBColorSpace;
    map.magFilter = NearestFilter;
    map.minFilter = LinearMipmapLinearFilter;
    map.generateMipmaps = true;
    map.needsUpdate = true;
    this.rendu.initTexture(map);
    // l'image est sur la carte graphique : sa copie (1 Mo) ne sert plus
    (map.image as { data: Uint8Array | null }).data = null;
    const matiere = new MeshLambertMaterial({ map, alphaTest: 0.5, side: DoubleSide });
    this.percee.applique(matiere);
    return matiere;
  }

  /** Montre les dalles autour du skateur et rend les plus anciennes. */
  montre(x: number, y: number): void {
    this.tour++;
    const vues = new Set(this.autour(x, y).map((d) => d.join()));
    for (const [cle, d] of this.toutes) {
      if (vues.has(cle)) d.vue = this.tour;
      if (d.mesh) d.mesh.visible = vues.has(cle);
    }
    const pleines = [...this.toutes].filter(([, d]) => d.mesh);
    if (pleines.length <= MAX_DALLES) return;
    pleines.sort(([, a], [, b]) => a.vue - b.vue);
    for (const [cle, d] of pleines.slice(0, pleines.length - MAX_DALLES)) {
      if (d.vue === this.tour) return;
      this.rend(d);
      this.toutes.delete(cle);
    }
  }

  private rend(d: Dalle): void {
    if (!d.mesh) return;
    this.groupe.remove(d.mesh);
    d.mesh.material.map?.dispose();
    d.mesh.material.dispose();
  }

  /** Toute la place prévue est prise. */
  get pleine(): boolean {
    return [...this.toutes.values()].filter((d) => d.mesh).length >= MAX_DALLES;
  }

  /** Dalles sur la carte graphique, en octets. */
  get octets(): number {
    return [...this.toutes.values()].filter((d) => d.mesh).length * PIXELS * PIXELS * 4 * (4 / 3);
  }

  libere(): void {
    for (const d of this.toutes.values()) this.rend(d);
    this.toutes.clear();
    this.forme.dispose();
    this.ctx.canvas.width = this.ctx.canvas.height = 0;
  }
}
