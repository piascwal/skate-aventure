/* Un personnage chez lui : le lieu qui lui va (le port au couchant pour MAT, le grand stade pour MAR-1), son nom en
   lettres géantes, et lui qui joue son numéro devant. Sert au choix du personnage et à ses stats. */
import { type Instant, type Numero, imageDuPassage, instantDe } from '../jeu/numeros';
import { type Perso } from '../jeu/persos/types';
import { HAUTEUR_SKATEUR } from '../jeu/reglages';
import { type Ressources, animsDe } from '../moteur/banque';
import { DENSITE, UNITE_PAR_PIXEL } from './pixels';
import { HAUTEUR_GLYPHE, ecrisTexte, largeurTexte } from './police';
import { dessineImageAnim } from './sprite';

/** pixels de l'écran par unité du jeu : deux fois plus gros que pendant la partie */
export const LOUPE = 2 / UNITE_PAR_PIXEL;
/** place d'un personnage debout (pixels) */
const TAILLE = HAUTEUR_SKATEUR * LOUPE;

interface Lieu {
  ciel: string;
  /** couches, de la plus lointaine à la plus proche : vitesse de défilement (1 = le sol) */
  couches: readonly { id: string; vitesse: number }[];
  nom: string;
  contour: string;
}

const SOL = 'port-sol';
const PORT: Lieu = {
  ciel: 'port-ciel',
  couches: [
    { id: 'port-lointain', vitesse: 0.08 },
    { id: 'port-milieu', vitesse: 0.3 },
  ],
  nom: '#ffd84a',
  contour: '#c8283c',
};
const STADE: Lieu = {
  ciel: 'big-one-ciel',
  couches: [{ id: 'big-one-lointain', vitesse: 0.12 }],
  nom: '#ffffff',
  contour: '#5b2fc4',
};
const LIEUX: Readonly<Record<string, Lieu>> = { 'mar-1': STADE };

/** Zone de l'écran où l'on dessine, déjà découpée par l'appelant. */
export interface Zone {
  x: number;
  y: number;
  l: number;
  h: number;
  /** centre du personnage, et place libre autour de lui pour son nom */
  centre: number;
  large: number;
  sol: number;
  /** haut des lettres géantes */
  nom: number;
}

interface Eclat {
  x: number;
  y: number;
  vx: number;
  vy: number;
  reste: number;
  couleur: string;
}

const COULEURS_ECLATS = ['#ffd84a', '#ffffff', '#ffb020', '#ff4a4a'];
const GRAVITE = 700;
/** l'éclair blanc du choix (s) */
const ECLAIR = 0.22;

export class Plateau {
  /** faux tant que ses images se chargent : on voit son lieu et son nom, pas encore lui */
  present = true;
  /** vers où il regarde */
  sens: 1 | -1 = 1;
  private numero: Numero;
  private temps = 0;
  private defile = 0;
  private vitesse = 0;
  private rang = 0;
  private eclair = 0;
  private eclats: Eclat[] = [];

  constructor(
    private readonly res: Ressources,
    readonly perso: Perso,
    numero: Numero,
  ) {
    this.numero = numero;
  }

  /** Change de numéro ; `flash` : l'éclair de celui qu'on vient de choisir. */
  joue(n: Numero, flash = false): void {
    if (n === this.numero && !flash) return;
    this.numero = n;
    this.temps = 0;
    this.rang = 0;
    if (flash) this.eclair = ECLAIR;
  }

  /** Renvoie vrai à l'instant où il retombe d'un saut. */
  avance(dt: number): boolean {
    this.temps += dt;
    const i = instantDe(this.numero, this.temps);
    const avant = this.numero.passages[this.rang];
    const pose = i.rang !== this.rang && !!avant?.saut;
    this.rang = i.rang;
    if (pose) this.eclate();
    this.vitesse += ((i.passage.roule ?? 0) - this.vitesse) * Math.min(1, dt * 6);
    this.defile += this.vitesse * dt * LOUPE;
    this.eclair = Math.max(0, this.eclair - dt);
    for (const e of this.eclats) {
      e.vy += GRAVITE * dt;
      e.x += e.vx * dt;
      e.y += e.vy * dt;
      e.reste -= dt;
    }
    this.eclats = this.eclats.filter((e) => e.reste > 0);
    return pose;
  }

  private eclate(): void {
    for (let i = 0; i < 26; i++) {
      const cote = i % 2 ? 1 : -1;
      this.eclats.push({
        x: cote * 24,
        y: -4,
        vx: cote * (40 + Math.random() * 260),
        vy: -80 - Math.random() * 280,
        reste: 0.4 + Math.random() * 0.5,
        couleur: COULEURS_ECLATS[i % COULEURS_ECLATS.length]!,
      });
    }
  }

  /** `ombre` : de 0 (en pleine lumière) à 1 (son lieu dans la pénombre, lui reste éclairé). */
  dessine(ctx: CanvasRenderingContext2D, z: Zone, ombre: number): void {
    const lieu = LIEUX[this.perso.id] ?? PORT;
    this.fond(ctx, z, lieu);
    this.nom(ctx, z, lieu);
    this.voile(ctx, z, ombre * 0.5, '#120a1c');
    if (this.present) this.skateur(ctx, z);
    for (const e of this.eclats) {
      ctx.fillStyle = e.couleur;
      ctx.fillRect(Math.round(z.centre + e.x), Math.round(z.sol + e.y), 5, 5);
    }
    this.voile(ctx, z, (this.eclair / ECLAIR) * 0.85, '#ffffff');
  }

  private voile(ctx: CanvasRenderingContext2D, z: Zone, force: number, couleur: string): void {
    if (force <= 0) return;
    ctx.globalAlpha = force;
    ctx.fillStyle = couleur;
    ctx.fillRect(z.x, z.y, z.l, z.h);
    ctx.globalAlpha = 1;
  }

  private fond(ctx: CanvasRenderingContext2D, z: Zone, lieu: Lieu): void {
    ctx.fillStyle = '#2a1c33';
    ctx.fillRect(z.x, z.y, z.l, z.h);
    const ciel = this.res.props.get(lieu.ciel)?.images[0];
    if (ciel) {
      // couvre tout le ciel, l'horizon posé sur le sol
      const k = Math.max(z.l / ciel.largeur, (z.sol - z.y) / ciel.hauteur);
      const [l, h] = [ciel.largeur * k, ciel.hauteur * k];
      const x = Math.min(z.x, Math.max(z.x + z.l - l, z.centre - l / 2));
      ctx.drawImage(ciel.source, ciel.sx, ciel.sy, ciel.largeur, ciel.hauteur, x, z.sol - h, l, h);
    }
    for (const c of lieu.couches) this.bande(ctx, z, c.id, c.vitesse, 'pied');
    this.bande(ctx, z, SOL, 1, 'tete');
  }

  /** Une image répétée sur toute la largeur, posée sur le sol (`pied`) ou qui le dessine (`tete`). */
  private bande(
    ctx: CanvasRenderingContext2D,
    z: Zone,
    id: string,
    vitesse: number,
    par: 'pied' | 'tete',
  ): void {
    const i = this.res.props.get(id)?.images[0];
    if (!i) return;
    const bas = par === 'pied' ? z.sol + 2 : z.sol - 6 + i.hauteur;
    const debut = Math.round(z.centre - i.largeur / 2 - ((this.defile * vitesse) % i.largeur));
    const premier = debut - Math.ceil((debut - z.x) / i.largeur) * i.largeur;
    for (let x = premier; x < z.x + z.l; x += i.largeur)
      ctx.drawImage(i.source, i.sx, i.sy, i.largeur, i.hauteur, x, bas - i.hauteur, i.largeur, i.hauteur);
  }

  /** Son nom, derrière lui : contour d'encre et relief de la couleur du lieu. */
  private nom(ctx: CanvasRenderingContext2D, z: Zone, lieu: Lieu): void {
    const { nom } = this.perso;
    const place = Math.min(12, (z.sol - z.nom) / 2 / HAUTEUR_GLYPHE);
    const k = Math.max(4, Math.floor(Math.min(place, (z.large * 0.86) / largeurTexte(nom, 1))));
    const ecris = (dx: number, dy: number, couleur: string) =>
      ecrisTexte(ctx, nom, z.centre + dx, z.nom + dy, k, couleur, 'centre', null);
    const e = Math.max(2, Math.round(k / 3));
    for (const [dx, dy] of [
      [-e, 0],
      [0, -e],
      [e * 3, e * 2],
      [e * 2, e * 3],
      [-e, e * 2],
      [e * 2, -e],
    ] as const)
      ecris(dx, dy, '#1a1020');
    ecris(e, e, lieu.contour);
    ecris(e * 2, e * 2, lieu.contour);
    ecris(0, 0, lieu.nom);
  }

  private skateur(ctx: CanvasRenderingContext2D, z: Zone): void {
    const i: Instant = instantDe(this.numero, this.temps);
    const anims = animsDe(this.res, this.perso.id);
    const a = anims.get(i.passage.anim) ?? anims.get('p8_sk_roule');
    if (!a) return;
    const large = Math.round((TAILLE * 0.6) / (1 + i.hauteur / 40));
    ctx.fillStyle = '#1a102070';
    ctx.fillRect(Math.round(z.centre - large / 2), z.sol - 2, large, 3 * DENSITE);
    ctx.save();
    ctx.translate(Math.round(z.centre), Math.round(z.sol + 2 - i.hauteur * LOUPE));
    ctx.scale(LOUPE, LOUPE);
    dessineImageAnim(ctx, a, imageDuPassage(i, a.frames, a.fps), {
      x: 0,
      y: 0,
      angle: 0,
      sens: this.sens,
      net: true,
    });
    ctx.restore();
  }
}
