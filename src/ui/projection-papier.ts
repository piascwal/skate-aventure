/* Projection d'un film « livre animé » : charge le théâtre 3D (Three.js, dans un fichier à part) et MAR-1 à la
   première utilisation, puis pose les mots et les bandes de cinéma sur son image. Le film attend que tout soit
   prêt ; si la 3D ne marche pas sur cet appareil, `echec` est appelé et le film en 2D prend la suite. */
import { dureeFilm, imagePapier, planPapierSuivant, sonsEntre } from '../jeu/histoire/papier/etat';
import { type FilmPapier } from '../jeu/histoire/papier/types';
import { MAT, persoDe } from '../jeu/persos';
import { type Audio } from '../moteur/audio';
import { type Ressources, preparePerso } from '../moteur/banque';
import { type Toile, dessineHabillage } from '../rendu/clip';
import type { Theatre } from '../rendu/papier/theatre';
import { BandeSon } from './bande-son';
import { joueSon } from './sons';

/** le film n'attend pas la musique plus longtemps que cela, une fois l'image prête (ms) */
const PATIENCE = 4000;

export class ProjectionPapier {
  temps = 0;
  theatre: Theatre | null = null;
  private readonly bande: BandeSon;
  private demande = false;
  private arrete = false;

  constructor(
    private readonly film: FilmPapier,
    private readonly echec: () => void,
    private readonly audio: Audio,
  ) {
    this.bande = new BandeSon(audio, film);
  }

  private async prepare(res: Ressources): Promise<void> {
    const musique = this.bande.prepare();
    try {
      const [{ Theatre }] = await Promise.all([
        import('../rendu/papier/theatre'),
        preparePerso(res, persoDe('mar-1'), MAT.id),
      ]);
      if (this.arrete) return;
      const theatre = new Theatre(res, this.film);
      await Promise.race([musique, new Promise((r) => setTimeout(r, PATIENCE))]);
      if (this.arrete) theatre.libere();
      else this.theatre = theatre;
    } catch {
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
    if (!this.demande) {
      this.demande = true;
      void this.prepare(res);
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
    dessineHabillage(t, { mots: image.mots, bandeau: 'fin', flash: image.flash, volet: image.volet });
  }

  libere(): void {
    this.arrete = true;
    this.bande.libere();
    this.theatre?.libere();
    this.theatre = null;
  }
}
