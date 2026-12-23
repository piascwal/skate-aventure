/* Un coup de bombe de peinture derrière les riders, en gros pixels : une tache au bord tramé, qui s'étale puis
   coule. Elle avance par à-coups, comme une animation de sprite, et reste plus sombre que les riders. */

/** taille d'un gros pixel (u), et de la tache en gros pixels */
const PIXEL = 3;
const L = 72;
const H = 56;
/** centre de la tache dans son image, et demi-axes */
const CX = L / 2;
const CY = 22;
const RX = 29;
const RY = 17;
/** étapes par seconde */
const RYTHME = 14;
/** coulures : colonne, retard (étapes), longueur (gros pixels) */
const COULURES = [
  { x: 17, retard: 2, long: 9 },
  { x: 27, retard: 1, long: 15 },
  { x: 41, retard: 3, long: 12 },
  { x: 54, retard: 2, long: 8 },
] as const;
/** gouttes isolées autour : colonne, ligne, taille */
const GOUTTES = [
  [4, 12, 1],
  [8, 34, 2],
  [15, 2, 1],
  [57, 3, 2],
  [66, 13, 1],
  [64, 33, 1],
] as const;
/** trame ordonnée 4 × 4 */
const TRAME = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);

const trame = (x: number, y: number): number => TRAME[(y % 4) * 4 + (x % 4)]!;

/** La couleur de la peinture, assombrie. */
function fonce(couleur: string, k: number): string {
  const v = parseInt(couleur.slice(1), 16);
  return `rgb(${[v >> 16, (v >> 8) & 255, v & 255].map((c) => Math.round(c * k)).join(',')})`;
}

/** 1 au cœur, 0 au bord ; le bord est irrégulier. */
function matiere(x: number, y: number, etendue: number): number {
  const dx = (x - CX) / RX;
  const dy = (y - CY) / RY;
  const a = Math.atan2(dy, dx);
  const bord = 1 + 0.1 * Math.sin(a * 3 + 1) + 0.07 * Math.sin(a * 7 + 2);
  return (etendue * bord - Math.hypot(dx, dy)) / 0.45;
}

export class Bombe {
  private readonly toile = document.createElement('canvas');
  private peinte = '';

  constructor() {
    this.toile.width = L;
    this.toile.height = H;
  }

  private peins(couleur: string, etape: number): void {
    const cle = `${couleur}-${etape}`;
    if (cle === this.peinte) return;
    this.peinte = cle;
    const ctx = this.toile.getContext('2d')!;
    ctx.clearRect(0, 0, L, H);
    const etendue = [0.5, 0.8, 0.95][etape] ?? 1;
    const [clair, sombre] = [fonce(couleur, 0.66), fonce(couleur, 0.46)];
    ctx.fillStyle = sombre;
    for (const { x, retard, long } of COULURES) {
      const n = Math.min(long, Math.max(0, etape - retard) * 2);
      if (n) ctx.fillRect(x, CY + 8, 2, 8 + n);
    }
    for (let y = 0; y < H; y++)
      for (let x = 0; x < L; x++) {
        const m = matiere(x, y, etendue);
        if (m <= trame(x, y)) continue;
        // le bas de la tache est dans l'ombre
        ctx.fillStyle = 0.5 + (CY - y) / 18 > trame(x, y) - 0.25 ? clair : sombre;
        ctx.fillRect(x, y, 1, 1);
      }
    ctx.fillStyle = clair;
    if (etape > 0) for (const [x, y, t] of GOUTTES) ctx.fillRect(x, y, t, t);
  }

  /** `t` : temps depuis le coup de bombe (s) ; (x, y) : son centre. */
  dessine(ctx: CanvasRenderingContext2D, couleur: string, t: number, x: number, y: number): void {
    this.peins(couleur, Math.min(10, Math.floor(t * RYTHME)));
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(this.toile, x - CX * PIXEL, y - CY * PIXEL, L * PIXEL, H * PIXEL);
  }
}
