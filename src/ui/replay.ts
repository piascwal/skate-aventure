/* Le meilleur combo revu : en 3D si l'appareil le permet (fichier à part, chargé à la demande), sinon avec le
   dessin du jeu. Pendant la préparation, l'écran de chargement cache l'image ; si la 3D manque, met
   trop longtemps ou rame, le replay en 2D prend la suite. */
import { type Pose } from '../jeu/animation';
import { type Partie } from '../jeu/partie';
import { type Perso } from '../jeu/persos/types';
import { type ImageRalenti, signature } from '../jeu/ralenti';
import { LectureRalenti } from '../jeu/ralenti-lecture';
import { Fluidite } from '../jeu/replay/fluidite';
import { type Saut, grandsSauts, rythme } from '../jeu/replay/rythme';
import { dessineComboRalenti } from '../rendu/combo-ralenti';
import { type Lecteur } from '../rendu/lecteur';
import type { Replay3D } from '../rendu/papier/replay/replay';
import { type Visuels, dessineJeu } from '../rendu/scene';
import { viseurDuReplay } from '../rendu/viseur';
import { type Cadre } from '../rendu/vue';
import { Chargement } from './chargement';

/** au-delà, on n'attend plus la 3D (s) */
const PATIENCE = 6;
const DT_MAX = 0.1;

export class Replay {
  readonly lecture: LectureRalenti;
  private readonly grands: Saut[];
  private readonly fluidite = new Fluidite();
  private en3D: Replay3D | null = null;
  private etat: 'charge' | '3d' | '2d' = 'charge';
  private chargement: Chargement | null = null;
  private attente = 0;
  private avant = 0;

  constructor(
    images: readonly ImageRalenti[],
    private readonly partie: Partie,
    private readonly perso: Perso,
    /** en histoire, les deux riders : le viseur de leur caméra est posé sur l'image */
    private readonly riders: readonly [Perso, Perso] | null,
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
    this.chargement = new Chargement(v.res);
    try {
      await this.chargement.peint();
      const { Replay3D } = await import('../rendu/papier/replay/replay');
      if (this.etat === 'charge')
        this.en3D = new Replay3D(this.partie, this.lecture, this.grands, v, this.perso);
    } catch {
      this.libere();
    }
  }

  /** Une image du replay (`cadre` : la caméra de la partie, remplacée par celle du combo). */
  dessine(cadre: Cadre, v: Visuels, pose: Pose, lecteur: Lecteur): void {
    const f = this.lecture.image;
    const cam = { ...cadre.cam, x: f.camX, y: f.camY, secousse: 0 };
    const c = { ...cadre, cam, sol: f.sol };
    const faite = this.dessine3D(c, v);
    if (this.etat === 'charge') return;
    if (!faite)
      dessineJeu(c, this.partie, pose, lecteur, v, {
        fantomes: [],
        hud: false,
        effets: null,
        ferveur: 1,
        ralenti: [...(f.ami ? [f.ami] : []), f].map((r) => ({ perso: this.perso.id, ...r, nom: '' })),
      });
    const { noms, enPause, filme } = this.lecture;
    const haut = dessineComboRalenti(c, noms, enPause);
    if (this.riders) viseurDuReplay(c, signature(f, this.riders), filme, haut);
  }

  /** Dessine l'image en 3D ; faux si c'est au dessin du jeu de la faire. */
  private dessine3D(c: Cadre, v: Visuels): boolean {
    if (this.etat === '2d') return false;
    if (!this.chargement) void this.charge(v);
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
      if (!r.prepare(c.largeur, c.hauteur) || !this.chargement?.assezVu) return false;
      this.etat = '3d';
      this.chargement.part();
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

  /** Rend tout ce qu'occupe la 3D ; le replay continue en 2D s'il est encore à l'écran. */
  libere(): void {
    this.etat = '2d';
    this.chargement?.part();
    this.en3D?.libere();
    this.en3D = null;
  }
}
