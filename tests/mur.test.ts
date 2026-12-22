/* Murs du hangar et du contest : wall ride, saut contre le mur et handplant renvoient dans l'autre sens, et le
   combo n'est jamais cassé. */
import { describe, expect, it } from 'vitest';
import { type EntreeJeu, entreeVide } from '../src/jeu/entree';
import { niveauContest } from '../src/jeu/niveaux/contest-fise';
import { niveauHangar } from '../src/jeu/niveaux/hangar';
import { type Partie, creePartie, majPartie } from '../src/jeu/partie';
import { ajoute } from '../src/jeu/tricks/combo';

const DT = 1 / 120;
const appui = { appui: true, tenu: true, relache: false };
const tenu = { appui: false, tenu: true, relache: false };
const relache = { appui: false, tenu: false, relache: true };
const ids = (p: Partie) => p.skateur.tricks.combo.elements.map((e) => e.id);

/** Les quatre plateaux fermés par un mur : tracé, et sens dans lequel on fonce dans le mur. */
const MURS = [
  { nom: 'hangar, à gauche', cree: niveauHangar, trace: 0, sens: -1 },
  { nom: 'hangar, à droite', cree: niveauHangar, trace: 19, sens: 1 },
  { nom: 'contest, à gauche', cree: () => niveauContest(8), trace: 2, sens: -1 },
  { nom: 'contest, à droite', cree: () => niveauContest(8), trace: 3, sens: 1 },
] as const;

/** Sur le plateau, lancé vers le mur, avec un kickflip déjà dans le combo et un manual en cours ou non. */
function lance(m: (typeof MURS)[number], manual: boolean, vitesse = 520) {
  const p = creePartie(m.cree());
  const t = p.niveau.traces[m.trace]!;
  expect(t.mur && t.ferme).toBe(true);
  const c = p.skateur.corps;
  // à une foulée du pied du mur
  const pied = t.points.findIndex((q, i) => i > 0 && (q.y === t.points[i - 1]!.y) !== (m.sens === 1));
  const s = t.cumul[m.sens === 1 ? pied - 1 : pied]! - m.sens * 100;
  c.sol = { trace: t.id, s, vitesse: m.sens * vitesse };
  ajoute(p.skateur.tricks.combo, 'kickflip', 'KICKFLIP', 100);
  if (manual) Object.assign(p.skateur.tricks, { phase: 'manual', tempsManual: 1, equilibre: 0.01 });
  return p;
}

/** Joue tant que `fin` n'est pas vrai (au plus `max` secondes). */
function joue(p: Partie, max: number, e: (p: Partie) => Partial<EntreeJeu>, fin: (p: Partie) => boolean) {
  for (let t = 0; t < max; t += DT) {
    majPartie(p, { ...entreeVide(), ...e(p) }, DT);
    if (fin(p)) return true;
  }
  return false;
}
const enRide = (p: Partie) => p.skateur.mur?.ride === true;

describe.each(MURS)('$nom', (m) => {
  it('en manual jusqu’au mur, puis Saut : on repart de l’autre côté, le combo continue', () => {
    const p = lance(m, true);
    expect(joue(p, 2, () => ({}), enRide)).toBe(true);
    let n = 0;
    joue(
      p,
      0.2,
      () => ({ saut: n++ === 0 ? appui : n < 4 ? tenu : relache }),
      (q) => !q.skateur.mur,
    );
    const c = p.skateur.corps;
    expect(c.sol).toBeNull();
    expect(c.vx * m.sens).toBeLessThan(-400);
    expect(ids(p)).toEqual(expect.arrayContaining(['kickflip', 'wallride']));
    // on se repose en manual : toujours le même combo, dans l'autre sens
    joue(
      p,
      2,
      () => ({ manual: tenu }),
      (q) => q.skateur.corps.sol !== null,
    );
    expect(ids(p)).toContain('kickflip');
    expect(p.score).toBe(0);
    expect(p.skateur.corps.sens).toBe(-m.sens);
  });

  it('haut contre le mur : handplant, puis lâcher repousse de l’autre côté', () => {
    const p = lance(m, true);
    joue(
      p,
      2,
      () => ({ dirY: -1 }),
      (q) => q.skateur.handplant > 0.3,
    );
    expect(ids(p)).toEqual(expect.arrayContaining(['kickflip', 'wallride', 'handplant']));
    majPartie(p, entreeVide(), DT);
    expect(p.skateur.corps.vx * m.sens).toBeLessThan(-400);
    expect(p.skateur.chute).toBeLessThanOrEqual(0);
    expect(p.score).toBe(0);
  });

  it('sans rien faire, on redescend en manual, le combo encore en cours', () => {
    const p = lance(m, true, 330);
    joue(p, 2, () => ({}), enRide);
    const bas = (q: Partie) => q.skateur.corps.sol !== null && q.skateur.mur === null;
    expect(joue(p, 3, () => ({}), bas)).toBe(true);
    expect(p.skateur.corps.sens).toBe(-m.sens);
    expect(ids(p)).toEqual(expect.arrayContaining(['kickflip', 'wallride']));
  });
});

describe('arrivé en l’air contre un mur', () => {
  it.each([
    ['mur du bout', 19, 5283],
    ['mur de l’arène', 11, 4423],
  ] as const)('hangar, %s : on s’y accroche en montant, et Saut renvoie', (_, trace, x) => {
    const p = creePartie(niveauHangar());
    const t = p.niveau.traces[trace]!;
    expect(t.mur).toBe(true);
    const haut = t.ferme ? -420 : -190;
    Object.assign(p.skateur.corps, { x: x - 60, y: haut, vx: 450, vy: -40, sol: null });
    p.skateur.tricks.phase = 'air';
    ajoute(p.skateur.tricks.combo, 'kickflip', 'KICKFLIP', 100);
    expect(joue(p, 0.5, () => ({}), enRide)).toBe(true);
    expect(p.skateur.corps.sol!.trace).toBe(trace);
    expect(p.skateur.corps.sol!.vitesse).toBeGreaterThan(300);
    let n = 0;
    joue(
      p,
      0.1,
      () => ({ saut: n++ === 0 ? appui : relache }),
      (q) => !q.skateur.corps.sol,
    );
    expect(p.skateur.corps.vx).toBeLessThan(-400);
    expect(ids(p)).toEqual(['kickflip', 'wallride']);
  });

  it('monter le mur de l’arène en roulant reste une rampe : ni wall ride, ni handplant avant le bord', () => {
    const p = creePartie(niveauHangar());
    const t = p.niveau.traces[11]!;
    p.skateur.corps.sol = { trace: 11, s: 40, vitesse: 600 };
    joue(
      p,
      1,
      () => ({ dirY: -1 }),
      (q) => q.skateur.handplant > 0 || enRide(q),
    );
    expect(enRide(p)).toBe(false);
    expect(p.skateur.corps.y).toBeLessThanOrEqual(t.points.at(-1)!.y + 1);
  });
});
