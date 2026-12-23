/* Projection d'un film « livre animé » : charge le théâtre 3D (Three.js, dans un fichier à part) et MAR-1 à la
   première utilisation, puis pose les mots et les bandes de cinéma sur son image. Le film attend que tout soit
   prêt, derrière l'écran de chargement ; si la 3D ne marche pas sur cet appareil, `echec` est appelé et le film en 2D prend la suite. */
import { dureeFilm, imagePapier, planPapierSuivant, sonsEntre } from '../jeu/histoire/papier/etat';
import { type FilmPapier } from '../jeu/histoire/papier/types';
import { MAT, persoDe } from '../jeu/persos';
import { type Audio } from '../moteur/audio';
import { type Ressources, preparePerso } from '../moteur/banque';
import { type Calque, type Toile, dessineHabillage } from '../rendu/clip';
import { dessineVideo } from '../rendu/video';
import type { Theatre } from '../rendu/papier/theatre';
import { BandeSon } from './bande-son';
import { Chargement, respiration } from './chargement';
import { joueSon } from './sons';

/** le film n'attend pas la musique plus longtemps que cela, une fois l'image prête (ms) */
const PATIENCE = 4000;

export class ProjectionPapier {
  temps = 0;
  theatre: Theatre | null = null;
  private readonly bande: BandeSon;
  private chargement: Chargement | null = null;
  private arrete = false;

  constructor(
    private readonly film: FilmPapier,
    private readonly echec: () => void,
    private readonly audio: Audio,
  ) {
    this.bande = new BandeSon(audio, film);
  }

  private async prepare(res: Ressources, attente: Chargement): Promise<void> {
    let theatre: Theatre | null = null;
    try {
      await attente.peint();
      const musique = this.bande.prepare();
      const [{ Theatre }] = await Promise.all([
        import('../rendu/papier/theatre'),
        preparePerso(res, persoDe('mar-1'), MAT.id),
      ]);
      if (this.arrete) return;
      theatre = new Theatre(res, this.film);
      const souffle = respiration();
      await theatre.prepare(async () => {
        await souffle();
        if (this.arrete) throw new Error('film passé');
      });
      await Promise.race([musique, new Promise((r) => setTimeout(r, PATIENCE))]);
      await attente.attendsAssezVu();
      if (this.arrete) return theatre.libere();
      this.theatre = theatre;
      attente.part();
    } catch {
      theatre?.libere();
      if (!this.arrete) this.echec();
    }
  }

  suivant(): void {
    if (!this.theatre) return;
    this.temps = planPapierSuivant(this.film, this.temps);
    this.bande.coupe();
  }

  /** Avance le film ; vrai quand il est fini. */
  maj(dt: number): boolean {
    if (this.theatre) {
      // jamais de retour en arrière : un bruitage serait joué deux fois
      const apres = Math.max(this.temps, this.bande.cale(this.temps + dt, dt));
      for (const s of sonsEntre(this.film, this.temps, apres)) joueSon(this.audio, s);
      this.temps = apres;
    }
    return this.temps >= dureeFilm(this.film);
  }

  dessine(t: Toile, res: Ressources): void {
    if (!this.chargement) {
      this.chargement = new Chargement(res);
      void this.prepare(res, this.chargement);
    }
    const { ctx, largeur, hauteur } = t;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const image = this.theatre && imagePapier(this.film, this.temps);
    if (!image || !this.theatre) {
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, largeur, hauteur);
      return;
    }
    const toile = this.theatre.dessine(image, this.temps, largeur / hauteur);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(toile, 0, 0, largeur, hauteur);
    ctx.imageSmoothingEnabled = false;
    const { mots, flash, volet, plan } = image;
    const dessus = (c: Calque) => dessineVideo(c, res, plan, image.t);
    dessineHabillage(t, { mots, bandeau: 'fin', flash, volet, dessus });
  }

  libere(): void {
    this.arrete = true;
    this.chargement?.part();
    this.bande.libere();
    this.theatre?.libere();
    this.theatre = null;
  }
}
