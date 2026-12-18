/* Le canvas plein écran : taille interne = taille affichée × devicePixelRatio, recalculée au
   redimensionnement ; rendu net, sans lissage (pixel art). */
export interface Ecran {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  /** taille en pixels réels du canvas */
  largeur: number;
  hauteur: number;
  dpr: number;
}

export function creeEcran(canvas: HTMLCanvasElement): Ecran {
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) throw new Error('Canvas 2D indisponible');
  const ecran: Ecran = { canvas, ctx, largeur: 1, hauteur: 1, dpr: 1 };
  const ajuste = () => {
    ecran.dpr = Math.min(window.devicePixelRatio || 1, 3);
    ecran.largeur = Math.max(1, Math.round(canvas.clientWidth * ecran.dpr));
    ecran.hauteur = Math.max(1, Math.round(canvas.clientHeight * ecran.dpr));
    canvas.width = ecran.largeur;
    canvas.height = ecran.hauteur;
    ctx.imageSmoothingEnabled = false;
  };
  ajuste();
  new ResizeObserver(ajuste).observe(canvas);
  return ecran;
}
