/* Le replay en 3D s'adapte au téléphone : s'il rame, l'image est allégée (plus petite, sans ombres) ; s'il rame
   encore, on revient au replay en 2D. */

export type Qualite = 'pleine' | 'legere' | 'abandon';

/** images mesurées avant de décider, et premières images ignorées (tout se met en place) */
const FENETRE = 40;
const IGNOREES = 12;
/** durée moyenne d'une image au-delà de laquelle on allège, puis on abandonne (ms) */
const RAME = 42;
const RAME_ENCORE = 75;
/** un onglet caché ou un appel donne une très longue image : elle ne compte pas */
const INTERRUPTION = 600;

export class Fluidite {
  qualite: Qualite = 'pleine';
  private somme = 0;
  private n = -IGNOREES;

  /** Durée d'une image (ms) ; rend la qualité à utiliser. */
  mesure(ms: number): Qualite {
    if (ms > INTERRUPTION) return this.qualite;
    if (++this.n <= 0) return this.qualite;
    this.somme += ms;
    if (this.n < FENETRE) return this.qualite;
    const moyenne = this.somme / this.n;
    if (this.qualite === 'pleine' && moyenne > RAME) this.passe('legere');
    else if (this.qualite === 'legere' && moyenne > RAME_ENCORE) this.passe('abandon');
    else this.passe(this.qualite, 0);
    return this.qualite;
  }

  private passe(q: Qualite, ignorees = IGNOREES): void {
    this.qualite = q;
    this.somme = 0;
    this.n = -ignorees;
  }
}
