import { describe, expect, it } from 'vitest';
import { Grille } from '../src/jeu/geometrie/grille';
import { Tortue } from '../src/jeu/geometrie/tortue';
import { PHYSIQUE } from '../src/jeu/reglages';
import { creeSkateur, ollie } from '../src/jeu/skateur';

/** Saut tapé (sans charge) sur une pente droite de 35°, à la vitesse donnée (positive = vers la droite). */
function sautSurPente(dy: number, vitesse: number): { vx: number; vy: number } {
  const t = new Tortue(0, 0, dy < 0 ? -35 : 35).droit(5000).fin(0, 'sol');
  const terrain = { traces: [t], grille: new Grille([t]) };
  const sk = creeSkateur(terrain, 0, 1000);
  sk.corps.sol!.vitesse = vitesse;
  ollie(sk, terrain);
  return { vx: sk.corps.vx, vy: sk.corps.vy };
}

describe('hauteur du saut', () => {
  it('en montée à basse vitesse : aussi haut que sur du plat, et on ne repart pas en arrière', () => {
    const s = sautSurPente(-1, 60);
    expect(-s.vy).toBeGreaterThanOrEqual(PHYSIQUE.ollieMin);
    expect(s.vx).toBeGreaterThanOrEqual(0);
  });

  it('en descente rapide (barre d’escalier) : la pente ne rabote pas le saut', () => {
    const s = sautSurPente(1, 800);
    expect(-s.vy).toBeGreaterThanOrEqual(PHYSIQUE.ollieMin);
  });
});
