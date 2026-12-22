/* La bande son d'un film : préparée pendant que le film se charge, puis jouée calée sur l'image. C'est la musique qui
   donne l'heure : l'image rattrape en douceur le moindre écart. Si le son est suspendu (appel, autre application), le
   film continue et la musique reprend au bon endroit. */
import { dureeFilm, sectionsDuFilm } from '../jeu/histoire/papier/etat';
import { type FilmPapier } from '../jeu/histoire/papier/types';
import { partition } from '../jeu/musique/partition';
import { type Audio, type Lecture } from '../moteur/audio';

const VOLUME = 0.75;
/** au-delà de cet écart (s), on relance la musique au lieu de rattraper */
const ECART_MAX = 0.4;
/** vitesse à laquelle l'image rattrape la musique */
const RATTRAPAGE = 3;

export class BandeSon {
  private morceau: AudioBuffer | null = null;
  private lecture: Lecture | null = null;
  private finie = false;

  constructor(
    private readonly audio: Audio,
    private readonly film: FilmPapier,
  ) {}

  /** Enregistre le morceau. Sans musique possible, le film se joue quand même. */
  async prepare(): Promise<void> {
    try {
      const { enregistre } = await import('../moteur/orchestre/orchestre');
      const notes = partition(sectionsDuFilm(this.film), this.film.ton);
      const morceau = await enregistre(notes, dureeFilm(this.film));
      if (!this.finie) this.morceau = morceau;
    } catch (e) {
      console.warn('Film sans musique', e);
    }
  }

  /** Cale la musique sur le film ; rend l'heure du film, corrigée. */
  cale(temps: number, dt: number): number {
    if (!this.morceau) return temps;
    if (!this.audio.enMarche) {
      this.coupe();
      return temps;
    }
    const ecart = this.lecture ? this.lecture.position() - temps : Infinity;
    if (Math.abs(ecart) > ECART_MAX) {
      this.coupe();
      this.lecture = this.audio.lit(this.morceau, temps, VOLUME);
      return temps;
    }
    return temps + ecart * Math.min(1, dt * RATTRAPAGE);
  }

  /** Arrête la musique ; elle repartira de l'heure du film au prochain calage. */
  coupe(): void {
    this.lecture?.arrete();
    this.lecture = null;
  }

  libere(): void {
    this.finie = true;
    this.coupe();
    this.morceau = null;
  }
}
