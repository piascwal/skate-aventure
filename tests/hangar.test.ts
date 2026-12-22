import { describe, expect, it } from 'vitest';
import { type EntreeJeu, entreeVide } from '../src/jeu/entree';
import { niveauHangar } from '../src/jeu/niveaux/hangar';
import { bilan, creePartie, majPartie, tempsAffiche } from '../src/jeu/partie';

const DT = 1 / 120;

/** Joueur au hasard (graine fixe) qui pousse dans le sens où il roule, saute et tente des figures. */
function joue(graine: number, duree: number) {
  let g = graine;
  const r = () => (g = (g * 16807) % 2147483647) / 2147483647;
  const p = creePartie(niveauHangar());
  const bonds: number[] = [];
  let demiTours = 0;
  let saut = 0;
  let trick = 0;
  let avant = { saut: false, trick: false };
  for (let t = 0; t < duree; t += DT) {
    const c = p.skateur.corps;
    if (saut <= 0 && r() < 0.004) saut = 0.1 + r() * 0.3;
    if (trick <= 0 && r() < 0.006) trick = r() < 0.5 ? 0.05 : 0.5;
    const tenu = { saut: saut > 0, trick: trick > 0 };
    const e: EntreeJeu = {
      ...entreeVide(),
      dirX: r() < 0.02 ? (-c.sens as 1 | -1) : c.sens,
      saut: { tenu: tenu.saut, appui: tenu.saut && !avant.saut, relache: !tenu.saut && avant.saut },
      trick: { tenu: tenu.trick, appui: tenu.trick && !avant.trick, relache: !tenu.trick && avant.trick },
    };
    avant = tenu;
    saut -= DT;
    trick -= DT;
    const { x, sens } = c;
    majPartie(p, e, DT);
    if (p.skateur.corps.sens !== sens) demiTours++;
    if (Math.abs(p.skateur.corps.x - x) > 300) bonds.push(t);
  }
  return { p, bonds, demiTours };
}

describe('le hangar : deux minutes de run en allers-retours', () => {
  [5, 77, 1234].forEach((graine) => {
    it(`au hasard (graine ${graine}) : on fait des allers-retours sans jamais sortir de l’arène`, () => {
      const { p, bonds, demiTours } = joue(graine, 125);
      expect(bonds).toEqual([]);
      expect(demiTours).toBeGreaterThan(6);
      expect(p.arrivee).not.toBeNull();
    });
  });

  it('le run s’arrête pile au bout de 2 minutes, sans bonus de temps', () => {
    const { p } = joue(9, 60);
    expect(tempsAffiche(p)).toBeCloseTo(60, 0);
    expect(p.arrivee).toBeNull();
    const fin = joue(9, 121).p;
    expect(fin.temps).toBe(120);
    expect(tempsAffiche(fin)).toBe(0);
    expect(fin.arrivee).not.toBeNull();
    expect(bilan(fin).temps).toBe(0);
    // un seul run : la note du jury est le total
    expect(fin.contest!.notes).toHaveLength(1);
    expect(bilan(fin).total).toBe(fin.contest!.notes[0]!.total);
  });
});
