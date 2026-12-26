/* L'ordre des lieux : on les découvre avec l'histoire. Finir un lieu en histoire (aller au bout, quel que soit le rang) ouvre
   le suivant dans les deux modes ; un lieu déjà joué reste toujours ouvert. À plusieurs, rien n'est verrouillé. Règles pures. */

type ParNiveau = Readonly<Record<string, unknown>>;

export interface Avancee {
  /** lieux finis en histoire, par numéro */
  histoire: ParNiveau;
  /** lieux finis, ou missions réussies, en arcade : par personnage */
  arcade: readonly ParNiveau[];
}

/** Les numéros des lieux où l'on peut jouer. */
export function lieuxOuverts({ histoire, arcade }: Avancee, nbNiveaux: number): Set<number> {
  const ouverts = new Set([1]);
  for (let n = 1; n <= nbNiveaux; n++) {
    if (n in histoire) ouverts.add(n).add(Math.min(n + 1, nbNiveaux));
    if (arcade.some((faits) => n in faits)) ouverts.add(n);
  }
  return ouverts;
}
