import { describe, expect, it } from 'vitest';
import { Grille } from '../src/jeu/geometrie/grille';
import { Tortue } from '../src/jeu/geometrie/tortue';
import { HAUTEUR_SKATEUR, PHYSIQUE, TRICKS } from '../src/jeu/reglages';
import { boutonLibre, entreeVide } from '../src/jeu/entree';
import { creeSkateur, majSkateur, ollie } from '../src/jeu/skateur';

/** Saut tapé (sans charge) sur une pente droite (degrés, négatif = montée vers la droite), à la vitesse
    donnée (positive = vers la droite). */
function sautSurPente(degres: number, vitesse: number): { vx: number; vy: number } {
  const t = new Tortue(0, 0, degres).droit(5000).fin(0, 'sol');
  const terrain = { traces: [t], grille: new Grille([t]) };
  const sk = creeSkateur(terrain, 0, 1000);
  sk.corps.sol!.vitesse = vitesse;
  ollie(sk, terrain);
  return { vx: sk.corps.vx, vy: sk.corps.vy };
}

describe('hauteur du saut', () => {
  it('sur sol presque plat (bosse, montée, descente), le saut ne dépend que du bouton, jamais de la vitesse', () => {
    for (const degres of [-20, -8, 0, 8, 20])
      for (const vitesse of [0, 300, 1100])
        expect(sautSurPente(degres, vitesse).vy).toBeCloseTo(-PHYSIQUE.ollieMin);
  });

  it('sur une rampe (lancé voulu), l’élan s’ajoute : on monte plus haut avec de la vitesse', () => {
    expect(-sautSurPente(-35, 900).vy).toBeGreaterThan(PHYSIQUE.ollieMin * 1.5);
  });

  it('en montée de rampe à basse vitesse : aussi haut que sur du plat, et on ne repart pas en arrière', () => {
    const s = sautSurPente(-35, 60);
    expect(-s.vy).toBeGreaterThanOrEqual(PHYSIQUE.ollieMin);
    expect(s.vx).toBeGreaterThanOrEqual(0);
  });

  it('en descente rapide (barre d’escalier) : la pente ne rabote pas le saut', () => {
    const s = sautSurPente(35, 800);
    expect(-s.vy).toBeGreaterThanOrEqual(PHYSIQUE.ollieMin);
  });

  it('en plein slide : toujours la même petite hauteur, le temps d’un flip, et on retombe sur la même barre', () => {
    const DT = 1 / 120;
    const sol = new Tortue(-500, 300).droit(6000).fin(0, 'sol');
    const rail = new Tortue(0, 0).droit(1200).fin(1, 'rail');
    const terrain = { traces: [sol, rail], grille: new Grille([sol, rail]) };
    const sk = creeSkateur(terrain, 1, 100);
    sk.corps.sol!.vitesse = PHYSIQUE.vitesseGrindMin;
    sk.tricks.phase = 'grind';
    majSkateur(sk, terrain, { ...entreeVide(), saut: { tenu: true, appui: true, relache: false } }, DT);
    majSkateur(sk, terrain, { ...entreeVide(), saut: boutonLibre() }, DT);
    const y0 = sk.corps.y;
    let haut = 0;
    let air = 0;
    while (!sk.corps.sol && air < 3) {
      majSkateur(sk, terrain, entreeVide(), DT);
      air += DT;
      haut = Math.max(haut, y0 - sk.corps.y);
    }
    expect(haut).toBeGreaterThan(0.8 * HAUTEUR_SKATEUR);
    expect(haut).toBeLessThan(1.5 * HAUTEUR_SKATEUR);
    expect(air).toBeGreaterThan(TRICKS.dureeFlip + 0.1);
    expect(sk.corps.sol?.trace).toBe(1);
  });
});
