import { describe, expect, it } from 'vitest';
import { MAT } from '../src/jeu/persos';
import { caisseVide, rayon } from '../src/jeu/boutique';
import { COLLECTION } from '../src/jeu/collection';
import { DECK, dessousDe } from '../src/rendu/planche-deck';
import { aSonMotif } from '../src/rendu/planche-motifs';

const planches = [...new Set([...rayon(MAT, caisseVide(), []).map((c) => c.planche), ...COLLECTION])];

const canaux = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const ecart = (a: string, b: string) => {
  const y = canaux(b);
  return Math.hypot(...canaux(a).map((v, i) => v - y[i]!));
};

describe('dessous des planches', () => {
  it('chaque planche a son nom et sa couleur à elle', () => {
    for (const cle of ['id', 'nom', 'dominante'] as const)
      expect(new Set(planches.map((p) => p[cle])).size, cle).toBe(planches.length);
  });

  it('chaque planche a son illustration', () => {
    expect(planches.filter((p) => !aSonMotif(p)).map((p) => p.id)).toEqual([]);
  });

  it('le nose et le tail sont bien ronds, sans coin', () => {
    for (const p of planches) {
      const g = dessousDe(p);
      const largeur = (y: number) => g.slice(y * DECK.l, (y + 1) * DECK.l).filter((c) => c !== null).length;
      expect(largeur(DECK.h / 2)).toBe(DECK.l);
      for (const [bout, vers] of [
        [0, 1],
        [DECK.h - 1, -1],
      ] as const) {
        expect(largeur(bout)).toBeLessThan(DECK.l * 0.4);
        // il s'élargit peu à peu, sans marche de plus de deux pixels par côté après les premières rangées
        for (let n = 3; n < 24; n++) {
          const pas = largeur(bout + n * vers) - largeur(bout + (n - 1) * vers);
          expect(pas).toBeGreaterThanOrEqual(0);
          expect(pas).toBeLessThanOrEqual(4);
        }
      }
    }
  });

  it('la couleur dominante l’emporte : on reconnaît la planche en l’air', () => {
    for (const p of planches) {
      const pleins = dessousDe(p).filter((c) => c !== null);
      const proches = pleins.filter((c) => ecart(c, p.dominante) < 90).length;
      expect(proches / pleins.length, p.nom).toBeGreaterThan(0.42);
    }
  });
});
