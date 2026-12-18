/* Lecteur d'animation : suit le temps écoulé depuis le début de la pose courante. */
import { type Pose } from '../jeu/animation';

export class Lecteur {
  private cle = '';
  temps = 0;

  avance(pose: Pose, dt: number): void {
    if (pose.cle !== this.cle) {
      this.cle = pose.cle;
      this.temps = 0;
    } else this.temps += dt;
  }

  /** Numéro de l'image à montrer, d'après la pose et la fiche de l'animation (nombre d'images, fps). */
  image(pose: Pose, fiche: { frames: number; fps: number }): number {
    const suite = pose.images ?? Array.from({ length: fiche.frames }, (_, i) => i);
    const fps = pose.fps ?? fiche.fps;
    const n = Math.floor(this.temps * fps);
    const i = pose.boucle ? n % suite.length : Math.min(suite.length - 1, n);
    return Math.min(fiche.frames - 1, suite[i] ?? 0);
  }
}
