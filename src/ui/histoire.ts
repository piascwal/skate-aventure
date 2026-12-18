/* Un chapitre de l'histoire à l'écran : avance la cinématique, passe à la réplique suivante au toucher
   ou à l'appui sur un bouton, et rend la main quand c'est fini (ou si l'on passe). */
import { Tortue } from '../jeu/geometrie/tortue';
import { type Cinematique, avanceCinematique, creeCinematique, suivante } from '../jeu/histoire/cinematique';
import { type Chapitre } from '../jeu/histoire/scenario';
import { type Ambiance } from '../jeu/niveaux/types';
import { type Plateau, dessineCinematique } from '../rendu/cinematique';
import { type Visuels } from '../rendu/scene';
import { type Cadre } from '../rendu/vue';
import { bouton, el } from './dom';

export class Histoire {
  private readonly cin: Cinematique;
  private readonly plateau: Plateau;
  readonly ecran: HTMLElement;
  private termine = false;

  constructor(
    chapitre: Chapitre,
    ambiance: Ambiance,
    private readonly fin: () => void,
  ) {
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
    suivante(this.cin);
  }

  maj(dt: number): void {
    avanceCinematique(this.cin, dt);
    if (this.cin.fini) this.finit();
  }

  private finit(): void {
    if (this.termine) return;
    this.termine = true;
    this.fin();
  }

  dessine(cadre: Omit<Cadre, 'cam' | 'vue' | 'zoom'>, v: Visuels): void {
    dessineCinematique(cadre, this.cin, v, this.plateau);
  }
}
