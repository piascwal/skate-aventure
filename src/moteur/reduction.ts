/* Réduire un dessin en pixels sans le mettre en miettes : chaque pixel d'arrivée fait la moyenne de la surface qu'il couvre,
   ses bords restent francs, et un contour sombre est redessiné tout autour. Calcul pur, sur des pixels RVBA. */

export interface Pixels {
  largeur: number;
  hauteur: number;
  data: Uint8ClampedArray<ArrayBuffer>;
}

const vide = (l: number, h: number): Pixels => ({
  largeur: l,
  hauteur: h,
  data: new Uint8ClampedArray(l * h * 4),
});

/** part de matière à partir de laquelle un pixel est plein */
const SEUIL = 0.42;

/** Moyenne des pixels pleins sous un rectangle de la source, et part qu'ils en couvrent. */
function moyenne(
  s: Pixels,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
): [number, number, number, number] {
  let [r, v, b, plein] = [0, 0, 0, 0];
  for (let y = Math.floor(y0); y < Math.min(s.hauteur, y1); y++) {
    const py = Math.min(y + 1, y1) - Math.max(y, y0);
    for (let x = Math.floor(x0); x < Math.min(s.largeur, x1); x++) {
      const i = (y * s.largeur + x) * 4;
      const poids = (py * (Math.min(x + 1, x1) - Math.max(x, x0)) * s.data[i + 3]!) / 255;
      r += s.data[i]! * poids;
      v += s.data[i + 1]! * poids;
      b += s.data[i + 2]! * poids;
      plein += poids;
    }
  }
  const n = plein || 1;
  return [r / n, v / n, b / n, plein / ((x1 - x0) * (y1 - y0))];
}

export function reduit(s: Pixels, l: number, h: number): Pixels {
  const p = vide(l, h);
  const [kx, ky] = [s.largeur / l, s.hauteur / h];
  for (let y = 0; y < h; y++)
    for (let x = 0; x < l; x++) {
      const [r, v, b, part] = moyenne(s, x * kx, y * ky, (x + 1) * kx, (y + 1) * ky);
      if (part >= SEUIL) p.data.set([r, v, b, 255], (y * l + x) * 4);
    }
  return p;
}

const VOISINS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
] as const;

/** Le même dessin, un pixel plus grand de chaque côté, cerné de `couleur`. */
export function cerne(s: Pixels, couleur: readonly [number, number, number]): Pixels {
  const p = vide(s.largeur + 2, s.hauteur + 2);
  const plein = (x: number, y: number): boolean =>
    x >= 0 && y >= 0 && x < s.largeur && y < s.hauteur && s.data[(y * s.largeur + x) * 4 + 3]! > 0;
  for (let y = -1; y <= s.hauteur; y++)
    for (let x = -1; x <= s.largeur; x++) {
      const i = ((y + 1) * p.largeur + x + 1) * 4;
      const de = (y * s.largeur + x) * 4;
      if (plein(x, y)) p.data.set(s.data.subarray(de, de + 4), i);
      else if (VOISINS.some(([dx, dy]) => plein(x + dx, y + dy))) p.data.set([...couleur, 255], i);
    }
  return p;
}
