/* Boucle de jeu : requestAnimationFrame, delta plafonné, simulation à pas fixe (même jeu à 60 et 120 Hz). */
const PAS = 1 / 120;
const DELTA_MAX = 0.1;

export interface Boucle {
  arrete(): void;
}

export function lanceBoucle(maj: (dt: number) => void, dessine: (alpha: number) => void): Boucle {
  let precedent = performance.now();
  let reserve = 0;
  let id = 0;
  const image = (maintenant: number) => {
    reserve += Math.min(DELTA_MAX, (maintenant - precedent) / 1000);
    precedent = maintenant;
    while (reserve >= PAS) {
      maj(PAS);
      reserve -= PAS;
    }
    dessine(reserve / PAS);
    id = requestAnimationFrame(image);
  };
  id = requestAnimationFrame(image);
  return { arrete: () => cancelAnimationFrame(id) };
}
