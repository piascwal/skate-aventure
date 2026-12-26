import { describe, expect, it } from 'vitest';
import { entreeVide } from '../src/jeu/entree';
import { NIVEAUX } from '../src/jeu/niveaux';
import { type Partie, creePartie, majPartie } from '../src/jeu/partie';
import { faitChuter } from '../src/jeu/skateur';
import { ajoute } from '../src/jeu/tricks/combo';
import { banque } from '../src/jeu/tricks/figures';
import { interagit } from '../src/jeu/interactions';

const DT = 1 / 120;

/** Une partie avec `n` skate coins juste devant le skateur, les autres au loin. */
function partieAvec(n: number): Partie {
  const p = creePartie(NIVEAUX[0]!());
  p.objets.pnjs = [];
  p.objets.jetons.length = n;
  return p;
}

const enCombo = (p: Partie) => ajoute(p.skateur.tricks.combo, 'kickflip', 'KICKFLIP', 100);

/** Ramasse un skate coin en le posant sur le skateur. */
function prends(p: Partie, i: number): void {
  const c = p.skateur.corps;
  Object.assign(p.objets.jetons[i]!, { x: c.x, y: c.y - 20 });
  interagit(p);
  Object.assign(p.objets.jetons[i]!, { x: -9000, y: 0 });
}

const avance = (p: Partie, s: number) => {
  for (let t = 0; t < s; t += DT) majPartie(p, entreeVide(), DT);
};

describe('skate coins en jeu', () => {
  it('hors combo, ils sont gagnés tout de suite', () => {
    const p = partieAvec(1);
    prends(p, 0);
    expect([p.jetons, p.mise.length]).toEqual([1, 0]);
  });

  it('pendant un combo, ils sont misés, puis gagnés quand il est posé', () => {
    const p = partieAvec(3);
    prends(p, 0);
    enCombo(p);
    prends(p, 1);
    prends(p, 2);
    expect([p.jetons, p.mise.length]).toEqual([1, 2]);
    banque(p.skateur.tricks);
    p.sons = [];
    majPartie(p, entreeVide(), DT);
    expect([p.jetons, p.mise.length]).toEqual([3, 0]);
    expect(p.sons).toContain('encaisse');
  });

  it('à la chute, seuls ceux en jeu s’échappent, puis retrouvent leur place', () => {
    const p = partieAvec(3);
    prends(p, 0);
    enCombo(p);
    prends(p, 1);
    prends(p, 2);
    faitChuter(p.skateur);
    majPartie(p, entreeVide(), DT);
    expect([p.jetons, p.mise.length, p.objets.perdus.length]).toEqual([1, 0, 2]);
    expect(p.objets.jetons.map((j) => j.pris)).toEqual([true, true, true]);
    avance(p, 3);
    expect(p.objets.perdus).toHaveLength(0);
    expect(p.objets.jetons.map((j) => j.pris)).toEqual([true, false, false]);
    expect(p.jetons).toBe(1);
  });

  it('tomber dans un trou perd aussi la mise', () => {
    const p = partieAvec(1);
    enCombo(p);
    prends(p, 0);
    Object.assign(p.skateur.corps, { sol: null, y: p.niveau.yChute + 50 });
    majPartie(p, entreeVide(), DT);
    expect([p.jetons, p.mise.length, p.objets.perdus.length]).toEqual([0, 0, 1]);
  });

  it('un choc avec un passant ne touche pas à ce qui est déjà gagné', () => {
    const p = creePartie(NIVEAUX[0]!());
    p.jetons = 100;
    const { x, y } = p.objets.pnjs[0]!;
    p.objets.jetons = [];
    Object.assign(p.skateur.corps, { x, y });
    interagit(p);
    expect(p.skateur.chute).toBeGreaterThan(0);
    expect(p.jetons).toBe(100);
    expect(p.objets.perdus).toHaveLength(0);
  });
});
