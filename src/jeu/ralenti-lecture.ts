/* Lecture du ralenti du meilleur combo : il avance à la vitesse choisie, chaque figure apparaît quand elle
   commence (pour l'afficher en grand, l'une après l'autre), puis une pause laisse lire le combo en entier
   avant de recommencer. Le temps des apparitions est celui de l'écran (pas celui du ralenti). */
import { type ImageRalenti } from './ralenti';

/** vitesses proposées, la deuxième par défaut */
export const VITESSES = [0.25, 0.5, 1] as const;
/** pause à la fin, le combo affiché en entier (s) */
export const PAUSE_FIN = 3;

export interface Apparition {
  nom: string;
  /** ce qu'elle ajoute au multiplicateur */
  poids: number;
  /** temps écoulé depuis son apparition (s, temps de l'écran) */
  depuis: number;
}

export class LectureRalenti {
  i = 0;
  private t = 0;
  vitesse: number = VITESSES[1];
  /** temps passé dans la pause de fin (0 = on joue) */
  private pause = 0;
  noms: Apparition[] = [];
  /** instant où commence chaque image */
  private readonly debuts: number[] = [];

  /** `rythme` : vitesse de chaque image par rapport à celle choisie (super ralenti du replay en 3D) */
  constructor(
    readonly images: readonly ImageRalenti[],
    private readonly rythme: readonly number[] = [],
  ) {
    let debut = 0;
    for (const i of images) {
      this.debuts.push(debut);
      debut += i.dt;
    }
    this.recommence();
  }

  get image(): ImageRalenti {
    return this.images[this.i]!;
  }

  /** temps filmé depuis le début du combo (s) : il ralentit avec l'image */
  get filme(): number {
    return this.debuts[this.i]! + this.t;
  }

  get enPause(): boolean {
    return this.pause > 0;
  }

  avance(dt: number): void {
    for (const n of this.noms) n.depuis += dt;
    if (this.pause > 0) {
      this.pause += dt;
      if (this.pause >= PAUSE_FIN) this.recommence();
      return;
    }
    this.t += dt * this.vitesse * (this.rythme[this.i] ?? 1);
    while (this.i < this.images.length - 1 && this.t >= this.image.dt) {
      this.t -= this.image.dt;
      this.i++;
      this.apparait();
    }
    if (this.i >= this.images.length - 1) this.pause = Number.EPSILON;
  }

  /** Passe à la vitesse suivante (en boucle) et la rend. */
  vitesseSuivante(): number {
    const i = VITESSES.indexOf(this.vitesse as (typeof VITESSES)[number]);
    this.vitesse = VITESSES[(i + 1) % VITESSES.length]!;
    return this.vitesse;
  }

  private apparait(): void {
    const f = this.image.figure;
    if (f) this.noms.push({ nom: f, poids: this.image.poids ?? 1, depuis: 0 });
  }

  private recommence(): void {
    this.i = 0;
    this.t = 0;
    this.pause = 0;
    this.noms = [];
    this.apparait();
  }
}
