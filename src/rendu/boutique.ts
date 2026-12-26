/* La boutique de skates à l'écran : les planches accrochées debout au mur, chacune avec son étiquette, le personnage devant
   l'étagère, et la planche qu'on a prise en main, en volume, qu'on fait tourner. */
import { type Article } from '../jeu/boutique';
import { milliers } from '../jeu/missions/liste';
import { type Perso } from '../jeu/persos/types';
import { type Ressources, animsDe } from '../moteur/banque';
import { type PlanBoutique, type Rect } from './boutique-plan';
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
}

export interface EtatBoutique {
  articles: readonly Article[];
  /** planche sous les pieds du personnage */
  choisie: string;
  coins: number;
  enMain: EnMain | null;
  /** 0 à 1, juste après un achat */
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
    ctx.drawImage(this.decor, 0, 0);
    dessineEnseigne(ctx, this.plan, e.temps);
    e.articles.forEach((a, i) => this.auMur(ctx, a, this.plan.places[i]!, e));
    this.personnage(ctx, e.temps);
    if (e.enMain) this.enMain(ctx, e.enMain, e.eclat);
    this.porteMonnaie(ctx, e);
  }

  private auMur(ctx: Ctx, a: Article, p: Rect, e: EtatBoutique): void {
    const x = Math.round(p.x + (p.l - DEBOUT.l) / 2);
    const choisie = a.planche.id === e.choisie;
    if (e.enMain?.article !== a) {
      const img = this.image(a);
      if (choisie) this.halo(ctx, x, p.y, e.temps);
      ctx.globalAlpha = 0.45;
      ctx.drawImage(this.ombre('#0d0714'), x + 5, p.y + 5);
      ctx.globalAlpha = 1;
      ctx.drawImage(img, x, p.y);
    }
    // les deux crochets qui la tiennent sous les roues du haut
    for (const cx of [x + 9, x + DEBOUT.l - 12]) {
      ctx.fillStyle = ENCRE;
      ctx.fillRect(cx - 1, p.y + 33, 5, 6);
      ctx.fillStyle = '#c8ccd4';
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

  /** La planche choisie luit : son contour doré, qui respire. */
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

  /** Il attend devant l'étagère. */
  private personnage(ctx: Ctx, temps: number): void {
    const anims = animsDe(this.res, this.perso.id);
    const a = anims.get('p8_repos') ?? anims.get('p8_sk_roule');
    if (!a) return;
    const k = 1 / UNITE_PAR_PIXEL;
    ctx.save();
    ctx.scale(k, k);
    const { largeur, hauteur, debout, parquet } = this.plan;
    const y = debout ? parquet + 14 : hauteur - 5;
    const image = Math.floor(temps * 4) % a.frames;
    dessineImageAnim(ctx, a, image, { x: largeur / 2 / k, y: y / k, angle: 0, sens: 1 });
    ctx.restore();
  }

  private enMain(ctx: Ctx, m: EnMain, eclat: number): void {
    const { largeur, hauteur, vitrine: v } = this.plan;
    const t = m.progres;
    ctx.fillStyle = `rgba(16, 9, 26, ${(0.8 * t).toFixed(3)})`;
    ctx.fillRect(0, 0, largeur, hauteur);
    const de = { x: m.place.x + m.place.l / 2, y: m.place.y + DEBOUT.h / 2 };
    const [x, y] = [de.x + (v.x - de.x) * t, de.y + (v.y - de.y) * t];
    rayons(ctx, x, y, v.echelle * 17 * t, m.article.planche.dominante, eclat);
    const vue: Vue3D = {
      tour: m.tour,
      bascule: m.bascule,
      penche: 0,
      echelle: ECHELLE_MUR + (v.echelle - ECHELLE_MUR) * t,
    };
    const { t: toile, canvas } = (this.toile ??= creeToile(v.echelle));
    toile.dessine(m.article.planche, vue);
    canvas.getContext('2d')?.putImageData(new ImageData(toile.pixels, toile.largeur, toile.hauteur), 0, 0);
    ctx.drawImage(canvas, Math.round(x - toile.largeur / 2), Math.round(y - toile.hauteur / 2));
  }

  /** En haut à droite, au-dessus de tout : ce qu'on peut dépenser. */
  private porteMonnaie(ctx: Ctx, e: EtatBoutique): void {
    const texte = milliers(e.coins);
    const l = largeurTexte(texte, 2) + 34;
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
  }
}

function creeToile(echelle: number) {
  const t = new ToilePlanche(Math.ceil(TOILE.l * echelle), Math.ceil(TOILE.h * echelle));
  const canvas = document.createElement('canvas');
  canvas.width = t.largeur;
  canvas.height = t.hauteur;
  return { t, canvas };
}

/** L'étiquette en carton au bout de sa ficelle : le prix, ou à qui elle est. */
function etiquette(ctx: Ctx, a: Article, choisie: boolean, p: Rect): void {
  const milieu = p.x + Math.floor(p.l / 2);
  const y = p.y + DEBOUT.h + 5;
  const texte = choisie ? 'CHOISIE' : a.aToi ? 'À TOI' : String(a.prix);
  const icone = a.aToi ? 0 : 12;
  const l = largeurTexte(texte, 1) + icone + 5;
  const x = milieu - Math.ceil(l / 2);
  ctx.fillStyle = ENCRE;
  ctx.fillRect(milieu, y - 5, 1, 5);
  ctx.fillRect(x - 1, y - 1, l + 2, 15);
  ctx.fillStyle = choisie ? OR : a.aToi ? VERT : CREME;
  ctx.fillRect(x, y, l, 13);
  if (icone) dessineIconeJeton(ctx, x, y, 13);
  ecrisTexte(ctx, texte, x + icone + 3, y + 3, 1, ENCRE, 'gauche', null);
}

/** Des rayons de la couleur de la planche, qui s'ouvrent en grand quand on l'achète. */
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
