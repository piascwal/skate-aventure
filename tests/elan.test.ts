import { describe, expect, it } from 'vitest';
import { type EntreeJeu, boutonLibre, entreeVide } from '../src/jeu/entree';
import { Grille } from '../src/jeu/geometrie/grille';
import { Tortue } from '../src/jeu/geometrie/tortue';
import { creeSkateur, majSkateur } from '../src/jeu/skateur';
import { JEU } from '../src/jeu/reglages';

const DT = 1 / 120;
const appui = { tenu: true, appui: true, relache: false };

describe('élan sur place', () => {
  it('accroupi, Saut martelé, puis on lâche le bas : on part vite, sans ollie', () => {
    const t = new Tortue(0, 0).droit(5000).fin(0, 'sol');
    const terrain = { traces: [t], grille: new Grille([t]) };
    const sk = creeSkateur(terrain, 0, 100);
    const bas: EntreeJeu = { ...entreeVide(), dirY: 1 };
    for (let i = 0; i < 5; i++) {
      majSkateur(sk, terrain, { ...bas, saut: appui }, DT);
      majSkateur(sk, terrain, { ...bas, saut: boutonLibre() }, DT);
      expect(sk.corps.sol).not.toBeNull();
    }
    expect(sk.boule).toBe(true);
    majSkateur(sk, terrain, entreeVide(), DT);
    expect(sk.corps.sol!.vitesse).toBeGreaterThan(JEU.elanMin + 3 * JEU.elanParAppui);
  });

  it('tenir bas sans rien d’autre charge aussi ; lâcher le bas suffit à partir', () => {
    const t = new Tortue(0, 0).droit(5000).fin(0, 'sol');
    const terrain = { traces: [t], grille: new Grille([t]) };
    const sk = creeSkateur(terrain, 0, 100);
    for (let i = 0; i < 120; i++) majSkateur(sk, terrain, { ...entreeVide(), dirY: 1 }, DT);
    majSkateur(sk, terrain, entreeVide(), DT);
    expect(sk.corps.sol!.vitesse).toBeGreaterThan(JEU.elanMin + JEU.elanParSeconde * 0.8);
  });

  it('un bas à peine touché ne lance pas', () => {
    const t = new Tortue(0, 0).droit(5000).fin(0, 'sol');
    const terrain = { traces: [t], grille: new Grille([t]) };
    const sk = creeSkateur(terrain, 0, 100);
    majSkateur(sk, terrain, { ...entreeVide(), dirY: 1 }, DT);
    majSkateur(sk, terrain, entreeVide(), DT);
    expect(Math.abs(sk.corps.sol!.vitesse)).toBeLessThan(50);
  });
});
