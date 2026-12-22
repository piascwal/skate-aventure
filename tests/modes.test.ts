import { describe, expect, it } from 'vitest';
import { entreeVide } from '../src/jeu/entree';
import { DUREE_TRICKS, type Resultat, classe, niveauxDuMode, regleNiveau } from '../src/jeu/modes';
import { NIVEAUX } from '../src/jeu/niveaux';
import { creePartie, majPartie } from '../src/jeu/partie';
import { persoDe } from '../src/jeu/persos';

const DT = 1 / 120;
const r = (fini: boolean, score: number, temps: number): Resultat => ({
  fini,
  score,
  temps,
  combos: 0,
  meilleurCombo: 0,
});

describe('modes à plusieurs', () => {
  it('chrono ne propose que les niveaux qui se finissent, tricks les propose tous', () => {
    const chrono = niveauxDuMode('chrono').map((n) => n.nom);
    expect(chrono).not.toContain('LE HANGAR');
    expect(chrono).not.toContain('CONTEST DU FISE');
    expect(chrono).toHaveLength(NIVEAUX.length - 2);
    expect(niveauxDuMode('tricks')).toHaveLength(NIVEAUX.length);
  });

  it('classe au temps en chrono, aux points en tricks, et ceux qui jouent encore à la fin', () => {
    const lignes = [r(true, 100, 50), r(false, 0, 0), r(true, 900, 70)];
    expect(classe(lignes, 'chrono').map((l) => l.temps)).toEqual([50, 70, 0]);
    expect(classe(lignes, 'tricks').map((l) => l.score)).toEqual([900, 100, 0]);
  });

  it('en tricks, chaque niveau dure deux minutes, sans jury', () => {
    for (const creer of NIVEAUX) {
      const p = creePartie(regleNiveau(creer(), 'tricks'));
      p.temps = DUREE_TRICKS - 0.5;
      for (let t = 0; t < 1 && p.arrivee === null; t += DT) majPartie(p, entreeVide(), DT);
      expect(p.arrivee, p.niveau.nom).not.toBeNull();
      expect(p.temps, p.niveau.nom).toBe(DUREE_TRICKS);
      expect(p.contest).toBeNull();
    }
  });

  it('en tricks, l’arrivée ramène au départ : score, chrono et personnage continuent', () => {
    const { style } = persoDe('mar-1');
    const p = creePartie(regleNiveau(NIVEAUX[0]!(), 'tricks'), undefined, style);
    const depart = p.skateur.corps.x;
    p.score = 500;
    p.temps = 60;
    p.objets.etoiles[0]!.prise = true;
    p.skateur.corps.x = p.objets.arrivee.x + 1;
    p.skateur.corps.sol = null;
    majPartie(p, entreeVide(), DT);
    expect(p.tours).toBe(1);
    expect(p.arrivee).toBeNull();
    expect(p.skateur.corps.x).toBeCloseTo(depart, 0);
    expect(p.skateur.tricks.style).toBe(style);
    expect(p.objets.etoiles[0]!.prise).toBe(false);
    expect(p.score).toBe(500);
    expect(p.temps).toBeCloseTo(60 + DT);
  });
});
