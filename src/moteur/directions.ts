/* Transforme une direction continue (joystick tactile, stick de manette) en appuis sur quatre actions
   nommées, en ne signalant que les changements (appui, relâché) à la source d'entrées. */
export interface Quatre<A> {
  gauche: A;
  droite: A;
  haut: A;
  bas: A;
}

export interface Cible<A> {
  presse(a: A): void;
  lache(a: A): void;
}

/** Au-delà de cette fraction du rayon, la direction compte. */
export const SEUIL_DIRECTION = 0.38;

export class Directions<A> {
  private tenues = new Set<A>();

  constructor(
    private readonly cible: Cible<A>,
    private readonly actions: Quatre<A>,
  ) {}

  /** dx, dy entre -1 et 1 (dy positif vers le bas). */
  regle(dx: number, dy: number): void {
    const voulues = new Set<A>();
    if (dx < -SEUIL_DIRECTION) voulues.add(this.actions.gauche);
    if (dx > SEUIL_DIRECTION) voulues.add(this.actions.droite);
    if (dy < -SEUIL_DIRECTION) voulues.add(this.actions.haut);
    if (dy > SEUIL_DIRECTION) voulues.add(this.actions.bas);
    this.applique(voulues);
  }

  /** Applique un ensemble d'actions tenues (boutons de manette, croix directionnelle…). */
  applique(voulues: ReadonlySet<A>): void {
    for (const a of this.tenues) if (!voulues.has(a)) this.cible.lache(a);
    for (const a of voulues) if (!this.tenues.has(a)) this.cible.presse(a);
    this.tenues = new Set(voulues);
  }

  relache(): void {
    this.applique(new Set());
  }
}
