/* Matières dessinées en code pour deux lieux : l'échafaudage de la méga-rampe (The Big One) et les façades de
   bois des maisons (San Francisco). Chaque tuile se raccorde dans les deux sens. */
import { nuance } from './textures';

function toile(
  t: number,
): [HTMLCanvasElement, (couleur: string, x: number, y: number, l: number, h: number) => void] {
  const c = document.createElement('canvas');
  c.width = c.height = t;
  const ctx = c.getContext('2d')!;
  return [
    c,
    (couleur, x, y, l, h) => {
      ctx.fillStyle = couleur;
      ctx.fillRect(x, y, l, h);
    },
  ];
}

/** Échafaudage : montants, traverses et croisillons devant la pénombre. */
export function tuileEchafaudage(base: string): HTMLCanvasElement {
  const T = 96;
  const M = T / 2;
  const [c, pose] = toile(T);
  pose(nuance(base, -0.45), 0, 0, T, T);
  for (const [x, y] of [
    [0, 0],
    [M, 0],
    [0, M],
    [M, M],
  ] as const) {
    const sens = (x + y) % T === 0;
    for (let i = 0; i < M; i += 2) pose(base, x + (sens ? i : M - 2 - i), y + i, 3, 2);
  }
  for (const k of [0, M]) {
    pose(nuance(base, 0.12), 0, k, T, 3);
    pose(nuance(base, -0.3), 0, k + 3, T, 1);
    pose(nuance(base, 0.22), k, 0, 4, T);
    pose(nuance(base, 0.45), k, 0, 1, T);
    for (const j of [0, M]) pose(nuance(base, 0.6), k, j, 5, 4);
  }
  return c;
}

/** Façades : bardage de bois, bandeau et fenêtre à guillotine ; deux maisons côte à côte, deux étages. */
export function tuileFacades(base: string): HTMLCanvasElement {
  const T = 192;
  const M = T / 2;
  const [c, pose] = toile(T);
  const maisons = [base, '#9cc4b4'];
  maisons.forEach((couleur, i) => {
    const x = i * M;
    pose(couleur, x, 0, M, T);
    for (let y = 0; y < T; y += 6) pose(nuance(couleur, -0.14), x, y, M, 1);
    pose(nuance(couleur, -0.4), x, 0, 2, T);
    pose('#f6ecdc', x + 2, 0, 3, T);
    for (const y of [0, M]) {
      pose('#f6ecdc', x, y, M, 6);
      pose(nuance(couleur, -0.45), x, y + 6, M, 2);
      for (let d = 4; d < M; d += 10) pose('#d8c8b4', x + d, y + 8, 4, 4);
      for (const f of [16, 56]) {
        pose('#f6ecdc', x + f - 3, y + 26, 30, 52);
        pose('#46586c', x + f, y + 29, 24, 44);
        pose('#8fb0b8', x + f + 3, y + 32, 6, 16);
        pose('#f6ecdc', x + f, y + 50, 24, 2);
        pose(nuance(couleur, -0.4), x + f - 4, y + 78, 32, 2);
      }
    }
  });
  return c;
}
