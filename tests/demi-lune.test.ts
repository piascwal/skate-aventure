import { describe, expect, it } from 'vitest';
import { type EntreeJeu, entreeVide } from '../src/jeu/entree';
import { Grille } from '../src/jeu/geometrie/grille';
import { Tortue } from '../src/jeu/geometrie/tortue';
import { Constructeur } from '../src/jeu/niveaux/constructeur';
import { type Terrain } from '../src/jeu/physique/corps';
import { creeSkateur, majSkateur } from '../src/jeu/skateur';

const DT = 1 / 120;

/** Quai, demi-lune, puis plateau après le coping de droite. */
function demiLune() {
  const k = new Constructeur();
  const quai = k.ajoute(new Tortue(0, 0).droit(400), 'sol');
  const { lip } = k.demiLune(quai, 100, 150, 280);
  k.ajoute(new Tortue(lip.x, lip.y).droit(600), 'sol');
  const terrain: Terrain = { traces: k.traces, grille: new Grille(k.traces) };
  const creux = k.traces[2]!;
  return { terrain, creux, lip };
}

describe('demi-lune', () => {
  it('à reculons, la paroi de gauche fait aussi sauter et l’on retombe dedans', () => {
    const d = demiLune();
    const sk = creeSkateur(d.terrain, d.creux.id, d.creux.longueur / 2);
    sk.corps.sol!.vitesse = -700;
    let enLAir = false;
    let retombe = false;
    for (let i = 0; i < 2 / DT; i++) {
      majSkateur(sk, d.terrain, entreeVide(), DT);
      if (!sk.corps.sol && sk.corps.rentree?.cote === -1) enLAir = true;
      if (enLAir && sk.corps.sol?.trace === d.creux.id && sk.corps.sol.vitesse > 0) retombe = true;
    }
    expect(enLAir).toBe(true);
    expect(retombe).toBe(true);
    expect(sk.chute).toBeLessThanOrEqual(0);
  });

  it('au-dessus du coping, la flèche du côté du plateau fait sortir, redressé', () => {
    const d = demiLune();
    const sk = creeSkateur(d.terrain, d.creux.id, d.creux.longueur / 2);
    sk.corps.sol!.vitesse = 700;
    for (let i = 0; i < 3 / DT; i++) {
      const haut = !sk.corps.sol && sk.corps.rentree !== null;
      const e: EntreeJeu = { ...entreeVide(), dirX: haut ? 1 : 0 };
      majSkateur(sk, d.terrain, e, DT);
      if (sk.corps.sol && sk.corps.x > d.lip.x + 20) break;
    }
    expect(sk.corps.sol?.trace).toBe(3);
    expect(Math.abs(sk.corps.angle)).toBeLessThan(0.2);
  });
});
