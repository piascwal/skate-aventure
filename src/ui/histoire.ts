/* Entre deux niveaux : d'abord le film (motion design), puis le chapitre de l'histoire. Un toucher
   passe le film, puis fait avancer les répliques ; on rend la main quand c'est fini (ou si l'on passe). */
import { Tortue } from '../jeu/geometrie/tortue';
import { type Cinematique, avanceCinematique, creeCinematique, suivante } from '../jeu/histoire/cinematique';
import { type Clip, imageClip, planSuivant } from '../jeu/histoire/clip';
import { type Chapitre } from '../jeu/histoire/scenario';
import { type FilmPapier } from '../jeu/histoire/papier/types';
import { dessineClip } from '../rendu/clip';
import { type Ambiance } from '../jeu/niveaux/types';
import { type Audio } from '../moteur/audio';
import { type Plateau, dessineCinematique } from '../rendu/cinematique';
import { type Visuels } from '../rendu/scene';
import { type Cadre } from '../rendu/vue';
import { bouton, el } from './dom';
import { ProjectionPapier } from './projection-papier';

/** Un film « livre animé » a sa propre bande son ; `enPlat` lance la musique d'un film en 2D (ou d'un film dont la 3D a échoué). */
export interface SonDuFilm {
  audio: Audio;
  enPlat: () => void;
}

export class Histoire {
  private readonly cin: Cinematique;
  private readonly plateau: Plateau;
  readonly ecran: HTMLElement;
  private termine = false;
  /** temps écoulé dans le film, tant qu'il en reste un */
  private film: { clip: Clip; temps: number } | null;
  /** film « livre animé » en 3D, joué à la place de l'autre quand le chapitre en a un */
  private papier: ProjectionPapier | null;

  constructor(
    chapitre: Chapitre,
    ambiance: Ambiance,
    private readonly fin: () => void,
    clip: Clip | null = null,
    papier: FilmPapier | null = null,
    son: SonDuFilm | null = null,
  ) {
    // si la 3D n'est pas disponible, on retombe sur le film en 2D
    const enPlat = () => {
      this.papier?.libere();
      this.papier = null;
      son?.enPlat();
    };
    this.papier = papier && son && new ProjectionPapier(papier, enPlat, son.audio);
    if (!this.papier) son?.enPlat();
    this.film = clip ? { clip, temps: 0 } : null;
    this.cin = creeCinematique(chapitre);
    this.plateau = { sol: new Tortue(-400, 0).droit(3200).fin(0, 'sol'), ambiance };
    const zone = el('div', { class: 'ecran-histoire' });
    zone.addEventListener('pointerdown', () => this.suivante());
    this.ecran = el(
      'div',
      {},
      zone,
      el(
        'div',
        { id: 'passer' },
        bouton('Passer', () => this.finit()),
      ),
    );
  }

  suivante(): void {
    if (this.papier) this.papier.suivant();
    else if (this.film) this.film.temps = planSuivant(this.film.clip, this.film.temps);
    else suivante(this.cin);
  }

  maj(dt: number): void {
    if (this.papier) {
      if (this.papier.maj(dt)) this.finit();
      return;
    }
    // le film raconte l'histoire : quand il y en a un, il remplace les répliques
    if (this.film) {
      this.film.temps += dt;
      if (!imageClip(this.film.clip, this.film.temps)) this.finit();
      return;
    }
    avanceCinematique(this.cin, dt);
    if (this.cin.fini) this.finit();
  }

  private finit(): void {
    if (this.termine) return;
    this.termine = true;
    this.papier?.libere();
    this.fin();
  }

  /** le film se dessine en vrais pixels (tampon basse résolution), les répliques à l'écran */
  get enFilm(): boolean {
    return this.film !== null && !this.papier;
  }

  dessine(cadre: Omit<Cadre, 'cam' | 'vue' | 'zoom'>, v: Visuels): void {
    if (this.papier) return this.papier.dessine(cadre, v.res);
    const image = this.film && imageClip(this.film.clip, this.film.temps);
    if (image) return dessineClip(cadre, image, v.res);
    dessineCinematique(cadre, this.cin, v, this.plateau);
  }
}
