import { describe, expect, it } from 'vitest';
import { type EntreeJeu, entreeVide } from '../src/jeu/entree';
import { Grille } from '../src/jeu/geometrie/grille';
import { Tortue } from '../src/jeu/geometrie/tortue';
import { type Terrain } from '../src/jeu/physique/corps';
import { creeSkateur, majSkateur } from '../src/jeu/skateur';

const DT = 1 / 120;

function rampe() {
  const t = new Tortue(0, 0).droit(100).demiLune(150, 280).fin(0, 'sol');
  const terrain: Terrain = { traces: [t], grille: new Grille([t]) };
  const sk = creeSkateur(terrain, 0, 150);
  sk.corps.sol!.vitesse = 820;
  return { terrain, sk };
}

/** Joue `s` secondes ; `haut` dit quand tenir le joystick vers le haut. */
function joue(r: ReturnType<typeof rampe>, s: number, haut: (t: number) => boolean) {
  let max = 0;
  let poses = 0;
  for (let i = 0; i < s / DT; i++) {
    const e: EntreeJeu = { ...entreeVide(), dirY: haut(i * DT) ? -1 : 0 };
    const avant = r.sk.handplant;
    majSkateur(r.sk, r.terrain, e, DT);
    if (avant <= 0 && r.sk.handplant > 0) poses++;
    max = Math.max(max, r.sk.handplant);
  }
  return { max, poses };
}

describe('handplant', () => {
  it('tenu tant que le joystick reste en haut, puis lâché : retour dans la rampe sans chute', () => {
    const r = rampe();
    let debut = -1;
    let compte = false;
    const { max } = joue(r, 4, (t) => {
      if (r.sk.tricks.combo.elements.some((el) => el.id === 'handplant')) compte = true;
      if (r.sk.handplant > 0 && debut < 0) debut = t;
      return debut < 0 || t - debut < 0.6;
    });
    expect(max).toBeGreaterThan(0.5);
    expect(compte).toBe(true);
    expect(r.sk.chute).toBeLessThanOrEqual(0);
  });

  it('sans corriger l’équilibre, on finit par tomber : pas de handplant infini', () => {
    const r = rampe();
    let chute = false;
    for (let i = 0; i < 6 / DT; i++) {
      majSkateur(r.sk, r.terrain, { ...entreeVide(), dirY: -1 }, DT);
      if (r.sk.chute > 0) chute = true;
    }
    expect(chute).toBe(true);
  });

  it('un seul handplant par saut, même en gardant le haut', () => {
    const r = rampe();
    let debut = -1;
    let sorti = false;
    const { poses } = joue(r, 1.5, (t) => {
      if (r.sk.handplant > 0 && debut < 0) debut = t;
      if (debut >= 0 && r.sk.handplant <= 0) sorti = true;
      return !sorti ? debut < 0 || t - debut < 0.3 : true;
    });
    expect(poses).toBe(1);
  });
});
