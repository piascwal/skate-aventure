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

/**
 * Version « gros pixels » d'une image : réduite à `hauteur` pixels de haut (contours nets), puis
 * voilée de `voile` (couleur et opacité) pour la fondre dans le décor.
 */
export function pixelise(
  img: ImageRognee,
  hauteur: number,
  voile?: { couleur: string; force: number },
): HTMLCanvasElement {
  const h = Math.max(2, Math.round(hauteur));
  const l = Math.max(2, Math.round((img.largeur / img.hauteur) * h));
  const c = document.createElement('canvas');
  c.width = l;
  c.height = h;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  if (!ctx) return c;
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(img.source, img.sx, img.sy, img.largeur, img.hauteur, 0, 0, l, h);
  const donnees = ctx.getImageData(0, 0, l, h);
  const d = donnees.data;
  for (let i = 3; i < d.length; i += 4) d[i] = d[i]! < 110 ? 0 : 255;
  ctx.putImageData(donnees, 0, 0);
  if (voile) {
    ctx.globalCompositeOperation = 'source-atop';
    ctx.globalAlpha = voile.force;
    ctx.fillStyle = voile.couleur;
    ctx.fillRect(0, 0, l, h);
  }
  return c;
}
