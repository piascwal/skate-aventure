/* Le décor d'un lieu en livre pop-up : les couches de fond du niveau (ciel, lointain, milieu), son public et
   quelques objets, chacun sur sa feuille debout dans la profondeur, plus le sol du niveau en plateau épais.
   Déplié, tout se lève depuis le sol, du plus proche au plus lointain. */
import {
  BoxGeometry,
  ClampToEdgeWrapping,
  DoubleSide,
  Group,
  type Material,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  PlaneGeometry,
  type Texture,
} from 'three';
import { DUREE_PLIAGE, depliage } from '../../jeu/histoire/papier/etat';
import { type DecorPapier, type LieuPapier } from '../../jeu/histoire/papier/types';
import { type Ressources } from '../../moteur/banque';
import { type ImageRognee } from '../../moteur/images';
import { etalonneLieu } from '../etalonnage-lieu';
import { hasard } from '../fond-outils';
import { choisitMateriau, materiau } from '../materiaux';
import { UNITE_PAR_PIXEL } from '../pixels';
import { PUBLIC_ILLUSTRE, RIDERS } from '../public';
import { tuileBeton } from '../textures';
import { portique } from './portique';
import { type Decoupage, type Textures } from './textures';

/** profondeur des couches, et leur échelle : plus loin, plus grand, pour garder des pixels de même taille */
const COUCHES = [
  { nom: 'milieu', z: -190, k: 1.5, y: -2, eclaire: true, retard: 0.12 },
  { nom: 'lointain', z: -430, k: 2.5, y: 0, eclaire: false, retard: 0.24 },
  { nom: 'ciel', z: -760, k: 3.4, y: -160, eclaire: false, retard: 0.34 },
] as const;
/** le contest : l'hôtel de ville, tout seul au milieu, et la foule de la place */
const PLACE_DU_CONTEST = [
  { nom: 'mairie', z: -470, k: 2.6, y: 40, retard: 0.24, seule: true },
  { nom: 'foule', z: -190, k: 1.5, y: -14, retard: 0.12, seule: false },
] as const;
/** les couches débordent de leur lieu : la caméra peut tourner sans voir leur bout */
const DEBORD = { milieu: 700, lointain: 900, ciel: 2000 } as const;
const PLATEAU = { arriere: -210, avant: 74, epaisseur: 90 };
const CHARPENTE = { z: -150, bas: 175, k: 1.3 };
const PUBLIC = { z: -92, pas: 34, rangs: 2, ecartRang: 22, part: 0.8 };
const RETARD_PUBLIC = 0.2;
/** part du dépliage que met une feuille à se lever */
const DUREE_LEVER = 0.5;
/** on parcourt la liste des spectateurs par bonds : jamais deux fois le même côte à côte */
const PAS_PUBLIC = 5;
const DECOUPE = 0.5;
/** au FISE et au contest, le public de tous les lieux du voyage a fait le déplacement */
const VENUS_DE_PARTOUT = [...new Set(Object.values(PUBLIC_ILLUSTRE).flat())];

/** Objets posés sur le plateau : [prop, abscisse (part de la largeur), profondeur, hauteur en unités]. */
const OBJETS: Record<LieuPapier, readonly (readonly [string, number, number, number])[]> = {
  port: [
    ['port-funbox', 0.16, -62, 32],
    ['port-muret', 0.84, -60, 20],
  ],
  hangar: [],
  ville: [['ville-kicker', 0.8, -60, 58]],
  plage: [
    ['plage-tour-sauveteur', 0.24, -66, 95],
    ['plage-surfs', 0.7, -66, 68],
  ],
  'san-francisco': [],
  'big-one': [],
  fise: [],
  contest: [],
};

/** Une feuille du décor : son pivot est au sol ; à plat quand le livre est fermé. */
interface Feuille {
  pivot: Group;
  /** part du dépliage attendue avant de se lever */
  retard: number;
  /** spectateur : il ne se lève que quand la foule arrive */
  foule: boolean;
}

interface Spectateur {
  mesh: Mesh<PlaneGeometry, MeshLambertMaterial>;
  regarde: Decoupage;
  crie: Decoupage;
  graine: number;
}

/** Lève une feuille : de couchée (0) à debout (1), en dépassant un peu avant de se caler. */
const leve = (u: number): number => 1 + 2.2 * (u - 1) ** 3 + 1.2 * (u - 1) ** 2;

/** Le ciel du contest a une lune : au-delà de l'image, il continue avec sa dernière colonne, sans se répéter. */
function uneSeuleLune(map: Texture): void {
  map.wrapS = ClampToEdgeWrapping;
}

export class DecorDeLieu {
  readonly groupe = new Group();
  private readonly feuilles: Feuille[] = [];
  private readonly public: Spectateur[] = [];
  private readonly l: number;
  private readonly centre: number;

  constructor(
    readonly fiche: DecorPapier,
    private readonly res: Ressources,
    private readonly textures: Textures,
    /** numéro du décor : ses fonds passent un peu derrière ceux du précédent (jamais deux au même endroit) */
    private readonly ordre: number,
  ) {
    this.l = fiche.x1 - fiche.x0;
    this.centre = (fiche.x0 + fiche.x1) / 2;
    etalonneLieu(res, fiche.lieu);
    this.plateau();
    this.couches();
    this.contest();
    this.charpente();
    this.objets();
    this.spectateurs();
  }

  private image(nom: string): ImageRognee | undefined {
    return this.res.props.get(nom)?.images[0];
  }

  /** Feuille debout de `l` × `h`, posée au sol en (x, z). */
  private feuille(
    matiere: Material,
    l: number,
    h: number,
    place: [number, number, number],
    retard: number,
    foule = false,
  ) {
    const pivot = new Group();
    const mesh = new Mesh(new PlaneGeometry(l, h), matiere);
    mesh.position.y = h / 2;
    pivot.position.set(...place);
    pivot.add(mesh);
    this.groupe.add(pivot);
    this.feuilles.push({ pivot, retard, foule });
    return mesh;
  }

  private plateau(): void {
    choisitMateriau(this.fiche.lieu);
    const m = materiau();
    const p = PLATEAU.avant - PLATEAU.arriere;
    const beton = this.textures
      .dessin(`sol-${this.fiche.lieu}`, () => tuileBeton(m.dessus, 3))
      .texture.clone();
    const tuile = 64 * UNITE_PAR_PIXEL * 2;
    beton.repeat.set(this.l / tuile, p / tuile);
    const dessus = new MeshLambertMaterial({ map: beton });
    const cote = new MeshLambertMaterial({ color: m.tranche });
    const face = this.tranche(this.image(`${this.fiche.lieu}-sol`)) ?? cote;
    const boite = new Mesh(new BoxGeometry(this.l, PLATEAU.epaisseur, p), [
      cote,
      cote,
      dessus,
      cote,
      face,
      cote,
    ]);
    boite.position.set(this.centre, -PLATEAU.epaisseur / 2, (PLATEAU.avant + PLATEAU.arriere) / 2);
    boite.receiveShadow = true;
    this.groupe.add(boite);
    this.bandePeinte(m.lisere, PLATEAU.avant - 3, 5);
    this.bandePeinte(m.tiret, -38, 3);
  }

  /** Bande peinte sur le sol, le long du plateau. */
  private bandePeinte(couleur: string, z: number, largeur: number): void {
    const bande = new Mesh(new PlaneGeometry(this.l, largeur), new MeshLambertMaterial({ color: couleur }));
    bande.rotation.x = -Math.PI / 2;
    bande.position.set(this.centre, 0.25, z);
    bande.receiveShadow = true;
    this.groupe.add(bande);
  }

  /** La tranche du plateau, côté spectateur : l'image du sol du niveau. */
  private tranche(img: ImageRognee | undefined): MeshLambertMaterial | null {
    if (!img) return null;
    const map = this.textures.image(img).texture.clone();
    const h = img.hauteur * UNITE_PAR_PIXEL;
    map.repeat.set(this.l / (img.largeur * UNITE_PAR_PIXEL), PLATEAU.epaisseur / h);
    map.offset.y = 1 - PLATEAU.epaisseur / h;
    return new MeshLambertMaterial({ map });
  }

  private couches(): void {
    for (const c of COUCHES) {
      const img = this.image(`${this.fiche.lieu}-${c.nom}`);
      if (!img) continue;
      const l = this.l + 2 * DEBORD[c.nom];
      const map = this.repetee(this.textures.image(img), l / (img.largeur * UNITE_PAR_PIXEL * c.k));
      if (this.fiche.lieu === 'contest') uneSeuleLune(map);
      const reglages = { map, alphaTest: c.nom === 'ciel' ? 0 : DECOUPE, side: DoubleSide };
      const matiere = c.eclaire ? new MeshLambertMaterial(reglages) : new MeshBasicMaterial(reglages);
      const h = img.hauteur * UNITE_PAR_PIXEL * c.k;
      const mesh = this.feuille(matiere, l, h, [this.centre, c.y, c.z - this.ordre * 7], c.retard);
      mesh.receiveShadow = c.eclaire;
      mesh.castShadow = c.eclaire;
    }
  }

  /** La place de la mairie, et le portique de la scène. */
  private contest(): void {
    if (this.fiche.lieu !== 'contest') return;
    for (const c of PLACE_DU_CONTEST) {
      const img = this.image(`contest-${c.nom}`);
      if (!img) continue;
      const k = UNITE_PAR_PIXEL * c.k;
      const l = c.seule ? img.largeur * k : this.l + 2 * DEBORD.milieu;
      const map = this.repetee(this.textures.image(img), l / (img.largeur * k));
      const matiere = new MeshBasicMaterial({ map, alphaTest: DECOUPE, side: DoubleSide });
      this.feuille(matiere, l, img.hauteur * k, [this.centre, c.y, c.z - this.ordre * 7], c.retard);
    }
    const p = portique(this.res.props.get('contest-portique')?.images);
    const { texture } = this.textures.dessin('portique', p.peint);
    const matiere = new MeshBasicMaterial({ map: texture, alphaTest: DECOUPE, side: DoubleSide });
    this.feuille(matiere, p.l, p.h, [this.centre, -1, p.z - this.ordre * 7], 0.1);
  }

  /** Copie de la texture répétée `n` fois en largeur, centrée. */
  private repetee(d: Decoupage, n: number): Texture {
    const map = d.texture.clone();
    map.repeat.x = n;
    map.offset.x = (1 - n) / 2;
    return map;
  }

  private charpente(): void {
    const img = this.image(`${this.fiche.lieu}-charpente`);
    if (!img) return;
    const l = this.l + 2 * DEBORD.milieu;
    const k = UNITE_PAR_PIXEL * CHARPENTE.k;
    const matiere = new MeshLambertMaterial({
      map: this.repetee(this.textures.image(img), l / (img.largeur * k)),
      alphaTest: DECOUPE,
      side: DoubleSide,
    });
    const mesh = this.feuille(matiere, l, img.hauteur * k, [this.centre, 0, CHARPENTE.z], 0.2);
    mesh.position.y += CHARPENTE.bas;
  }

  private objets(): void {
    OBJETS[this.fiche.lieu].forEach(([nom, part, z, h]) => {
      const img = this.image(nom);
      if (!img) return;
      const d = this.textures.image(img);
      const matiere = new MeshLambertMaterial({ map: d.texture, alphaTest: DECOUPE, side: DoubleSide });
      const l = (h * d.largeur) / d.hauteur;
      const mesh = this.feuille(matiere, l, h, [this.fiche.x0 + this.l * part, 0, z], 0.05);
      mesh.castShadow = true;
    });
  }

  private spectateurs(): void {
    const { lieu } = this.fiche;
    const gens = [
      ...(lieu === 'fise' ? VENUS_DE_PARTOUT : (PUBLIC_ILLUSTRE[lieu] ?? VENUS_DE_PARTOUT)),
      ...RIDERS,
    ].flatMap((id) => {
      const [regarde, crie] = this.res.pnjs.get(id)?.images ?? [];
      return regarde && crie ? [[regarde, crie] as const] : [];
    });
    if (!gens.length) return;
    const n = Math.floor(this.l / PUBLIC.pas);
    const debut = Math.floor(hasard(this.fiche.x0) * gens.length);
    for (let i = 0; i < n * PUBLIC.rangs; i++) {
      const graine = this.fiche.x0 * 0.13 + i * 7.7;
      if (hasard(graine) > PUBLIC.part) continue;
      const rang = i % PUBLIC.rangs;
      const x = this.fiche.x0 + (Math.floor(i / PUBLIC.rangs) + 0.5 + rang * 0.45) * PUBLIC.pas;
      const [a, b] = gens[(debut + i * PAS_PUBLIC) % gens.length]!;
      this.spectateur(a, b, x, PUBLIC.z - rang * PUBLIC.ecartRang, graine);
    }
  }

  private spectateur(a: ImageRognee, b: ImageRognee, x: number, z: number, graine: number): void {
    const regarde = this.textures.image(a);
    const crie = this.textures.image(b);
    const matiere = new MeshLambertMaterial({ map: regarde.texture, alphaTest: DECOUPE, side: DoubleSide });
    const retard = RETARD_PUBLIC + hasard(graine + 2) * 0.25;
    const mesh = this.feuille(matiere, 1, 1, [x, 0, z], retard, true) as Spectateur['mesh'];
    mesh.castShadow = true;
    this.public.push({ mesh, regarde, crie, graine });
  }

  private agite(s: Spectateur, temps: number, ferveur: number): void {
    const envie = ferveur * (0.6 + hasard(s.graine + 3) * 0.8);
    const crie = envie > 0.45 || Math.sin(temps * 0.8 + s.graine) > 0.95;
    const d = crie ? s.crie : s.regarde;
    s.mesh.material.map = d.texture;
    s.mesh.scale.set(d.largeur * UNITE_PAR_PIXEL, d.hauteur * UNITE_PAR_PIXEL, 1);
    const saut = crie ? Math.max(0, Math.sin(temps * (8 + hasard(s.graine) * 3) + s.graine)) * 9 * envie : 0;
    s.mesh.position.y = (d.hauteur / 2) * UNITE_PAR_PIXEL + saut;
  }

  /** `t` : temps dans le plan ; `temps` : horloge du film (le public s'agite). */
  maj(d: DecorPapier, t: number, temps: number, ferveur: number): void {
    const u = depliage(d, t);
    const gens = d.foule === null ? 0 : Math.min(u, depliage({ ...d, ouvre: d.foule ?? -DUREE_PLIAGE }, t));
    for (const f of this.feuilles) {
      const v = Math.max(0, Math.min(1, ((f.foule ? gens : u) - f.retard) / DUREE_LEVER));
      f.pivot.visible = v > 0;
      f.pivot.rotation.x = -(1 - leve(v)) * (Math.PI / 2);
    }
    if (gens > 0) for (const s of this.public) this.agite(s, temps, ferveur);
  }

  libere(): void {
    this.groupe.traverse((o) => {
      if (!(o instanceof Mesh)) return;
      (o.geometry as PlaneGeometry).dispose();
      for (const m of [o.material].flat() as MeshLambertMaterial[]) {
        m.map?.dispose();
        m.dispose();
      }
    });
  }
}
