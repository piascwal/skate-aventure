import { describe, expect, it } from 'vitest';
import { entreeVide } from '../src/jeu/entree';
import { type SuiviLooping, suitLooping } from '../src/jeu/gaps';
import { Grille } from '../src/jeu/geometrie/grille';
import { Tortue } from '../src/jeu/geometrie/tortue';
import { type Terrain } from '../src/jeu/physique/corps';
import { creeSkateur, majSkateur } from '../src/jeu/skateur';

const DT = 1 / 120;

function tourne(vitesse: number, pousse = false): number {
  const t = new Tortue(0, 0).droit(200).boucle(110).droit(600).fin(0, 'sol');
  const terrain: Terrain = { traces: [t], grille: new Grille([t]) };
  const sk = creeSkateur(terrain, 0, 100);
  sk.corps.sol!.vitesse = vitesse;
  let suivi: SuiviLooping | null = null;
  let faits = 0;
  for (let i = 0; i < 2.5 / DT; i++) {
    majSkateur(sk, terrain, { ...entreeVide(), dirX: pousse ? 1 : 0 }, DT);
    const [s, fait] = suitLooping(sk, terrain, suivi);
    suivi = s;
    if (fait) faits++;
  }
  return faits;
}

describe('looping', () => {
  it('bouclé d’un trait : compté une fois', () => {
    expect(tourne(900)).toBe(1);
  });
  it('pas assez vite pour tenir en haut, on tombe, même en poussant', () => {
    expect(tourne(520, true)).toBe(0);
    expect(tourne(900, true)).toBe(1);
  });
  it('trop lent, on retombe : pas compté', () => {
    expect(tourne(250)).toBe(0);
  });
});
