import { describe, expect, it } from 'vitest';
import { type EntreeJeu, entreeVide } from '../src/jeu/entree';
import { Grille } from '../src/jeu/geometrie/grille';
import { Tortue } from '../src/jeu/geometrie/tortue';
import { type Terrain } from '../src/jeu/physique/corps';
import { TRICKS } from '../src/jeu/reglages';
import { creeSkateur, majSkateur } from '../src/jeu/skateur';

const DT = 1 / 120;

describe('handplant', () => {
  it('Trick en sortant tout droit d’une rampe : main sur le coping, puis retour dans la rampe', () => {
    const rampe = new Tortue(0, 0).droit(100).demiLune(150, 280).fin(0, 'sol');
    const terrain: Terrain = { traces: [rampe], grille: new Grille([rampe]) };
    const sk = creeSkateur(terrain, 0, 150);
    sk.corps.sol!.vitesse = 820;
    let hp = false;
    let points = false;
    for (let i = 0; i < 4 / DT; i++) {
      const air = sk.corps.sol === null && sk.corps.rentree !== null && sk.handplant <= 0 && !hp;
      const e: EntreeJeu = { ...entreeVide(), trick: { tenu: air, appui: air, relache: false } };
      majSkateur(sk, terrain, e, DT);
      if (sk.handplant > 0) hp = true;
      if (sk.tricks.combo.elements.some((el) => el.id === 'handplant')) points = true;
    }
    expect(hp).toBe(true);
    expect(points).toBe(true);
    expect(sk.handplant).toBe(0);
    expect(sk.chute).toBeLessThanOrEqual(0);
    expect(TRICKS.dureeHandplant).toBeGreaterThan(0);
  });
});
