/* Réduction des dessins en pixels : bords francs, couleurs gardées, contour ajouté autour. */
import { describe, expect, it } from 'vitest';
import { type Pixels, cerne, reduit } from '../src/moteur/reduction';

/** Un carré doré de 4 × 4 au milieu d'une image vide de 8 × 8. */
function carre(): Pixels {
  const data = new Uint8ClampedArray(8 * 8 * 4);
  for (let y = 2; y < 6; y++) for (let x = 2; x < 6; x++) data.set([240, 180, 40, 255], (y * 8 + x) * 4);
  return { largeur: 8, hauteur: 8, data };
}
const pixel = (p: Pixels, x: number, y: number): number[] => [
  ...p.data.slice((y * p.largeur + x) * 4, (y * p.largeur + x) * 4 + 4),
];

describe('réduction', () => {
  it('garde les couleurs et des bords francs, sans mélange avec le vide', () => {
    const p = reduit(carre(), 4, 4);
    expect(pixel(p, 1, 1)).toEqual([240, 180, 40, 255]);
    expect(pixel(p, 0, 0)[3]).toBe(0);
    const alphas = new Set(reduit(carre(), 5, 5).data.filter((_, i) => i % 4 === 3));
    expect([...alphas].every((a) => a === 0 || a === 255)).toBe(true);
  });

  it('cerne le dessin sans le recouvrir', () => {
    const p = cerne(reduit(carre(), 4, 4), [1, 2, 3]);
    expect([p.largeur, p.hauteur]).toEqual([6, 6]);
    expect(pixel(p, 2, 2)).toEqual([240, 180, 40, 255]);
    expect(pixel(p, 1, 2)).toEqual([1, 2, 3, 255]);
    expect(pixel(p, 1, 1)[3]).toBe(0);
  });
});
