/* Construction d'un tracé « à la tortue » : on avance tout droit, on tourne en arc de cercle,
   on fait une boucle… Les niveaux s'écrivent ainsi comme un parcours. */
import { creeTrace, type GenreTrace, type Trace } from './trace';
import { type Vec } from './vecteur';

/** Distance entre deux points échantillonnés. */
const PAS = 4;
const DEGRE = Math.PI / 180;

export class Tortue {
  private readonly points: Vec[];
  private readonly boucles: [number, number][] = [];
  private cap: number;

  constructor(x: number, y: number, capDegres = 0) {
    this.points = [{ x, y }];
    this.cap = capDegres * DEGRE;
  }

  get position(): Vec {
    return this.points[this.points.length - 1]!;
  }

  get capDegres(): number {
    return this.cap / DEGRE;
  }

  private avance(longueur: number): void {
    const p = this.position;
    this.points.push({ x: p.x + Math.cos(this.cap) * longueur, y: p.y + Math.sin(this.cap) * longueur });
  }

  /** Tout droit sur `longueur`. */
  droit(longueur: number): this {
    const n = Math.max(1, Math.ceil(longueur / (PAS * 4)));
    for (let i = 0; i < n; i++) this.avance(longueur / n);
    return this;
  }

  /** Arc de cercle : `degres` > 0 tourne vers le haut quand on va à droite (sens trigonométrique à l'écran). */
  courbe(rayon: number, degres: number): this {
    const angle = degres * DEGRE;
    const n = Math.max(2, Math.ceil((rayon * Math.abs(angle)) / PAS));
    const corde = 2 * rayon * Math.sin(Math.abs(angle) / n / 2);
    for (let i = 0; i < n; i++) {
      this.cap -= angle / n / 2;
      this.avance(corde);
      this.cap -= angle / n / 2;
    }
    return this;
  }

  /** Tourne jusqu'au cap absolu `capDegres` (0 = droite, -90 = vers le haut). */
  courbeVers(rayon: number, capDegres: number): this {
    const ecart = ((((this.capDegres - capDegres) % 360) + 540) % 360) - 180;
    return this.courbe(rayon, ecart);
  }

  /** Boucle complète (looping) de rayon donné, ressort au même cap. */
  boucle(rayon: number): this {
    const debut = this.points.length - 1;
    this.courbe(rayon, 360);
    this.cap += 2 * Math.PI;
    this.boucles.push([debut, this.points.length - 1]);
    return this;
  }

  /** Pente rectiligne : avance de `dx` en montant de `dy` (négatif = descend), avec raccords arrondis. */
  pente(dx: number, dy: number, rayon = 80): this {
    const cible = -Math.atan2(dy, dx) / DEGRE;
    this.courbeVers(rayon, cible);
    this.droit(Math.hypot(dx, dy) * 0.8);
    return this.courbeVers(rayon, 0);
  }

  /** Pente exacte depuis un cap horizontal : arrive pile en (x, y), à l'horizontale (raccords arrondis). */
  rejoint(x: number, y: number, rayon = 80): this {
    const p = this.position;
    const dx = x - p.x;
    const haut = p.y - y;
    const dy = Math.abs(haut);
    const ecartY = (a: number) =>
      2 * rayon * (1 - Math.cos(a)) + (dx - 2 * rayon * Math.sin(a)) * Math.tan(a) - dy;
    let bas = 0;
    let fin = Math.PI / 2 - 0.01;
    for (let i = 0; i < 60; i++) {
      const m = (bas + fin) / 2;
      if (ecartY(m) < 0) bas = m;
      else fin = m;
    }
    const angle = (bas + fin) / 2;
    const signe = Math.sign(haut);
    this.courbe(rayon, (signe * angle) / DEGRE);
    this.droit((dx - 2 * rayon * Math.sin(angle)) / Math.cos(angle));
    return this.courbe(rayon, (-signe * angle) / DEGRE);
  }

  /** Bosse : monte de `hauteur` puis redescend, sur `longueur`. */
  bosse(longueur: number, hauteur: number, rayon = 120): this {
    return this.pente(longueur / 2, hauteur, rayon).pente(longueur / 2, -hauteur, rayon);
  }

  /** Demi-lune : on plonge du bord (coping), fond plat, et on remonte jusqu'à la verticale. */
  demiLune(profondeur: number, fond: number, rayon = 110): this {
    this.courbeVers(6, 90);
    return this.cuvette(profondeur, fond, rayon);
  }

  /** Le creux de la demi-lune, partant déjà à la verticale vers le bas : ses deux bouts sont verticaux. */
  cuvette(profondeur: number, fond: number, rayon = 110): this {
    this.droit(Math.max(4, profondeur - rayon));
    this.courbeVers(rayon, 0);
    this.droit(fond);
    this.courbeVers(rayon, -90);
    return this.droit(Math.max(4, profondeur - rayon));
  }

  fin(id: number, genre: GenreTrace): Trace {
    return creeTrace(id, genre, [...this.points], [...this.boucles]);
  }
}
