/* Le terrain du replay en volume : le sol du niveau en plateau épais, et une largeur donnée aux modules,
   plateformes, loopings et pistes suspendues. Leur dessin (celui du jeu) est posé dessus par `dalles.ts`. */
import { type Group, RepeatWrapping, type Texture } from 'three';
import { type Trace } from '../../../jeu/geometrie/trace';
import { type Vec } from '../../../jeu/geometrie/vecteur';
import { type Niveau } from '../../../jeu/niveaux/types';
import { profondeurSur } from '../../../jeu/replay/profondeur';
import { type Ressources } from '../../../moteur/banque';
import { solSous } from '../../../jeu/geometrie/support';
import { choisitMateriau, materiau } from '../../materiaux';
import { PALETTES, type Palette } from '../../palette';
import { UNITE_PAR_PIXEL } from '../../pixels';
import { nuance, tuileBeton, tuileBois } from '../../textures';
import { tuileEchafaudage } from '../../tuiles-lieux';
import { type Textures } from '../textures';
import { type Percee } from './percee';
import { type Bord, Volumes } from './volumes';

/** profondeurs du plateau : bord arrière, bord avant ; la piste passe en 0 */
export const PLATEAU = { arriere: -205, avant: 40 };
/** demi-largeur des modules et des pistes suspendues */
export const DEMI_PISTE = 21;
const DEMI_BOUCLE = 13;
/** les façades sont derrière le public ; ce qui se roule sur leur dessus avance jusqu'à la piste */
export const Z_FACADE = -98;
const CORNICHE = { avant: 16, epaisseur: 9 };
const BARRIERE = { z: -46, hauts: [22, 8] as const };
/** bois clair d'une piste sur échafaudage */
const PLANCHER = '#e2ac6c';
const TUILE = 48;
const EPAISSEUR = 5;
const DESSOUS = 340;
const MARGE = 1100;

interface Couleurs {
  dessus: string;
  sous: string;
  lisere: string;
  tiret: string;
  tranche: string;
}

type Bornes = readonly [number, number];
/** abscisses d'un profil : décalage le long de la normale, et en profondeur */
type Profil = readonly [number, number];

/** Suites de points de la piste entre x0 et x1, avec leur abscisse et le côté du dessus. */
interface Point extends Vec {
  s: number;
  nx: number;
  ny: number;
}

function morceaux(t: Trace, [x0, x1]: Bornes, garde: (i: number) => boolean): Point[][] {
  const suites: Point[][] = [];
  let courante: Point[] | null = null;
  t.points.forEach((q, i) => {
    if (q.x < x0 || q.x > x1 || !garde(i)) return void (courante = null);
    const a = t.points[Math.max(0, i - 1)]!;
    const b = t.points[Math.min(t.points.length - 1, i + 1)]!;
    const l = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    if (!courante) suites.push((courante = []));
    courante.push({ ...q, s: t.cumul[i]!, nx: (b.y - a.y) / l, ny: (b.x - a.x) / l });
  });
  return suites.filter((s) => s.length > 1);
}

/** Un segment long sans point intermédiaire serait coupé par les bornes : on y ajoute des points. */
function affine(t: Trace): Trace {
  const PAS = 200;
  if (!t.points.some((p, i) => i > 0 && Math.abs(p.x - t.points[i - 1]!.x) > PAS)) return t;
  const points: Vec[] = [];
  const cumul: number[] = [];
  const places = new Map<number, number>();
  t.points.forEach((p, i) => {
    const a = t.points[i - 1];
    const n = a ? Math.max(1, Math.ceil(Math.abs(p.x - a.x) / PAS)) : 1;
    for (let k = 1; k <= n; k++) {
      const u = a ? k / n : 1;
      const de = a ?? p;
      points.push({ x: de.x + (p.x - de.x) * u, y: de.y + (p.y - de.y) * u });
      cumul.push((t.cumul[i - 1] ?? 0) + (t.cumul[i]! - (t.cumul[i - 1] ?? 0)) * u);
    }
    places.set(i, points.length - 1);
  });
  return { ...t, points, cumul, boucles: t.boucles.map(([a, b]) => [places.get(a)!, places.get(b)!]) };
}

/** La tranche du sol, face à nous : béton, ou l'échafaudage de la méga-rampe. */
export const tuileFace = (p: Palette): HTMLCanvasElement =>
  p.echafaudage ? tuileEchafaudage(p.echafaudage) : tuileBeton(nuance(p.sol, -0.2));

export class TerrainReplay {
  private readonly volumes = new Volumes();
  private readonly couleurs: Couleurs;
  private readonly bornes: Bornes;

  constructor(
    private readonly niveau: Niveau,
    private readonly res: Ressources,
    private readonly textures: Textures,
    [x0, x1]: Bornes,
  ) {
    this.bornes = [x0 - MARGE, x1 + MARGE];
    this.couleurs = this.couleursDuLieu();
    for (const brut of niveau.traces) {
      const xs = brut.points.map((p) => p.x);
      if (Math.max(...xs) < this.bornes[0] || Math.min(...xs) > this.bornes[1]) continue;
      this.piste(affine(brut));
    }
    this.barrieres();
  }

  private couleursDuLieu(): Couleurs {
    if (this.niveau.lieu) {
      choisitMateriau(this.niveau.lieu);
      const m = materiau();
      return { dessus: m.dessus, sous: m.poutre, lisere: m.lisere, tiret: m.tiret, tranche: m.tranche };
    }
    const p = PALETTES[this.niveau.ambiance];
    const s = p.sol;
    return { dessus: s, sous: p.trait, lisere: p.bord, tiret: nuance(s, 0.25), tranche: nuance(s, -0.3) };
  }

  private texture(cle: string, cree: () => HTMLCanvasElement): Texture {
    const t = this.textures.dessin(cle, cree).texture.clone();
    t.wrapS = RepeatWrapping;
    t.wrapT = RepeatWrapping;
    return t;
  }

  private piste(t: Trace): void {
    const dansBoucle = (i: number) => t.boucles.some(([a, b]) => i >= a && i <= b);
    const illustre = this.niveau.illustres.includes(t.id);
    if (t.massif || (illustre && this.surFacade(t))) return this.corniche(t);
    if (t.genre === 'sol' && !illustre) {
      for (const m of morceaux(t, this.bornes, (i) => !dansBoucle(i) || t.boucles.some((b) => b.includes(i))))
        this.plateau(m, t);
      for (const m of morceaux(t, this.bornes, dansBoucle)) this.ruban(m, t);
      return;
    }
    if (illustre || t.genre === 'rail' || t.genre === 'caisse') return;
    const profonde = t.genre === 'module' && !this.poseSurLeSol(t);
    for (const m of morceaux(t, this.bornes, () => true)) {
      if (profonde) this.plateau(m, t);
      else this.ruban(m, t);
    }
  }

  private poseSurLeSol(t: Trace): boolean {
    const m = t.points[t.points.length >> 1]!;
    const bas = Math.max(...t.points.map((p) => p.y));
    const sols = this.niveau.traces.filter((x) => x.genre === 'sol');
    return solSous(sols, m.x, bas - 30) !== undefined;
  }

  /** Le dessus d'un mur : une façade est dessinée juste dessous. */
  private surFacade(t: Trace): boolean {
    const a = t.points[0]!;
    const b = t.points.at(-1)!;
    return this.niveau.decors.some(
      (d) =>
        d.fond !== undefined &&
        Math.abs(d.fond - b.y) < 2 &&
        d.x > Math.min(a.x, b.x) - 600 &&
        d.x < b.x + 600,
    );
  }

  private ligne(pts: readonly Point[], t: Trace, [n, dz]: Profil, u = 1, tour = true): Bord[] {
    return pts.map((p) => {
      const z = (tour ? profondeurSur(t, p.s) : 0) + dz;
      return { x: p.x + p.nx * n, y: -p.y + p.ny * n, z, u: (p.s / TUILE) * u, v: (dz + n) / TUILE };
    });
  }

  private aplat(cle: keyof Couleurs) {
    return () => ({ color: this.couleurs[cle] });
  }

  private dessus(genre: 'sol' | 'module') {
    const p = PALETTES[this.niveau.ambiance];
    const module = genre === 'module' && !this.niveau.lieu;
    const bois = module || p.echafaudage !== undefined;
    const base = module ? p.module : this.couleurs.dessus;
    const cree = () => (bois ? tuileBois(base) : tuileBeton(base, 3));
    return () => ({ map: this.texture(`replay-${base}`, cree) });
  }

  /** Le sol : dessus profond, façade du quai vers nous, liseré au bord et bande peinte. */
  private plateau(pts: Point[], t: Trace): void {
    const { avant, arriere } = PLATEAU;
    const genre = t.genre === 'module' ? 'module' : 'sol';
    const l = (p: Profil) => this.ligne(pts, t, p, 1, false);
    const bois = t.ossature !== undefined;
    const dessus = bois ? this.plancher() : this.dessus(genre);
    this.volumes.bande(bois ? 'plancher' : `dessus-${genre}`, dessus, l([0, arriere]), l([0, avant]));
    this.volumes.bande('lisere', this.aplat('lisere'), l([0.5, avant - 5]), l([0.5, avant + 0.3]));
    if (!bois) this.volumes.bande('tiret', this.aplat('tiret'), l([0.4, -39]), l([0.4, -36]));
    this.facade(pts, bois);
  }

  /** Plancher d'une piste en bois sur échafaudage. */
  private plancher() {
    return () => ({ map: this.texture('replay-plancher', () => tuileBois(PLANCHER)) });
  }

  /** `bois` : la façade est l'échafaudage bâché du lieu. */
  private facade(pts: Point[], bois: boolean): void {
    const z = PLATEAU.avant;
    const { lieu } = this.niveau;
    const img = this.res.props.get(`${lieu}-${bois ? 'mur' : 'sol'}`)?.images[bois ? 1 : 0];
    const p = PALETTES[this.niveau.ambiance];
    const h = img ? img.hauteur * UNITE_PAR_PIXEL : TUILE;
    const l = img ? img.largeur * UNITE_PAR_PIXEL : TUILE;
    const map = () => {
      if (!img) return { map: this.texture(`replay-face-${p.sol}`, () => tuileFace(p)) };
      const t = this.textures.image(img).texture.clone();
      t.wrapS = RepeatWrapping;
      if (bois) t.wrapT = RepeatWrapping;
      return { map: t };
    };
    const bas = Math.max(...pts.map((q) => q.y)) + DESSOUS;
    this.volumes.bande(
      bois ? 'ossature' : 'facade',
      map,
      pts.map((q) => ({ x: q.x, y: -q.y, z, u: q.x / l, v: 1 })),
      pts.map((q) => ({ x: q.x, y: -bas, z, u: q.x / l, v: 1 - (bas - q.y) / h })),
    );
  }

  /** Une piste à elle : large de quelques pas, mince, avec ses deux chants peints. */
  private ruban(pts: Point[], t: Trace): void {
    const L = t.boucles.length ? DEMI_BOUCLE : DEMI_PISTE;
    const e = -EPAISSEUR;
    const l = (p: Profil) => this.ligne(pts, t, p);
    const genre = t.genre === 'module' ? 'module' : 'sol';
    this.volumes.bande(`dessus-${genre}`, this.dessus(genre), l([0, -L]), l([0, L]));
    this.volumes.bande('sous', this.aplat('sous'), l([e, -L]), l([e, L]));
    this.volumes.bande('lisere', this.aplat('lisere'), l([0.5, L]), l([e, L]));
    this.volumes.bande('lisere', this.aplat('lisere'), l([0.5, -L]), l([e, -L]));
  }

  /** Le dessus d'une façade ou d'un massif : une corniche qui avance jusqu'à la piste. */
  private corniche(t: Trace): void {
    const { avant, epaisseur } = CORNICHE;
    for (const pts of morceaux(t, this.bornes, () => true)) {
      const l = (p: Profil) => this.ligne(pts, t, p);
      this.volumes.bande('dessus-sol', this.dessus('sol'), l([0, Z_FACADE]), l([0, avant]));
      this.volumes.bande('sous', this.aplat('sous'), l([-epaisseur, Z_FACADE]), l([-epaisseur, avant]));
      this.volumes.bande('tranche', this.aplat('tranche'), l([-2, avant]), l([-epaisseur, avant]));
      this.volumes.bande('lisere', this.aplat('lisere'), l([0.5, avant]), l([-2, avant]));
    }
  }

  /** La barrière du public : deux lisses tendues devant lui. */
  private barrieres(): void {
    const acier = () => ({ color: '#c8ccd8' });
    for (const zone of this.niveau.publics) {
      const pts = zone.ys
        .map((y, i) => ({ x: zone.x0 + i * zone.pas, y: -y }))
        .filter((p) => p.x > this.bornes[0] && p.x < this.bornes[1]);
      if (pts.length < 2) continue;
      const lisse = (h: number): Bord[] =>
        pts.map((p) => ({ x: p.x, y: p.y + h, z: BARRIERE.z, u: 0, v: 0 }));
      for (const h of BARRIERE.hauts) this.volumes.bande('barriere', acier, lisse(h), lisse(h - 2.5));
      for (let i = 0; i < pts.length; i += 3) {
        const pied = (h: number): Bord[] =>
          [0, 2.5].map((d) => ({ x: pts[i]!.x + d, y: pts[i]!.y + h, z: BARRIERE.z, u: 0, v: 0 }));
        this.volumes.bande('barriere', acier, pied(22), pied(0));
      }
    }
  }

  pose(groupe: Group, percee: Percee): void {
    this.volumes.pose(groupe, percee);
  }

  libere(): void {
    this.volumes.libere();
  }
}
