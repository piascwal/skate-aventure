/* La boutique de skates à l'écran : les planches accrochées debout au mur, en ombre tant qu'on ne les a pas découvertes,
   le personnage devant l'étagère, et la planche qu'on a prise en main, en volume, qu'on fait tourner. */
import { type Article } from '../jeu/boutique';
import { milliers } from '../jeu/missions/liste';
import { type Perso } from '../jeu/persos/types';
import { type Ressources, animsDe } from '../moteur/banque';
import { type PlanBoutique, type Rect, placeDe } from './boutique-plan';
import { dessineEnseigne, peintDecor } from './boutique-decor';
import { dessineIconeJeton } from './jeton';
import { UNITE_PAR_PIXEL } from './pixels';
import { plancheAuMur } from './planche-code';
import { DEBOUT } from './planche-deck';
import { ToilePlanche, type Vue3D } from './planche-volume';
import { ecrisTexte, largeurTexte } from './police';
import { dessineImageAnim } from './sprite';

type Ctx = CanvasRenderingContext2D;

const ENCRE = '#1a1020';
const CREME = '#ffecb2';
const OR = '#ffd84a';
const VERT = '#8af0a0';
/** une planche pas encore découverte */
const NOIR = '#0d0714';
const LISERE = '#6a5690';
/** pixels par unité d'une planche au mur : là d'où part celle qu'on décroche */
const ECHELLE_MUR = DEBOUT.h / 30;
/** place de la planche qui tourne, trucks compris (unités) */
const TOILE = { l: 16, h: 34 };

/** La planche prise en main. */
export interface EnMain {
  article: Article;
  place: Rect;
  /** 0 : au mur, 1 : devant nous */
  progres: number;
  tour: number;
  bascule: number;
  /** son dessin est encore caché */
  ombre: boolean;
}

export interface EtatBoutique {
  articles: readonly Article[];
  /** planche sous les pieds du personnage */
  choisie: string;
  /** skate coins ramassés, et le total qui débloque la prochaine planche */
  coins: number;
  prochain: number | null;
  /** de combien le mur a glissé (pixels de la boutique), et vers où il glisse (0 : à l'arrêt) */
  defile: number;
  sens: -1 | 0 | 1;
  enMain: EnMain | null;
  /** 0 à 1, juste après une découverte */
  eclat: number;
  temps: number;
}

export class DessinBoutique {
  private readonly decor = document.createElement('canvas');
  private readonly planches = new Map<string, HTMLCanvasElement>();
  private toile: { t: ToilePlanche; canvas: HTMLCanvasElement } | null = null;

  constructor(
    private readonly plan: PlanBoutique,
    private readonly res: Ressources,
    private readonly perso: Perso,
  ) {
    this.decor.width = plan.largeur;
    this.decor.height = plan.hauteur;
    const ctx = this.decor.getContext('2d');
    if (ctx) peintDecor(ctx, plan, res.props.get('boutique-fond')?.images[0]);
  }

  dessine(ctx: Ctx, e: EtatBoutique): void {
    ctx.imageSmoothingEnabled = false;
    this.mur(ctx, e.defile);
    dessineEnseigne(ctx, this.plan, e.temps);
    e.articles.forEach((a, i) => {
      const p = placeDe(this.plan, i, e.defile);
      if (p.x + p.l > 0 && p.x < this.plan.largeur) this.auMur(ctx, a, p, e);
    });
    this.personnage(ctx, e);
    if (e.enMain) this.enMain(ctx, e.enMain, e.eclat);
    this.porteMonnaie(ctx, e);
  }

  /** Le décor se répète d'une page à l'autre, une fois sur deux en miroir : les bords se raccordent. */
  private mur(ctx: Ctx, defile: number): void {
    const { largeur } = this.plan;
    for (let page = Math.floor(defile / largeur); page * largeur - defile < largeur; page++) {
      const miroir = page % 2 !== 0;
      ctx.save();
      ctx.translate(page * largeur - defile + (miroir ? largeur : 0), 0);
      ctx.scale(miroir ? -1 : 1, 1);
      ctx.drawImage(this.decor, 0, 0);
      ctx.restore();
    }
  }

  private auMur(ctx: Ctx, a: Article, p: Rect, e: EtatBoutique): void {
    const x = Math.round(p.x + (p.l - DEBOUT.l) / 2);
    const choisie = a.planche.id === e.choisie;
    if (e.enMain?.article !== a) {
      const cachee = !a.aToi || a.nouvelle;
      if (choisie || a.nouvelle) this.halo(ctx, x, p.y, e.temps);
      ctx.globalAlpha = 0.45;
      ctx.drawImage(this.ombre('#0d0714'), x + 5, p.y + 5);
      ctx.globalAlpha = 1;
      if (cachee) this.silhouette(ctx, x, p.y);
      else ctx.drawImage(this.image(a), x, p.y);
    }
    // les deux crochets qui la tiennent sous les roues du haut
    for (const cx of [x + 9, x + DEBOUT.l - 12]) {
      ctx.fillStyle = ENCRE;
      ctx.fillRect(cx - 1, p.y + 33, 5, 6);
      ctx.fillStyle = a.aToi && !a.nouvelle ? '#c8ccd4' : LISERE;
      ctx.fillRect(cx, p.y + 34, 3, 4);
    }
    etiquette(ctx, a, choisie, p);
  }

  private image(a: Article): HTMLCanvasElement {
    const deja = this.planches.get(a.planche.id);
    if (deja) return deja;
    const img = plancheAuMur(a.planche);
    this.planches.set(a.planche.id, img);
    return img;
  }

  /** La silhouette d'une planche, d'une seule couleur (elles ont toutes la même). */
  private ombre(couleur: string): HTMLCanvasElement {
    const deja = this.planches.get(couleur);
    if (deja) return deja;
    const o = plancheAuMur(this.perso.planche);
    const ctx = o.getContext('2d')!;
    ctx.globalCompositeOperation = 'source-in';
    ctx.fillStyle = couleur;
    ctx.fillRect(0, 0, o.width, o.height);
    this.planches.set(couleur, o);
    return o;
  }

  /** On sait qu'il y a une planche, pas laquelle. */
  private silhouette(ctx: Ctx, x: number, y: number): void {
    ctx.drawImage(this.ombre(LISERE), x - 1, y - 1);
    ctx.drawImage(this.ombre(NOIR), x, y);
    ecrisTexte(ctx, '?', x + DEBOUT.l / 2, y + DEBOUT.h / 2 - 7, 2, LISERE, 'centre', null);
  }

  /** La planche choisie luit, comme celle qu'on vient de débloquer : son contour doré, qui respire. */
  private halo(ctx: Ctx, x: number, y: number, temps: number): void {
    const large = 5 + Math.round(Math.sin(temps * 3));
    for (let r = large; r > 0; r--) {
      ctx.globalAlpha = r > 2 ? 0.07 : 0.25;
      for (let i = 0; i < 12; i++) {
        const a = (Math.PI * i) / 6;
        ctx.drawImage(this.ombre(OR), x + Math.round(Math.cos(a) * r), y + Math.round(Math.sin(a) * r));
      }
    }
    ctx.globalAlpha = 1;
  }

  /** Il attend devant l'étagère, et roule quand le mur défile. */
  private personnage(ctx: Ctx, { temps, sens }: EtatBoutique): void {
    const anims = animsDe(this.res, this.perso.id);
    const a = (sens ? null : anims.get('p8_repos')) ?? anims.get('p8_sk_roule');
    if (!a) return;
    const k = 1 / UNITE_PAR_PIXEL;
    ctx.save();
    ctx.scale(k, k);
    const { largeur, hauteur, debout, parquet } = this.plan;
    const y = debout ? parquet + 14 : hauteur - 5;
    const image = Math.floor(temps * 4) % a.frames;
    dessineImageAnim(ctx, a, image, { x: largeur / 2 / k, y: y / k, angle: 0, sens: sens || 1 });
    ctx.restore();
  }

  private enMain(ctx: Ctx, m: EnMain, eclat: number): void {
    const { largeur, hauteur, vitrine: v } = this.plan;
    const t = m.progres;
    ctx.fillStyle = `rgba(16, 9, 26, ${(0.8 * t).toFixed(3)})`;
    ctx.fillRect(0, 0, largeur, hauteur);
    const de = { x: m.place.x + m.place.l / 2, y: m.place.y + DEBOUT.h / 2 };
    const [x, y] = [de.x + (v.x - de.x) * t, de.y + (v.y - de.y) * t];
    rayons(ctx, x, y, v.echelle * 17 * t, m.ombre ? LISERE : m.article.planche.dominante, eclat);
    const vue: Vue3D = {
      tour: m.tour,
      bascule: m.bascule,
      penche: 0,
      echelle: ECHELLE_MUR + (v.echelle - ECHELLE_MUR) * t,
    };
    const { t: toile, canvas } = (this.toile ??= creeToile(v.echelle));
    toile.dessine(m.article.planche, vue);
    canvas.getContext('2d')?.putImageData(new ImageData(toile.pixels, toile.largeur, toile.hauteur), 0, 0);
    const [gauche, haut] = [Math.round(x - toile.largeur / 2), Math.round(y - toile.hauteur / 2)];
    if (m.ombre) enOmbre(ctx, canvas, gauche, haut);
    else ctx.drawImage(canvas, gauche, haut);
  }

  /** En haut à droite, au-dessus de tout : ce qu'on a ramassé, et ce qu'il faut pour la prochaine planche. */
  private porteMonnaie(ctx: Ctx, e: EtatBoutique): void {
    const texte = milliers(e.coins);
    const but = e.prochain === null ? '' : `/${milliers(e.prochain)}`;
    const l = largeurTexte(texte, 2) + (but ? largeurTexte(but, 1) + 3 : 0) + 34;
    const x = Math.round(this.plan.largeur * (this.plan.debout ? 0.97 : 0.945) - l);
    const y = this.plan.debout ? this.plan.enseigne - 52 : 7;
    ctx.fillStyle = ENCRE;
    ctx.fillRect(x - 2, y, l + 4, 26);
    ctx.fillRect(x, y - 2, l, 30);
    ctx.fillStyle = '#3a2f55';
    ctx.fillRect(x, y, l, 26);
    ctx.fillStyle = e.eclat > 0 ? OR : '#5a4a7e';
    ctx.fillRect(x, y, l, 2);
    dessineIconeJeton(ctx, x + 1, y, 26);
    ecrisTexte(ctx, texte, x + 28, y + 6, 2, OR, 'gauche', ENCRE);
    ecrisTexte(ctx, but, x + 31 + largeurTexte(texte, 2), y + 13, 1, CREME, 'gauche', ENCRE);
  }
}

function creeToile(echelle: number) {
  const t = new ToilePlanche(Math.ceil(TOILE.l * echelle), Math.ceil(TOILE.h * echelle));
  const canvas = document.createElement('canvas');
  canvas.width = t.largeur;
  canvas.height = t.hauteur;
  return { t, canvas };
}

/** La planche qu'on tient, toute noire, cernée d'un liseré : ses pixels sont recouverts, rien ne se devine. */
function enOmbre(ctx: Ctx, canvas: HTMLCanvasElement, x: number, y: number): void {
  const c = canvas.getContext('2d')!;
  c.save();
  c.globalCompositeOperation = 'source-in';
  c.fillStyle = LISERE;
  c.fillRect(0, 0, canvas.width, canvas.height);
  for (const [i, j] of [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ] as const)
    ctx.drawImage(canvas, x + i, y + j);
  c.fillStyle = NOIR;
  c.fillRect(0, 0, canvas.width, canvas.height);
  c.restore();
  ctx.drawImage(canvas, x, y);
}

/** Ce qui est écrit sur l'étiquette d'une planche. */
function mention(a: Article, choisie: boolean): string {
  if (choisie) return 'CHOISIE';
  if (a.nouvelle) return 'NOUVEAU';
  if (a.aToi) return 'À TOI';
  return a.seuil === null ? '1ER' : String(a.seuil);
}

/** L'étiquette en carton au bout de sa ficelle : les skate coins à ramasser, « 1er » pour un prix de contest, ou à qui elle
    est. */
function etiquette(ctx: Ctx, a: Article, choisie: boolean, p: Rect): void {
  const milieu = p.x + Math.floor(p.l / 2);
  const y = p.y + DEBOUT.h + 5;
  const texte = mention(a, choisie);
  const icone = a.aToi || a.seuil === null ? 0 : 12;
  const l = largeurTexte(texte, 1) + icone + 5;
  const x = milieu - Math.ceil(l / 2);
  ctx.fillStyle = ENCRE;
  ctx.fillRect(milieu, y - 5, 1, 5);
  ctx.fillRect(x - 1, y - 1, l + 2, 15);
  ctx.fillStyle = choisie || a.nouvelle ? OR : a.aToi ? VERT : CREME;
  ctx.fillRect(x, y, l, 13);
  if (icone) dessineIconeJeton(ctx, x, y, 13);
  ecrisTexte(ctx, texte, x + icone + 3, y + 3, 1, ENCRE, 'gauche', null);
}

/** Des rayons de la couleur de la planche, qui s'ouvrent en grand quand on la découvre. */
function rayons(ctx: Ctx, x: number, y: number, r: number, couleur: string, eclat: number): void {
  if (r <= 0) return;
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.fillStyle = couleur;
  const n = 14;
  for (let i = 0; i < n; i++) {
    const a = (2 * Math.PI * (i + eclat * 2)) / n;
    const long = r * (1 + 1.6 * eclat);
    ctx.globalAlpha = 0.22 + 0.4 * eclat;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * long, Math.sin(a) * long);
    ctx.lineTo(Math.cos(a + Math.PI / n) * long, Math.sin(a + Math.PI / n) * long);
    ctx.fill();
  }
  ctx.restore();
}
