/* Manette (API Gamepad, disposition standard) : lue à chaque image, elle appuie et relâche les mêmes
   actions que le clavier. Le stick gauche et la croix directionnelle donnent la direction. */
import { type Cible, Directions, type Quatre } from './directions';

export class Manette<A> {
  private readonly boutons: Directions<A>;
  private readonly stick: Directions<A>;

  constructor(
    cible: Cible<A>,
    private readonly correspondance: readonly (readonly [number, A])[],
    directions: Quatre<A>,
  ) {
    this.boutons = new Directions(cible, directions);
    this.stick = new Directions(cible, directions);
  }

  /** À appeler à chaque image. */
  lis(): void {
    const m = premiereManette();
    if (!m) {
      this.boutons.relache();
      this.stick.relache();
      return;
    }
    const tenues = new Set<A>();
    for (const [i, a] of this.correspondance) if (m.buttons[i]?.pressed) tenues.add(a);
    this.boutons.applique(tenues);
    this.stick.regle(m.axes[0] ?? 0, m.axes[1] ?? 0);
  }
}

function premiereManette(): Gamepad | null {
  try {
    for (const m of navigator.getGamepads?.() ?? []) if (m?.connected) return m;
  } catch {
    /* API indisponible (contexte non sécurisé) */
  }
  return null;
}
