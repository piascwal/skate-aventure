/* Chargement des images, et découpe automatique du vide transparent autour d'un dessin. */
export interface ImageRognee {
  source: CanvasImageSource;
  /** rectangle utile dans la source */
  sx: number;
  sy: number;
  largeur: number;
  hauteur: number;
}

export function chargeImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resoudre, rejeter) => {
    const img = new Image();
    img.onload = () => resoudre(img);
    img.onerror = () => rejeter(new Error(`Image introuvable : ${url}`));
    img.src = url;
  });
}

/** Rectangle des pixels non transparents d'une image. */
export function rogne(img: HTMLImageElement): ImageRognee {
  const c = document.createElement('canvas');
  c.width = img.naturalWidth;
  c.height = img.naturalHeight;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  if (!ctx) return { source: img, sx: 0, sy: 0, largeur: img.naturalWidth, hauteur: img.naturalHeight };
  ctx.drawImage(img, 0, 0);
  const { data } = ctx.getImageData(0, 0, c.width, c.height);
  let x0 = c.width;
  let y0 = c.height;
  let x1 = -1;
  let y1 = -1;
  for (let y = 0; y < c.height; y++) {
    for (let x = 0; x < c.width; x++) {
      if (data[(y * c.width + x) * 4 + 3]! < 16) continue;
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
      y0 = Math.min(y0, y);
      y1 = Math.max(y1, y);
    }
  }
  if (x1 < 0) return { source: img, sx: 0, sy: 0, largeur: 1, hauteur: 1 };
  return { source: img, sx: x0, sy: y0, largeur: x1 - x0 + 1, hauteur: y1 - y0 + 1 };
}

/** Copie teintée d'une icône blanche (icônes Kenney). */
export function teinte(img: HTMLImageElement, couleur: string): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = img.naturalWidth;
  c.height = img.naturalHeight;
  const ctx = c.getContext('2d');
  if (!ctx) return c;
  ctx.drawImage(img, 0, 0);
  ctx.globalCompositeOperation = 'source-in';
  ctx.fillStyle = couleur;
  ctx.fillRect(0, 0, c.width, c.height);
  return c;
}
