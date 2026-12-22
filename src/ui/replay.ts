/* Le meilleur combo revu : en 3D si l'appareil le permet (fichier à part, chargé à la demande), sinon avec le
   dessin du jeu. Pendant la préparation, la première image du replay en 2D reste à l'écran ; si la 3D manque, met
   trop longtemps ou rame, le replay en 2D prend la suite. */
import { type Pose } from '../jeu/animation';
import { type Partie } from '../jeu/partie';
import { type ImageRalenti } from '../jeu/ralenti';
import { LectureRalenti } from '../jeu/ralenti-lecture';
import { Fluidite } from '../jeu/replay/fluidite';
import { type Saut, grandsSauts, rythme } from '../jeu/replay/rythme';
import { dessineComboRalenti } from '../rendu/combo-ralenti';
import { pixelTexte } from '../rendu/hud';
import { type Lecteur } from '../rendu/lecteur';
import type { Replay3D } from '../rendu/papier/replay/replay';
import { ecrisTexte } from '../rendu/police';
import { type Visuels, dessineJeu } from '../rendu/scene';
import { type Cadre, repereEcran } from '../rendu/vue';

/** au-delà, on n'attend plus la 3D (s) */
const PATIENCE = 6;
const DT_MAX = 0.1;

export class Replay {
  readonly lecture: LectureRalenti;
  private readonly grands: Saut[];
  private readonly fluidite = new Fluidite();
  private en3D: Replay3D | null = null;
  private etat: 'charge' | '3d' | '2d' = 'charge';
  private demande = false;
  private attente = 0;
  private avant = 0;

  constructor(
    images: readonly ImageRalenti[],
    private readonly partie: Partie,
    troisD = true,
  ) {
    if (!troisD) this.etat = '2d';
    this.grands = grandsSauts(images);
    this.lecture = new LectureRalenti(images, rythme(images, this.grands));
  }

  maj(dt: number): void {
    if (this.etat !== 'charge') return this.lecture.avance(dt);
    this.attente += dt;
    if (this.attente > PATIENCE) this.libere();
  }

  private async charge(v: Visuels): Promise<void> {
    this.demande = true;
    try {
      const { Replay3D } = await import('../rendu/papier/replay/replay');
      if (this.etat === 'charge') this.en3D = new Replay3D(this.partie, this.lecture, this.grands, v);
    } catch {
      this.libere();
    }
  }

  /** Une image du replay (`cadre` : la caméra de la partie, remplacée par celle du combo). */
  dessine(cadre: Cadre, v: Visuels, pose: Pose, lecteur: Lecteur): void {
    const f = this.lecture.image;
    const cam = { ...cadre.cam, x: f.camX, y: f.camY, secousse: 0 };
    const c = { ...cadre, cam, sol: f.sol };
    if (!this.dessine3D(c, v))
      dessineJeu(c, this.partie, pose, lecteur, v, {
        fantomes: [],
        hud: false,
        effets: null,
        ferveur: 1,
        ralenti: { ...f, nom: '' },
      });
    if (this.etat === 'charge') return this.titre(c);
    const { noms, enPause } = this.lecture;
    dessineComboRalenti(c, noms, enPause);
  }

  /** Dessine l'image en 3D ; faux si c'est au dessin du jeu de la faire. */
  private dessine3D(c: Cadre, v: Visuels): boolean {
    if (this.etat === '2d') return false;
    if (!this.demande) void this.charge(v);
    const maintenant = performance.now();
    const ms = maintenant - this.avant;
    this.avant = maintenant;
    try {
      return this.essaie(c, ms);
    } catch {
      this.libere();
      return false;
    }
  }

  private essaie(c: Cadre, ms: number): boolean {
    const r = this.en3D;
    if (!r) return false;
    if (this.etat === 'charge') {
      if (!r.prepare(c.largeur, c.hauteur)) return false;
      this.etat = '3d';
      return this.essaie(c, 0);
    }
    const qualite = this.fluidite.mesure(ms);
    if (qualite === 'legere') r.allege();
    if (qualite === 'abandon' || r.perdu) {
      this.libere();
      return false;
    }
    const toile = r.dessine(Math.min(DT_MAX, ms / 1000), c.largeur, c.hauteur);
    c.ctx.setTransform(1, 0, 0, 1, 0, 0);
    c.ctx.imageSmoothingEnabled = true;
    c.ctx.drawImage(toile, 0, 0, c.largeur, c.hauteur);
    c.ctx.imageSmoothingEnabled = false;
    return true;
  }

  /** Pendant la préparation : le titre, sur la première image du replay. */
  private titre(c: Cadre): void {
    repereEcran(c);
    const k = pixelTexte(c);
    ecrisTexte(c.ctx, 'MEILLEUR COMBO', c.largeur / 2, k * 16, k * 3, '#ffd84a', 'centre');
  }

  /** Rend tout ce qu'occupe la 3D ; le replay continue en 2D s'il est encore à l'écran. */
  libere(): void {
    this.etat = '2d';
    this.en3D?.libere();
    this.en3D = null;
  }
}
