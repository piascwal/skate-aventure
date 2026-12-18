/* Grille de recherche : retrouve vite les segments des tracés proches d'un point ou d'un déplacement. */
import { type Trace } from './trace';

const TAILLE_CASE = 128;

export interface RefSegment {
  trace: number;
  i: number;
}

export class Grille {
  private readonly cases = new Map<string, RefSegment[]>();

  constructor(traces: readonly Trace[]) {
    for (const t of traces) {
      for (let i = 0; i < t.points.length - 1; i++) this.ajoute(t, i);
    }
  }

  private ajoute(t: Trace, i: number): void {
    const a = t.points[i]!;
    const b = t.points[i + 1]!;
    this.parcourt(Math.min(a.x, b.x), Math.min(a.y, b.y), Math.max(a.x, b.x), Math.max(a.y, b.y), (cle) => {
      const liste = this.cases.get(cle) ?? [];
      liste.push({ trace: t.id, i });
      this.cases.set(cle, liste);
    });
  }

  private parcourt(x0: number, y0: number, x1: number, y1: number, f: (cle: string) => void): void {
    const cx0 = Math.floor(x0 / TAILLE_CASE);
    const cy0 = Math.floor(y0 / TAILLE_CASE);
    const cx1 = Math.floor(x1 / TAILLE_CASE);
    const cy1 = Math.floor(y1 / TAILLE_CASE);
    for (let cx = cx0; cx <= cx1; cx++) for (let cy = cy0; cy <= cy1; cy++) f(`${cx},${cy}`);
  }

  /** Segments dont la case touche le rectangle donné (sans doublon). */
  cherche(x0: number, y0: number, x1: number, y1: number): RefSegment[] {
    const vus = new Set<string>();
    const res: RefSegment[] = [];
    this.parcourt(Math.min(x0, x1), Math.min(y0, y1), Math.max(x0, x1), Math.max(y0, y1), (cle) => {
      for (const r of this.cases.get(cle) ?? []) {
        const k = `${r.trace}:${r.i}`;
        if (vus.has(k)) continue;
        vus.add(k);
        res.push(r);
      }
    });
    return res;
  }
}
