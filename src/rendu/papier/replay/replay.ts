/* Le meilleur combo rejoué en 3D : le vrai niveau en papier (terrain en volume, dessin du jeu en dalles, fond en
   couches, public), le skateur en feuille découpée, et une caméra qui tourne autour de lui. Téléchargé à part,
   avec Three.js ; tout ce qu'il occupe est rendu à la fin (`libere`). */
import { Vector3 } from 'three';
import { type Partie } from '../../../jeu/partie';
import { type Perso } from '../../../jeu/persos/types';
import { CameraReplay } from '../../../jeu/replay/camera';
import { profondeurs } from '../../../jeu/replay/profondeur';
import { type Saut } from '../../../jeu/replay/rythme';
import { type LectureRalenti } from '../../../jeu/ralenti-lecture';
import { etalonneLieu } from '../../etalonnage-lieu';
import { PALETTES } from '../../palette';
import { placesDuPublic } from '../../public';
import { type Visuels } from '../../scene';
import { Studio } from '../studio';
import { Textures } from '../textures';
import { Dalles } from './dalles';
import { Eclats } from './eclats';
import { FondReplay } from './fond';
import { FouleReplay } from './foule';
import { Lueur } from './lueur';
import { Percee } from './percee';
import { SkateurReplay } from './skateur';
import { TerrainReplay } from './terrain';

const DEGRE = Math.PI / 180;
/** les dalles se préparent avec cette avance (s de replay) */
const AVANCE = 0.9;
/** au départ, tout ce qu'on voit pendant ces premières secondes est prêt */
const PRET = 1.2;
const PAS_PRET = 0.2;
/** s'il reste du temps, tout le combo est préparé d'avance ; sinon, la suite se prépare en route (ms) */
const TEMPS_PREPARATION = 1800;
/** poses découpées par image pendant la préparation */
const POSES_PAR_IMAGE = 6;
/** dalles peintes par image pendant la préparation */
const DALLES_PAR_IMAGE = 4;
/** la feuille se retourne vite, même au ralenti : on ne la voit presque pas sur la tranche */
const DEMI_TOUR = 2.5;
/** milieu du corps, au-dessus des pieds */
const MILIEU = 25;
const GERBE = 14;
const PLUIE = 90;
const ALLEGEE = 0.7;

export class Replay3D {
  private readonly studio: Studio;
  private readonly textures = new Textures();
  private readonly camera: CameraReplay;
  private readonly zs: number[];
  private readonly temps: number[] = [];
  private readonly terrain: TerrainReplay;
  private readonly fond: FondReplay;
  private readonly foule: FouleReplay;
  private readonly dalles: Dalles;
  private readonly eclats = new Eclats();
  private readonly percee = new Percee();
  private readonly skateur: SkateurReplay;
  private readonly lueur: Lueur;
  private avant = -1;
  private ferveur = 0.3;
  private horloge = 0;
  private fete = false;
  private legere = false;
  private posees = 0;
  private chaud = false;
  private readonly debut = performance.now();
  /** la carte graphique a repris la main (téléphone à court de mémoire) */
  perdu = false;

  constructor(
    partie: Partie,
    private readonly lecture: LectureRalenti,
    grands: readonly Saut[],
    visuels: Visuels,
    perso: Perso,
  ) {
    const { images } = lecture;
    const n = partie.niveau;
    const { res } = visuels;
    etalonneLieu(res, n.lieu);
    this.studio = new Studio(PALETTES[n.ambiance].ciel[0] ?? '#2a1c33');
    this.studio.rendu.domElement.addEventListener('webglcontextlost', () => (this.perdu = true));
    let t = 0;
    for (const i of images) this.temps.push((t += i.dt));
    this.zs = profondeurs(images, n.traces);
    this.camera = new CameraReplay(images, grands, (id) => n.traces[id]?.genre === 'rail');
    const xs = images.map((i) => i.x);
    const bornes = [Math.min(...xs), Math.max(...xs)] as const;
    const milieu = images[images.length >> 1]!;
    this.terrain = new TerrainReplay(n, res, this.textures, bornes);
    this.fond = new FondReplay(n, res, this.textures, milieu);
    const vus = [bornes[0] - 600, bornes[1] + 600] as const;
    const places = placesDuPublic(n.publics, res, PALETTES[n.ambiance], n.lieu ?? n.ambiance, vus);
    this.foule = new FouleReplay(places, this.textures);
    this.skateur = new SkateurReplay(res, this.textures, perso);
    this.lueur = new Lueur(n.ambiance);
    const { scene, rendu } = this.studio;
    const monde = this.foule.groupe;
    this.terrain.pose(monde, this.percee);
    this.dalles = new Dalles(monde, rendu, partie, visuels, this.percee);
    scene.add(monde, this.fond.groupe, this.skateur.groupe, this.eclats.mesh, this.lueur.mesh);
  }

  /** Image du replay `s` secondes après l'image `i`. */
  private dans(i: number, s: number): number {
    const cible = (i > 0 ? this.temps[i - 1]! : 0) + s;
    let j = i;
    while (j < this.temps.length - 1 && this.temps[j]! < cible) j++;
    return j;
  }

  private prepareDalles(s: number, nombre: number): boolean {
    const im = this.lecture.images[this.dans(this.lecture.i, s)]!;
    return this.dalles.prepare(im.x, im.y, nombre);
  }

  /** Un peu de préparation à chaque image de l'écran ; vrai quand le replay peut commencer sans à-coup. */
  prepare(largeur: number, hauteur: number): boolean {
    const { images } = this.lecture;
    for (let n = 0; n < POSES_PAR_IMAGE && this.posees < images.length; this.posees++) {
      const [a, b] = [images[this.posees]!, images[this.posees - 1]];
      if (b && a.anim === b.anim && a.image === b.image && a.planche === b.planche && a.progres === b.progres)
        continue;
      this.skateur.prepare(a);
      n++;
    }
    if (this.posees < images.length) return false;
    for (let s = 0; s <= PRET; s += PAS_PRET) if (!this.prepareDalles(s, DALLES_PAR_IMAGE)) return false;
    if (!this.chaud) {
      this.studio.taille(largeur, hauteur);
      this.chauffe();
    }
    return performance.now() - this.debut > TEMPS_PREPARATION || this.toutPrepare();
  }

  /** Une image à blanc : la carte graphique reçoit tout avant que le replay commence. */
  private chauffe(): void {
    for (const t of this.textures.toutes) this.studio.rendu.initTexture(t);
    this.skateur.chauffe(this.lecture.images[0]!);
    this.studio.image();
    this.recommence();
    this.chaud = true;
  }

  /** Une dalle de plus de la suite du combo ; vrai quand tout y est, ou que la carte graphique en a assez. */
  private toutPrepare(): boolean {
    if (this.dalles.pleine) return true;
    const fin = this.temps.at(-1)!;
    for (let s = PRET; s <= fin; s += PAS_PRET) if (!this.prepareDalles(s, DALLES_PAR_IMAGE)) return false;
    return true;
  }

  allege(): void {
    this.legere = true;
    this.studio.sansOmbres();
  }

  /** Les figures commencées depuis l'image d'avant : empreinte, confettis, public en feu. */
  private evenements(i: number): void {
    const { images, enPause } = this.lecture;
    if (i < this.avant) this.recommence();
    for (let k = this.avant + 1; k <= i; k++) {
      const im = images[k]!;
      if (!im.figure) continue;
      this.ferveur = 1;
      this.skateur.empreinte(im, this.zs[k]!);
      this.eclats.lance(GERBE, im.x, -im.y + 24, this.zs[k]!);
    }
    this.avant = i;
    if (!enPause || this.fete) return;
    this.fete = true;
    this.ferveur = 1.3;
    this.eclats.lance(PLUIE, images[i]!.x, -images[i]!.y + 50, -20, 1.8);
  }

  private recommence(): void {
    this.avant = -1;
    this.fete = false;
    this.ferveur = 0.3;
    this.camera.recommence();
    this.skateur.recommence();
    this.eclats.vide();
  }

  /** Une image du replay, `dt` secondes d'écran après la précédente ; rend la toile où elle est dessinée. */
  dessine(dt: number, largeur: number, hauteur: number): HTMLCanvasElement {
    const { i, enPause, images, vitesse } = this.lecture;
    this.horloge += dt;
    this.evenements(i);
    const im = images[i]!;
    const v = this.camera.maj(i, dt, enPause);
    const z = this.zs[i]!;
    const tour = v.tour * DEGRE;
    // une seule dalle par image de l'écran : jamais d'à-coup
    if (this.prepareDalles(0, 1)) this.prepareDalles(AVANCE, 1);
    this.dalles.montre(im.x, im.y);
    this.skateur.maj(im, z, tour, dt * DEMI_TOUR);
    this.ferveur += ((enPause ? 0.9 : 0.35) - this.ferveur) * Math.min(1, dt * 0.8);
    this.foule.maj(im.x, this.horloge, this.ferveur, tour);
    this.eclats.maj(dt * (0.4 + vitesse * 0.6));
    this.fond.maj(im.x, -im.sol);
    const k = this.legere ? ALLEGEE : 1;
    const [l, h] = [Math.round(largeur * k), Math.round(hauteur * k)];
    this.studio.taille(l, h);
    this.studio.cadre({ ...v, z: z * 0.5 }, -im.sol);
    this.percee.maj(this.studio.camera, new Vector3(im.x, -im.y, z), im.angle, !im.piste, l, h);
    this.lueur.maj(im.x + Math.sin(im.angle) * MILIEU, -im.y + Math.cos(im.angle) * MILIEU, z, tour);
    return this.studio.image();
  }

  /** Chiffres pour mesurer ce que coûte une image. */
  get mesures(): { appels: number; triangles: number; textures: number; megaoctets: number } {
    const { render, memory } = this.studio.rendu.info;
    const megaoctets = Math.round((this.textures.octets + this.dalles.octets) / 1e5) / 10;
    return { appels: render.calls, triangles: render.triangles, textures: memory.textures, megaoctets };
  }

  libere(): void {
    for (const x of [this.terrain, this.fond, this.foule, this.dalles, this.eclats, this.skateur, this.lueur])
      x.libere();
    this.textures.libere();
    this.studio.libere();
  }
}
