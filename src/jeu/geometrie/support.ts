/* Ce qui porte : le sol le plus proche sous un point. */
import { type Trace } from './trace';

/** Le sol le plus proche sous (x, y) parmi les tracés qui portent (et les plateformes, si on le demande). */
export function solSous(
  supports: readonly Trace[],
  x: number,
  y: number,
  plateformes = false,
): number | undefined {
  let meilleur: number | undefined;
  for (const t of supports) {
    if (t.genre !== 'sol' && t.genre !== 'module' && !(plateformes && t.genre === 'plateforme')) continue;
    for (let i = 0; i + 1 < t.points.length; i++) {
      const a = t.points[i]!;
      const b = t.points[i + 1]!;
      if (x < Math.min(a.x, b.x) || x > Math.max(a.x, b.x) || a.x === b.x) continue;
      const ys = a.y + ((b.y - a.y) * (x - a.x)) / (b.x - a.x);
      if (ys > y && (meilleur === undefined || ys < meilleur)) meilleur = ys;
    }
  }
  return meilleur;
}
